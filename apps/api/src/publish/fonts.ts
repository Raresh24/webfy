import { siteFontFaces } from "@webfy/renderer";
import type { SiteDocument } from "@webfy/schema";
import type { Env } from "../env";

/** Font files never change within a deployment of this worker, so a republish of many sites reads each one once. */
const cache = new Map<string, Uint8Array>();

async function loadFont(env: Env, file: string): Promise<void> {
  if (cache.has(file)) return;
  // The host is not used: the binding looks at the path only.
  const res = await env.FONTS.fetch(`https://fonts.internal/${file}`);
  if (!res.ok) throw new Error(`font ${file}: ${res.status}`);
  cache.set(file, new Uint8Array(await res.arrayBuffer()));
}

/** Loads every font file a document publishes, then hands them out synchronously, as `renderSite` wants them. */
export async function loadFonts(env: Env, doc: SiteDocument): Promise<(file: string) => Uint8Array> {
  const files = new Set(siteFontFaces(doc).map((face) => face.file));
  await Promise.all([...files].map((file) => loadFont(env, file)));
  return (file) => {
    const bytes = cache.get(file);
    if (!bytes) throw new Error(`font ${file} was not loaded`);
    return bytes;
  };
}
