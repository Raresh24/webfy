import type { ProdConfig } from "./prod-config";

export interface Check {
  name: string;
  url: string;
  ok: boolean;
  detail: string;
}

interface Spec {
  name: string;
  url: string;
  method?: string;
  headers?: Record<string, string>;
  // What a healthy response looks like, appended to retry-exhausted details.
  expect: string;
  // Returns a failure detail, or null when the response is as expected.
  verify: (res: Response) => Promise<string | null> | string | null;
}

const ATTEMPT_TIMEOUT_MS = 10_000;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const isHtml = (res: Response) => (res.headers.get("content-type") ?? "").startsWith("text/html");

function specs(cfg: ProdConfig): Spec[] {
  return [
    {
      name: "api health",
      expect: "200 with { ok: true }",
      url: `${cfg.apiUrl}/health`,
      verify: async (res) => {
        if (res.status !== 200) return `status ${res.status}, expected 200`;
        const body = (await res.json().catch(() => null)) as { ok?: unknown } | null;
        return body?.ok === true ? null : "body is not { ok: true }";
      },
    },
    {
      name: "api cors preflight",
      expect: "CORS allow-origin = app origin, allow-credentials = true",
      url: `${cfg.apiUrl}/auth/me`,
      method: "OPTIONS",
      headers: { Origin: cfg.appUrl, "Access-Control-Request-Method": "GET" },
      verify: (res) => {
        if (res.headers.get("access-control-allow-origin") !== cfg.appUrl) {
          return "access-control-allow-origin is not the app origin";
        }
        if (res.headers.get("access-control-allow-credentials") !== "true") {
          return 'access-control-allow-credentials is not "true"';
        }
        return null;
      },
    },
    {
      name: "editor index",
      expect: "200 html with root div and x-frame-options DENY",
      url: `${cfg.appUrl}/`,
      verify: async (res) => {
        if (res.status !== 200) return `status ${res.status}, expected 200`;
        if (!isHtml(res)) return "content-type is not text/html";
        if (!(await res.text()).includes('<div id="root">')) return 'body lacks <div id="root">';
        if (res.headers.get("x-frame-options") !== "DENY") return "x-frame-options is not DENY";
        return null;
      },
    },
    {
      name: "editor spa fallback",
      expect: "200 text/html",
      url: `${cfg.appUrl}/sites/smoke-check/edit`,
      verify: (res) => {
        if (res.status !== 200) return `status ${res.status}, expected 200`;
        return isHtml(res) ? null : "content-type is not text/html";
      },
    },
    {
      name: "sites apex redirect",
      expect: "308 to the app",
      url: `https://${cfg.sitesDomain}/`,
      verify: (res) => {
        if (res.status !== 308) return `status ${res.status}, expected 308`;
        const loc = res.headers.get("location");
        return loc === `${cfg.appUrl}/` ? null : `location is ${loc ?? "missing"}, expected ${cfg.appUrl}/`;
      },
    },
    {
      name: "sites unknown slug",
      expect: "404 with content-security-policy",
      url: `https://webfy-smoke-not-a-site.${cfg.sitesDomain}/`,
      verify: (res) => {
        if (res.status !== 404) return `status ${res.status}, expected 404`;
        return res.headers.has("content-security-policy") ? null : "content-security-policy header missing";
      },
    },
  ];
}

async function runCheck(spec: Spec, fetchImpl: typeof fetch, attempts: number, delayMs: number): Promise<Check> {
  const base = { name: spec.name, url: spec.url };
  let detail = "";
  for (let i = 1; i <= attempts; i++) {
    let retry = false;
    try {
      const res = await fetchImpl(spec.url, {
        method: spec.method ?? "GET",
        headers: spec.headers,
        redirect: "manual",
        signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
      });
      if (res.status >= 500) {
        detail = `status ${res.status}`;
        retry = true;
        await res.body?.cancel().catch(() => undefined);
      } else {
        const failure = await spec.verify(res);
        await res.body?.cancel().catch(() => undefined);
        if (failure === null) return { ...base, ok: true, detail: `status ${res.status}` };
        return { ...base, ok: false, detail: failure };
      }
    } catch {
      detail = "network error";
      retry = true;
    }
    if (retry && i < attempts && delayMs > 0) await sleep(delayMs);
  }
  return { ...base, ok: false, detail: `${detail} after ${attempts} attempts, expected ${spec.expect}` };
}

export async function runSmoke(
  cfg: ProdConfig,
  fetchImpl: typeof fetch,
  opts: { retries?: number; delayMs?: number } = {},
): Promise<Check[]> {
  const attempts = Math.max(1, opts.retries ?? 18);
  const delayMs = opts.delayMs ?? 10_000;
  return Promise.all(specs(cfg).map((spec) => runCheck(spec, fetchImpl, attempts, delayMs)));
}
