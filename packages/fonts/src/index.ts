export { FONT_FACES } from "./faces.generated";

export type FontFamily = "Inter Variable" | "Source Serif 4 Variable" | "JetBrains Mono Variable";

/** One self-hosted subset of a variable font. Metadata only; the bytes live in `@webfy/fonts/data`. */
export interface FontFace {
  family: FontFamily;
  /** File name under `files/`, e.g. `inter-latin.woff2`. */
  file: string;
  /** First 8 hex chars of the file's SHA-256. */
  hash: string;
  /** Variable weight range, e.g. `100 900`. */
  weight: string;
  unicodeRange: string;
}
