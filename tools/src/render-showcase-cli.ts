import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { renderSite, STYLE_PACK_IDS, validateForPublish } from "@webfy/renderer";
import { fontBytes } from "@webfy/fonts/data";
import { showcaseDoc } from "./showcase-doc";

function outDir(): string {
  const i = process.argv.indexOf("--out");
  const v = i >= 0 ? process.argv[i + 1] : undefined;
  if (!v) throw new Error("usage: showcase --out <dir>");
  return resolve(process.env.INIT_CWD ?? process.cwd(), v);
}

/** `--only a,b` (repeatable): render just these ids ("classic" or pack ids). Default: all. */
function only(): string[] | null {
  const ids: string[] = [];
  process.argv.forEach((a, i) => {
    if (a === "--only") ids.push(...(process.argv[i + 1] ?? "").split(",").filter(Boolean));
  });
  if (process.argv.includes("--only") && ids.length === 0) throw new Error("--only needs an id");
  const known = ["classic", ...STYLE_PACK_IDS];
  const bad = ids.filter((id) => !known.includes(id));
  if (bad.length) throw new Error(`unknown id for --only: ${bad.join(", ")}`);
  return ids.length ? ids : null;
}

const out = outDir();
const wanted = only();
for (const id of ["classic", ...STYLE_PACK_IDS]) {
  if (wanted && !wanted.includes(id)) continue;
  const doc = showcaseDoc(id === "classic" ? null : id);
  const valid = validateForPublish(doc);
  if (!valid.ok) throw new Error(`${id}: ${JSON.stringify(valid.errors)}`);
  const dir = join(out, id);
  rmSync(dir, { recursive: true, force: true });
  const files = renderSite(valid.doc, { isDemo: false, fontBytes, siteUrl: `http://localhost/${id}` });
  for (const f of files) {
    const target = join(dir, f.path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, f.body);
  }
  console.log(`${id}: ${files.length} files -> ${dir}`);
}
