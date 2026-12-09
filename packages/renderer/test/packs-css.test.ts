import { describe, expect, it } from "vitest";
import { STYLE_PACKS } from "../src/index";

/** Packs whose stylesheet is done; each pack task appends its id here and its checks to PACK_CHECKS. */
const PACKS_DONE = ["neo-brutalism", "swiss-grid", "liquid-glass", "terminal-tui", "accessible-calm", "risograph-duotone", "editorial-magazine"] as const;

/** Pack-specific assertions, keyed by pack id. */
const PACK_CHECKS: Record<(typeof PACKS_DONE)[number], (css: string) => void> = {
  "neo-brutalism": (css) => {
    expect(css).toContain("var(--shadow)");
    expect(css).toMatch(/\.wf-btn[^{}]*:active[^{}]*\{/);
  },
  "swiss-grid": (css) => {
    expect(css).toContain("counter-increment");
    expect(css).toContain("repeating-linear-gradient");
  },
  "liquid-glass": (css) => {
    expect(css).toContain("var(--color-x1)");
    // Split on @supports: the text before the first one, and after each block closes, has no backdrop-filter;
    // every block that holds one is guarded by a backdrop-filter feature query.
    const parts = css.split("@supports");
    expect(parts[0]).not.toContain("backdrop-filter");
    for (const part of parts.slice(1)) {
      let depth = 0;
      let end = -1;
      for (let i = 0; i < part.length; i += 1) {
        if (part[i] === "{") depth += 1;
        if (part[i] === "}" && --depth === 0) {
          end = i;
          break;
        }
      }
      expect(end).toBeGreaterThan(-1);
      const block = part.slice(0, end + 1);
      if (block.includes("backdrop-filter")) expect(block.trimStart()).toMatch(/^\(backdrop-filter/);
      expect(part.slice(end + 1)).not.toContain("backdrop-filter");
    }
    expect(parts.length).toBeGreaterThan(1);
  },
  "terminal-tui": (css) => {
    expect(css).toContain("steps(");
    const radii = [...css.matchAll(/border-radius\s*:\s*([^;}]+)/g)].map((m) => m[1]!.trim());
    expect(radii.length).toBeGreaterThan(0);
    for (const r of radii) expect(r, "border-radius").toBe("0");
  },
  "accessible-calm": (css) => {
    expect(css).toMatch(/\.wf-btn[^{}]*\{[^}]*min-height:3rem/);
    expect(css).toContain("text-decoration:underline");
  },
  "risograph-duotone": (css) => {
    expect(css).toContain("mix-blend-mode:multiply");
    expect(css).toContain("feTurbulence");
  },
  "editorial-magazine": (css) => {
    expect(css).toContain(".wf-hero--editorial");
    expect(css).toContain("::first-letter");
  },
};

const COLOUR_LITERAL = /#[0-9a-f]{3,8}\b|\brgba?\((?!\s*(255\s*,\s*255\s*,\s*255|0\s*,\s*0\s*,\s*0)\s*,\s*(0?\.\d+)\s*\))|\bhsla?\(/i;

const SECTION_CLASSES = [
  ".wf-navbar",
  ".wf-hero",
  ".wf-text",
  ".wf-text-image",
  ".wf-gallery",
  ".wf-cards",
  ".wf-testimonials",
  ".wf-cta",
  ".wf-video",
  ".wf-form",
  ".wf-footer",
  ".wf-btn",
];

describe.each(PACKS_DONE)("%s pack CSS", (id) => {
  const css = STYLE_PACKS[id]!.css;

  it("is not empty", () => {
    expect(css.trim().length).toBeGreaterThan(0);
  });
  it("has no colour literals outside the allowed black/white rgba form", () => {
    expect(css.match(COLOUR_LITERAL)?.[0] ?? null).toBeNull();
  });
  it("loads nothing external", () => {
    expect(css).not.toContain("@import");
    expect(css).not.toContain("@font-face");
    const urls = css.match(/url\([^)]{0,30}/g) ?? [];
    for (const u of urls) expect(u.startsWith('url("data:image/svg+xml'), u).toBe(true);
  });
  it("styles every section and the button", () => {
    for (const cls of SECTION_CLASSES) expect(css, cls).toContain(cls);
  });
  it("has balanced braces", () => {
    let depth = 0;
    for (const ch of css) {
      if (ch === "{") depth += 1;
      if (ch === "}") depth -= 1;
      expect(depth).toBeGreaterThanOrEqual(0);
    }
    expect(depth).toBe(0);
  });
  it("meets its pack-specific checks", () => {
    PACK_CHECKS[id](css);
  });
});
