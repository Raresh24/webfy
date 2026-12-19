import { env } from "cloudflare:workers";
import { describe, expect, it, vi } from "vitest";
import worker from "../src/index";

const call = (path: string, init?: RequestInit) =>
  worker.fetch(new Request(`http://localhost${path}`, init), env, {} as ExecutionContext);

const post = (token: string | null, body: unknown) =>
  call("/admin/invites", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });

describe("POST /admin/invites", () => {
  it("rejects a missing token", async () => {
    const res = await post(null, { count: 1 });
    expect(res.status).toBe(401);
  });

  it("rejects a wrong token", async () => {
    const res = await post("nope", { count: 1 });
    expect(res.status).toBe(401);
  });

  it("creates the requested number of codes", async () => {
    const res = await post("test-admin", { count: 3 });
    expect(res.status).toBe(201);
    const { codes } = (await res.json()) as { codes: string[] };
    expect(codes).toHaveLength(3);
    for (const c of codes) expect(c).toMatch(/^[A-HJ-NP-Z2-9]{10}$/);
    const row = await env.DB.prepare("SELECT code FROM invites WHERE code = ?").bind(codes[0]).first();
    expect(row).not.toBeNull();
  });

  it("defaults to one code and validates the count", async () => {
    const one = await post("test-admin", {});
    expect(one.status).toBe(201);
    expect(((await one.json()) as { codes: string[] }).codes).toHaveLength(1);
    expect((await post("test-admin", { count: 0 })).status).toBe(400);
    expect((await post("test-admin", { count: 21 })).status).toBe(400);
  });
});

const adminPost = (path: string, token: string | null, body: unknown) =>
  call(path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });

let n = 0;
async function user(demo: boolean): Promise<string> {
  let res: Response;
  if (demo) {
    vi.spyOn(globalThis, "fetch").mockImplementation(
      async () => new Response(JSON.stringify({ success: true }), { status: 200 }),
    );
    try {
      res = await call("/auth/demo", {
        method: "POST",
        headers: { "content-type": "application/json", "CF-Connecting-IP": `10.9.0.${++n}` },
        body: JSON.stringify({ turnstileToken: "tok" }),
      });
    } finally {
      vi.restoreAllMocks();
    }
  } else {
    const inv = await adminPost("/admin/invites", "test-admin", {});
    const code = ((await inv.json()) as { codes: string[] }).codes[0]!;
    res = await call("/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: `rep${++n}@x.com`, password: "password1", inviteCode: code }),
    });
  }
  const sid = /__Host-webfy_session=([^;]+)/.exec(res.headers.get("set-cookie")!)![1]!;
  return `__Host-webfy_session=${sid}`;
}

async function site(cookie: string, slug: string, publish: boolean): Promise<string> {
  const headers = { cookie, "content-type": "application/json" };
  const res = await call("/sites", { method: "POST", headers, body: JSON.stringify({ name: "Rep", slug }) });
  const id = ((await res.json()) as { site: { id: string } }).site.id;
  if (publish) expect((await call(`/sites/${id}/publish`, { method: "POST", headers })).status).toBe(201);
  return id;
}

const activeDeploy = async (id: string) =>
  (await env.DB.prepare("SELECT active_deploy_id AS a FROM sites WHERE id = ?").bind(id).first<{ a: string | null }>())!.a;

type Republish = { republished: number; failed: { id: string; error: string }[]; skipped: string[]; next: string | null };

