import { FONT_FACES, type FontFace } from "@webfy/fonts";
import { fontPairOf } from "./theme";

export type { FontFace } from "@webfy/fonts";

/** Where a face is published, relative to the site root: `assets/fonts/{name}.{hash}.woff2`. */
export function fontAssetPath(face: FontFace): string {
  return `assets/fonts/${face.file.replace(/\.woff2$/, "")}.${face.hash}.woff2`;
}

/** The self-hosted faces a font pair uses (both subsets of each family in its heading or body stack). */
export function fontFacesFor(fontPair: string): FontFace[] {
  const pair = fontPairOf(fontPair);
  return FONT_FACES.filter((face) => pair.heading.includes(`"${face.family}"`) || pair.body.includes(`"${face.family}"`));
}

const cssString = (s: string): string => `"${s.replace(/["\\\n\r\f]/g, (c) => `\\${c.charCodeAt(0).toString(16)} `)}"`;

/** `@font-face` rules for the families of one font pair only, each subset limited by its unicode-range. */
export function fontFaceCss(fontPair: string, urlFor: (face: FontFace) => string): string {
  return fontFacesFor(fontPair)
    .map(
      (face) =>
        `@font-face{font-family:${cssString(face.family)};font-style:normal;font-weight:${face.weight};font-display:swap;` +
        `src:url(${cssString(urlFor(face))}) format("woff2");unicode-range:${face.unicodeRange}}`,
    )
    .join("\n");
}
