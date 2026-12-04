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
    body: JSON.stringify({ email: `media${++counter}@x.com`, password: "password1", inviteCode: code }),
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

async function newSite(u: { cookie: string }, slug: string): Promise<string> {
  const res = await api(u.cookie, "POST", "/sites", { name: "Media", slug });
  expect(res.status).toBe(201);
  return ((await res.json()) as { site: { id: string } }).site.id;
}

const keysOf = async (prefix: string) => (await env.SITES.list({ prefix })).objects.map((o) => o.key);

afterEach(() => vi.restoreAllMocks());

// --- byte builders -------------------------------------------------------------------------
const ascii = (s: string) => Array.from(s, (ch) => ch.charCodeAt(0));
function pad(head: number[], size: number, seed: number): Uint8Array {
  const out = new Uint8Array(size);
  out.set(head);
  for (let i = head.length; i < size; i++) out[i] = (i * 31 + seed) & 0xff;
  return out;
}
const webp = (seed: number, size = 256) =>
  pad([...ascii("RIFF"), 0, 0, 0, 0, ...ascii("WEBPVP8 ")], size, seed);
const jpeg = (seed: number, size = 256) => pad([0xff, 0xd8, 0xff, 0xe0], size, seed);
const gif = (seed: number, size = 256) => pad(ascii("GIF89a"), size, seed);
const html = () => new TextEncoder().encode("<!doctype html><script>alert(1)</script>");
const svg = () =>
  new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');

function form(width: number, height: number, files: [string, Uint8Array][]): FormData {
  const fd = new FormData();
  fd.set("width", String(width));
  fd.set("height", String(height));
  for (const [name, bytes] of files) {
    fd.append(name, new File([bytes], "upload.bin", { type: "image/webp" }));
  }
  return fd;
}

const upload = (u: { cookie: string }, siteId: string, fd: FormData, headers: Record<string, string> = {}) =>
  call(`/sites/${siteId}/media`, { method: "POST", headers: { cookie: u.cookie, ...headers }, body: fd });

type MediaItem = {
  id: string;
  ext: string;
  width: number;
  height: number;
  widths: number[];
  bytes: number;
  createdAt: number;
  src: string;
};

const threeWebp = (seed: number): [string, Uint8Array][] => [
  ["w480", webp(seed + 1)],
  ["w960", webp(seed + 2)],
  ["w1600", webp(seed + 3, 512)],
];

async function sha24(bytes: Uint8Array): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(d, (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 24);
}

