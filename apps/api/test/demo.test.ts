import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { buildDeleteStatements, cleanupExpiredDemos } from "../src/cron/cleanup";
import { hashSessionId } from "../src/auth/session";

const call = (path: string, init?: RequestInit) =>
  worker.fetch(new Request(`http://localhost${path}`, init), env, {} as ExecutionContext);

const startDemo = (ip: string | null, body: unknown = { turnstileToken: "tok" }) =>
  call("/auth/demo", {
    method: "POST",
    headers: { "content-type": "application/json", ...(ip ? { "CF-Connecting-IP": ip } : {}) },
    body: JSON.stringify(body),
  });

function mockSiteverify(success: boolean) {
  return vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(async () => new Response(JSON.stringify({ success }), { status: 200 }));
}

afterEach(() => vi.restoreAllMocks());

describe("POST /auth/demo", () => {
  it("creates a demo user with a 24h cookie", async () => {
    const spy = mockSiteverify(true);
    const before = Date.now();
    const res = await startDemo("10.0.0.1");
    expect(res.status).toBe(201);
    const body = (await res.json()) as {
      user: { id: string; email: null; isDemo: boolean };
      expiresAt: number;
    };
    expect(body.user.email).toBeNull();
    expect(body.user.isDemo).toBe(true);
    expect(body.expiresAt).toBeGreaterThanOrEqual(before + 86_400_000);
    expect(body.expiresAt).toBeLessThanOrEqual(Date.now() + 86_400_000);

    const cookie = res.headers.get("set-cookie")!;
    expect(cookie).toContain("Max-Age=86400");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).not.toContain("Domain=");

    const row = await env.DB.prepare("SELECT is_demo, expires_at FROM users WHERE id = ?")
      .bind(body.user.id)
      .first<{ is_demo: number; expires_at: number }>();
    expect(row).toEqual({ is_demo: 1, expires_at: body.expiresAt });
    const sess = await env.DB.prepare("SELECT expires_at FROM sessions WHERE user_id = ?")
      .bind(body.user.id)
      .first<{ expires_at: number }>();
    expect(sess!.expires_at).toBe(body.expiresAt);

    const sid = /__Host-webfy_session=([^;]+)/.exec(cookie)![1]!;
    const me = await call("/auth/me", { headers: { cookie: `__Host-webfy_session=${sid}` } });
    expect(me.status).toBe(200);
    expect(((await me.json()) as { user: { isDemo: boolean } }).user.isDemo).toBe(true);

    const [url, init] = spy.mock.calls[0]!;
    expect(String(url)).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    expect((init as RequestInit).method).toBe("POST");
  });

  it("rejects a failed captcha with 403 and does not count it", async () => {
    mockSiteverify(false);
    for (let i = 0; i < 4; i++) {
      const res = await startDemo("10.0.0.2");
      expect(res.status).toBe(403);
      expect(await res.json()).toEqual({ error: "captcha_failed" });
    }
    vi.restoreAllMocks();
    mockSiteverify(true);
    expect((await startDemo("10.0.0.2")).status).toBe(201);
  });

  it.each([
    ["fetch rejects", () => vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network down"))],
    ["non-JSON body", () => vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response("<html>oops</html>", { status: 200 }))],
    ["HTTP 500", () => vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(JSON.stringify({ success: true }), { status: 500 }))],
  ])("fails closed with 403 captcha_failed when siteverify %s", async (_name, mock) => {
    mock();
    const res = await startDemo("10.0.0.7");
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "captcha_failed" });
  });

  it("rejects an oversized turnstile token with 400", async () => {
    const spy = mockSiteverify(true);
    expect((await startDemo("10.0.0.8", { turnstileToken: "x".repeat(2049) })).status).toBe(400);
    expect(spy).not.toHaveBeenCalled();
  });

  it("rejects bad bodies with 400", async () => {
    mockSiteverify(true);
    expect((await startDemo("10.0.0.3", {})).status).toBe(400);
    expect((await startDemo("10.0.0.3", { turnstileToken: "" })).status).toBe(400);
    const res = await call("/auth/demo", { method: "POST", headers: { "content-type": "application/json" }, body: "{nope" });
    expect(res.status).toBe(400);
  });

  it("allows 3 starts per IP per hour, 4th gets 429, other IPs unaffected", async () => {
    mockSiteverify(true);
    for (let i = 0; i < 3; i++) expect((await startDemo("1.2.3.4")).status).toBe(201);
    const fourth = await startDemo("1.2.3.4");
    expect(fourth.status).toBe(429);
    expect(await fourth.json()).toEqual({ error: "too_many_demos" });
    expect((await startDemo("5.6.7.8")).status).toBe(201);
  });

  it("counts a missing CF-Connecting-IP as 'unknown'", async () => {
    mockSiteverify(true);
    for (let i = 0; i < 3; i++) expect((await startDemo(null)).status).toBe(201);
    expect((await startDemo(null)).status).toBe(429);
  });

  it("ignores starts older than an hour", async () => {
    mockSiteverify(true);
    for (let i = 0; i < 3; i++) {
      await env.DB.prepare("INSERT INTO demo_starts (ip, at) VALUES ('9.9.9.9', ?)")
        .bind(Date.now() - 3_600_001)
        .run();
    }
    expect((await startDemo("9.9.9.9")).status).toBe(201);
  });
});

