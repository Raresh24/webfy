import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkProdConfig, readProdFiles } from "./prod-config";

// tools/src -> repo root (not the cwd: pnpm --filter runs scripts in the package dir)
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

const { files, missing } = readProdFiles(root);

const result = checkProdConfig(files);
if (missing.length > 0 || !result.ok) {
  const errors = [...missing, ...(result.ok ? [] : result.errors.filter((e) => !missing.some((m) => e.startsWith(m.split(":")[0]!))))];
  for (const e of errors) console.log(e);
  process.exit(1);
}
console.log(`APP_URL=${result.config.appUrl}`);
console.log(`API_URL=${result.config.apiUrl}`);
console.log(`SITES_DOMAIN=${result.config.sitesDomain}`);
