import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import worker from "../src/index";
import type { AppEnv } from "../src/env";
import { onError } from "../src/errors";

const call = (path: string, init?: RequestInit) =>
  worker.fetch(new Request(`http://localhost${path}`, init), env, {} as ExecutionContext);

describe("api skeleton", () => {
  it("GET /health returns ok", async () => {
    const res = await call("/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("malformed JSON becomes 400 invalid_request", async () => {
    const res = await call("/health/echo", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{not json",
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "invalid_request" });
  });

  it("echo route is 404 unless ENABLE_TEST_ROUTES is \"1\", even on webfy.localhost", async () => {
    const off = { ...env, ENABLE_TEST_ROUTES: undefined };
    const res = await worker.fetch(
      new Request("http://localhost/health/echo", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      }),
      off,
      {} as ExecutionContext,
    );
    expect(res.status).toBe(404);
  });

  it("unknown route returns 404 not_found", async () => {
    const res = await call("/nope");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "not_found" });
  });

  it("applies CORS for APP_ORIGIN with credentials", async () => {
    const res = await call("/health", { headers: { origin: "http://localhost:5173" } });
    expect(res.headers.get("access-control-allow-origin")).toBe("http://localhost:5173");
    expect(res.headers.get("access-control-allow-credentials")).toBe("true");
  });

  it("migration created the tables", async () => {
    const { results } = await env.DB.prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('users','invites','sessions','sites','demo_starts')",
    ).all();
    expect(results).toHaveLength(5);
  });

  it("maps a Hono HTTPException to http_<status>", async () => {
    const app = new Hono<AppEnv>().get("/teapot", () => {
      throw new HTTPException(418, { message: "short and stout" });
    });
    app.onError(onError);
    const res = await app.request("/teapot");
    expect(res.status).toBe(418);
    expect(await res.json()).toEqual({ error: "http_418" });
  });
});