describe("POST /auth/demo races", () => {
  it("lets exactly 3 of 10 parallel starts from one IP through", async () => {
    mockSiteverify(true);
    const before = (await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE is_demo = 1").first<{ n: number }>())!.n;
    const res = await Promise.all(Array.from({ length: 10 }, () => startDemo("10.77.0.1")));
    const statuses = res.map((r) => r.status);
    expect(statuses.filter((s) => s === 201).length).toBe(3);
    expect(statuses.filter((s) => s === 429).length).toBe(7);
    const after = (await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE is_demo = 1").first<{ n: number }>())!.n;
    expect(after - before).toBe(3);
  });
});

describe("cleanupExpiredDemos", () => {
  it("removes expired demos with their sessions and sites, and old demo_starts; keeps real users", async () => {
    mockSiteverify(true);
    const res = await startDemo("10.1.1.1");
    const { user } = (await res.json()) as { user: { id: string } };
    const sid = /__Host-webfy_session=([^;]+)/.exec(res.headers.get("set-cookie")!)![1]!;
    const now = Date.now();

    await env.DB.prepare(
      "INSERT INTO sites (id, owner_id, slug, name, document, updated_at, created_at) VALUES ('site-d', ?, 'demo-abc', 'Demo', '{}', ?, ?)",
    ).bind(user.id, now, now).run();
    await env.DB.prepare(
      "INSERT INTO users (id, email, password_hash, is_demo, created_at, expires_at) VALUES ('real1', 'real1@x.com', 'h', 0, ?, NULL)",
    ).bind(now).run();
    await env.DB.prepare(
      "INSERT INTO sites (id, owner_id, slug, name, document, updated_at, created_at) VALUES ('site-r', 'real1', 'real-site', 'Real', '{}', ?, ?)",
    ).bind(now, now).run();
    const staleHash = await hashSessionId("stale-real");
    const liveHash = await hashSessionId("live-real");
    await env.DB.prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, 'real1', ?)")
      .bind(staleHash, now - 1000).run();
    await env.DB.prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, 'real1', ?)")
      .bind(liveHash, now + 100000).run();
    await env.DB.prepare("INSERT INTO demo_starts (ip, at) VALUES ('old-ip', ?)").bind(now - 3_700_000).run();

    await env.DB.prepare("UPDATE users SET expires_at = ? WHERE id = ?").bind(now - 1000, user.id).run();
    expect((await call("/auth/me", { headers: { cookie: `__Host-webfy_session=${sid}` } })).status).toBe(401);

    const result = await cleanupExpiredDemos(env, Date.now());
    expect(result).toEqual({ deletedUsers: 1 });

    const count = async (sql: string, ...b: unknown[]) =>
      (await env.DB.prepare(sql).bind(...b).first<{ n: number }>())!.n;
    expect(await count("SELECT COUNT(*) AS n FROM users WHERE id = ?", user.id)).toBe(0);
    expect(await count("SELECT COUNT(*) AS n FROM sites WHERE id = 'site-d'")).toBe(0);
    expect(await count("SELECT COUNT(*) AS n FROM sessions WHERE user_id = ?", user.id)).toBe(0);
    expect(await count("SELECT COUNT(*) AS n FROM users WHERE id = 'real1'")).toBe(1);
    expect(await count("SELECT COUNT(*) AS n FROM sites WHERE id = 'site-r'")).toBe(1);
    expect(await count("SELECT COUNT(*) AS n FROM sessions WHERE id = ?", staleHash)).toBe(0);
    expect(await count("SELECT COUNT(*) AS n FROM sessions WHERE id = ?", liveHash)).toBe(1);
    expect(await count("SELECT COUNT(*) AS n FROM demo_starts WHERE ip = 'old-ip'")).toBe(0);
    expect(await count("SELECT COUNT(*) AS n FROM demo_starts WHERE ip = '10.1.1.1'")).toBe(1);
  });

  async function publishedDemo(ip: string, slug: string) {
    mockSiteverify(true);
    const res = await startDemo(ip);
    vi.restoreAllMocks();
    const { user } = (await res.json()) as { user: { id: string } };
    const cookie = `__Host-webfy_session=${/__Host-webfy_session=([^;]+)/.exec(res.headers.get("set-cookie")!)![1]!}`;
    const created = await call("/sites", {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ name: "Demo", slug }),
    });
    const siteId = ((await created.json()) as { site: { id: string } }).site.id;
    const pub = await call(`/sites/${siteId}/publish`, { method: "POST", headers: { cookie } });
    expect(pub.status).toBe(201);
    return { userId: user.id, siteId };
  }
  const keys = async (prefix: string) => (await env.SITES.list({ prefix })).objects.length;
  const n = async (sql: string, ...b: unknown[]) =>
    (await env.DB.prepare(sql).bind(...b).first<{ n: number }>())!.n;
  const expire = (userId: string) =>
    env.DB.prepare("UPDATE users SET expires_at = ? WHERE id = ?").bind(Date.now() - 1000, userId).run();

  it("removes the media rows of expired demos and keeps everyone else's", async () => {
    const demo = await publishedDemo("10.2.5.1", "demo-media-1");
    const other = await publishedDemo("10.2.5.2", "demo-media-2"); // stays unexpired
    const now = Date.now();
    for (const [mid, sid] of [["a".repeat(24), demo.siteId], ["b".repeat(24), other.siteId]] as const) {
      await env.DB.prepare(
        "INSERT INTO media (id, site_id, ext, width, height, widths, bytes, created_at) VALUES (?, ?, 'webp', 480, 300, '[480]', 10, ?)",
      ).bind(mid, sid, now).run();
      await env.SITES.put(`sites/${sid}/media/${mid}-480.webp`, "x");
    }
    await expire(demo.userId);

    expect(await cleanupExpiredDemos(env, Date.now())).toEqual({ deletedUsers: 1 });

    expect(await n("SELECT COUNT(*) AS n FROM media WHERE site_id = ?", demo.siteId)).toBe(0);
    expect(await keys(`sites/${demo.siteId}/media/`)).toBe(0);
    expect(await n("SELECT COUNT(*) AS n FROM media WHERE site_id = ?", other.siteId)).toBe(1);
    expect(await keys(`sites/${other.siteId}/media/`)).toBe(1);
  });

  it("removes published files, deploys and publish_log of expired demos; leaves real sites; prunes old publish_log", async () => {
    const demo = await publishedDemo("10.2.2.1", "demo-pub-1");
    const other = await publishedDemo("10.2.2.2", "demo-pub-2"); // stays unexpired
    expect(await keys(`sites/${demo.siteId}/`)).toBeGreaterThan(0);
    const now = Date.now();
    await env.DB.prepare("INSERT INTO publish_log (user_id, at) VALUES (?, ?)").bind(other.userId, now - 3_700_000).run();
    await expire(demo.userId);

    expect(await cleanupExpiredDemos(env, Date.now())).toEqual({ deletedUsers: 1 });

    expect(await keys(`sites/${demo.siteId}/`)).toBe(0);
    expect(await n("SELECT COUNT(*) AS n FROM deploys WHERE site_id = ?", demo.siteId)).toBe(0);
    expect(await n("SELECT COUNT(*) AS n FROM publish_log WHERE user_id = ?", demo.userId)).toBe(0);
    // unexpired user's site untouched; its old log row pruned, recent one kept
    expect(await keys(`sites/${other.siteId}/`)).toBeGreaterThan(0);
    expect(await n("SELECT COUNT(*) AS n FROM deploys WHERE site_id = ?", other.siteId)).toBe(1);
    expect(await n("SELECT COUNT(*) AS n FROM publish_log WHERE user_id = ? AND at < ?", other.userId, now - 3_600_000)).toBe(0);
    expect(await n("SELECT COUNT(*) AS n FROM publish_log WHERE user_id = ?", other.userId)).toBe(1);
  });

  it("keeps a user whose R2 cleanup fails, and retries on the next run", async () => {
    const bad = await publishedDemo("10.2.3.1", "demo-fail-1");
    const good = await publishedDemo("10.2.3.2", "demo-fail-2");
    await expire(bad.userId);
    await expire(good.userId);

    const realList = env.SITES.list.bind(env.SITES);
    vi.spyOn(env.SITES, "list").mockImplementation(async (opts) => {
      if (opts?.prefix?.startsWith(`sites/${bad.siteId}/`)) throw new Error("r2 down");
      return realList(opts);
    });
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await cleanupExpiredDemos(env, Date.now())).toEqual({ deletedUsers: 1 });
    expect(errSpy).toHaveBeenCalled();
    vi.restoreAllMocks();

    expect(await n("SELECT COUNT(*) AS n FROM users WHERE id = ?", bad.userId)).toBe(1);
    expect(await n("SELECT COUNT(*) AS n FROM sites WHERE id = ?", bad.siteId)).toBe(1);
    expect(await n("SELECT COUNT(*) AS n FROM deploys WHERE site_id = ?", bad.siteId)).toBe(1);
    expect(await keys(`sites/${bad.siteId}/`)).toBeGreaterThan(0);
    expect(await n("SELECT COUNT(*) AS n FROM users WHERE id = ?", good.userId)).toBe(0);
    expect(await keys(`sites/${good.siteId}/`)).toBe(0);

    expect(await cleanupExpiredDemos(env, Date.now())).toEqual({ deletedUsers: 1 });
    expect(await n("SELECT COUNT(*) AS n FROM users WHERE id = ?", bad.userId)).toBe(0);
    expect(await keys(`sites/${bad.siteId}/`)).toBe(0);
    expect(await n("SELECT COUNT(*) AS n FROM deploys WHERE site_id = ?", bad.siteId)).toBe(0);
  });

  it("never deletes a real or unexpired user even if its id reaches the delete batch", async () => {
    const live = await publishedDemo("10.2.4.1", "demo-guard-1"); // unexpired demo
    const now = Date.now();
    await env.DB.prepare(
      "INSERT INTO users (id, email, password_hash, is_demo, created_at, expires_at) VALUES ('real-g', 'realg@x.com', 'h', 0, ?, NULL)",
    ).bind(now).run();
    await env.DB.prepare(
      "INSERT INTO sites (id, owner_id, slug, name, document, updated_at, created_at) VALUES ('site-g', 'real-g', 'real-guard', 'R', '{}', ?, ?)",
    ).bind(now, now).run();
    await env.DB.prepare("INSERT INTO deploys (id, site_id, created_at, file_count, bytes) VALUES ('dep-g', 'site-g', ?, 0, 0)").bind(now).run();
    await env.DB.prepare("INSERT INTO publish_log (user_id, at) VALUES ('real-g', ?)").bind(now).run();
    await env.SITES.put("sites/site-g/deploys/dep-g/index.html", "x");
    await env.DB.prepare(
      "INSERT INTO media (id, site_id, ext, width, height, widths, bytes, created_at) VALUES (?, 'site-g', 'webp', 480, 300, '[480]', 10, ?)",
    ).bind("c".repeat(24), now).run();

    const { stmts } = buildDeleteStatements(env.DB, ["real-g", live.userId], now);
    await env.DB.batch(stmts);

    for (const [sql, id] of [
      ["SELECT COUNT(*) AS n FROM users WHERE id = ?", "real-g"],
      ["SELECT COUNT(*) AS n FROM sites WHERE id = ?", "site-g"],
      ["SELECT COUNT(*) AS n FROM deploys WHERE site_id = ?", "site-g"],
      ["SELECT COUNT(*) AS n FROM publish_log WHERE user_id = ?", "real-g"],
      ["SELECT COUNT(*) AS n FROM media WHERE site_id = ?", "site-g"],
      ["SELECT COUNT(*) AS n FROM users WHERE id = ?", live.userId],
      ["SELECT COUNT(*) AS n FROM sites WHERE id = ?", live.siteId],
      ["SELECT COUNT(*) AS n FROM deploys WHERE site_id = ?", live.siteId],
    ] as const) expect(await n(sql, id)).toBe(1);
    expect(await keys("sites/site-g/")).toBe(1);
    expect(await keys(`sites/${live.siteId}/`)).toBeGreaterThan(0);
  });

  it("keeps everything of an expired real user, and deletes form submissions and old form_log rows", async () => {
    const demo = await publishedDemo("10.2.6.1", "demo-form-1");
    const now = Date.now();
    await env.DB.prepare(
      "INSERT INTO users (id, email, password_hash, is_demo, created_at, expires_at) VALUES ('realx', 'realx@x.com', 'h', 0, ?, ?)",
    ).bind(now, now - 1000).run();
    await env.DB.prepare(
      "INSERT INTO sites (id, owner_id, slug, name, document, updated_at, created_at) VALUES ('site-rx', 'realx', 'real-x', 'R', '{}', ?, ?)",
    ).bind(now, now).run();
    await env.DB.prepare(
      "INSERT INTO media (id, site_id, ext, width, height, widths, bytes, created_at) VALUES (?, 'site-rx', 'webp', 480, 300, '[480]', 10, ?)",
    ).bind("c".repeat(24), now).run();
    const sub = (id: string, site: string) =>
      env.DB.prepare(
        "INSERT INTO form_submissions (id, site_id, page, name, email, message, created_at) VALUES (?, ?, '/', 'n', 'a@b.co', 'm', ?)",
      ).bind(id, site, now).run();
    await sub("sub-d", demo.siteId);
    await sub("sub-r", "site-rx");
    await env.DB.prepare("INSERT INTO form_log (key, at) VALUES ('old', ?), ('fresh', ?)")
      .bind(now - 11 * 60_000, now - 60_000).run();
    await expire(demo.userId);

    expect(await cleanupExpiredDemos(env, Date.now())).toEqual({ deletedUsers: 1 });

    expect(await n("SELECT COUNT(*) AS n FROM form_submissions WHERE id = 'sub-d'")).toBe(0);
    expect(await n("SELECT COUNT(*) AS n FROM users WHERE id = 'realx'")).toBe(1);
    expect(await n("SELECT COUNT(*) AS n FROM sites WHERE id = 'site-rx'")).toBe(1);
    expect(await n("SELECT COUNT(*) AS n FROM media WHERE site_id = 'site-rx'")).toBe(1);
    expect(await n("SELECT COUNT(*) AS n FROM form_submissions WHERE id = 'sub-r'")).toBe(1);
    expect(await n("SELECT COUNT(*) AS n FROM form_log WHERE key = 'old'")).toBe(0);
    expect(await n("SELECT COUNT(*) AS n FROM form_log WHERE key = 'fresh'")).toBe(1);
  });

  it("logs the deferral of surplus sites with console.warn, not console.error", async () => {
    const now = Date.now();
    const stmts: D1PreparedStatement[] = [];
    for (let i = 0; i < 201; i++) {
      stmts.push(
        env.DB.prepare(
          "INSERT INTO users (id, email, password_hash, is_demo, created_at, expires_at) VALUES (?, NULL, NULL, 1, ?, ?)",
        ).bind(`defer-u${i}`, now - 5000, now - 1000),
        env.DB.prepare(
          "INSERT INTO sites (id, owner_id, slug, name, document, updated_at, created_at) VALUES (?, ?, ?, 'D', '{}', ?, ?)",
        ).bind(`defer-s${i}`, `defer-u${i}`, `defer-slug-${i}`, now, now),
      );
    }
    await env.DB.batch(stmts);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await cleanupExpiredDemos(env, Date.now());
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("deferred"));
    expect(err).not.toHaveBeenCalled();
    expect(result.deletedUsers).toBeGreaterThanOrEqual(200);
    vi.restoreAllMocks();
    await cleanupExpiredDemos(env, Date.now());
  });
});
