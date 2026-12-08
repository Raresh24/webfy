import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PILOT_IDS, renderGenerated, toFormeStyle } from "./import-forme";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const out = join(root, "packages", "renderer", "src", "packs", "forme.generated.ts");

const args = process.argv.slice(2);
const i = args.indexOf("--forme");
const dirArg = i >= 0 ? args[i + 1] : undefined;
if (!dirArg) {
  console.error("usage: import-forme --forme <forme-atlas dir>");
  process.exit(2);
}
const dir = resolve(dirArg);

const commit = execFileSync("git", ["-C", dir, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();

const styles = [];
for (const id of PILOT_IDS) {
  const mod = (await import(pathToFileURL(join(dir, "data", "styles", `${id}.js`)).href)) as { default?: unknown };
  const s = toFormeStyle(mod.default);
  if (s.id !== id) throw new Error(`forme style file ${id}.js declares id ${s.id}`);
  styles.push(s);
  console.log(`${s.id}: ${s.name} (${s.font.display}/${s.font.body}, ${s.dna.base}px x${s.dna.ratio})`);
}

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, renderGenerated(commit, styles));
console.log(`wrote ${out} (forme-atlas ${commit.slice(0, 7)})`);
