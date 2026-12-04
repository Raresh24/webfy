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
    body: JSON.stringify({ email: `sites${++counter}@x.com`, password: "password1", inviteCode: code }),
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

type Site = { id: string; slug: string; name: string; updatedAt: number; url: string; publishedAt: number | null; messageCount: number; document: { name: string; version: number } };

afterEach(() => vi.restoreAllMocks());

describe("sites", () => {
  it("requires auth", async () => {
    expect((await call("/sites")).status).toBe(401);
  });

  it("create/list/get round-trip", async () => {
    const u = await realUser();
    const res = await api(u.cookie, "POST", "/sites", { name: "  My Site ", slug: "my-site-1" });
    expect(res.status).toBe(201);
    const { site } = (await res.json()) as { site: Site };
    expect(site.slug).toBe("my-site-1");
    expect(site.name).toBe("My Site");
    expect(site.document.name).toBe("My Site");
    expect(site.document.version).toBe(1);

    const list = (await (await api(u.cookie, "GET", "/sites")).json()) as { sites: Site[] };
    expect(list.sites).toHaveLength(1);
    expect(list.sites[0]).toEqual({
      id: site.id,
      slug: "my-site-1",
      name: "My Site",
      updatedAt: site.updatedAt,
      url: "http://my-site-1.webfy.localhost:8788",
      publishedAt: null,
      messageCount: 0,
    });

    const got = (await (await api(u.cookie, "GET", `/sites/${site.id}`)).json()) as { site: Site };
    expect(got.site).toEqual(site);
  });

  it("lists newest-updated first", async () => {
    const u = await realUser();
    const a = ((await (await api(u.cookie, "POST", "/sites", { name: "A", slug: "list-a" })).json()) as { site: Site }).site;
    const b = ((await (await api(u.cookie, "POST", "/sites", { name: "B", slug: "list-b" })).json()) as { site: Site }).site;
    const setUpdated = (id: string, at: number) =>
      env.DB.prepare("UPDATE sites SET updated_at = ? WHERE id = ?").bind(at, id).run();
    await setUpdated(a.id, 2_000_000_000_000);
    await setUpdated(b.id, 1_000_000_000_000);
    const list = (await (await api(u.cookie, "GET", "/sites")).json()) as { sites: Site[] };
    expect(list.sites.map((s) => s.slug)).toEqual(["list-a", "list-b"]);
    await setUpdated(b.id, 3_000_000_000_000);
    const flipped = (await (await api(u.cookie, "GET", "/sites")).json()) as { sites: Site[] };
    expect(flipped.sites.map((s) => s.slug)).toEqual(["list-b", "list-a"]);
  });

  it("rejects bad names and bad slugs with 400", async () => {
    const u = await realUser();
    const bad = await api(u.cookie, "POST", "/sites", { name: "X", slug: "API" });
    expect(bad.status).toBe(400);
    const body = (await bad.json()) as { error: string; reason: string };
    expect(body.error).toBe("invalid_slug");
    expect(body.reason).toBeTruthy();
    expect((await api(u.cookie, "POST", "/sites", { name: "X" })).status).toBe(400);
    expect((await api(u.cookie, "POST", "/sites", { name: "  ", slug: "okslug" })).status).toBe(400);
    expect((await api(u.cookie, "POST", "/sites", { name: "x".repeat(81), slug: "okslug" })).status).toBe(400);
    expect((await api(u.cookie, "POST", "/sites", "{nope")).status).toBe(400);
  });

  it("returns 409 slug_taken for a duplicate slug, even across users", async () => {
    const a = await realUser();
    const b = await realUser();
    expect((await api(a.cookie, "POST", "/sites", { name: "A", slug: "dup-slug" })).status).toBe(201);
    const res = await api(b.cookie, "POST", "/sites", { name: "B", slug: "dup-slug" });
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "slug_taken" });
  });

  it("demo user gets a demo- slug, ignores given slug, and is limited to one site", async () => {
    const d = await demoUser();
    const res = await api(d.cookie, "POST", "/sites", { name: "Demo", slug: "mine" });
    expect(res.status).toBe(201);
    const { site } = (await res.json()) as { site: Site };
    expect(site.slug).toBe(`demo-${d.id.replace(/-/g, "").slice(0, 8)}`);
    const second = await api(d.cookie, "POST", "/sites", { name: "Two" });
    expect(second.status).toBe(403);
    expect(await second.json()).toEqual({ error: "demo_limit" });
  });

  it("hides other users' sites with 404", async () => {
    const a = await realUser();
    const b = await realUser();
    const { site } = (await (await api(a.cookie, "POST", "/sites", { name: "A", slug: "owned-a" })).json()) as { site: Site };
    expect((await api(b.cookie, "GET", `/sites/${site.id}`)).status).toBe(404);
    const put = await api(b.cookie, "PUT", `/sites/${site.id}`, { document: site.document, baseUpdatedAt: site.updatedAt });
    expect(put.status).toBe(404);
    expect(await put.json()).toEqual({ error: "not_found" });
    expect((await api(b.cookie, "DELETE", `/sites/${site.id}`)).status).toBe(404);
    expect(((await (await api(b.cookie, "GET", "/sites")).json()) as { sites: Site[] }).sites).toEqual([]);
    expect((await api(a.cookie, "GET", `/sites/${site.id}`)).status).toBe(200);
  });

  it("PUT saves, bumps updatedAt, and syncs name", async () => {
    const u = await realUser();
    const { site } = (await (await api(u.cookie, "POST", "/sites", { name: "Old", slug: "put-ok" })).json()) as { site: Site };
    const doc = { ...site.document, name: "Renamed" };
    const res = await api(u.cookie, "PUT", `/sites/${site.id}`, { document: doc, baseUpdatedAt: site.updatedAt });
    expect(res.status).toBe(200);
    const { updatedAt } = (await res.json()) as { updatedAt: number };
    expect(updatedAt).toBeGreaterThan(site.updatedAt);
    const got = ((await (await api(u.cookie, "GET", `/sites/${site.id}`)).json()) as { site: Site }).site;
    expect(got.name).toBe("Renamed");
    expect(got.document.name).toBe("Renamed");
    expect(got.updatedAt).toBe(updatedAt);
  });

  it("PUT rejects a body over 512 KiB with 413 document_too_large", async () => {
    const u = await realUser();
    const { site } = (await (await api(u.cookie, "POST", "/sites", { name: "Big", slug: "put-big" })).json()) as { site: Site };
    const big = { document: { ...site.document, pad: "x".repeat(600 * 1024) }, baseUpdatedAt: site.updatedAt };
    const res = await api(u.cookie, "PUT", `/sites/${site.id}`, big);
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ error: "document_too_large" });
    const ok = await api(u.cookie, "PUT", `/sites/${site.id}`, { document: site.document, baseUpdatedAt: site.updatedAt });
    expect(ok.status).toBe(200);
  });

  it("PUT validates the document and body", async () => {
    const u = await realUser();
    const { site } = (await (await api(u.cookie, "POST", "/sites", { name: "V", slug: "put-bad" })).json()) as { site: Site };
    const v2 = await api(u.cookie, "PUT", `/sites/${site.id}`, {
      document: { ...site.document, version: 2 },
      baseUpdatedAt: site.updatedAt,
    });
    expect(v2.status).toBe(400);
    expect(await v2.json()).toEqual({ error: "invalid_request" });
    expect((await api(u.cookie, "PUT", `/sites/${site.id}`, '"hello"')).status).toBe(400);
    expect((await api(u.cookie, "PUT", `/sites/${site.id}`, "{nope")).status).toBe(400);
    expect((await api(u.cookie, "PUT", `/sites/${site.id}`, { document: site.document })).status).toBe(400);
  });

  it("PUT with a stale baseUpdatedAt returns 409 conflict and changes nothing", async () => {
    const u = await realUser();
    const { site } = (await (await api(u.cookie, "POST", "/sites", { name: "C", slug: "put-conflict" })).json()) as { site: Site };
    const first = await api(u.cookie, "PUT", `/sites/${site.id}`, { document: site.document, baseUpdatedAt: site.updatedAt });
    expect(first.status).toBe(200);
    const stale = await api(u.cookie, "PUT", `/sites/${site.id}`, {
      document: { ...site.document, name: "Stale" },
      baseUpdatedAt: site.updatedAt,
    });
    expect(stale.status).toBe(409);
    expect(await stale.json()).toEqual({ error: "conflict" });
    const got = ((await (await api(u.cookie, "GET", `/sites/${site.id}`)).json()) as { site: Site }).site;
    expect(got.name).toBe("C");
  });

  it("DELETE removes the site", async () => {
    const u = await realUser();
    const { site } = (await (await api(u.cookie, "POST", "/sites", { name: "D", slug: "to-delete" })).json()) as { site: Site };
    expect((await api(u.cookie, "DELETE", `/sites/${site.id}`)).status).toBe(204);
    expect((await api(u.cookie, "GET", `/sites/${site.id}`)).status).toBe(404);
    expect((await api(u.cookie, "DELETE", `/sites/${site.id}`)).status).toBe(404);
  });

  it("DELETE removes the site's media rows and files", async () => {
    const u = await realUser();
    const { site } = (await (await api(u.cookie, "POST", "/sites", { name: "M", slug: "delete-media" })).json()) as { site: Site };
    const fd = new FormData();
    fd.set("width", "480");
    fd.set("height", "300");
    const bytes = new Uint8Array(64);
    bytes.set([0xff, 0xd8, 0xff, 0xe0]);
    fd.append("w480", new File([bytes], "a.jpg"));
    const up = await call(`/sites/${site.id}/media`, { method: "POST", headers: { cookie: u.cookie }, body: fd });
    expect(up.status).toBe(201);
    const count = () =>
      env.DB.prepare("SELECT COUNT(*) AS n FROM media WHERE site_id = ?").bind(site.id).first<{ n: number }>();
    expect((await count())!.n).toBe(1);
    expect((await api(u.cookie, "DELETE", `/sites/${site.id}`)).status).toBe(204);
    expect((await count())!.n).toBe(0);
    expect((await env.SITES.list({ prefix: `sites/${site.id}/` })).objects).toEqual([]);
  });

  it("DELETE removes the site's form submissions", async () => {
    const u = await realUser();
    const { site } = (await (await api(u.cookie, "POST", "/sites", { name: "F", slug: "delete-forms" })).json()) as { site: Site };
    await env.DB.prepare(
      "INSERT INTO form_submissions (id, site_id, page, name, email, message, created_at) VALUES ('s1', ?, 'home', 'N', 'n@e.com', 'hi', 1)",
    )
      .bind(site.id)
      .run();
    expect((await api(u.cookie, "DELETE", `/sites/${site.id}`)).status).toBe(204);
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM form_submissions WHERE site_id = ?").bind(site.id).first<{ n: number }>();
    expect(n!.n).toBe(0);
  });

  describe("templates", () => {
    it("creates from a template", async () => {
      const u = await realUser();
      const res = await api(u.cookie, "POST", "/sites", { name: "P", slug: "tpl-portfolio", template: "portfolio" });
      expect(res.status).toBe(201);
      const { site } = (await res.json()) as { site: { document: { theme: { palette: string } } } };
      expect(site.document.theme.palette).toBe("midnight");
    });

    it("rejects an unknown template and defaults to starter", async () => {
      const u = await realUser();
      expect((await api(u.cookie, "POST", "/sites", { name: "P", slug: "tpl-nope", template: "nope" })).status).toBe(400);
      const res = await api(u.cookie, "POST", "/sites", { name: "P", slug: "tpl-default" });
      const { site } = (await res.json()) as { site: { document: { pages: { slug: string }[] } } };
      expect(site.document.pages.map((p) => p.slug)).toEqual(["", "about"]);
    });
  });

  describe("PATCH /sites/:id/slug", () => {
    const create = async (cookie: string, slug: string) =>
      ((await (await api(cookie, "POST", "/sites", { name: "S", slug })).json()) as { site: Site }).site;

    it("renames a site and the list shows the new url", async () => {
      const u = await realUser();
      const site = await create(u.cookie, "cafe");
      const res = await api(u.cookie, "PATCH", `/sites/${site.id}/slug`, { slug: "corner-cafe" });
      expect(res.status).toBe(200);
      const body = (await res.json()) as { site: Site };
      expect(body.site.slug).toBe("corner-cafe");
      expect(body.site.url).toContain("corner-cafe");
      const list = (await (await api(u.cookie, "GET", "/sites")).json()) as { sites: Site[] };
      expect(list.sites.find((s) => s.id === site.id)!.url).toBe(body.site.url);
    });

    it("is a no-op for the same slug", async () => {
      const u = await realUser();
      const site = await create(u.cookie, "same-slug");
      const res = await api(u.cookie, "PATCH", `/sites/${site.id}/slug`, { slug: "same-slug" });
      expect(res.status).toBe(200);
      expect(((await res.json()) as { site: Site }).site.updatedAt).toBe(site.updatedAt);
    });

    it("409 when taken, 400 when invalid or malformed, 404 for another user's site, 403 for demo", async () => {
      const a = await realUser();
      const b = await realUser();
      await create(a.cookie, "taken-slug");
      const mine = await create(b.cookie, "mine-slug");
      const taken = await api(b.cookie, "PATCH", `/sites/${mine.id}/slug`, { slug: "taken-slug" });
      expect(taken.status).toBe(409);
      expect(await taken.json()).toEqual({ error: "slug_taken" });
      const reserved = await api(b.cookie, "PATCH", `/sites/${mine.id}/slug`, { slug: "api" });
      expect(reserved.status).toBe(400);
      expect(((await reserved.json()) as { error: string }).error).toBe("invalid_slug");
      expect((await api(b.cookie, "PATCH", `/sites/${mine.id}/slug`, { slug: 5 })).status).toBe(400);
      expect((await api(a.cookie, "PATCH", `/sites/${mine.id}/slug`, { slug: "other-name" })).status).toBe(404);
      const d = await demoUser();
      const demoSite = await create(d.cookie, "ignored");
      const res = await api(d.cookie, "PATCH", `/sites/${demoSite.id}/slug`, { slug: "demo-mine" });
      expect(res.status).toBe(403);
      expect(await res.json()).toEqual({ error: "demo_limit" });
    });
  });

  it("counts form submissions per site as messageCount", async () => {
    const u = await realUser();
    const a = ((await (await api(u.cookie, "POST", "/sites", { name: "A", slug: "msg-a" })).json()) as { site: Site }).site;
    const b = ((await (await api(u.cookie, "POST", "/sites", { name: "B", slug: "msg-b" })).json()) as { site: Site }).site;
    for (const [i, siteId] of [a.id, a.id, b.id].entries()) {
      await env.DB.prepare(
        "INSERT INTO form_submissions (id, site_id, page, name, email, message, created_at) VALUES (?, ?, '/', 'n', 'a@b.co', 'm', ?)",
      ).bind(`msg-${a.id}-${i}`, siteId, i).run();
    }
    const list = (await (await api(u.cookie, "GET", "/sites")).json()) as { sites: (Site & { messageCount: number })[] };
    expect(list.sites.find((s) => s.id === a.id)!.messageCount).toBe(2);
    expect(list.sites.find((s) => s.id === b.id)!.messageCount).toBe(1);
    const one = (await (await api(u.cookie, "GET", `/sites/${a.id}`)).json()) as { site: { messageCount: number } };
    expect(one.site.messageCount).toBe(2);
  });
});
