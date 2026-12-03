import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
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
