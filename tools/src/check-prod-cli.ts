import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadProdConfig } from "./prod-config";

// tools/src -> repo root (not the cwd: pnpm --filter runs scripts in the package dir)
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

const result = loadProdConfig(root);
if (!result.ok) {
  for (const e of result.errors) console.log(e);
  process.exit(1);
}
console.log(`APP_URL=${result.config.appUrl}`);
console.log(`API_URL=${result.config.apiUrl}`);
console.log(`SITES_DOMAIN=${result.config.sitesDomain}`);
