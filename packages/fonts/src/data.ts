import { FONT_DATA } from "./data.generated";

const cache = new Map<string, Uint8Array>();

/** The bytes of a file under `files/` (e.g. `inter-latin.woff2`). Throws for an unknown file. */
export function fontBytes(file: string): Uint8Array {
  const hit = cache.get(file);
  if (hit) return hit;
  const b64 = Object.prototype.hasOwnProperty.call(FONT_DATA, file) ? FONT_DATA[file] : undefined;
  if (b64 === undefined) throw new Error(`Unknown font file: ${file}`);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  cache.set(file, bytes);
  return bytes;
}
