import { describe, it, expect } from "vitest";
import type { Theme } from "@webfy/schema";
import { themeCss, PALETTES, FONT_PAIRS } from "../src/index";

const base: Theme = { palette: "neutral", fontPair: "inter", radius: "md", spacing: "normal" };

describe("themeCss", () => {
  it.each(["neutral", "ocean", "forest", "sunset", "midnight"])("palette %s defines the core variables", (palette) => {
    const css = themeCss({ ...base, palette });
    expect(css.startsWith(":root{")).toBe(true);
    expect(css).toContain("--color-bg:");
    expect(css).toContain("--color-text:");
    expect(css).toContain("--color-accent:");
  });
  it("lists exactly the five palettes and three font pairs", () => {
    expect(Object.keys(PALETTES).sort()).toEqual(["forest", "midnight", "neutral", "ocean", "sunset"]);
    expect(Object.keys(FONT_PAIRS).sort()).toEqual(["classic", "inter", "mono-accent"]);
  });
  it("falls back to neutral for an unknown palette", () => {
    expect(themeCss({ ...base, palette: "neon" })).toBe(themeCss(base));
    expect(themeCss({ ...base, palette: "toString" })).toBe(themeCss(base));
  });
  it("falls back to inter for an unknown font pair", () => {
    expect(themeCss({ ...base, fontPair: "comic" })).toBe(themeCss(base));
  });
  it("changes with font pair, radius and spacing", () => {
    const a = themeCss(base);
    expect(themeCss({ ...base, fontPair: "classic" })).not.toBe(a);
    expect(themeCss({ ...base, radius: "lg" })).not.toBe(a);
    expect(themeCss({ ...base, spacing: "relaxed" })).not.toBe(a);
  });
  it("marks midnight as a dark scheme", () => {
    expect(themeCss({ ...base, palette: "midnight" })).toContain("color-scheme:dark");
    expect(themeCss(base)).toContain("color-scheme:light");
  });

  // WCAG AA: 4.5:1 for body text, 3:1 is not enough anywhere text sits on a fill we control.
  const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const lum = (h: string) => {
    const [r, g, b] = hex(h).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: string, b: string) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number];
    return (x + 0.05) / (y + 0.05);
  };
  it.each(Object.entries(PALETTES))("palette %s meets WCAG AA for its text pairs", (_name, p) => {
    for (const bg of [p.bg, p.surface]) {
      expect(ratio(p.text, bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(p.muted, bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(p.accent, bg)).toBeGreaterThanOrEqual(4.5);
    }
    expect(ratio(p.onAccent, p.accent)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(p.text, p.accentSoft)).toBeGreaterThanOrEqual(4.5);
  });
});
