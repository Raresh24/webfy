import { FONT_FACES } from "@webfy/fonts";
import { contrast, ensureContrast, luminance, mix } from "./color";
import type { FormeFallback, FormeStyle } from "./forme.generated";

export interface PackTokens {
  scheme: "light" | "dark";
  vars: Record<string, string>;
}

const FALLBACKS: Record<FormeFallback, string> = {
  sans: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
  display: 'Impact, "Arial Black", system-ui, sans-serif',
};

/** The first of the candidates that reaches 4.5:1 on `bg`. */
function onColor(bg: string, candidates: string[]): string {
  return candidates.find((c) => contrast(c, bg) >= 4.5) ?? candidates[candidates.length - 1]!;
}

/** Forme names a font "Space Grotesk"; Webfy hosts it as "Space Grotesk Variable" when a variable face exists, else under the plain name. */
function webfyFamily(name: string): string {
  const has = (family: string) => FONT_FACES.some((f) => f.family === family);
  if (has(`${name} Variable`)) return `${name} Variable`;
  if (has(name)) return name;
  throw new Error(`Style pack font "${name}" has no face in @webfy/fonts`);
}

/** The Webfy font families of a Forme style; throws when a face is missing. */
export function packFonts(s: FormeStyle): { heading: string; body: string } {
  return { heading: webfyFamily(s.font.display), body: webfyFamily(s.font.body) };
}

/** CSS variables of a Forme style, with muted and accent text colours nudged to WCAG AA. */
export function packTokens(s: FormeStyle): PackTokens {
  const families = packFonts(s);
  const [bg, surface, text, pal3, pal4, pal5] = s.pal;
  const muted = ensureContrast(pal5, [bg, surface], text);
  const accent = ensureContrast(pal3, [bg, surface], text);
  const prefs = [bg, text, "#000000", "#FFFFFF"];
  const scheme = luminance(bg) < 0.2 ? "dark" : "light";
  const borderHex = /#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/.exec(s.dna.border)?.[0];
  const { dna, font } = s;
  const vars: Record<string, string> = {
    "--color-bg": bg,
    "--color-surface": surface,
    "--color-text": text,
    "--color-muted": muted,
    "--color-accent": accent,
    "--color-on-accent": onColor(accent, prefs),
    "--color-accent-fill": pal3,
    "--color-on-accent-fill": onColor(pal3, prefs),
    "--color-accent-2": pal4,
    "--color-on-accent-2": onColor(pal4, prefs),
    "--color-x1": s.extra[0] ?? pal4,
    "--color-x2": s.extra[1] ?? pal3,
    "--color-accent-soft": mix(pal3, bg, 0.2),
    "--color-border": borderHex ?? mix(text, bg, 0.18),
    "--color-scrim": scheme === "dark" ? "rgba(0,0,0,.62)" : "rgba(0,0,0,.58)",
    "--color-on-scrim": "#FFFFFF",
    "--font-heading": `"${families.heading}", ${FALLBACKS[font.displayFallback]}`,
    "--font-body": `"${families.body}", ${FALLBACKS[font.bodyFallback]}`,
    "--heading-weight": String(font.displayWeight),
    "--heading-tracking": "-0.01em",
    "--heading-scale": "1",
    "--body-weight": String(font.bodyWeight),
    "--radius": dna.radius,
    "--radius-control": dna.radius,
    "--border": dna.border === "none" ? "0 solid transparent" : dna.border,
    "--shadow": dna.shadow,
    "--dur": dna.dur,
    "--ease": dna.ease,
    "--font-size-base": `${dna.base / 16}rem`,
    "--type-ratio": String(dna.ratio),
  };
  return { scheme, vars };
}
