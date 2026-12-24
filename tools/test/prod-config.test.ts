import { describe, expect, it } from "vitest";
import { checkProdConfig } from "../src/prod-config";

const D1 = "3f2a9c1e-7b4d-4e6a-9a1b-5c8d2e0f4a71";

interface Opts {
  a?: string;
  s?: string;
  apiD1?: string;
  sitesD1?: string;
}

function valid(o: Opts = {}) {
  const A = o.a ?? "usewebfy.dev";
  const S = o.s ?? "webfy.page";
  const api = `
name = "webfy-api-dev"
[env.production]
name = "webfy-api"
[env.production.vars]
APP_ORIGIN = "https://app.${A}"
SITES_URL_TEMPLATE = "https://{slug}.${S}"
[[env.production.routes]]
pattern = "api.${A}"
custom_domain = true
[[env.production.d1_databases]]
binding = "DB"
database_id = "${o.apiD1 ?? D1}"
[env.production.assets]
directory = "../../packages/fonts/files"
binding = "FONTS"
run_worker_first = true
[env.production.triggers]
crons = ["17 * * * *"]
[env.production.observability]
enabled = true
`;
  const sites = `
name = "webfy-sites-dev"
[env.production]
name = "webfy-sites"
[env.production.vars]
ROOT_DOMAIN = "${S}"
APP_URL = "https://app.${A}"
[[env.production.routes]]
pattern = "*.${S}/*"
zone_name = "${S}"
[[env.production.routes]]
pattern = "${S}/*"
zone_name = "${S}"
[[env.production.d1_databases]]
binding = "DB"
database_id = "${o.sitesD1 ?? D1}"
[env.production.observability]
enabled = true
`;
  const editor = `
name = "webfy-editor-dev"
[env.production]
name = "webfy-editor"
[[env.production.routes]]
pattern = "app.${A}"
custom_domain = true
[env.production.assets]
directory = "dist"
not_found_handling = "single-page-application"
`;
  return { api, sites, editor };
}

function errors(files: { api: string; sites: string; editor: string }): string[] {
  const r = checkProdConfig(files);
  if (r.ok) throw new Error("expected failure");
  return r.errors;
}

describe("checkProdConfig", () => {
  it("accepts a valid config", () => {
    const r = checkProdConfig(valid());
    expect(r).toEqual({
      ok: true,
      config: {
        appDomain: "usewebfy.dev",
        sitesDomain: "webfy.page",
        appUrl: "https://app.usewebfy.dev",
        apiUrl: "https://api.usewebfy.dev",
        d1Id: D1,
      },
    });
  });

  it("accepts a single-domain setup", () => {
    expect(checkProdConfig(valid({ a: "webfy.dev", s: "webfy.dev" })).ok).toBe(true);
  });

  it("rejects a placeholder D1 id", () => {
    const f = valid({ apiD1: "PASTE-YOUR-D1-ID-HERE", sitesD1: "PASTE-YOUR-D1-ID-HERE" });
    expect(errors(f).join("\n")).toContain("database_id");
  });

  it("rejects an all-zeros D1 id", () => {
    const z = "00000000-0000-0000-0000-000000000000";
    expect(errors(valid({ apiD1: z, sitesD1: z })).join("\n")).toContain("database_id");
  });

  it("rejects different D1 ids", () => {
    const f = valid({ sitesD1: "4f2a9c1e-7b4d-4e6a-9a1b-5c8d2e0f4a72" });
    expect(errors(f).join("\n")).toContain("same D1");
  });

  it("rejects ENABLE_TEST_ROUTES in production vars", () => {
    const f = valid();
    f.api = f.api.replace("[env.production.vars]", '[env.production.vars]\nENABLE_TEST_ROUTES = "1"');
    expect(errors(f).join("\n")).toContain("ENABLE_TEST_ROUTES");
  });

  it("rejects a ROOT_DOMAIN mismatch", () => {
    const f = valid();
    f.sites = f.sites.replace('ROOT_DOMAIN = "webfy.page"', 'ROOT_DOMAIN = "other.page"');
    expect(errors(f).join("\n")).toContain("ROOT_DOMAIN");
  });

  it("rejects a missing apex route", () => {
    const f = valid();
    f.sites = f.sites.replace(
      '[[env.production.routes]]\npattern = "webfy.page/*"\nzone_name = "webfy.page"\n',
      "",
    );
    expect(errors(f).join("\n")).toContain("SITES_DOMAIN/*");
  });

  it("rejects an editor without SPA handling", () => {
    const f = valid();
    f.editor = f.editor.replace("single-page-application", "404-page");
    expect(errors(f).join("\n")).toContain("not_found_handling");
  });

  it("rejects an API that would serve the font files itself", () => {
    const f = valid();
    f.api = f.api.replace("run_worker_first = true\n", "");
    expect(errors(f).join("\n")).toContain("run_worker_first");
  });

  it("rejects missing crons and observability", () => {
    const f = valid();
    f.api = f.api.replace('crons = ["17 * * * *"]', "crons = []");
    f.sites = f.sites.replace("enabled = true", "enabled = false");
    const e = errors(f).join("\n");
    expect(e).toContain("crons");
    expect(e).toContain("observability");
  });

  it("rejects YOUR-DOMAIN anywhere", () => {
    const f = valid();
    f.editor += "\n# YOUR-DOMAIN\n";
    expect(errors(f).join("\n")).toContain("YOUR-DOMAIN");
  });

  it("reports invalid TOML without throwing", () => {
    const f = valid();
    f.sites = "this is = = not toml";
    const e = errors(f);
    expect(e.filter((x) => x.includes("sites/wrangler.toml") && x.includes("TOML"))).toHaveLength(1);
  });

  it("reports an empty (missing) file", () => {
    const f = valid();
    f.editor = "";
    expect(errors(f).join("\n")).toContain("editor/wrangler.toml");
  });
});
