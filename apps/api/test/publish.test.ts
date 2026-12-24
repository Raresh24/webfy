import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";

const call = (path: string, init?: RequestInit) =>
  worker.fetch(new Request(`http://localhost${path}`, init), env, {} as ExecutionContext);

let counter = 0;
async function realUser(): Promise<{ cookie: string; id: string }> {
  const inv = await call("/admin/invites", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer test-admin" },
    body: "{}",
  });
  const code = ((await inv.json()) as { codes: string[] }).codes[0]!;
  const res = await call("/auth/register", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: `pub${++counter}@x.com`, password: "password1", inviteCode: code }),
  });
  const sid = /__Host-webfy_session=([^;]+)/.exec(res.headers.get("set-cookie")!)![1]!;
  const { user } = (await res.json()) as { user: { id: string } };
  return { cookie: `__Host-webfy_session=${sid}`, id: user.id };
}

async function demoUser(): Promise<{ cookie: string; id: string }> {
  vi.spyOn(globalThis, "fetch").mockImplementation(
    async () => new Response(JSON.stringify({ success: true }), { status: 200 }),
  );
  const res = await call("/auth/demo", {
    method: "POST",
    headers: { "content-type": "application/json", "CF-Connecting-IP": `10.8.0.${++counter}` },
    body: JSON.stringify({ turnstileToken: "tok" }),
  });
  vi.restoreAllMocks();
  const sid = /__Host-webfy_session=([^;]+)/.exec(res.headers.get("set-cookie")!)![1]!;
  const { user } = (await res.json()) as { user: { id: string } };
  return { cookie: `__Host-webfy_session=${sid}`, id: user.id };
}

const api = (cookie: string, method: string, path: string, body?: unknown) =>
  call(path, {
    method,
    headers: { cookie, "content-type": "application/json" },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });


type Deploy = { id: string; createdAt: number; fileCount: number; bytes: number; active: boolean };

async function newSite(u: { cookie: string }, slug: string): Promise<string> {
  const res = await api(u.cookie, "POST", "/sites", { name: "Pub", slug });
  expect(res.status).toBe(201);
  return ((await res.json()) as { site: { id: string } }).site.id;
}
const publish = (u: { cookie: string }, id: string) =>
  call(`/sites/${id}/publish`, { method: "POST", headers: { cookie: u.cookie } });
const keysOf = async (prefix: string) => {
  const out: string[] = [];
  let cursor: string | undefined;
  do {
    const l = await env.SITES.list({ prefix, cursor });
    out.push(...l.objects.map((o) => o.key));
    cursor = l.truncated ? l.cursor : undefined;
  } while (cursor);
  return out;
};
type PubRes = { deploy: Deploy; url: string };

