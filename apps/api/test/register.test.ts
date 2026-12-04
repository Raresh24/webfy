import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { hashSessionId } from "../src/auth/session";
import worker from "../src/index";

const call = (path: string, init?: RequestInit) =>
  worker.fetch(new Request(`http://localhost${path}`, init), env, {} as ExecutionContext);

async function newCode(): Promise<string> {
  const res = await call("/admin/invites", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer test-admin" },
    body: "{}",
  });
  return ((await res.json()) as { codes: string[] }).codes[0]!;
}

const register = (body: unknown) =>
  call("/auth/register", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

describe("POST /auth/register", () => {
  it("registers with a valid invite and sets a host-only session cookie", async () => {
    const code = await newCode();
    const res = await register({ email: "a1@x.com", password: "password1", inviteCode: code });
    expect(res.status).toBe(201);
    const body = (await res.json()) as { user: { id: string; email: string; isDemo: boolean } };
    expect(body.user.email).toBe("a1@x.com");
    expect(body.user.isDemo).toBe(false);
    const cookie = res.headers.get("set-cookie")!;
    expect(cookie).toContain("__Host-webfy_session=");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain("Max-Age=2592000");
    expect(cookie).not.toContain("Domain=");
    const sid = /__Host-webfy_session=([^;]+)/.exec(cookie)![1]!;
    const s = await env.DB.prepare("SELECT user_id FROM sessions WHERE id = ?").bind(await hashSessionId(sid)).first<{ user_id: string }>();
    expect(s?.user_id).toBe(body.user.id);
  });

  it("accepts an invite code typed in lowercase with surrounding spaces", async () => {
    const code = await newCode();
    const res = await register({ email: "f1@x.com", password: "password1", inviteCode: `  ${code.toLowerCase()} ` });
    expect(res.status).toBe(201);
  });

  it("rejects a reused invite with 403 invalid_invite", async () => {
    const code = await newCode();
    expect((await register({ email: "b1@x.com", password: "password1", inviteCode: code })).status).toBe(201);
    const res = await register({ email: "b2@x.com", password: "password1", inviteCode: code });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "invalid_invite" });
  });

  it("rejects an unknown invite", async () => {
    const res = await register({ email: "c1@x.com", password: "password1", inviteCode: "ZZZZZZZZZZ" });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "invalid_invite" });
  });

  it("lets exactly one of two concurrent registrations win, with no orphan user", async () => {
    const code = await newCode();
    const results = await Promise.all([
      register({ email: "d1@x.com", password: "password1", inviteCode: code }),
      register({ email: "d2@x.com", password: "password1", inviteCode: code }),
    ]);
    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 403]);
    const { results: rows } = await env.DB.prepare("SELECT email FROM users WHERE email IN ('d1@x.com','d2@x.com')").all();
    expect(rows).toHaveLength(1);
  });

  it("normalizes email and treats case/space variants as the same account", async () => {
    const c1 = await newCode();
    const res = await register({ email: " Rares@X.com ", password: "password1", inviteCode: c1 });
    expect(res.status).toBe(201);
    expect(((await res.json()) as { user: { email: string } }).user.email).toBe("rares@x.com");
    const c2 = await newCode();
    const dup = await register({ email: "rares@x.com", password: "password1", inviteCode: c2 });
    expect(dup.status).toBe(409);
    expect(await dup.json()).toEqual({ error: "email_taken" });
    // the invite was not burned by the 409
    const ok = await register({ email: "rares2@x.com", password: "password1", inviteCode: c2 });
    expect(ok.status).toBe(201);
  });

  it("rejects short passwords, bad emails and malformed bodies with 400", async () => {
    const code = await newCode();
    for (const body of [
      { email: "e1@x.com", password: "short", inviteCode: code },
      { email: "not-an-email", password: "password1", inviteCode: code },
      { email: "e1@x.com", password: "password1" },
    ]) {
      const res = await register(body);
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "invalid_request" });
    }
    const bad = await call("/auth/register", { method: "POST", headers: { "content-type": "application/json" }, body: "{nope" });
    expect(bad.status).toBe(400);
  });
});
