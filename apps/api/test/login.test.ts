import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import worker from "../src/index";
import { hashSessionId } from "../src/auth/session";

const call = (path: string, init?: RequestInit) =>
  worker.fetch(new Request(`http://localhost${path}`, init), env, {} as ExecutionContext);

const json = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

async function registerUser(email: string, password = "password1"): Promise<void> {
  const res = await call("/admin/invites", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer test-admin" },
    body: "{}",
  });
  const code = ((await res.json()) as { codes: string[] }).codes[0]!;
  const reg = await call("/auth/register", json({ email, password, inviteCode: code }));
  expect(reg.status).toBe(201);
}

const login = (email: string, password: string) => call("/auth/login", json({ email, password }));
const sidOf = (res: Response) => /__Host-webfy_session=([^;]+)/.exec(res.headers.get("set-cookie")!)![1]!;
const me = (cookie?: string) => call("/auth/me", cookie ? { headers: { cookie } } : undefined);

describe("auth login/logout/me", () => {
  it("logs in with a normalized email and sets the session cookie", async () => {
    await registerUser("rares@x.com");
    const res = await login("  RARES@x.com", "password1");
    expect(res.status).toBe(200);
    const body = (await res.json()) as { user: { id: string; email: string; isDemo: boolean } };
    expect(body.user.email).toBe("rares@x.com");
    expect(body.user.isDemo).toBe(false);
    const cookie = res.headers.get("set-cookie")!;
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain("Max-Age=2592000");
    expect(cookie).not.toContain("Domain=");
  });

  it("returns the same 401 for wrong password and unknown email", async () => {
    await registerUser("l2@x.com");
    const bad = await login("l2@x.com", "wrongpass1");
    const unknown = await login("nobody@x.com", "password1");
    for (const r of [bad, unknown]) {
      expect(r.status).toBe(401);
      expect(await r.json()).toEqual({ error: "invalid_credentials" });
    }
  });

  it("rejects malformed login bodies with 400", async () => {
    const res = await call("/auth/login", json({ email: "a@x.com" }));
    expect(res.status).toBe(400);
  });

  it("does not let demo users log in with a password", async () => {
    await env.DB.prepare(
      "INSERT INTO users (id, email, password_hash, is_demo, created_at, expires_at) VALUES ('demo1', 'demo1@x.com', NULL, 1, ?, ?)",
    ).bind(Date.now(), Date.now() + 1000).run();
    const res = await login("demo1@x.com", "password1");
    expect(res.status).toBe(401);
  });

  it("GET /auth/me returns the user with a valid cookie, 401 without", async () => {
    await registerUser("m1@x.com");
    const sid = sidOf(await login("m1@x.com", "password1"));
    const ok = await me(`__Host-webfy_session=${sid}`);
    expect(ok.status).toBe(200);
    expect(((await ok.json()) as { user: { email: string } }).user.email).toBe("m1@x.com");
    const none = await me();
    expect(none.status).toBe(401);
    expect(await none.json()).toEqual({ error: "unauthorized" });
  });

  it("logout deletes the session, clears the cookie, and the cookie stops working", async () => {
    await registerUser("o1@x.com");
    const sid = sidOf(await login("o1@x.com", "password1"));
    const out = await call("/auth/logout", { method: "POST", headers: { cookie: `__Host-webfy_session=${sid}` } });
    expect(out.status).toBe(204);
    const set = out.headers.get("set-cookie")!;
    expect(set).toContain("Max-Age=0");
    expect(set).toContain("HttpOnly");
    expect(set).not.toContain("Domain=");
    expect(await env.DB.prepare("SELECT id FROM sessions WHERE id = ?").bind(sid).first()).toBeNull();
    expect((await me(`__Host-webfy_session=${sid}`)).status).toBe(401);
  });

  it("logout is idempotent without a session", async () => {
    const out = await call("/auth/logout", { method: "POST" });
    expect(out.status).toBe(204);
    expect(out.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("garbage cookie gives 401, not 500", async () => {
    for (const c of ["__Host-webfy_session=garbage", "__Host-webfy_session=", "__Host-webfy_session=%E0%A4%A"]) {
      const res = await me(c);
      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ error: "unauthorized" });
    }
  });

  it("rejects an expired session row", async () => {
    await registerUser("e1@x.com");
    const sid = sidOf(await login("e1@x.com", "password1"));
    await env.DB.prepare("UPDATE sessions SET expires_at = ? WHERE id = ?").bind(Date.now() - 1000, await hashSessionId(sid)).run();
    expect((await me(`__Host-webfy_session=${sid}`)).status).toBe(401);
  });

  it("rejects a session whose user has expired", async () => {
    await env.DB.prepare(
      "INSERT INTO users (id, email, password_hash, is_demo, created_at, expires_at) VALUES ('demo2', NULL, NULL, 1, ?, ?)",
    ).bind(Date.now() - 5000, Date.now() - 1000).run();
    await env.DB.prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, 'demo2', ?)")
      .bind(await hashSessionId("s-demo2"), Date.now() + 100000).run();
    expect((await me("__Host-webfy_session=s-demo2")).status).toBe(401);
  });
});

describe("hashed sessions", () => {
  it("stores only the SHA-256 of the cookie value, looks up by hash, and logout deletes the row", async () => {
    await registerUser("hash1@x.com");
    const res = await login("hash1@x.com", "password1");
    const sid = sidOf(res);
    const hashed = await hashSessionId(sid);
    expect(hashed).toMatch(/^[0-9a-f]{64}$/);
    const count = async (id: string) =>
      (await env.DB.prepare("SELECT COUNT(*) AS n FROM sessions WHERE id = ?").bind(id).first<{ n: number }>())!.n;
    expect(await count(sid)).toBe(0);
    expect(await count(hashed)).toBe(1);

    const cookie = `__Host-webfy_session=${sid}`;
    expect((await me(cookie)).status).toBe(200);
    const out = await call("/auth/logout", { method: "POST", headers: { cookie } });
    expect(out.status).toBe(204);
    expect(await count(hashed)).toBe(0);
    expect((await me(cookie)).status).toBe(401);
  });

  it("hashes to the known SHA-256 hex of the UTF-8 string", async () => {
    expect(await hashSessionId("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});
