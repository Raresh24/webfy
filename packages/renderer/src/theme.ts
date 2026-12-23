import type { Theme } from "@webfy/schema";
import { packOf } from "./packs/index";

export interface Palette {
  scheme: "light" | "dark";
  /** Page background. */
  bg: string;
  /** Alternate band (footer, menus, image placeholders). */
  surface: string;
  text: string;
  /** Secondary text; still WCAG AA on bg and surface. */
  muted: string;
  /** Links, primary buttons, eyebrows. AA on bg and surface. */
  accent: string;
  /** Text on an accent fill. */
  onAccent: string;
  /** Quiet accent fill for decorative shapes. */
  accentSoft: string;
  border: string;
  /** Overlay laid over photos so text on top stays legible. */
  scrim: string;
  onScrim: string;
}

export const PALETTES = {
  neutral: {
    scheme: "light",
    bg: "#FCFCFB",
    surface: "#F1F1EE",
    text: "#17181A",
    muted: "#55585E",
    accent: "#3442C9",
    onAccent: "#FFFFFF",
    accentSoft: "#E1E4FA",
    border: "#DCDCD7",
    scrim: "rgba(14,15,18,0.58)",
    onScrim: "#FFFFFF",
  },
  ocean: {
    scheme: "light",
    bg: "#F6FAFB",
    surface: "#E6F0F3",
    text: "#0E2A35",
    muted: "#3F5C69",
    accent: "#0A6680",
    onAccent: "#FFFFFF",
    accentSoft: "#CBE4EC",
    border: "#C7DBE1",
    scrim: "rgba(5,30,40,0.58)",
    onScrim: "#FFFFFF",
  },
  forest: {
    scheme: "light",
    bg: "#F7F8F3",
    surface: "#EBEEE2",
    text: "#1B2A1E",
    muted: "#4C5A4E",
    accent: "#2D6A3E",
    onAccent: "#FFFFFF",
    accentSoft: "#D5E5CF",
    border: "#D0D8C6",
    scrim: "rgba(14,28,17,0.58)",
    onScrim: "#FFFFFF",
  },
  sunset: {
    scheme: "light",
    bg: "#FFF9F7",
    surface: "#FCECE9",
    text: "#2D1519",
    muted: "#6A474D",
    accent: "#B4234F",
    onAccent: "#FFFFFF",
    accentSoft: "#F8D5DA",
    border: "#EFD2D1",
    scrim: "rgba(40,12,20,0.58)",
    onScrim: "#FFFFFF",
  },
  midnight: {
    scheme: "dark",
    bg: "#0F1527",
    surface: "#172039",
    text: "#E9EDF7",
    muted: "#A6B0C8",
    accent: "#93A5FF",
    onAccent: "#0F1527",
    accentSoft: "#27346A",
    border: "#2A3452",
    scrim: "rgba(8,11,22,0.62)",
    onScrim: "#FFFFFF",
  },
} as const satisfies Record<string, Palette>;

export interface FontPair {
  heading: string;
  body: string;
  headingWeight: number;
  /** Letter-spacing for large headings, in em. */
  headingTracking: string;
  /** Multiplier for heading sizes; monospace runs wide, so it is set smaller. */
  headingScale: number;
}

// Each stack starts with the self-hosted variable family (see fonts.ts); the system stack after it is the fallback.
const SANS =
  '"Inter Variable", Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const SERIF = '"Source Serif 4 Variable", "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", "URW Palladio L", Georgia, serif';
const MONO = '"JetBrains Mono Variable", ui-monospace, "SF Mono", "Cascadia Code", "JetBrains Mono", Menlo, Consolas, "Liberation Mono", monospace';

export const FONT_PAIRS = {
  inter: { heading: SANS, body: SANS, headingWeight: 700, headingTracking: "-0.032em", headingScale: 1 },
  classic: { heading: SERIF, body: SANS, headingWeight: 500, headingTracking: "-0.012em", headingScale: 1.04 },
  "mono-accent": { heading: MONO, body: SANS, headingWeight: 600, headingTracking: "-0.05em", headingScale: 0.86 },
} as const satisfies Record<string, FontPair>;

const RADII: Record<Theme["radius"], { panel: string; control: string }> = {
  none: { panel: "0px", control: "0px" },
  sm: { panel: "4px", control: "4px" },
  md: { panel: "14px", control: "8px" },
  lg: { panel: "28px", control: "999px" },
};

const SPACING: Record<Theme["spacing"], { section: string; gap: string }> = {
  compact: { section: "clamp(2.5rem, 5vw, 4rem)", gap: "clamp(1.25rem, 3vw, 2rem)" },
  normal: { section: "clamp(4rem, 9vw, 7.5rem)", gap: "clamp(1.75rem, 4vw, 3rem)" },
  relaxed: { section: "clamp(5.5rem, 13vw, 10.5rem)", gap: "clamp(2.25rem, 5vw, 4rem)" },
};

function pick<T extends object>(table: T, key: string, fallback: keyof T): T[keyof T] {
  return Object.prototype.hasOwnProperty.call(table, key) ? table[key as keyof T] : table[fallback];
}

/** The font pair for a theme's `fontPair`; unknown names fall back to `inter`. */
export function fontPairOf(name: string): FontPair {
  return pick(FONT_PAIRS, name, "inter");
}

/** The colour scheme and CSS variables of a theme. Unknown palettes/font pairs fall back to `neutral`/`inter`. */
export function themeVars(theme: Theme): { scheme: "light" | "dark"; vars: [string, string | number][] } {
  const pack = packOf(theme);
  if (pack) {
    const sp = SPACING[theme.spacing] ?? SPACING.normal;
    return {
      scheme: pack.tokens.scheme,
      vars: [...Object.entries(pack.tokens.vars), ["--space-section", sp.section], ["--space-gap", sp.gap]],
    };
  }
  const p: Palette = pick(PALETTES, theme.palette, "neutral");
  const f: FontPair = fontPairOf(theme.fontPair);
  const r = RADII[theme.radius] ?? RADII.md;
  const s = SPACING[theme.spacing] ?? SPACING.normal;
  const vars: [string, string | number][] = [
    ["--color-bg", p.bg],
    ["--color-surface", p.surface],
    ["--color-text", p.text],
    ["--color-muted", p.muted],
    ["--color-accent", p.accent],
    ["--color-on-accent", p.onAccent],
    ["--color-accent-soft", p.accentSoft],
    ["--color-border", p.border],
    ["--color-scrim", p.scrim],
    ["--color-on-scrim", p.onScrim],
    ["--font-heading", f.heading],
    ["--font-body", f.body],
    ["--heading-weight", f.headingWeight],
    ["--heading-tracking", f.headingTracking],
    ["--heading-scale", f.headingScale],
    ["--radius", r.panel],
    ["--radius-control", r.control],
    ["--space-section", s.section],
    ["--space-gap", s.gap],
  ];
  return { scheme: p.scheme, vars };
}

/** The declarations of a theme, without a selector. */
export function themeDeclarations(theme: Theme): string {
  const { scheme, vars } = themeVars(theme);
  return `color-scheme:${scheme};${vars.map(([k, v]) => `${k}:${v};`).join("")}`;
}

/** CSS custom properties for a theme, on `:root`. */
export function themeCss(theme: Theme): string {
  return `:root{${themeDeclarations(theme)}}`;
}
