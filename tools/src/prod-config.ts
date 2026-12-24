import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "smol-toml";

export interface ProdConfig {
  appDomain: string;
  sitesDomain: string;
  appUrl: string;
  apiUrl: string;
  d1Id: string;
}

type Obj = Record<string, unknown>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const HOSTNAME = /^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const PLACEHOLDERS = ["YOUR-DOMAIN", "example.com", "PASTE-YOUR"];

const FILES = {
  api: "apps/api/wrangler.toml",
  sites: "apps/sites/wrangler.toml",
  editor: "apps/editor/wrangler.toml",
} as const;

function isObj(v: unknown): v is Obj {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function get(o: unknown, ...path: string[]): unknown {
  let cur = o;
  for (const k of path) {
    if (!isObj(cur)) return undefined;
    cur = cur[k];
  }
  return cur;
}

function hasRoute(prod: unknown, want: Obj): boolean {
  const routes = get(prod, "routes");
  if (!Array.isArray(routes)) return false;
  return routes.some((r) => isObj(r) && Object.entries(want).every(([k, v]) => r[k] === v));
}

export function checkProdConfig(files: { api: string; sites: string; editor: string }): {
  ok: true;
  config: ProdConfig;
} | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const parsed: Partial<Record<keyof typeof FILES, Obj>> = {};

  for (const key of ["api", "sites", "editor"] as const) {
    const text = files[key];
    for (const p of PLACEHOLDERS) {
      if (text.includes(p)) errors.push(`${FILES[key]}: still contains placeholder "${p}"`);
    }
    try {
      parsed[key] = parse(text) as Obj;
    } catch (e) {
      errors.push(`${FILES[key]}: invalid TOML (${e instanceof Error ? e.message.split("\n")[0] : String(e)})`);
    }
  }

  const api = parsed.api && get(parsed.api, "env", "production");
  const sites = parsed.sites && get(parsed.sites, "env", "production");
  const editor = parsed.editor && get(parsed.editor, "env", "production");
  for (const key of ["api", "sites", "editor"] as const) {
    if (parsed[key] && !isObj(get(parsed[key], "env", "production"))) {
      errors.push(`${FILES[key]}: missing [env.production] section`);
    }
  }

  // Without this, Cloudflare serves the font files on the API's own address before the worker is asked.
  if (isObj(api) && get(api, "assets", "run_worker_first") !== true) {
    errors.push(`${FILES.api}: env.production.assets.run_worker_first must be true`);
  }

  // Domains
  let appDomain = "";
  let sitesDomain = "";
  const appOrigin = get(api, "vars", "APP_ORIGIN");
  if (isObj(api)) {
    const m = typeof appOrigin === "string" ? /^https:\/\/app\.(.+)$/.exec(appOrigin) : null;
    if (m && HOSTNAME.test(m[1]!)) appDomain = m[1]!;
    else errors.push(`${FILES.api}: env.production.vars.APP_ORIGIN must be https://app.<domain>, got ${JSON.stringify(appOrigin)}`);

    const tpl = get(api, "vars", "SITES_URL_TEMPLATE");
    const t = typeof tpl === "string" ? /^https:\/\/\{slug\}\.(.+)$/.exec(tpl) : null;
    if (t && HOSTNAME.test(t[1]!)) sitesDomain = t[1]!;
    else errors.push(`${FILES.api}: env.production.vars.SITES_URL_TEMPLATE must be https://{slug}.<domain>, got ${JSON.stringify(tpl)}`);

    if (appDomain && !hasRoute(api, { pattern: `api.${appDomain}`, custom_domain: true })) {
      errors.push(`${FILES.api}: env.production.routes must contain { pattern = "api.${appDomain}", custom_domain = true }`);
    }
    if (get(api, "vars", "ENABLE_TEST_ROUTES") !== undefined) {
      errors.push(`${FILES.api}: env.production.vars.ENABLE_TEST_ROUTES must not be set in production`);
    }
    const crons = get(api, "triggers", "crons");
    if (!Array.isArray(crons) || crons.length === 0) {
      errors.push(`${FILES.api}: env.production.triggers.crons must be a non-empty list`);
    }
    if (get(api, "observability", "enabled") !== true) {
      errors.push(`${FILES.api}: env.production.observability.enabled must be true`);
    }
  }

  if (isObj(sites)) {
    if (sitesDomain && get(sites, "vars", "ROOT_DOMAIN") !== sitesDomain) {
      errors.push(`${FILES.sites}: env.production.vars.ROOT_DOMAIN must be "${sitesDomain}" (the domain in the API's SITES_URL_TEMPLATE), got ${JSON.stringify(get(sites, "vars", "ROOT_DOMAIN"))}`);
    }
    if (appDomain && get(sites, "vars", "APP_URL") !== `https://app.${appDomain}`) {
      errors.push(`${FILES.sites}: env.production.vars.APP_URL must be "https://app.${appDomain}", got ${JSON.stringify(get(sites, "vars", "APP_URL"))}`);
    }
    if (sitesDomain) {
      if (!hasRoute(sites, { pattern: `*.${sitesDomain}/*`, zone_name: sitesDomain })) {
        errors.push(`${FILES.sites}: env.production.routes must contain { pattern = "*.${sitesDomain}/*", zone_name = "${sitesDomain}" }`);
      }
      if (!hasRoute(sites, { pattern: `${sitesDomain}/*`, zone_name: sitesDomain })) {
        errors.push(`${FILES.sites}: env.production.routes must contain the apex route { pattern = "${sitesDomain}/*", zone_name = "${sitesDomain}" } (SITES_DOMAIN/*)`);
      }
    }
    if (get(sites, "observability", "enabled") !== true) {
      errors.push(`${FILES.sites}: env.production.observability.enabled must be true`);
    }
  }

  if (isObj(editor)) {
    if (appDomain && !hasRoute(editor, { pattern: `app.${appDomain}`, custom_domain: true })) {
      errors.push(`${FILES.editor}: env.production.routes must contain { pattern = "app.${appDomain}", custom_domain = true }`);
    }
    if (get(editor, "assets", "not_found_handling") !== "single-page-application") {
      errors.push(`${FILES.editor}: env.production.assets.not_found_handling must be "single-page-application"`);
    }
  }

  // D1
  const ids: Partial<Record<"api" | "sites", string>> = {};
  for (const [key, prod] of [["api", api], ["sites", sites]] as const) {
    if (!isObj(prod)) continue;
    const dbs = get(prod, "d1_databases");
    const id = Array.isArray(dbs) && isObj(dbs[0]) ? dbs[0].database_id : undefined;
    if (typeof id !== "string" || !UUID.test(id) || /^[0-]+$/.test(id)) {
      errors.push(`${FILES[key]}: env.production.d1_databases[0].database_id must be a real D1 UUID, got ${JSON.stringify(id)}`);
    } else {
      ids[key] = id;
    }
  }
  if (ids.api && ids.sites && ids.api !== ids.sites) {
    errors.push(`${FILES.api} and ${FILES.sites}: env.production.d1_databases[0].database_id must be the same D1 database id`);
  }

  if (errors.length > 0 || !ids.api) return { ok: false, errors };
  return {
    ok: true,
    config: {
      appDomain,
      sitesDomain,
      appUrl: `https://app.${appDomain}`,
      apiUrl: `https://api.${appDomain}`,
      d1Id: ids.api,
    },
  };
}

/** Reads the three wrangler files relative to the repo root; missing files are reported, not thrown. */
export function readProdFiles(root: string): { files: { api: string; sites: string; editor: string }; missing: string[] } {
  const missing: string[] = [];
  const files = { api: "", sites: "", editor: "" };
  for (const key of ["api", "sites", "editor"] as const) {
    const p = join(root, FILES[key]);
    if (existsSync(p)) files[key] = readFileSync(p, "utf8");
    else missing.push(`${FILES[key]}: file is missing`);
  }
  return { files, missing };
}

/** Reads and checks the production config; missing files are reported once, not as follow-on errors. */
export function loadProdConfig(root: string): ReturnType<typeof checkProdConfig> {
  const { files, missing } = readProdFiles(root);
  const result = checkProdConfig(files);
  if (missing.length === 0) return result;
  const rest = result.ok ? [] : result.errors.filter((e) => !missing.some((m) => e.startsWith(m.split(":")[0]!)));
  return { ok: false, errors: [...missing, ...rest] };
}
