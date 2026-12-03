import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import worker from "../src/index";

const call = (path: string, init?: RequestInit) =>
  worker.fetch(new Request(`http://localhost${path}`, init), env, {} as ExecutionContext);

const ORIGIN = "http://localhost:5173";

describe("cross-site protection on state-changing routes", () => {
  it("rejects a foreign Origin with 403 forbidden_origin before anything runs", async () => {
    const res = await call("/sites", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://evil.example" },
      body: JSON.stringify({ name: "X", slug: "evil-site" }),
    });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "forbidden_origin" });
  });

  it("rejects a foreign Origin on PUT/DELETE too, even without a body", async () => {
    for (const method of ["PUT", "DELETE", "POST"]) {
      const res = await call("/auth/logout", { method, headers: { origin: "https://evil.example" } });
      expect(res.status).toBe(403);
    }
  });

  it("rejects a text/plain body with 415 unsupported_media_type", async () => {
    const res = await call("/auth/login", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: JSON.stringify({ email: "a@b.co", password: "x" }),
    });
    expect(res.status).toBe(415);
    expect(await res.json()).toEqual({ error: "unsupported_media_type" });
  });

  it("rejects a body with no Content-Type with 415", async () => {
    const res = await call("/auth/login", { method: "POST", body: "{}" });
    expect(res.status).toBe(415);
  });

  it("accepts the editor's Origin with a JSON body", async () => {
    const res = await call("/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8", origin: ORIGIN },
      body: JSON.stringify({ email: "nobody@x.com", password: "password1" }),
    });
    expect(res.status).toBe(401);
  });

  it("treats Content-Length: 0 as body-less (browsers send it on empty POSTs such as logout)", async () => {
    const res = await call("/auth/logout", {
      method: "POST",
      headers: { origin: ORIGIN, "content-length": "0" },
      body: "",
    });
    expect(res.status).toBe(204);
  });

  it("allows body-less requests without Origin (logout) and does not touch GET", async () => {
    expect((await call("/auth/logout", { method: "POST" })).status).toBe(204);
    const get = await call("/health", { headers: { origin: "https://evil.example" } });
    expect(get.status).toBe(200);
  });
});
