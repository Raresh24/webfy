import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkProdConfig } from "./prod-config";

// tools/src -> repo root (not the cwd: pnpm --filter runs scripts in the package dir)
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

const paths = {
  api: "apps/api/wrangler.toml",
  sites: "apps/sites/wrangler.toml",
  editor: "apps/editor/wrangler.toml",
} as const;

const missing: string[] = [];
const files = { api: "", sites: "", editor: "" };
for (const key of ["api", "sites", "editor"] as const) {
  const p = join(root, paths[key]);
  if (existsSync(p)) files[key] = readFileSync(p, "utf8");
  else missing.push(`${paths[key]}: file is missing`);
}

const result = checkProdConfig(files);
if (missing.length > 0 || !result.ok) {
  const errors = [...missing, ...(result.ok ? [] : result.errors.filter((e) => !missing.some((m) => e.startsWith(m.split(":")[0]!))))];
  for (const e of errors) console.log(e);
  process.exit(1);
}
console.log(`APP_URL=${result.config.appUrl}`);
console.log(`API_URL=${result.config.apiUrl}`);
console.log(`SITES_DOMAIN=${result.config.sitesDomain}`);