describe("POST /sites/:id/media", () => {
  it("stores every variant, returns the media item, and dedupes identical uploads", async () => {
    const u = await realUser();
    const id = await newSite(u, "media-up");
    const files = threeWebp(10);
    const res = await upload(u, id, form(1600, 900, files));
    expect(res.status).toBe(201);
    const { media } = (await res.json()) as { media: MediaItem };
    expect(media.id).toBe(await sha24(files[2]![1]));
    expect(media.ext).toBe("webp");
    expect(media.width).toBe(1600);
    expect(media.height).toBe(900);
    expect(media.widths).toEqual([480, 960, 1600]);
    expect(media.bytes).toBe(256 + 256 + 512);
    expect(media.src).toBe(`/media/${media.id}-1600.webp`);
    expect(media.src.endsWith("-1600.webp")).toBe(true);

    const keys = await keysOf(`sites/${id}/media/`);
    expect(keys.sort()).toEqual(
      [480, 960, 1600].map((w) => `sites/${id}/media/${media.id}-${w}.webp`).sort(),
    );
    const obj = (await env.SITES.get(`sites/${id}/media/${media.id}-960.webp`))!;
    expect(obj.httpMetadata?.contentType).toBe("image/webp");
    expect(obj.httpMetadata?.cacheControl).toBe("public, max-age=31536000, immutable");
    expect(new Uint8Array(await obj.arrayBuffer())).toEqual(files[1]![1]);

    const again = await upload(u, id, form(1600, 900, threeWebp(10)));
    expect(again.status).toBe(200);
    expect(((await again.json()) as { media: MediaItem }).media.id).toBe(media.id);
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM media WHERE site_id = ?").bind(id).first<{ n: number }>();
    expect(n!.n).toBe(1);
  });

  it("detects the type from magic bytes, not from the client's content type", async () => {
    const u = await realUser();
    const id = await newSite(u, "media-types");
    const j = await upload(u, id, form(800, 600, [["w800", jpeg(1)]]));
    expect(j.status).toBe(201);
    const jm = ((await j.json()) as { media: MediaItem }).media;
    expect(jm.ext).toBe("jpg");
    expect((await env.SITES.get(`sites/${id}/media/${jm.id}-800.jpg`))!.httpMetadata?.contentType).toBe("image/jpeg");
    const g = await upload(u, id, form(300, 200, [["w300", gif(2)]]));
    expect(g.status).toBe(201);
    const gm = ((await g.json()) as { media: MediaItem }).media;
    expect(gm.ext).toBe("gif");
    expect((await env.SITES.get(`sites/${id}/media/${gm.id}-300.gif`))!.httpMetadata?.contentType).toBe("image/gif");
  });

  const rejections: [string, (seed: number) => FormData, string][] = [
    ["HTML bytes", () => form(480, 300, [["w480", html()]]), "bad_type"],
    ["SVG bytes", () => form(480, 300, [["w480", svg()]]), "bad_type"],
    ["WebP + JPEG", (s) => form(960, 600, [["w480", webp(s)], ["w960", jpeg(s)]]), "mixed_types"],
    [
      "6 files",
      (s) => form(1600, 900, [10, 20, 30, 40, 50, 1600].map((w, i) => [`w${w}`, webp(s + i)] as [string, Uint8Array])),
      "too_many_files",
    ],
    ["a file over 3 MiB", (s) => form(1600, 900, [["w1600", webp(s, 3 * 1024 * 1024 + 1)]]), "file_too_large"],
    ["width 2000 with largest w1600", (s) => form(2000, 900, threeWebp(s)), "bad_widths"],
    ["a variant wider than width", (s) => form(960, 600, [["w480", webp(s)], ["w1600", webp(s + 1)]]), "bad_widths"],
    ["no files", () => form(960, 600, []), "no_files"],
    ["two GIF variants", (s) => form(300, 200, [["w150", gif(s)], ["w300", gif(s + 1)]]), "too_many_files"],
    ["a non-numeric width", (s) => { const f = form(960, 600, [["w960", webp(s)]]); f.set("width", "abc"); return f; }, "bad_widths"],
    ["a width over 10000", (s) => form(10001, 600, [["w10001", webp(s)]]), "bad_widths"],
    ["a badly named file", (s) => form(960, 600, [["w960", webp(s)], ["photo", webp(s + 1)]]), "bad_widths"],
  ];
  it.each(rejections)("rejects %s with invalid_upload and writes nothing", async (_name, build, reason) => {
    const u = await realUser();
    const id = await newSite(u, `media-rej-${++counter}`);
    const res = await upload(u, id, build(counter * 100));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "invalid_upload", reason });
    expect(await keysOf(`sites/${id}/media/`)).toEqual([]);
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM media WHERE site_id = ?").bind(id).first<{ n: number }>();
    expect(n!.n).toBe(0);
  });

  it("rejects a body over 8 MiB with 413 media_too_large", async () => {
    const u = await realUser();
    const id = await newSite(u, "media-big");
    const mib3 = 3 * 1024 * 1024;
    const res = await upload(u, id, form(1600, 900, [["w480", webp(1, mib3)], ["w960", webp(2, mib3)], ["w1600", webp(3, mib3)]]));
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ error: "media_too_large" });
    expect(await keysOf(`sites/${id}/media/`)).toEqual([]);
  });

  it("rejects a foreign Origin before anything else", async () => {
    const u = await realUser();
    const id = await newSite(u, "media-origin");
    const res = await upload(u, id, form(1600, 900, threeWebp(1)), { Origin: "https://evil.test" });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "forbidden_origin" });
    expect(await keysOf(`sites/${id}/media/`)).toEqual([]);
  });

  it("accepts multipart only on POST /sites/:id/media", async () => {
    const u = await realUser();
    const id = await newSite(u, "media-guard");
    for (const [method, path] of [
      ["PUT", `/sites/${id}`],
      ["POST", "/sites"],
      ["POST", `/sites/${id}/publish`],
      ["PUT", `/sites/${id}/media`],
      ["POST", `/sites/${id}/media/extra`],
    ] as const) {
      const res = await call(path, { method, headers: { cookie: u.cookie }, body: form(1600, 900, threeWebp(1)) });
      expect(res.status, `${method} ${path}`).toBe(415);
      expect(await res.json()).toEqual({ error: "unsupported_media_type" });
    }
    expect(await keysOf(`sites/${id}/media/`)).toEqual([]);
  });

  it("enforces the demo quota of 20 images across the user's sites", async () => {
    const d = await demoUser();
    const res = await api(d.cookie, "POST", "/sites", { name: "Demo" });
    expect(res.status).toBe(201);
    const id = ((await res.json()) as { site: { id: string } }).site.id;
    const now = Date.now();
    for (let i = 0; i < 20; i++) {
      await env.DB.prepare(
        "INSERT INTO media (id, site_id, ext, width, height, widths, bytes, created_at) VALUES (?, ?, 'webp', 480, 300, '[480]', 10, ?)",
      )
        .bind(i.toString(16).padStart(24, "0"), id, now)
        .run();
    }
    const over = await upload(d, id, form(1600, 900, threeWebp(7)));
    expect(over.status).toBe(403);
    expect(await over.json()).toEqual({ error: "media_limit" });
    expect(await keysOf(`sites/${id}/media/`)).toEqual([]);
  });

  it("enforces the real-user quota of 500 images per site", async () => {
    const u = await realUser();
    const id = await newSite(u, "media-quota");
    const other = await newSite(u, "media-quota-2");
    const now = Date.now();
    const stmts = Array.from({ length: 500 }, (_, i) =>
      env.DB.prepare(
        "INSERT INTO media (id, site_id, ext, width, height, widths, bytes, created_at) VALUES (?, ?, 'webp', 480, 300, '[480]', 10, ?)",
      ).bind(i.toString(16).padStart(24, "0"), id, now),
    );
    await env.DB.batch(stmts);
    const over = await upload(u, id, form(1600, 900, threeWebp(8)));
    expect(over.status).toBe(403);
    expect(await over.json()).toEqual({ error: "media_limit" });
    // Another site of the same user has its own quota.
    expect((await upload(u, other, form(1600, 900, threeWebp(8)))).status).toBe(201);
  });

  it("keeps a demo user at exactly 20 images under parallel uploads, with no orphan objects", async () => {
    const d = await demoUser();
    const res = await api(d.cookie, "POST", "/sites", { name: "Demo" });
    const id = ((await res.json()) as { site: { id: string } }).site.id;
    const now = Date.now();
    for (let i = 0; i < 15; i++) {
      await env.DB.prepare(
        "INSERT INTO media (id, site_id, ext, width, height, widths, bytes, created_at) VALUES (?, ?, 'webp', 480, 300, '[480]', 10, ?)",
      )
        .bind(i.toString(16).padStart(24, "0"), id, now)
        .run();
    }
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) => upload(d, id, form(1600, 900, threeWebp(100 + i * 10)))),
    );
    const statuses = results.map((r) => r.status);
    expect(statuses.filter((s) => s === 201).length).toBe(5);
    expect(statuses.filter((s) => s === 403).length).toBe(5);
    const rows = (await env.DB.prepare("SELECT id FROM media WHERE site_id = ?").bind(id).all<{ id: string }>()).results;
    expect(rows.length).toBe(20);
    const keys = await keysOf(`sites/${id}/media/`);
    expect(keys.length).toBe(15);
    const ids = new Set(rows.map((r) => r.id));
    for (const k of keys) expect(ids.has(/media\/([a-f0-9]{24})-/.exec(k)![1]!)).toBe(true);
  });

  it("returns 404 for another user's site", async () => {
    const a = await realUser();
    const b = await realUser();
    const id = await newSite(a, "media-owner");
    const up = await upload(a, id, form(1600, 900, threeWebp(3)));
    const { media } = (await up.json()) as { media: MediaItem };
    expect((await upload(b, id, form(1600, 900, threeWebp(4)))).status).toBe(404);
    expect((await api(b.cookie, "GET", `/sites/${id}/media`)).status).toBe(404);
    expect((await api(b.cookie, "DELETE", `/sites/${id}/media/${media.id}`)).status).toBe(404);
    expect((await keysOf(`sites/${id}/media/`)).length).toBe(3);
  });

  it("requires a session", async () => {
    const res = await call("/sites/whatever/media", { method: "POST", body: form(1600, 900, threeWebp(1)) });
    expect(res.status).toBe(401);
  });
});

