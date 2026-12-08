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

const out = outDir();
for (const id of ["classic", ...STYLE_PACK_IDS]) {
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