describe("publish", () => {
  it("publish on an upload site is 409 upload_site", async () => {
    const u = await realUser();
    const res = await api(u.cookie, "POST", "/sites", { name: "Up", slug: "pub-upload", kind: "upload" });
    const id = ((await res.json()) as { site: { id: string } }).site.id;
    const r = await publish(u, id);
    expect(r.status).toBe(409);
    expect(await r.json()).toEqual({ error: "upload_site" });
  });

  it("publishes the starter site to R2", async () => {
    const u = await realUser();
    const id = await newSite(u, "pub-one");
    const res = await publish(u, id);
    expect(res.status).toBe(201);
    const { deploy, url } = (await res.json()) as PubRes;
    expect(url).toBe("http://pub-one.webfy.localhost:8788");
    expect(deploy.active).toBe(true);
    const keys = await keysOf(`sites/${id}/deploys/${deploy.id}/`);
    expect(keys.length).toBe(deploy.fileCount);
    expect(keys).toContain(`sites/${id}/deploys/${deploy.id}/index.html`);
    expect(keys).toContain(`sites/${id}/deploys/${deploy.id}/about/index.html`);
    const obj = await env.SITES.get(`sites/${id}/deploys/${deploy.id}/index.html`);
    expect(obj!.httpMetadata?.contentType).toMatch(/text\/html/);
    const row = await env.DB.prepare("SELECT active_deploy_id FROM sites WHERE id = ?").bind(id).first<{ active_deploy_id: string }>();
    expect(row!.active_deploy_id).toBe(deploy.id);
    const list = await (await api(u.cookie, "GET", "/sites")).json() as { sites: { url: string; publishedAt: number | null }[] };
    expect(list.sites[0]!.url).toBe(url);
    expect(list.sites[0]!.publishedAt).toBe(deploy.createdAt);
  });

  it("publishes a canonical url, robots.txt and sitemap.xml built from SITES_URL_TEMPLATE", async () => {
    const u = await realUser();
    const id = await newSite(u, "pub-seo");
    const { deploy } = (await (await publish(u, id)).json()) as PubRes;
    const prefix = `sites/${id}/deploys/${deploy.id}/`;
    const html = await (await env.SITES.get(prefix + "index.html"))!.text();
    expect(html).toContain('<link rel="canonical" href="http://pub-seo.webfy.localhost:8788/">');
    expect(await (await env.SITES.get(prefix + "robots.txt"))!.text()).toContain(
      "Sitemap: http://pub-seo.webfy.localhost:8788/sitemap.xml",
    );
    expect(await (await env.SITES.get(prefix + "sitemap.xml"))!.text()).toContain(
      "<loc>http://pub-seo.webfy.localhost:8788/about/</loc>",
    );
  });

  it("publishes the theme's font files and counts them in bytes", async () => {
    const u = await realUser();
    const id = await newSite(u, "pub-fonts");
    const { deploy } = (await (await publish(u, id)).json()) as PubRes;
    const prefix = `sites/${id}/deploys/${deploy.id}/`;
    const keys = await keysOf(prefix);
    const fonts = keys.filter((k) => k.startsWith(`${prefix}assets/fonts/`));
    expect(fonts.length).toBeGreaterThan(0);
    let total = 0;
    for (const k of keys) {
      const obj = (await env.SITES.get(k))!;
      total += obj.size;
      if (fonts.includes(k)) {
        expect(obj.httpMetadata?.contentType).toBe("font/woff2");
        expect(obj.size).toBeGreaterThan(10_000);
        // A woff2 file starts with the "wOF2" signature: the bytes were stored as-is.
        const data = await obj.arrayBuffer();
        expect(new TextDecoder().decode(data.slice(0, 4))).toBe("wOF2");
        // …and they are those of the file: its name holds the start of their SHA-256.
        const sha = [...new Uint8Array(await crypto.subtle.digest("SHA-256", data))].map((b) => b.toString(16).padStart(2, "0")).join("");
        expect(k).toContain(`.${sha.slice(0, 8)}.woff2`);
      }
    }
    expect(deploy.bytes).toBe(total);
  });

  it("unpublished sites have publishedAt null", async () => {
    const u = await realUser();
    await newSite(u, "pub-null");
    const list = await (await api(u.cookie, "GET", "/sites")).json() as { sites: { publishedAt: number | null }[] };
    expect(list.sites[0]!.publishedAt).toBeNull();
  });

  it("second publish deactivates the first; list is newest first; activate rolls back", async () => {
    const u = await realUser();
    const id = await newSite(u, "pub-two");
    const first = ((await (await publish(u, id)).json()) as PubRes).deploy;
    const second = ((await (await publish(u, id)).json()) as PubRes).deploy;
    const list = (await (await api(u.cookie, "GET", `/sites/${id}/deploys`)).json()) as { deploys: Deploy[] };
    expect(list.deploys.map((d) => d.id)).toEqual([second.id, first.id]);
    expect(list.deploys.map((d) => d.active)).toEqual([true, false]);
    const act = await call(`/sites/${id}/deploys/${first.id}/activate`, { method: "POST", headers: { cookie: u.cookie } });
    expect(act.status).toBe(200);
    expect(((await act.json()) as { deploy: Deploy }).deploy).toMatchObject({ id: first.id, active: true });
    const row = await env.DB.prepare("SELECT active_deploy_id FROM sites WHERE id = ?").bind(id).first<{ active_deploy_id: string }>();
    expect(row!.active_deploy_id).toBe(first.id);
  });

  it("activate with an unknown or foreign deploy is 404 and changes nothing", async () => {
    const u = await realUser();
    const a = await newSite(u, "pub-act-a");
    const b = await newSite(u, "pub-act-b");
    const da = ((await (await publish(u, a)).json()) as PubRes).deploy;
    const db = ((await (await publish(u, b)).json()) as PubRes).deploy;
    for (const depId of [crypto.randomUUID(), db.id]) {
      const res = await call(`/sites/${a}/deploys/${depId}/activate`, { method: "POST", headers: { cookie: u.cookie } });
      expect(res.status).toBe(404);
    }
    const row = await env.DB.prepare("SELECT active_deploy_id FROM sites WHERE id = ?").bind(a).first<{ active_deploy_id: string }>();
    expect(row!.active_deploy_id).toBe(da.id);
  });

  it("requires a session for publish, deploys and activate", async () => {
    for (const [method, path] of [
      ["POST", "/sites/x/publish"],
      ["GET", "/sites/x/deploys"],
      ["POST", "/sites/x/deploys/d/activate"],
    ] as const) {
      const res = await call(path, { method });
      expect(res.status).toBe(401);
    }
  });

  it("refuses an invalid document with 422 and the errors", async () => {
    const u = await realUser();
    const id = await newSite(u, "pub-bad");
    const row = await env.DB.prepare("SELECT document FROM sites WHERE id = ?").bind(id).first<{ document: string }>();
    const doc = JSON.parse(row!.document);
    doc.pages[1].slug = ""; // duplicate home slug
    doc.pages[0].sections[1].type = "bogus"; // unknown section
    await env.DB.prepare("UPDATE sites SET document = ? WHERE id = ?").bind(JSON.stringify(doc), id).run();
    const res = await publish(u, id);
    expect(res.status).toBe(422);
    const body = (await res.json()) as { error: string; errors: { path: string; message: string }[] };
    expect(body.error).toBe("invalid_site");
    expect(body.errors.length).toBeGreaterThanOrEqual(2);
    expect(body.errors.some((e) => /slug/i.test(e.message) || /slug/.test(e.path))).toBe(true);
    expect(body.errors.some((e) => e.path === "pages.0.sections.1.type")).toBe(true);
    expect(await keysOf(`sites/${id}/`)).toEqual([]);
  });

  it("keeps 10 deploys and removes pruned R2 objects", async () => {
    const u = await realUser();
    const id = await newSite(u, "pub-many");
    const ids: string[] = [];
    for (let i = 0; i < 12; i++) ids.push(((await (await publish(u, id)).json()) as PubRes).deploy.id);
    const list = (await (await api(u.cookie, "GET", `/sites/${id}/deploys`)).json()) as { deploys: Deploy[] };
    expect(list.deploys.map((d) => d.id)).toEqual(ids.slice(2).reverse());
    for (const old of ids.slice(0, 2)) expect(await keysOf(`sites/${id}/deploys/${old}/`)).toEqual([]);
    for (const kept of ids.slice(2)) expect((await keysOf(`sites/${id}/deploys/${kept}/`)).length).toBeGreaterThan(0);
  });

  it("keeps an old active deploy when pruning", async () => {
    const u = await realUser();
    const id = await newSite(u, "pub-keepact");
    const first = ((await (await publish(u, id)).json()) as PubRes).deploy;
    for (let i = 0; i < 10; i++) await publish(u, id);
    await call(`/sites/${id}/deploys/${first.id}/activate`, { method: "POST", headers: { cookie: u.cookie } });
    await publish(u, id); // 12th publish: new one becomes active, first is no longer active and pruned
    const list = (await (await api(u.cookie, "GET", `/sites/${id}/deploys`)).json()) as { deploys: Deploy[] };
    expect(list.deploys.length).toBe(10);
    expect(list.deploys.filter((d) => d.active).length).toBe(1);
  });

  it("does not prune a deploy that Restore made active just before the prune ran", async () => {
    const u = await realUser();
    const id = await newSite(u, "pub-race");
    const first = ((await (await publish(u, id)).json()) as PubRes).deploy;
    for (let i = 0; i < 9; i++) await publish(u, id); // 10 deploys, first is the oldest
    const realPrepare = env.DB.prepare.bind(env.DB);
    const spy = vi.spyOn(env.DB, "prepare").mockImplementation((sql: string) => {
      const stmt = realPrepare(sql);
      if (!sql.startsWith("SELECT id FROM deploys WHERE site_id = ?")) return stmt;
      // Simulate a concurrent Restore landing right before prune looks at the list.
      return {
        bind: (...args: unknown[]) => ({
          all: async () => {
            await realPrepare("UPDATE sites SET active_deploy_id = ? WHERE id = ?").bind(first.id, id).run();
            return stmt.bind(...args).all();
          },
        }),
      } as unknown as D1PreparedStatement;
    });
    await publish(u, id); // 11th: prune would normally drop `first`
    spy.mockRestore();
    const list = (await (await api(u.cookie, "GET", `/sites/${id}/deploys`)).json()) as { deploys: Deploy[] };
    expect(list.deploys.some((d) => d.id === first.id && d.active)).toBe(true);
    expect((await keysOf(`sites/${id}/deploys/${first.id}/`)).length).toBeGreaterThan(0);
  });

  it("looks the session up once per request", async () => {
    const u = await realUser();
    const id = await newSite(u, "pub-once");
    const realPrepare = env.DB.prepare.bind(env.DB);
    let lookups = 0;
    const spy = vi.spyOn(env.DB, "prepare").mockImplementation((sql: string) => {
      if (sql.includes("FROM sessions s JOIN users u")) lookups++;
      return realPrepare(sql);
    });
    await api(u.cookie, "GET", `/sites/${id}/deploys`);
    await publish(u, id);
    spy.mockRestore();
    expect(lookups).toBe(2);
  });

  it("limits demo users to 10 publishes per hour", async () => {
    const d = await demoUser();
    const res = await api(d.cookie, "POST", "/sites", { name: "Demo" });
    const id = ((await res.json()) as { site: { id: string } }).site.id;
    for (let i = 0; i < 10; i++) expect((await publish(d, id)).status).toBe(201);
    const over = await publish(d, id);
    expect(over.status).toBe(429);
    expect(await over.json()).toEqual({ error: "too_many_publishes" });
  });

  it("a missing font file fails the publish and leaves the previous deploy active", async () => {
    const u = await realUser();
    const id = await newSite(u, "pub-nofont");
    const first = ((await (await publish(u, id)).json()) as PubRes).deploy;
    // A style no other test publishes: loaded fonts are kept in memory.
    await env.DB.prepare("UPDATE sites SET document = json_set(document, '$.theme.pack', 'rpg-quest-ui') WHERE id = ?").bind(id).run();
    const spy = vi.spyOn(env.FONTS, "fetch").mockResolvedValue(new Response("not found", { status: 404 }));
    const res = await publish(u, id);
    spy.mockRestore();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "publish_failed" });
    const { deploys } = (await (await api(u.cookie, "GET", `/sites/${id}/deploys`)).json()) as { deploys: { id: string; active: boolean }[] };
    expect(deploys.map((d) => [d.id, d.active])).toEqual([[first.id, true]]);
  });

  it("failed upload leaves previous deploy active and cleans up", async () => {
    const u = await realUser();
    const id = await newSite(u, "pub-fail");
    const first = ((await (await publish(u, id)).json()) as PubRes).deploy;
    const spy = vi.spyOn(env.SITES, "put").mockRejectedValue(new Error("boom"));
    const res = await publish(u, id);
    spy.mockRestore();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "publish_failed" });
    const row = await env.DB.prepare("SELECT active_deploy_id FROM sites WHERE id = ?").bind(id).first<{ active_deploy_id: string }>();
    expect(row!.active_deploy_id).toBe(first.id);
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM deploys WHERE site_id = ?").bind(id).first<{ n: number }>();
    expect(n!.n).toBe(1);
  });

  it("deleting a site removes its R2 objects and deploy rows", async () => {
    const u = await realUser();
    const id = await newSite(u, "pub-del");
    await publish(u, id);
    await publish(u, id);
    expect((await keysOf(`sites/${id}/`)).length).toBeGreaterThan(0);
    expect((await api(u.cookie, "DELETE", `/sites/${id}`)).status).toBe(204);
    expect(await keysOf(`sites/${id}/`)).toEqual([]);
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM deploys WHERE site_id = ?").bind(id).first<{ n: number }>();
    expect(n!.n).toBe(0);
  });

  it("other users get 404 and R2 is untouched", async () => {
    const owner = await realUser();
    const other = await realUser();
    const id = await newSite(owner, "pub-priv");
    const dep = ((await (await publish(owner, id)).json()) as PubRes).deploy;
    expect((await publish(other, id)).status).toBe(404);
    expect((await api(other.cookie, "GET", `/sites/${id}/deploys`)).status).toBe(404);
    expect((await call(`/sites/${id}/deploys/${dep.id}/activate`, { method: "POST", headers: { cookie: other.cookie } })).status).toBe(404);
    expect((await api(other.cookie, "DELETE", `/sites/${id}`)).status).toBe(404);
    expect((await keysOf(`sites/${id}/deploys/${dep.id}/`)).length).toBeGreaterThan(0);
  });
});
