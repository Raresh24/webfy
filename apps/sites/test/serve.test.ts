import { env } from "cloudflare:workers";
import { beforeAll, describe, expect, it, vi } from "vitest";
import worker from "../src/index";

const CSP =
  "default-src 'self'; img-src 'self' https: data:; font-src 'self'; style-src 'self'; script-src 'self'; frame-src https://www.youtube-nocookie.com https://player.vimeo.com; base-uri 'none'; form-action 'self'";

async function seedSite(opts: {
  slug: string;
  id: string;
  deploy?: string | null;
  demo?: boolean;
  expiresAt?: number;
  files?: Record<string, string>;
}) {
  const owner = `u-${opts.id}`;
  await env.DB.prepare(
    "INSERT INTO users (id, is_demo, created_at, expires_at) VALUES (?, ?, 0, ?)",
  ).bind(owner, opts.demo ? 1 : 0, opts.demo ? (opts.expiresAt ?? Date.now() + 3_600_000) : null).run();
  await env.DB.prepare(
    "INSERT INTO sites (id, owner_id, slug, name, document, updated_at, created_at, active_deploy_id) VALUES (?, ?, ?, 'n', '{}', 0, 0, ?)",
  ).bind(opts.id, owner, opts.slug, opts.deploy ?? null).run();
  for (const [p, body] of Object.entries(opts.files ?? {})) {
    await env.SITES.put(`sites/${opts.id}/deploys/${opts.deploy}/${p}`, body);
  }
}

function get(host: string, path: string, init?: RequestInit) {
  return worker.fetch(new Request(`http://${host}${path}`, init), env);
}

beforeAll(async () => {
  await seedSite({
    slug: "alice",
    id: "s1",
    deploy: "d1",
    files: {
      "index.html": "<h1>home</h1>",
      "about/index.html": "<h1>about</h1>",
      "404.html": "<h1>nope</h1>",
      "assets/site.abcd1234.css": "body{}",
      "v1.2/index.html": "<h1>v1.2</h1>",
      "robots.txt": "User-agent: *\n",
      "sitemap.xml": "<urlset/>",
    },
  });
  await env.SITES.put("sites/s1/media/0123456789abcdef01234567-960.webp", "IMG");
  await env.SITES.put("sites/s1/deploys/d1/assets/fonts/inter-latin.abcd1234.woff2", "FONT");
  await seedSite({
    slug: "bob",
    id: "s2",
    deploy: "d2",
    files: { "index.html": "<h1>bob</h1>", "404.html": "<h1>bob 404</h1>" },
  });
  await seedSite({ slug: "draft", id: "s3", deploy: null });
  await seedSite({
    slug: "demo-x",
    id: "s4",
    deploy: "d4",
    demo: true,
    files: { "index.html": "<h1>demo</h1>", "404.html": "x" },
  });
  await seedSite({
    slug: "demo-old",
    id: "s5",
    deploy: "d5",
    demo: true,
    expiresAt: Date.now() - 1000,
    files: { "index.html": "<h1>expired</h1>", "404.html": "x" },
  });
});

