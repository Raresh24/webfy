import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkProdConfig, readProdFiles } from "./prod-config";
import { runSmoke } from "./smoke";

// tools/src -> repo root (not the cwd: pnpm --filter runs scripts in the package dir)
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

const { files, missing } = readProdFiles(root);
const result = checkProdConfig(files);
if (missing.length > 0 || !result.ok) {
  const errors = [...missing, ...(result.ok ? [] : result.errors.filter((e) => !missing.some((m) => e.startsWith(m.split(":")[0]!))))];
  for (const e of errors) console.log(e);
  process.exit(1);
}

const checks = await runSmoke(result.config, fetch, { retries: 18, delayMs: 10_000 });
for (const c of checks) console.log(`${c.ok ? "✓" : "✗"} ${c.name} ${c.url} ${c.detail}`);
if (checks.some((c) => !c.ok)) process.exit(1);
