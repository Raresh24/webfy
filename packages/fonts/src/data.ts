/// <reference types="node" />
import { readFileSync } from "node:fs";
import { FONT_FACES } from "./faces.generated";

const cache = new Map<string, Uint8Array>();
const known = new Set(FONT_FACES.map((f) => f.file));

/**
 * The bytes of a file under `files/` (e.g. `inter-latin.woff2`), for tests and command line tools. Throws for an
 * unknown file. The API worker has no file system: it reads the same files through its `FONTS` assets binding.
 */
export function fontBytes(file: string): Uint8Array {
  let bytes = cache.get(file);
  if (!bytes) {
    if (!known.has(file)) throw new Error(`Unknown font file: ${file}`);
    cache.set(file, (bytes = new Uint8Array(readFileSync(new URL(`../files/${file}`, import.meta.url)))));
  }
  return bytes;
}