describe("POST /admin/republish", () => {
  it("requires the admin token", async () => {
    expect((await adminPost("/admin/republish", null, {})).status).toBe(401);
    expect((await adminPost("/admin/republish", "nope", {})).status).toBe(401);
  });

  it("validates limit", async () => {
    expect((await adminPost("/admin/republish", "test-admin", { limit: 11 })).status).toBe(400);
    expect((await adminPost("/admin/republish", "test-admin", { limit: 0 })).status).toBe(400);
  });

  it("republishes published real sites page by page and skips demo and unpublished ones", async () => {
    await env.DB.exec("DELETE FROM sites");
    const real = await user(false);
    const demo = await user(true);
    const a = [await site(real, "rep-a", true), await site(real, "rep-b", true), await site(real, "rep-c", true)].sort();
    const demoId = await site(demo, "rep-demo", true);
    const draftId = await site(real, "rep-draft", false);
    const before = new Map<string, string | null>();
    for (const id of [...a, demoId, draftId]) before.set(id, await activeDeploy(id));

    const r1 = (await (await adminPost("/admin/republish", "test-admin", { limit: 2 })).json()) as Republish;
    expect(r1).toEqual({ republished: 2, failed: [], skipped: [], next: a[1] });
    const r2 = (await (await adminPost("/admin/republish", "test-admin", { cursor: r1.next, limit: 2 })).json()) as Republish;
    expect(r2).toEqual({ republished: 1, failed: [], skipped: [], next: null });

    for (const id of a) {
      const now = await activeDeploy(id);
      expect(now).not.toBe(before.get(id));
      expect(await env.SITES.head(`sites/${id}/deploys/${now}/index.html`)).not.toBeNull();
    }
    expect(await activeDeploy(demoId)).toBe(before.get(demoId));
    expect(await activeDeploy(draftId)).toBeNull();
  });

  it("reports an invalid site and keeps going", async () => {
    await env.DB.exec("DELETE FROM sites");
    const real = await user(false);
    const bad = await site(real, "rep-bad", true);
    const good = await site(real, "rep-good", true);
    await env.DB.prepare("UPDATE deploys SET document = '{}' WHERE id = (SELECT active_deploy_id FROM sites WHERE id = ?)").bind(bad).run();
    const goodBefore = await activeDeploy(good);
    const badBefore = await activeDeploy(bad);
    const r = (await (await adminPost("/admin/republish", "test-admin", {})).json()) as Republish;
    expect(r.republished).toBe(1);
    expect(r.failed).toEqual([{ id: bad, error: "invalid_site" }]);
    expect(r.next).toBeNull();
    expect(await activeDeploy(good)).not.toBe(goodBefore);
    expect(await activeDeploy(bad)).toBe(badBefore);
  });

  it("stores the rendered document on the deploy row when publishing", async () => {
    await env.DB.exec("DELETE FROM sites");
    const real = await user(false);
    const id = await site(real, "rep-store", true);
    const row = await env.DB.prepare(
      "SELECT d.document AS d, s.document AS s FROM sites s JOIN deploys d ON d.id = s.active_deploy_id WHERE s.id = ?",
    )
      .bind(id)
      .first<{ d: string; s: string }>();
    expect(row!.d).toBe(row!.s);
  });

  it("republishes the published snapshot, not the later draft", async () => {
    await env.DB.exec("DELETE FROM sites");
    const real = await user(false);
    const id = await site(real, "rep-snap", true);
    const snap = (await env.DB.prepare("SELECT document AS s FROM sites WHERE id = ?").bind(id).first<{ s: string }>())!.s;
    const oldDeploy = (await activeDeploy(id))!;
    const draft = snap.replace(/"title"\s*:\s*"[^"]*"/, '"title":"DRAFTONLYTEXT"');
    // Fall back to appending visible text if the document has no title field.
    const edited = draft === snap ? snap.replace(/"text":"([^"]*)"/, '"text":"DRAFTONLYTEXT"') : draft;
    expect(edited).not.toBe(snap);
    await env.DB.prepare("UPDATE sites SET document = ? WHERE id = ?").bind(edited, id).run();

    const r = (await (await adminPost("/admin/republish", "test-admin", {})).json()) as Republish;
    expect(r.republished).toBe(1);
    const now = (await activeDeploy(id))!;
    expect(now).not.toBe(oldDeploy);
    const html = await (await env.SITES.get(`sites/${id}/deploys/${now}/index.html`))!.text();
    expect(html).not.toContain("DRAFTONLYTEXT");
    const row = await env.DB.prepare("SELECT document AS d FROM deploys WHERE id = ?").bind(now).first<{ d: string }>();
    expect(row!.d).toBe(snap);
    // The draft itself is untouched.
    const draftNow = await env.DB.prepare("SELECT document AS d FROM sites WHERE id = ?").bind(id).first<{ d: string }>();
    expect(draftNow!.d).toBe(edited);
  });

  it("skips sites whose active deploy has no snapshot", async () => {
    await env.DB.exec("DELETE FROM sites");
    const real = await user(false);
    const id = await site(real, "rep-legacy", true);
    const before = await activeDeploy(id);
    await env.DB.prepare("UPDATE deploys SET document = NULL WHERE id = ?").bind(before).run();
    const r = (await (await adminPost("/admin/republish", "test-admin", {})).json()) as Republish;
    expect(r).toEqual({ republished: 0, failed: [], skipped: [id], next: null });
    expect(await activeDeploy(id)).toBe(before);
  });

  it("republish skips upload sites", async () => {
    await env.DB.exec("DELETE FROM sites");
    const real = await user(false);
    const res = await call("/sites", {
      method: "POST",
      headers: { cookie: real, "content-type": "application/json" },
      body: JSON.stringify({ name: "Up", slug: "rep-upload", kind: "upload" }),
    });
    const id = ((await res.json()) as { site: { id: string } }).site.id;
    await env.DB.batch([
      env.DB.prepare("INSERT INTO deploys (id, site_id, created_at, file_count, bytes, document) VALUES ('updep', ?, 1, 1, 1, NULL)").bind(id),
      env.DB.prepare("UPDATE sites SET active_deploy_id = 'updep' WHERE id = ?").bind(id),
    ]);
    const r = (await (await adminPost("/admin/republish", "test-admin", {})).json()) as Republish;
    expect(r).toEqual({ republished: 0, failed: [], skipped: [id], next: null });
    expect(await activeDeploy(id)).toBe("updep");
  });

  it("republishes the older snapshot after a restore", async () => {
    await env.DB.exec("DELETE FROM sites");
    const real = await user(false);
    const id = await site(real, "rep-restore", true);
    const first = (await activeDeploy(id))!;
    const firstDoc = (await env.DB.prepare("SELECT document AS d FROM deploys WHERE id = ?").bind(first).first<{ d: string }>())!.d;
    const changed = firstDoc.replace(/"text":"([^"]*)"/, '"text":"SECONDVERSION"');
    expect(changed).not.toBe(firstDoc);
    await env.DB.prepare("UPDATE sites SET document = ? WHERE id = ?").bind(changed, id).run();
    const headers = { cookie: real, "content-type": "application/json" };
    expect((await call(`/sites/${id}/publish`, { method: "POST", headers })).status).toBe(201);
    // Activate the older deploy directly (what restore does).
    await env.DB.prepare("UPDATE sites SET active_deploy_id = ? WHERE id = ?").bind(first, id).run();
    await adminPost("/admin/republish", "test-admin", {});
    const now = (await activeDeploy(id))!;
    const row = await env.DB.prepare("SELECT document AS d FROM deploys WHERE id = ?").bind(now).first<{ d: string }>();
    expect(row!.d).toBe(firstDoc);
  });

  it("skips a site published by its owner during the run and leaves that deploy active", async () => {
    await env.DB.exec("DELETE FROM sites");
    const real = await user(false);
    const id = await site(real, "rep-race", true);
    const original = (await activeDeploy(id))!;
    const userDeploy = crypto.randomUUID();
    await env.DB.prepare(
      "INSERT INTO deploys (id, site_id, created_at, file_count, bytes, document) VALUES (?, ?, ?, 1, 1, '{}')",
    )
      .bind(userDeploy, id, Date.now() + 1000)
      .run();
    const realPut = env.SITES.put.bind(env.SITES);
    let switched = false;
    vi.spyOn(env.SITES, "put").mockImplementation(((...args: Parameters<R2Bucket["put"]>) => {
      const p = realPut(...args);
      if (!switched) {
        switched = true;
        return p.then(async (o) => {
          await env.DB.prepare("UPDATE sites SET active_deploy_id = ? WHERE id = ?").bind(userDeploy, id).run();
          return o;
        });
      }
      return p;
    }) as R2Bucket["put"]);
    let r: Republish;
    try {
      r = (await (await adminPost("/admin/republish", "test-admin", {})).json()) as Republish;
    } finally {
      vi.restoreAllMocks();
    }
    expect(r).toEqual({ republished: 0, failed: [], skipped: [id], next: null });
    expect(await activeDeploy(id)).toBe(userDeploy);
    const rows = await env.DB.prepare("SELECT id FROM deploys WHERE site_id = ?").bind(id).all<{ id: string }>();
    expect(rows.results.map((x) => x.id).sort()).toEqual([original, userDeploy].sort());
    const orphans = await env.SITES.list({ prefix: `sites/${id}/deploys/` });
    const ids = new Set(orphans.objects.map((o) => o.key.split("/")[3]));
    expect(ids.has(original)).toBe(true);
    expect([...ids].filter((d) => d !== original)).toEqual([]);
  });

  it("skips a site deleted during the run and keeps going", async () => {
    await env.DB.exec("DELETE FROM sites");
    const real = await user(false);
    const gone = await site(real, "rep-gone", true);
    const other = await site(real, "rep-other", true);
    const otherBefore = await activeDeploy(other);
    const realPut = env.SITES.put.bind(env.SITES);
    let deleted = false;
    vi.spyOn(env.SITES, "put").mockImplementation(((...args: Parameters<R2Bucket["put"]>) => {
      const p = realPut(...args);
      if (!deleted && String(args[0]).startsWith(`sites/${gone}/`)) {
        deleted = true;
        return p.then(async (o) => {
          await env.DB.prepare("DELETE FROM sites WHERE id = ?").bind(gone).run();
          return o;
        });
      }
      return p;
    }) as R2Bucket["put"]);
    let r: Republish;
    try {
      r = (await (await adminPost("/admin/republish", "test-admin", {})).json()) as Republish;
    } finally {
      vi.restoreAllMocks();
    }
    expect(deleted).toBe(true);
    expect(r.failed).toEqual([]);
    expect(r.skipped).toEqual([gone]);
    expect(r.republished).toBe(1);
    expect(await activeDeploy(other)).not.toBe(otherBefore);
  });
});
