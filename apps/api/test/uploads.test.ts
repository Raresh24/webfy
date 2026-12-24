import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UPLOAD_MAX_BYTES, UPLOAD_MAX_FILES, UPLOAD_PENDING_TTL_MS } from "@webfy/schema";
import worker from "../src/index";
import { cleanupStaleUploads } from "../src/cron/cleanup";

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
    body: JSON.stringify({ email: `up${++counter}@x.com`, password: "password1", inviteCode: code }),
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
    headers: { "content-type": "application/json", "CF-Connecting-IP": `10.9.0.${++counter}` },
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
    body: body === undefined ? undefined : JSON.stringify(body),
  });

type U = { cookie: string; id: string };
type Deploy = { id: string; createdAt: number; fileCount: number; bytes: number; active: boolean };

async function newSite(u: U, kind: "upload" | "builder" = "upload"): Promise<string> {
  const res = await api(u.cookie, "POST", "/sites", { name: "Up", slug: `upload-${++counter}`, kind });
  expect(res.status).toBe(201);
  return ((await res.json()) as { site: { id: string } }).site.id;
}

async function start(u: U, siteId: string): Promise<string> {
  const res = await api(u.cookie, "POST", `/sites/${siteId}/uploads`, {});
  expect(res.status).toBe(201);
  return ((await res.json()) as { upload: { id: string } }).upload.id;
}

const enc = new TextEncoder();
const putFile = (u: U, siteId: string, uploadId: string, path: string, body: Uint8Array | string, headers: Record<string, string> = {}) => {
  const bytes = typeof body === "string" ? enc.encode(body) : body;
  return call(`/sites/${siteId}/uploads/${uploadId}/file?path=${encodeURIComponent(path)}`, {
    method: "PUT",
    headers: {
      cookie: u.cookie,
      "content-type": "application/octet-stream",
      "content-length": String(bytes.byteLength),
      ...headers,
    },
    body: bytes,
  });
};
const finish = (u: U, siteId: string, uploadId: string, body: unknown = {}) =>
  api(u.cookie, "POST", `/sites/${siteId}/uploads/${uploadId}/finish`, body);

const keysOf = async (prefix: string) => (await env.SITES.list({ prefix })).objects.map((o) => o.key);
const uploadRow = (id: string) =>
  env.DB.prepare("SELECT file_count, bytes FROM uploads WHERE id = ?").bind(id).first<{ file_count: number; bytes: number }>();

afterEach(() => vi.restoreAllMocks());

