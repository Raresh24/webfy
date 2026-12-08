import { describe, expect, it } from "vitest";
import type { ProdConfig } from "../src/prod-config";
import { runSmoke } from "../src/smoke";

const cfg: ProdConfig = {
  appDomain: "usewebfy.dev",
  sitesDomain: "webfy.page",
  appUrl: "https://app.usewebfy.dev",
  apiUrl: "https://api.usewebfy.dev",
  d1Id: "3f2a9c1e-7b4d-4e6a-9a1b-5c8d2e0f4a71",
};

type Handler = (req: { url: string; method: string; headers: Headers }) => Response;

function good(): Record<string, Handler> {
  return {
    "GET https://api.usewebfy.dev/health": () => Response.json({ ok: true }),
    "OPTIONS https://api.usewebfy.dev/auth/me": () =>
      new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": cfg.appUrl,
          "access-control-allow-credentials": "true",
        },
      }),
    "GET https://app.usewebfy.dev/": () =>
      new Response('<html><div id="root"></div></html>', {
        headers: { "content-type": "text/html; charset=utf-8", "x-frame-options": "DENY" },
      }),
    "GET https://app.usewebfy.dev/sites/smoke-check/edit": () =>
      new Response('<div id="root"></div>', { headers: { "content-type": "text/html" } }),
    "GET https://webfy.page/": () =>
      new Response(null, { status: 308, headers: { location: "https://app.usewebfy.dev/" } }),
    "GET https://webfy-smoke-not-a-site.webfy.page/": () =>
      new Response("Not found", { status: 404, headers: { "content-security-policy": "default-src 'none'" } }),
  };
}

function fakeFetch(routes: Record<string, Handler>, calls: string[] = []): typeof fetch {
  return (async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    calls.push(`${method} ${url}`);
    const h = routes[`${method} ${url}`];
    if (!h) throw new Error(`unexpected ${method} ${url}`);
    return h({ url, method, headers: new Headers(init?.headers) });
  }) as typeof fetch;
}

const opts = { retries: 3, delayMs: 0 };

describe("runSmoke", () => {
  it("passes all six checks", async () => {
    const checks = await runSmoke(cfg, fakeFetch(good()), opts);
    expect(checks).toHaveLength(6);
    expect(checks.filter((c) => !c.ok)).toEqual([]);
  });

  it("retries a 503 until it succeeds", async () => {
    const calls: string[] = [];
    let n = 0;
    const routes = good();
    routes["GET https://api.usewebfy.dev/health"] = () =>
      ++n <= 2 ? new Response("down", { status: 503 }) : Response.json({ ok: true });
    const checks = await runSmoke(cfg, fakeFetch(routes, calls), opts);
    expect(checks[0]!.ok).toBe(true);
    expect(calls.filter((c) => c === "GET https://api.usewebfy.dev/health")).toHaveLength(3);
  });

  it("fails CORS on a wrong origin without echoing it", async () => {
    const routes = good();
    routes["OPTIONS https://api.usewebfy.dev/auth/me"] = () =>
      new Response(null, {
        status: 204,
        headers: { "access-control-allow-origin": "https://evil.example", "access-control-allow-credentials": "true" },
      });
    const checks = await runSmoke(cfg, fakeFetch(routes), opts);
    expect(checks[1]!.ok).toBe(false);
    expect(checks[1]!.detail).not.toContain("evil.example");
  });

  it("fails when the SPA path returns 404", async () => {
    const routes = good();
    routes["GET https://app.usewebfy.dev/sites/smoke-check/edit"] = () => new Response("nope", { status: 404 });
    const checks = await runSmoke(cfg, fakeFetch(routes), opts);
    expect(checks[3]!.ok).toBe(false);
  });

  it("fails when the apex returns 200", async () => {
    const routes = good();
    routes["GET https://webfy.page/"] = () => new Response("hi");
    const checks = await runSmoke(cfg, fakeFetch(routes), opts);
    expect(checks[4]!.ok).toBe(false);
  });

  it("fails editor without X-Frame-Options and unknown slug without CSP", async () => {
    const routes = good();
    routes["GET https://app.usewebfy.dev/"] = () =>
      new Response('<div id="root"></div>', { headers: { "content-type": "text/html" } });
    routes["GET https://webfy-smoke-not-a-site.webfy.page/"] = () => new Response("Not found", { status: 404 });
    const checks = await runSmoke(cfg, fakeFetch(routes), opts);
    expect(checks[2]!.ok).toBe(false);
    expect(checks[5]!.ok).toBe(false);
  });

  it("reports a network failure after retries", async () => {
    let calls = 0;
    const f = (async () => {
      calls++;
      throw new Error("boom");
    }) as unknown as typeof fetch;
    const checks = await runSmoke(cfg, f, opts);
    expect(checks.every((c) => !c.ok)).toBe(true);
    expect(checks[0]!.detail).toContain("network");
    expect(calls).toBe(6 * 3);
  });
});