describe("GET /sites/:id/media", () => {
  it("lists the site's media newest first", async () => {
    const u = await realUser();
    const id = await newSite(u, "media-list");
    const first = ((await (await upload(u, id, form(1600, 900, threeWebp(20)))).json()) as { media: MediaItem }).media;
    await new Promise((r) => setTimeout(r, 5));
    const second = ((await (await upload(u, id, form(800, 600, [["w800", jpeg(21)]]))).json()) as { media: MediaItem }).media;
    const res = await api(u.cookie, "GET", `/sites/${id}/media`);
    expect(res.status).toBe(200);
    const { media } = (await res.json()) as { media: MediaItem[] };
    expect(media.map((m) => m.id)).toEqual([second.id, first.id]);
    expect(media[1]).toEqual(first);
  });
});

describe("DELETE /sites/:id/media/:mediaId", () => {
  it("refuses while the document uses the image, deletes once it does not", async () => {
    const u = await realUser();
    const id = await newSite(u, "media-del");
    const { media } = (await (await upload(u, id, form(1600, 900, threeWebp(30)))).json()) as { media: MediaItem };

    type Doc = { pages: { sections: { type: string; props: Record<string, unknown> }[] }[] };
    const got = (await (await api(u.cookie, "GET", `/sites/${id}`)).json()) as { site: { document: Doc; updatedAt: number } };
    const doc = got.site.document;
    const hero = doc.pages[0]!.sections.find((s) => s.type === "hero")!;
    hero.props.image = { src: media.src, alt: "A photo", width: 1600, height: 900, widths: media.widths };
    const put = await api(u.cookie, "PUT", `/sites/${id}`, { document: doc, baseUpdatedAt: got.site.updatedAt });
    expect(put.status).toBe(200);
    const { updatedAt } = (await put.json()) as { updatedAt: number };

    const inUse = await api(u.cookie, "DELETE", `/sites/${id}/media/${media.id}`);
    expect(inUse.status).toBe(409);
    expect(await inUse.json()).toEqual({ error: "media_in_use" });
    expect((await keysOf(`sites/${id}/media/`)).length).toBe(3);
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM media WHERE site_id = ?").bind(id).first<{ n: number }>())!.n).toBe(1);

    delete hero.props.image;
    expect((await api(u.cookie, "PUT", `/sites/${id}`, { document: doc, baseUpdatedAt: updatedAt })).status).toBe(200);
    const del = await api(u.cookie, "DELETE", `/sites/${id}/media/${media.id}`);
    expect(del.status).toBe(204);
    expect(await keysOf(`sites/${id}/media/`)).toEqual([]);
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM media WHERE site_id = ?").bind(id).first<{ n: number }>())!.n).toBe(0);
    expect((await api(u.cookie, "DELETE", `/sites/${id}/media/${media.id}`)).status).toBe(404);
  });

  it("returns 404 for an unknown or malformed id", async () => {
    const u = await realUser();
    const id = await newSite(u, "media-del-404");
    expect((await api(u.cookie, "DELETE", `/sites/${id}/media/${"a".repeat(24)}`)).status).toBe(404);
    expect((await api(u.cookie, "DELETE", `/sites/${id}/media/not-an-id`)).status).toBe(404);
  });
});