describe("sites worker", () => {
  it("serves the home page with security and cache headers", async () => {
    const res = await get("alice.webfy.localhost:8788", "/");
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("<h1>home</h1>");
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(res.headers.get("content-security-policy")).toBe(CSP);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("referrer-policy")).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(res.headers.get("cache-control")).toBe(
      "public, max-age=0, must-revalidate",
    );
    expect(res.headers.get("x-robots-tag")).toBeNull();
  });

  it("serves /robots.txt and /sitemap.xml from the deploy with their types", async () => {
    const robots = await get("alice.webfy.localhost", "/robots.txt");
    expect(robots.status).toBe(200);
    expect(await robots.text()).toBe("User-agent: *\n");
    expect(robots.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    const sm = await get("alice.webfy.localhost", "/sitemap.xml");
    expect(sm.status).toBe(200);
    expect(await sm.text()).toBe("<urlset/>");
    expect(sm.headers.get("content-type")).toBe("application/xml; charset=utf-8");
  });

  it("serves /about/ and redirects /about", async () => {
    const ok = await get("alice.webfy.localhost", "/about/");
    expect(await ok.text()).toBe("<h1>about</h1>");
    const r = await get("alice.webfy.localhost", "/about?x=1", { redirect: "manual" });
    expect(r.status).toBe(301);
    expect(r.headers.get("location")).toBe("http://alice.webfy.localhost/about/?x=1");
    expect(r.headers.get("content-security-policy")).toBe(CSP);
  });

  it("redirects uppercase paths to lowercase, keeping the query", async () => {
    const r = await get("alice.webfy.localhost", "/About/?a=B", { redirect: "manual" });
    expect(r.status).toBe(301);
    expect(r.headers.get("location")).toBe("http://alice.webfy.localhost/about/?a=B");
  });

  it("never redirects off-site (no protocol-relative Location)", async () => {
    for (const p of ["//evil.com/x", "/%2Fevil.com/x", "//EVIL.com/X", "/\\evil.com/x"]) {
      const r = await get("alice.webfy.localhost:8788", p + "?q=1", { redirect: "manual" });
      expect(r.status, p).toBe(301);
      const loc = r.headers.get("location")!;
      expect(loc, p).toBe("http://alice.webfy.localhost:8788/evil.com/x/?q=1");
    }
  });

  it("case-folds file paths without adding a trailing slash", async () => {
    const r = await get("alice.webfy.localhost", "/Assets/Site.ABCD1234.CSS?v=1", { redirect: "manual" });
    expect(r.status).toBe(301);
    const loc = r.headers.get("location")!;
    expect(loc).toBe("http://alice.webfy.localhost/assets/site.abcd1234.css?v=1");
    const res = await get("alice.webfy.localhost", "/assets/site.abcd1234.css");
    expect(res.status).toBe(200);
    const r2 = await get("alice.webfy.localhost", "/About.html", { redirect: "manual" });
    expect(r2.headers.get("location")).toBe("http://alice.webfy.localhost/about.html");
    const r3 = await get("alice.webfy.localhost", "/About/", { redirect: "manual" });
    expect(r3.headers.get("location")).toBe("http://alice.webfy.localhost/about/");
  });

  it("re-encodes ? and # in redirect paths", async () => {
    const r = await get("alice.webfy.localhost", "/A%3Fb?k=v", { redirect: "manual" });
    expect(r.status).toBe(301);
    expect(r.headers.get("location")).toBe("http://alice.webfy.localhost/a%3Fb/?k=v");
  });

  it("treats a direct /404.html request as a 404", async () => {
    const res = await get("alice.webfy.localhost", "/404.html");
    expect(res.status).toBe(404);
    expect(await res.text()).toBe("<h1>nope</h1>");
  });

  it("serves assets with immutable caching and a css content type", async () => {
    const res = await get("alice.webfy.localhost", "/assets/site.abcd1234.css");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(res.headers.get("content-type")).toContain("text/css");
  });

  it("serves the deploy 404.html with 404 for missing paths and assets", async () => {
    for (const p of ["/missing/", "/assets/nope.css"]) {
      const res = await get("alice.webfy.localhost", p);
      expect(res.status).toBe(404);
      expect(await res.text()).toBe("<h1>nope</h1>");
      expect(res.headers.get("content-security-policy")).toBe(CSP);
    }
  });

  it("rejects dot-dot segments with 400", async () => {
    // The URL parser itself collapses literal "/a/../b" and "/%2e%2e/x" to
    // "/b" and "/x" (which then serve only this site's own files); encoded
    // slashes survive parsing and must be rejected after decoding.
    expect((await get("alice.webfy.localhost", "/%2e%2e%2fx")).status).toBe(400);
    expect((await get("alice.webfy.localhost", "/a%2f..%2fb")).status).toBe(400);
    expect((await get("alice.webfy.localhost", "/assets/..%2findex.html")).status).toBe(400);
    const collapsed = await get("alice.webfy.localhost", "/assets/../about/");
    expect(await collapsed.text()).toBe("<h1>about</h1>");
    expect((await get("alice.webfy.localhost", "/%zz")).status).toBe(400);
  });

  it("never serves another site's files", async () => {
    const res = await get("bob.webfy.localhost", "/about/");
    expect(res.status).toBe(404);
    expect(await res.text()).toBe("<h1>bob 404</h1>");
    const home = await get("bob.webfy.localhost", "/");
    expect(await home.text()).toBe("<h1>bob</h1>");
  });

  it("404s for bad hosts, reserved and unknown slugs", async () => {
    for (const h of [
      "www.webfy.localhost",
      "app.webfy.localhost",
      "webfy.localhost",
      "a.b.webfy.localhost",
      "other.example.com",
      "ghost.webfy.localhost",
    ]) {
      const res = await get(h, "/");
      expect(res.status, h).toBe(404);
    }
    expect(await (await get("other.example.com", "/")).text()).toBe("Not found");
  });

  it("lowercases the hostname", async () => {
    const res = await get("ALICE.webfy.localhost", "/");
    expect(res.status).toBe(200);
  });

  it("shows a not-published page without an active deploy", async () => {
    const res = await get("draft.webfy.localhost", "/");
    expect(res.status).toBe(404);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.text()).toContain("hasn't been published yet");
  });

  it("405s on non GET/HEAD", async () => {
    const res = await get("alice.webfy.localhost", "/", { method: "POST" });
    expect(res.status).toBe(405);
  });

  it("HEAD returns headers without a body", async () => {
    const res = await get("alice.webfy.localhost", "/", { method: "HEAD" });
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("");
    expect(res.headers.get("content-security-policy")).toBe(CSP);
  });

  it("HEAD uses R2 head() and never opens the object body", async () => {
    const getSpy = vi.spyOn(env.SITES, "get");
    const headSpy = vi.spyOn(env.SITES, "head");
    const ok = await get("alice.webfy.localhost", "/about/", { method: "HEAD" });
    const missing = await get("alice.webfy.localhost", "/nope/", { method: "HEAD" });
    const etag = (await get("alice.webfy.localhost", "/")).headers.get("etag")!;
    getSpy.mockClear();
    const cond = await get("alice.webfy.localhost", "/", { method: "HEAD", headers: { "If-None-Match": etag } });
    expect(getSpy).not.toHaveBeenCalled();
    expect(headSpy).toHaveBeenCalled();
    getSpy.mockRestore();
    headSpy.mockRestore();
    expect(ok.status).toBe(200);
    expect(ok.headers.get("content-type")).toContain("text/html");
    expect(ok.headers.get("etag")).toBeTruthy();
    expect(await ok.text()).toBe("");
    expect(missing.status).toBe(404);
    expect(missing.headers.get("content-security-policy")).toBe(CSP);
    expect(await missing.text()).toBe("");
    expect(cond.status).toBe(304);
    expect(cond.headers.get("etag")).toBe(etag);
  });

  it("stops serving an expired demo site right away", async () => {
    const res = await get("demo-old.webfy.localhost", "/");
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("hasn't been published");
  });

  it("adds X-Robots-Tag for demo owners", async () => {
    const res = await get("demo-x.webfy.localhost", "/");
    expect(res.status).toBe(200);
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
  });

  it("answers If-None-Match with 304 keeping etag and cache headers", async () => {
    const first = await get("alice.webfy.localhost", "/");
    const etag = first.headers.get("etag")!;
    expect(etag).toBeTruthy();
    const res = await get("alice.webfy.localhost", "/", {
      headers: { "If-None-Match": etag },
    });
    expect(res.status).toBe(304);
    expect(res.headers.get("etag")).toBe(etag);
    expect(res.headers.get("cache-control")).toBe("public, max-age=0, must-revalidate");
    expect(await res.text()).toBe("");
  });

  it("serves media with the immutable cache header and deploy headers", async () => {
    const res = await get("alice.webfy.localhost", "/media/0123456789abcdef01234567-960.webp");
    expect(res.status).toBe(200);
    expect(new TextDecoder().decode(await res.arrayBuffer())).toBe("IMG");
    expect(res.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(res.headers.get("content-type")).toBe("image/webp");
    expect(res.headers.get("content-security-policy")).toBe(CSP);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("redirects uppercase media paths to lowercase", async () => {
    const r = await get("alice.webfy.localhost", "/media/0123456789ABCDEF01234567-960.webp", { redirect: "manual" });
    expect(r.status).toBe(301);
    expect(r.headers.get("location")).toBe("http://alice.webfy.localhost/media/0123456789abcdef01234567-960.webp");
    const ok = await get("alice.webfy.localhost", new URL(r.headers.get("location")!).pathname);
    expect(ok.status).toBe(200);
    expect(new TextDecoder().decode(await ok.arrayBuffer())).toBe("IMG");
  });

  it("serves the 404 page for invalid or missing media files", async () => {
    for (const p of ["/media/x.webp", "/media/0123456789abcdef01234567-960.jpg", "/media/a/b.webp", "/media/0123456789abcdef01234567-960.webp/"]) {
      const res = await get("alice.webfy.localhost", p);
      expect(res.status).toBe(404);
      expect(await res.text()).toBe("<h1>nope</h1>");
      expect(res.headers.get("content-security-policy")).toBe(CSP);
    }
  });

  it("does not serve media for an unpublished site", async () => {
    const res = await get("draft.webfy.localhost", "/media/0123456789abcdef01234567-960.webp");
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("hasn't been published");
  });

  it("types woff2 fonts stored without metadata", async () => {
    const res = await get("alice.webfy.localhost", "/assets/fonts/inter-latin.abcd1234.woff2");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("font/woff2");
    expect(res.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
  });

  it("redirects a dotted directory name to its trailing-slash URL", async () => {
    const r = await get("alice.webfy.localhost", "/v1.2?x=1", { redirect: "manual" });
    expect(r.status).toBe(301);
    expect(r.headers.get("location")).toBe("http://alice.webfy.localhost/v1.2/?x=1");
    const ok = await get("alice.webfy.localhost", "/v1.2/");
    expect(await ok.text()).toBe("<h1>v1.2</h1>");
    const missing = await get("alice.webfy.localhost", "/v9.9");
    expect(missing.status).toBe(404);
  });

  it("carries the CSP on plain and not-published responses", async () => {
    for (const res of [
      await get("nobody.webfy.localhost:8788", "/"),
      await get("alice.webfy.localhost:8788", "/", { method: "PUT" }),
      await get("alice.webfy.localhost:8788", "/%00"),
      await get("draft.webfy.localhost:8788", "/"),
      await get("www.webfy.localhost:8788", "/"),
    ]) {
      expect(res.headers.get("content-security-policy")).toBe(CSP);
      expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    }
    expect((await get("alice.webfy.localhost:8788", "/", { method: "POST" })).status).toBe(405);
  });

  it("serves the site on its new address after a slug change", async () => {
    await seedSite({ slug: "moveme", id: "s6", deploy: "d6", files: { "index.html": "<h1>moved</h1>", "404.html": "x" } });
    expect(await (await get("moveme.webfy.localhost", "/")).text()).toBe("<h1>moved</h1>");
    await env.DB.prepare("UPDATE sites SET slug = 'moved-here' WHERE id = 's6'").run();
    expect(await (await get("moved-here.webfy.localhost", "/")).text()).toBe("<h1>moved</h1>");
    const old = await get("moveme.webfy.localhost", "/");
    expect(await old.text()).toContain("hasn't been published yet");
  });
});

describe("apex and www", () => {
  it("redirects the apex to the app with security headers", async () => {
    const res = await get("webfy.localhost", "/");
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe("http://localhost:5173/");
    expect(res.headers.get("content-security-policy")).toBe(CSP);
  });

  it("redirects www and drops path and query", async () => {
    const res = await get("www.webfy.localhost", "/pricing?x=1");
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe("http://localhost:5173/");
  });

  it("redirects for every method", async () => {
    expect((await get("webfy.localhost", "/", { method: "HEAD" })).status).toBe(308);
    expect((await get("webfy.localhost", "/_webfy/forms", { method: "POST" })).status).toBe(308);
  });

  it("matches the host case-insensitively and ignores the port", async () => {
    const res = await get("WWW.WEBFY.LOCALHOST:8788", "/");
    expect(res.status).toBe(308);
  });

  it("keeps 404 for reserved and nested subdomains", async () => {
    for (const host of ["app.webfy.localhost", "a.b.webfy.localhost"]) {
      const res = await get(host, "/");
      expect(res.status).toBe(404);
      expect(await res.text()).toBe("Not found");
      expect(res.headers.get("content-security-policy")).toBe(CSP);
    }
  });
});
