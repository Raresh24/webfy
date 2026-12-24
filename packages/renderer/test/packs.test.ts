import { describe, expect, it } from "vitest";
import { createStarterSite, SiteDocumentSchema, type Theme } from "@webfy/schema";
import { fontBytes } from "@webfy/fonts/data";
import { contrast, ensureContrast, mix } from "../src/packs/color";
import { STYLE_CSS } from "../src/style";
import { STYLE_PACKS, STYLE_PACK_IDS, fontFacesFor, packOf, renderSite, themeCss } from "../src/index";

const theme: Theme = { palette: "neutral", fontPair: "inter", radius: "md", spacing: "normal" };

describe("color helpers", () => {
  it("computes WCAG contrast", () => {
    expect(contrast("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#FFFFFF")).toBeCloseTo(4.48, 2);
  });
  it("mixes and steps toward a colour", () => {
    expect(mix("#000000", "#FFFFFF", 0.5)).toBe("#808080");
    expect(ensureContrast("#777777", ["#FFFFFF"], "#000000")).not.toBe("#777777");
    expect(ensureContrast("#000000", ["#FFFFFF"], "#000000")).toBe("#000000");
  });
});

/**
 * The colours an `.wf-bg-accent-soft` band shows in a pack: the tokens after every custom-property override of
 * the rules whose selector list holds `.wf-bg-accent-soft` (base stylesheet first, then the pack), and the band's
 * surface from their `background`. Handles `--color-x:var(--color-y)`, `background:var(--color-y) …`, and a
 * gradient of `color-mix(in srgb,var(--color-y) N%,transparent)` (resolved at its strongest point, over the page bg).
 */
function accentSoftBand(id: string): { vars: Record<string, string>; surface: string } {
  const vars = { ...(STYLE_PACKS[id]!.tokens.vars as Record<string, string>) };
  let surface = vars["--color-accent-soft"]!;
  const css = `${STYLE_CSS}\n${STYLE_PACKS[id]!.css}`;
  for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!selectors!.split(",").some((s) => s.trim() === ".wf-bg-accent-soft")) continue;
    for (const decl of body!.split(";")) {
      const at = decl.indexOf(":");
      if (at < 0) continue;
      const prop = decl.slice(0, at).trim();
      const value = decl.slice(at + 1).trim();
      const ref = /^var\((--color-[a-z0-9-]+)\)/.exec(value);
      if (prop.startsWith("--color-")) {
        expect(ref, `${id}: ${prop}:${value} is not a var(--color-…) reference`).not.toBeNull();
        vars[prop] = vars[ref![1]!]!;
      } else if (prop === "background") {
        const glow = /color-mix\(in srgb,var\((--color-[a-z0-9-]+)\) (\d+)%,transparent\)/.exec(value);
        if (ref) surface = vars[ref[1]!]!;
        else if (glow) surface = mix(vars[glow[1]!]!, vars["--color-bg"]!, Number(glow[2]) / 100);
        else throw new Error(`${id}: unresolved .wf-bg-accent-soft background ${value}`);
      }
    }
  }
  return { vars, surface };
}

describe("style pack ids", () => {
  it("are exactly the forty packs", () => {
    expect(STYLE_PACK_IDS).toEqual([
      "neo-brutalism", "swiss-grid", "liquid-glass", "terminal-tui", "accessible-calm", "risograph-duotone", "editorial-magazine",
      "soft-neumorphism", "claymorphism", "memphis-pop", "dopamine-playful", "comic-halftone", "paper-collage", "botanical-earth",
      "synthwave-grid", "neon-maximalism", "dark-futuristic", "noir-cinematic", "art-deco-luxe", "blueprint-technical", "pixel-art",
      "aurora-gradient", "grainy-gradient", "organic-fluid", "y2k-chrome", "retro-desktop", "skeuo-hardware", "wabi-sabi-minimal",
      "bento-grid", "anti-design-chaos", "isometric-world", "scrollytelling", "kinetic-typography", "conversational-ui",
      "command-palette-saas", "data-dense-dashboard", "rpg-quest-ui", "spatial-ui", "immersive-3d", "spotlight-cursor",
    ]);
  });
});

