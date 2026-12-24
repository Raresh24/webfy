import { siteFontFaces } from "@webfy/renderer";
import type { SiteDocument } from "@webfy/schema";
import type { Env } from "../env";

/** Loads every font file a document publishes, then hands them out synchronously, as `renderSite` wants them. */
export async function loadFonts(env: Env, doc: SiteDocument): Promise<(file: string) => Uint8Array> {
  const files = [...new Set(siteFontFaces(doc).map((face) => face.file))];
  const loaded = new Map(
    await Promise.all(
      files.map(async (file) => {
        // The host is not used: the binding looks at the path only.
        const res = await env.FONTS.fetch(`https://fonts.internal/${file}`);
        if (!res.ok) throw new Error(`font ${file}: ${res.status}`);
        return [file, new Uint8Array(await res.arrayBuffer())] as const;
      }),
    ),
  );
  return (file) => {
    const bytes = loaded.get(file);
    if (!bytes) throw new Error(`font ${file} was not loaded`);
    return bytes;
  };
}