describe("uploads", () => {
  it("full upload serves as a deploy", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const up = await start(u, site);
    expect((await putFile(u, site, up, "index.html", "<h1>hi</h1>")).status).toBe(204);
    expect((await putFile(u, site, up, "Images/Logo Final.PNG", new Uint8Array([1, 2, 3]))).status).toBe(204);
    const res = await finish(u, site, up, { spa: true });
    expect(res.status).toBe(201);
    const body = (await res.json()) as { deploy: Deploy; url: string };
    expect(body.deploy).toMatchObject({ id: up, fileCount: 2, bytes: 14, active: true });
    expect(body.url).toMatch(/^http:\/\/upload-\d+\.webfy\.localhost:8788$/);
    const row = await env.DB.prepare("SELECT spa, document, created_at FROM deploys WHERE id = ?")
      .bind(up)
      .first<{ spa: number; document: string | null; created_at: number }>();
    expect(row).toMatchObject({ spa: 1, document: null, created_at: body.deploy.createdAt });
    const s = await env.DB.prepare("SELECT active_deploy_id FROM sites WHERE id = ?").bind(site).first<{ active_deploy_id: string }>();
    expect(s!.active_deploy_id).toBe(up);
    const obj = await env.SITES.head(`sites/${site}/deploys/${up}/Images/Logo Final.PNG`);
    expect(obj!.httpMetadata!.contentType).toBe("image/png");
    const html = await env.SITES.get(`sites/${site}/deploys/${up}/index.html`);
    expect(html!.httpMetadata!.contentType).toBe("text/html; charset=utf-8");
    expect(await html!.text()).toBe("<h1>hi</h1>");
    expect(await uploadRow(up)).toBeNull();
    // Finishing twice is 404: the pending upload is gone.
    expect((await finish(u, site, up)).status).toBe(404);
  });

  it("stores audio under its own type, with accents and an apostrophe in the name", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const up = await start(u, site);
    for (const [path, type] of [
      ["music/Ploaie în mai.m4a", "audio/mp4"],
      ["music/It's My Life.mp3", "audio/mpeg"],
    ] as const) {
      expect((await putFile(u, site, up, path, "abc")).status).toBe(204);
      const obj = await env.SITES.head(`sites/${site}/deploys/${up}/${path}`);
      expect(obj!.httpMetadata!.contentType).toBe(type);
    }
    expect((await putFile(u, site, up, "music/Ploaie în mai.m4a".normalize("NFD"), "abc")).status).toBe(400);
  });

  it("an empty file is allowed", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const up = await start(u, site);
    expect((await putFile(u, site, up, "index.html", "")).status).toBe(204);
    expect(await uploadRow(up)).toEqual({ file_count: 1, bytes: 0 });
    expect((await finish(u, site, up)).status).toBe(201);
  });

  it("finish without index.html is 422 missing_index", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const up = await start(u, site);
    expect((await putFile(u, site, up, "sub/index.html", "x")).status).toBe(204);
    const res = await finish(u, site, up);
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ error: "missing_index" });
    const s = await env.DB.prepare("SELECT active_deploy_id FROM sites WHERE id = ?").bind(site).first<{ active_deploy_id: string | null }>();
    expect(s!.active_deploy_id).toBeNull();
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM deploys WHERE site_id = ?").bind(site).first<{ n: number }>();
    expect(n!.n).toBe(0);
  });

  it("a bad path is 400 invalid_path", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const up = await start(u, site);
    const res = await putFile(u, site, up, "../x.html", "x");
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "invalid_path", reason: "bad_segment" });
    const exe = await putFile(u, site, up, "setup.exe", "x");
    expect(exe.status).toBe(400);
    expect(await exe.json()).toEqual({ error: "invalid_path", reason: "bad_type" });
    const none = await call(`/sites/${site}/uploads/${up}/file`, {
      method: "PUT",
      headers: { cookie: u.cookie, "content-type": "application/octet-stream", "content-length": "1" },
      body: "x",
    });
    expect(none.status).toBe(400);
    expect(await uploadRow(up)).toEqual({ file_count: 0, bytes: 0 });
  });

  it("file over 25 MiB is 413 file_too_large", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const up = await start(u, site);
    const spy = vi.spyOn(env.SITES, "put");
    const res = await putFile(u, site, up, "big.png", new Uint8Array(25 * 1024 * 1024 + 1));
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ error: "file_too_large" });
    expect(spy).not.toHaveBeenCalled();
    expect(await uploadRow(up)).toEqual({ file_count: 0, bytes: 0 });
  });

  it("quota: the 2001st file is 413 too_many_files", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const up = await start(u, site);
    await env.DB.prepare("UPDATE uploads SET file_count = ? WHERE id = ?").bind(UPLOAD_MAX_FILES, up).run();
    const res = await putFile(u, site, up, "a.html", "x");
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ error: "too_many_files" });
    expect(await keysOf(`sites/${site}/deploys/${up}/`)).toEqual([]);
  });

  it("quota: total bytes over 50 MiB is 413 upload_too_large", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const up = await start(u, site);
    await env.DB.prepare("UPDATE uploads SET bytes = ? WHERE id = ?").bind(UPLOAD_MAX_BYTES - 1, up).run();
    const res = await putFile(u, site, up, "a.html", "xy");
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ error: "upload_too_large" });
    expect(await uploadRow(up)).toEqual({ file_count: 0, bytes: UPLOAD_MAX_BYTES - 1 });
    // Exactly at the limit is fine.
    expect((await putFile(u, site, up, "a.html", "x")).status).toBe(204);
  });

  it("same path twice is 409 duplicate_path and the counters do not move", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const up = await start(u, site);
    expect((await putFile(u, site, up, "index.html", "one")).status).toBe(204);
    const res = await putFile(u, site, up, "index.html", "second");
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "duplicate_path" });
    expect(await uploadRow(up)).toEqual({ file_count: 1, bytes: 3 });
    expect(await (await env.SITES.get(`sites/${site}/deploys/${up}/index.html`))!.text()).toBe("one");
  });

  it("paths are case-sensitive", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const up = await start(u, site);
    expect((await putFile(u, site, up, "a.html", "x")).status).toBe(204);
    expect((await putFile(u, site, up, "A.html", "x")).status).toBe(204);
  });

  it("a new upload discards the old one", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const a = await start(u, site);
    expect((await putFile(u, site, a, "index.html", "a")).status).toBe(204);
    const b = await start(u, site);
    expect(b).not.toBe(a);
    const res = await finish(u, site, a);
    expect(res.status).toBe(404);
    expect(await keysOf(`sites/${site}/deploys/${a}/`)).toEqual([]);
    expect((await putFile(u, site, a, "x.html", "a")).status).toBe(404);
    const s = await env.DB.prepare("SELECT active_deploy_id FROM sites WHERE id = ?").bind(site).first<{ active_deploy_id: string | null }>();
    expect(s!.active_deploy_id).toBeNull();
    expect(await uploadRow(b)).toEqual({ file_count: 0, bytes: 0 });
  });

  it("an expired upload is 404", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const up = await start(u, site);
    await env.DB.prepare("UPDATE uploads SET created_at = ? WHERE id = ?").bind(Date.now() - UPLOAD_PENDING_TTL_MS - 1, up).run();
    expect((await putFile(u, site, up, "index.html", "x")).status).toBe(404);
  });

  it("finishing an expired upload is 404 and activates nothing", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const up = await start(u, site);
    expect((await putFile(u, site, up, "index.html", "x")).status).toBe(204);
    await env.DB.prepare("UPDATE uploads SET created_at = ? WHERE id = ?").bind(Date.now() - UPLOAD_PENDING_TTL_MS - 1, up).run();
    const res = await finish(u, site, up);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "not_found" });
    const s = await env.DB.prepare("SELECT active_deploy_id FROM sites WHERE id = ?").bind(site).first<{ active_deploy_id: string | null }>();
    expect(s!.active_deploy_id).toBeNull();
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM deploys WHERE site_id = ?").bind(site).first<{ n: number }>();
    expect(n!.n).toBe(0);
  });

  it("demo user is 403 demo_limit", async () => {
    const d = await demoUser();
    const site = await newSite(d, "builder");
    const res = await api(d.cookie, "POST", `/sites/${site}/uploads`, {});
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "demo_limit" });
    expect((await putFile(d, site, "x", "index.html", "x")).status).toBe(403);
    expect((await finish(d, site, "x")).status).toBe(403);
    expect((await api(d.cookie, "DELETE", `/sites/${site}/uploads/x`)).status).toBe(403);
  });

  it("builder site is 409 not_upload_site", async () => {
    const u = await realUser();
    const site = await newSite(u, "builder");
    const res = await api(u.cookie, "POST", `/sites/${site}/uploads`, {});
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "not_upload_site" });
    expect((await putFile(u, site, "x", "index.html", "x")).status).toBe(409);
  });

  it("another user's site is 404", async () => {
    const a = await realUser();
    const b = await realUser();
    const site = await newSite(a);
    const up = await start(a, site);
    expect((await api(b.cookie, "POST", `/sites/${site}/uploads`, {})).status).toBe(404);
    expect((await putFile(b, site, up, "index.html", "x")).status).toBe(404);
    expect((await finish(b, site, up)).status).toBe(404);
    expect((await api(b.cookie, "DELETE", `/sites/${site}/uploads/${up}`)).status).toBe(404);
    expect(await uploadRow(up)).toEqual({ file_count: 0, bytes: 0 });
  });

  it("requires auth", async () => {
    expect((await call("/sites/x/uploads", { method: "POST" })).status).toBe(401);
  });

  it("missing Content-Length is 411", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const up = await start(u, site);
    const res = await call(`/sites/${site}/uploads/${up}/file?path=index.html`, {
      method: "PUT",
      headers: { cookie: u.cookie, "content-type": "application/octet-stream" },
    });
    expect(res.status).toBe(411);
    expect(await res.json()).toEqual({ error: "length_required" });
    const bad = await putFile(u, site, up, "index.html", "x", { "content-length": "-1" });
    expect(bad.status).toBe(411);
  });

  it("PUT with application/json body type is 415", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const up = await start(u, site);
    const res = await putFile(u, site, up, "index.html", "{}", { "content-type": "application/json" });
    expect(res.status).toBe(415);
    expect(await uploadRow(up)).toEqual({ file_count: 0, bytes: 0 });
  });

  it("octet-stream is refused on other routes, and a foreign Origin is refused on the file route", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const up = await start(u, site);
    const other = await call(`/sites/${site}/uploads`, {
      method: "POST",
      headers: { cookie: u.cookie, "content-type": "application/octet-stream" },
      body: "x",
    });
    expect(other.status).toBe(415);
    const foreign = await putFile(u, site, up, "index.html", "x", { origin: "https://evil.example" });
    expect(foreign.status).toBe(403);
    const ok = await putFile(u, site, up, "index.html", "x", { origin: "http://localhost:5173" });
    expect(ok.status).toBe(204);
  });

  it("keeps 5 versions", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const ids: string[] = [];
    for (let i = 0; i < 6; i++) {
      const up = await start(u, site);
      expect((await putFile(u, site, up, "index.html", `v${i}`)).status).toBe(204);
      expect((await finish(u, site, up)).status).toBe(201);
      ids.push(up);
    }
    const { results } = await env.DB.prepare("SELECT id, created_at FROM deploys WHERE site_id = ? ORDER BY created_at")
      .bind(site)
      .all<{ id: string; created_at: number }>();
    expect(results.map((r) => r.id)).toEqual(ids.slice(1));
    for (let i = 1; i < results.length; i++) expect(results[i]!.created_at).toBeGreaterThan(results[i - 1]!.created_at);
    expect(await keysOf(`sites/${site}/deploys/${ids[0]}/`)).toEqual([]);
  });

  it("cancel deletes the pending upload", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const up = await start(u, site);
    expect((await putFile(u, site, up, "index.html", "x")).status).toBe(204);
    const res = await api(u.cookie, "DELETE", `/sites/${site}/uploads/${up}`);
    expect(res.status).toBe(204);
    expect(await uploadRow(up)).toBeNull();
    expect(await keysOf(`sites/${site}/deploys/${up}/`)).toEqual([]);
    expect((await finish(u, site, up)).status).toBe(404);
  });

  it("cancel with a deploy id is 404 and leaves the deploy's files alone", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const up = await start(u, site);
    expect((await putFile(u, site, up, "index.html", "x")).status).toBe(204);
    expect((await finish(u, site, up)).status).toBe(201);
    expect((await api(u.cookie, "DELETE", `/sites/${site}/uploads/${up}`)).status).toBe(404);
    expect(await keysOf(`sites/${site}/deploys/${up}/`)).toEqual([`sites/${site}/deploys/${up}/index.html`]);
  });

  it("finish after the site row is gone inserts nothing", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const up = await start(u, site);
    expect((await putFile(u, site, up, "index.html", "x")).status).toBe(204);
    expect((await api(u.cookie, "DELETE", `/sites/${site}`)).status).toBe(204);
    expect((await finish(u, site, up)).status).toBe(404);
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM deploys WHERE id = ?").bind(up).first<{ n: number }>();
    expect(n!.n).toBe(0);
  });
});