describe("style pack tokens", () => {
  it.each(STYLE_PACK_IDS)("%s text, muted and accent meet WCAG AA on the accent-soft band", (id) => {
    const { vars, surface } = accentSoftBand(id);
    for (const fg of ["--color-text", "--color-muted", "--color-accent"]) {
      expect(contrast(vars[fg]!, surface), `${fg} ${vars[fg]} on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it.each(STYLE_PACK_IDS)("%s meets WCAG AA", (id) => {
    const v = STYLE_PACKS[id]!.tokens.vars as Record<string, string>;
    for (const bg of [v["--color-bg"]!, v["--color-surface"]!]) {
      for (const fg of ["--color-text", "--color-muted", "--color-accent"]) expect(contrast(v[fg]!, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
    for (const [on, bg] of [
      ["--color-on-accent", "--color-accent"],
      ["--color-on-accent-fill", "--color-accent-fill"],
      ["--color-on-accent-2", "--color-accent-2"],
    ] as const) expect(contrast(v[on]!, v[bg]!), on).toBeGreaterThanOrEqual(4.5);
  });
  it("fixes the risograph accent text but keeps the fill", () => {
    const v = STYLE_PACKS["risograph-duotone"]!.tokens.vars;
    expect(v["--color-accent"]).not.toBe("#FF48B0");
    expect(v["--color-accent-fill"]).toBe("#FF48B0");
  });
  it("maps fonts to hosted families", () => {
    expect(STYLE_PACKS["neo-brutalism"]!.fonts).toEqual({ heading: "Space Grotesk Variable", body: "Space Mono" });
    expect(STYLE_PACKS["terminal-tui"]!.fonts.heading).toBe("VT323");
  });
});

describe("packOf", () => {
  it("is null for missing or unknown packs", () => {
    expect(packOf(theme)).toBeNull();
    expect(packOf({ ...theme, pack: "does-not-exist" })).toBeNull();
    expect(packOf({ ...theme, pack: "__proto__" })).toBeNull();
    expect(packOf({ ...theme, pack: "constructor" })).toBeNull();
    expect(packOf({ ...theme, pack: "swiss-grid" })?.id).toBe("swiss-grid");
  });
});

describe("themeCss with a pack", () => {
  it("emits the pack variables", () => {
    const css = themeCss({ ...theme, pack: "terminal-tui" });
    expect(css).toContain("color-scheme:dark");
    expect(css).toContain('--font-heading:"VT323"');
    expect(themeCss({ ...theme, pack: "terminal-tui", spacing: "compact" })).toContain("--space-section:clamp(2.5rem, 5vw, 4rem)");
  });
  it.each(STYLE_PACK_IDS)("%s emits one :root rule that loads and opens nothing", (id) => {
    const css = themeCss({ ...theme, pack: id });
    expect(css.startsWith(":root{")).toBe(true);
    expect(css.indexOf("}")).toBe(css.length - 1);
    expect(css.indexOf("{")).toBe(":root".length);
    expect(css).not.toContain("url(");
    expect(css).not.toContain("@import");
    expect(css).not.toContain("<");
  });
  it("an unknown pack renders like no pack", () => {
    expect(themeCss({ ...theme, pack: "nope" })).toBe(themeCss(theme));
  });
});

describe("fontFacesFor with a pack", () => {
  const families = (t: Theme) => [...new Set(fontFacesFor(t).map((f) => f.family))].sort();
  it("uses the pack fonts", () => {
    expect(families({ ...theme, pack: "neo-brutalism" })).toEqual(["Space Grotesk Variable", "Space Mono"]);
    expect(families({ ...theme, pack: "editorial-magazine" })).toEqual(["Playfair Display Variable", "Source Serif 4 Variable"]);
  });
  it("falls back to the font pair for an unknown pack", () => {
    expect(fontFacesFor({ ...theme, pack: "nope" })).toEqual(fontFacesFor(theme));
  });
  it("publishes the pack font files", () => {
    const doc = createStarterSite("Acme");
    doc.theme.pack = "swiss-grid";
    const paths = renderSite(doc, { isDemo: false, fontBytes, siteUrl: "https://a.example.com" }).map((f) => f.path);
    expect(paths.some((p) => /^assets\/fonts\/archivo-latin\.[0-9a-f]{8}\.woff2$/.test(p))).toBe(true);
    expect(paths.some((p) => p.includes("inter-latin"))).toBe(true);
    expect(paths.some((p) => p.includes("source-serif") || p.includes("jetbrains"))).toBe(false);
  });
});

describe("schema pack", () => {
  it("accepts no pack and rejects a 41-character one", () => {
    const doc = createStarterSite("Acme");
    expect(SiteDocumentSchema.safeParse(doc).success).toBe(true);
    doc.theme.pack = "x".repeat(41);
    expect(SiteDocumentSchema.safeParse(doc).success).toBe(false);
    doc.theme.pack = "x".repeat(40);
    expect(SiteDocumentSchema.safeParse(doc).success).toBe(true);
  });
});
