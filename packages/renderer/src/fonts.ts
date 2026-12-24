import { FONT_FACES, type FontFace } from "@webfy/fonts";
import type { SiteDocument, Theme } from "@webfy/schema";
import { elementStyles } from "./elements";
import { FONT_OPTIONS, fontOption, stackFamily } from "./font-options";
import { lookTheme, usedLooks } from "./looks";
import { packOf } from "./packs/index";
import { fontPairOf } from "./theme";

export type { FontFace } from "@webfy/fonts";

/** Where a face is published, relative to the site root: `assets/fonts/{name}.{hash}.woff2`. */
export function fontAssetPath(face: FontFace): string {
  return `assets/fonts/${face.file.replace(/\.woff2$/, "")}.${face.hash}.woff2`;
}

/** The self-hosted faces a theme uses: those of its style pack, else both subsets of each family in its font pair. */
export function fontFacesFor(theme: Theme): FontFace[] {
  const pack = packOf(theme);
  if (pack) return FONT_FACES.filter((face) => face.family === pack.fonts.heading || face.family === pack.fonts.body);
  const pair = fontPairOf(theme.fontPair);
  return FONT_FACES.filter((face) => pair.heading.includes(`"${face.family}"`) || pair.body.includes(`"${face.family}"`));
}

/** Every face a document uses: those of its theme, of its looks and of single elements, each once. */
export function siteFontFaces(doc: SiteDocument): FontFace[] {
  const faces = new Set(fontFacesFor(doc.theme));
  for (const look of usedLooks(doc).keys()) for (const face of fontFacesFor(lookTheme(doc.theme, look))) faces.add(face);
  const families = new Set<string>();
  for (const page of doc.pages) {
    for (const section of page.sections) {
      for (const { font } of elementStyles(section).values()) {
        const option = fontOption(font);
        if (option) families.add(stackFamily(option.stack));
      }
    }
  }
  return FONT_FACES.filter((face) => faces.has(face) || families.has(face.family));
}

const cssString = (s: string): string => `"${s.replace(/["\\\n\r\f]/g, (c) => `\\${c.charCodeAt(0).toString(16)} `)}"`;

/** `@font-face` rules for the families of one theme only, each subset limited by its unicode-range. */
export function fontFaceCss(theme: Theme, urlFor: (face: FontFace) => string): string {
  return fontFaceRules(fontFacesFor(theme), urlFor);
}

/** `@font-face` rules for every FONT_OPTIONS family; a browser loads only the files of the letters it shows. */
export function fontOptionCss(urlFor: (face: FontFace) => string): string {
  const families = new Set(FONT_OPTIONS.map((f) => stackFamily(f.stack)));
  return fontFaceRules(FONT_FACES.filter((face) => families.has(face.family)), urlFor);
}

export function fontFaceRules(faces: readonly FontFace[], urlFor: (face: FontFace) => string): string {
  return faces
    .map(
      (face) =>
        `@font-face{font-family:${cssString(face.family)};font-style:normal;font-weight:${face.weight};font-display:swap;` +
        `src:url(${cssString(urlFor(face))}) format("woff2");unicode-range:${face.unicodeRange}}`,
    )
    .join("\n");
}