describe("GET|HEAD /media/:siteId/:file", () => {
  it("serves the stored bytes with immutable caching and safety headers", async () => {
    const u = await realUser();
    const id = await newSite(u, "media-public");
    const files = threeWebp(40);
    const { media } = (await (await upload(u, id, form(1600, 900, files))).json()) as { media: MediaItem };

    const res = await call(`/media/${id}/${media.id}-960.webp`, { headers: { Origin: "https://someone.test" } });
    expect(res.status).toBe(200);
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(files[1]![1]);
    expect(res.headers.get("Content-Type")).toBe("image/webp");
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=31536000, immutable");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Cross-Origin-Resource-Policy")).toBe("cross-origin");
    expect(res.headers.get("ETag")).toBeTruthy();
    expect(res.headers.get("Access-Control-Allow-Credentials")).toBeNull();

    const head = await call(`/media/${id}/${media.id}-960.webp`, { method: "HEAD" });
    expect(head.status).toBe(200);
    expect(head.headers.get("Content-Type")).toBe("image/webp");
    expect(head.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(head.body).toBeNull();
  });

  it("returns 404 for bad names, escapes and missing files", async () => {
    const u = await realUser();
    const id = await newSite(u, "media-public-404");
    const { media } = (await (await upload(u, id, form(1600, 900, threeWebp(50)))).json()) as { media: MediaItem };
    await env.SITES.put(`sites/${id}/deploys/x/index.html`, "<h1>secret</h1>");
    for (const path of [
      `/media/${id}/../x`,
      `/media/${id}/%2e%2e%2fdeploys%2fx%2findex.html`,
      `/media/%2e%2e/${media.id}-960.webp`,
      `/media/${id}%2fmedia/${media.id}-960.webp`,
      `/media/${id}/${media.id.toUpperCase()}-960.webp`,
      `/media/${id}/${media.id}-960.WEBP`,
      `/media/${id}/${media.id}-2400.webp`,
      `/media/other-site/${media.id}-960.webp`,
    ]) {
      const res = await call(path);
      expect(res.status, path).toBe(404);
    }
  });
});
