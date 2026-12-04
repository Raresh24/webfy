import { env } from "cloudflare:workers";
import { beforeAll, describe, expect, it } from "vitest";
import worker from "../src/index";

const HOST = "http://alice.webfy.localhost:8788";

async function seed(slug: string, id: string, opts: { deploy?: string | null; demo?: boolean; expiresAt?: number } = {}) {
  const owner = `u-${id}`;
  const demo = opts.demo ?? false;
  await env.DB.prepare("INSERT INTO users (id, is_demo, created_at, expires_at) VALUES (?, ?, 0, ?)")
    .bind(owner, demo ? 1 : 0, demo ? (opts.expiresAt ?? Date.now() + 3_600_000) : null)
    .run();
  await env.DB.prepare(
    "INSERT INTO sites (id, owner_id, slug, name, document, updated_at, created_at, active_deploy_id) VALUES (?, ?, ?, 'n', '{}', 0, 0, ?)",
  )
    .bind(id, owner, slug, opts.deploy === undefined ? "d" : opts.deploy)
    .run();
}

beforeAll(async () => {
  await seed("alice", "f1");
  await seed("rl", "f2");
  await seed("hp", "f3");
  await seed("hostile", "f4");
  await seed("draft", "f5", { deploy: null });
  await seed("demo-live", "f6", { demo: true });
  await seed("demo-old", "f7", { demo: true, expiresAt: Date.now() - 1000 });
  await seed("cap-real", "f8");
  await seed("cap-demo", "f9", { demo: true });
});

function post(slug: string, fields: Record<string, string> | string, headers: Record<string, string> = {}, path = "/_webfy/forms") {
  const body = typeof fields === "string" ? fields : new URLSearchParams(fields).toString();
  return worker.fetch(
    new Request(`http://${slug}.webfy.localhost:8788${path}`, {
      method: "POST",
      body,
      headers: { "content-type": "application/x-www-form-urlencoded", ...headers },
    }),
    env,
  );
}
const valid = { name: "  Ann ", email: " ann@example.com ", message: " Hello ", page: "/", company_website: "" };
const rows = async (siteId: string) =>
  (await env.DB.prepare("SELECT * FROM form_submissions WHERE site_id = ?").bind(siteId).all<Record<string, unknown>>()).results;
const count = async (siteId: string) => (await rows(siteId)).length;

