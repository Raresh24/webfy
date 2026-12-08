export { FONT_FACES } from "./faces.generated";

/** The CSS family name, e.g. `Inter Variable` (variable fonts) or `Space Mono` (static fonts). */
export type FontFamily = string;

/** One self-hosted subset of a font (variable, or one weight of a static font). Metadata only; the bytes live in `@webfy/fonts/data`. */
export interface FontFace {
  family: FontFamily;
  /** File name under `files/`, e.g. `inter-latin.woff2`. */
  file: string;
  /** First 8 hex chars of the file's SHA-256. */
  hash: string;
  /** Variable weight range (`100 900`) or a single static weight (`400`). */
  weight: string;
  unicodeRange: string;
}