describe("cleanupStaleUploads", () => {
  it("stale uploads are removed after 2 hours, fresh ones stay", async () => {
    const u = await realUser();
    const site = await newSite(u);
    const stale = await start(u, site);
    expect((await putFile(u, site, stale, "index.html", "x")).status).toBe(204);
    const now = Date.now();
    // Bypass the one-pending-per-site rule to have a fresh row alongside the stale one.
    const fresh = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO uploads (id, site_id, created_at) VALUES (?, ?, ?)").bind(fresh, site, now - 1000).run();
    await env.SITES.put(`sites/${site}/deploys/${fresh}/index.html`, "y");
    await env.DB.prepare("UPDATE uploads SET created_at = ? WHERE id = ?").bind(now - UPLOAD_PENDING_TTL_MS - 1, stale).run();

    await cleanupStaleUploads(env, now);

    expect(await uploadRow(stale)).toBeNull();
    expect(await keysOf(`sites/${site}/deploys/${stale}/`)).toEqual([]);
    expect(await uploadRow(fresh)).not.toBeNull();
    expect(await keysOf(`sites/${site}/deploys/${fresh}/`)).toHaveLength(1);
  });

  it("never throws", async () => {
    const now = Date.now();
    await env.DB.prepare("INSERT INTO uploads (id, site_id, created_at) VALUES (?, ?, ?)")
      .bind(crypto.randomUUID(), (await newSite(await realUser())), now - UPLOAD_PENDING_TTL_MS - 5)
      .run();
    vi.spyOn(env.SITES, "list").mockRejectedValue(new Error("r2 down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(cleanupStaleUploads(env, now)).resolves.toBeUndefined();
  });
});