describe("contact form endpoint", () => {
  it("redirects html clients and stores trimmed values", async () => {
    const res = await post("alice", valid, { accept: "text/html" });
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/_webfy/sent/");
    expect(res.headers.get("content-security-policy")).toContain("default-src 'self'");
    const r = await rows("f1");
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ name: "Ann", email: "ann@example.com", message: "Hello", page: "/" });
  });

  it("returns json to json clients", async () => {
    const res = await post("alice", valid, { accept: "application/json" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("fakes success for a filled honeypot and stores nothing", async () => {
    const res = await post("hp", { ...valid, company_website: "http://spam" }, { accept: "text/html" });
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/_webfy/sent/");
    expect(await count("f3")).toBe(0);
    const j = await post("hp", { ...valid, company_website: "x" }, { accept: "application/json" });
    expect(await j.json()).toEqual({ ok: true });
  });

  it("rate limits to 5 per 10 minutes per ip and site, hashing the ip", async () => {
    const h = { "cf-connecting-ip": "1.2.3.4", accept: "text/html" };
    for (let i = 0; i < 5; i++) expect((await post("rl", valid, h)).status).toBe(303);
    const sixth = await post("rl", valid, h);
    expect(sixth.status).toBe(429);
    expect(await sixth.text()).toContain("You've sent several messages in a short time. Please try again in a few minutes.");
    expect(await count("f2")).toBe(5);
    expect((await post("rl", valid, { ...h, "cf-connecting-ip": "5.6.7.8" })).status).toBe(303);
    const log = (await env.DB.prepare("SELECT key FROM form_log").all<{ key: string }>()).results;
    expect(log.length).toBeGreaterThan(0);
    for (const l of log) {
      expect(l.key).toMatch(/^[0-9a-f]{32}$/);
      expect(l.key).not.toContain("1.2.3.4");
    }
    const j = await post("rl", valid, { ...h, accept: "application/json" });
    expect(j.status).toBe(429);
    expect(await j.json()).toEqual({ error: "too_many_messages" });
  });

  it("stores hostile text verbatim and never echoes input", async () => {
    const xss = "<script>alert(1)</script>";
    const ok = await post("hostile", { ...valid, name: xss }, { accept: "text/html", "cf-connecting-ip": "9.9.9.1" });
    expect(ok.status).toBe(303);
    expect((await rows("f4"))[0]!.name).toBe(xss);

    const cases: Record<string, string>[] = [
      { ...valid, message: "x".repeat(5001) },
      { ...valid, email: "a@b" },
      { ...valid, page: "//evil.com/" },
      { ...valid, page: "javascript:alert(1)" },
      { ...valid, name: "   " },
    ];
    let i = 0;
    for (const c of cases) {
      const ip = { "cf-connecting-ip": `9.9.9.${10 + i++}` };
      const res = await post("hostile", { ...c, name: c.name === "   " ? c.name : xss }, { accept: "application/json", ...ip });
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "invalid_form" });
      const html = await post("hostile", { ...c, name: c.name === "   " ? c.name : xss }, { accept: "text/html", ...ip });
      expect(html.status).toBe(400);
      const body = await html.text();
      expect(body).toContain("Please fill in your name, a valid email address and a message.");
      expect(body).toContain('href="/"');
      expect(body).not.toContain("<script>");
      expect(body).not.toContain("evil.com");
      expect(body).not.toContain("javascript:");
    }
    expect(await count("f4")).toBe(1);
  });

  it("uses a valid page for the back link", async () => {
    const res = await post("hostile", { ...valid, email: "bad", page: "/about/" }, { accept: "text/html", "cf-connecting-ip": "9.9.9.99" });
    expect(await res.text()).toContain('href="/about/"');
  });

  it("rejects non urlencoded bodies with 415", async () => {
    const mp = await post("hostile", "x", { "content-type": "multipart/form-data; boundary=x" });
    expect(mp.status).toBe(415);
    const js = await post("hostile", JSON.stringify(valid), { "content-type": "application/json", accept: "application/json" });
    expect(js.status).toBe(415);
    expect(await js.json()).toEqual({ error: "unsupported_media_type" });
    expect(await count("f4")).toBe(1);
  });

  it("rejects oversized bodies with 413", async () => {
    const res = await post("hostile", "message=" + "a".repeat(17 * 1024), { accept: "application/json" });
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ error: "payload_too_large" });
    const chunked = await worker.fetch(
      new Request("http://hostile.webfy.localhost:8788/_webfy/forms", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", "content-length": "10" },
        body: "message=" + "a".repeat(17 * 1024),
      }),
      env,
    );
    expect(chunked.status).toBe(413);
  });

  it("checks Origin", async () => {
    const bad = await post("hostile", valid, { origin: "https://evil.test", accept: "application/json" });
    expect(bad.status).toBe(403);
    expect(await bad.json()).toEqual({ error: "forbidden_origin" });
    const good = await post("hostile", valid, { origin: "http://hostile.webfy.localhost:8788", accept: "application/json", "cf-connecting-ip": "9.9.9.77" });
    expect(good.status).toBe(200);
  });

  it("accepts nothing for unpublished, expired or reserved sites", async () => {
    expect((await post("draft", valid)).status).toBe(404);
    expect((await post("demo-old", valid)).status).toBe(404);
    expect((await post("www", valid)).status).toBe(404);
    expect(await count("f5")).toBe(0);
    expect(await count("f7")).toBe(0);
  });

  it("other paths and methods stay as before", async () => {
    expect((await post("alice", valid, {}, "/")).status).toBe(405);
    const put = await worker.fetch(new Request(`${HOST}/_webfy/forms`, { method: "PUT" }), env);
    expect(put.status).toBe(405);
  });

  it("caps the inbox at 20 for demo and 1000 for real sites", async () => {
    const ins = (id: string, n: number) =>
      env.DB.batch(
        Array.from({ length: n }, (_, i) =>
          env.DB.prepare("INSERT INTO form_submissions (id, site_id, page, name, email, message, created_at) VALUES (?, ?, '/', 'n', 'a@b.co', 'm', 0)").bind(`${id}-${i}`, id),
        ),
      );
    await ins("f9", 20);
    const d = await post("cap-demo", valid, { accept: "application/json" });
    expect(d.status).toBe(503);
    expect(await d.json()).toEqual({ error: "inbox_full" });
    await ins("f8", 1000);
    const r = await post("cap-real", valid, { accept: "text/html" });
    expect(r.status).toBe(503);
    expect(await r.text()).toContain("This site can't take more messages right now. Please try again later.");
    expect(await count("f8")).toBe(1000);
    expect(await count("f9")).toBe(20);
  });
});
