import { describe, expect, it } from "vitest";
import { STYLE_PACKS } from "../src/index";

/** Packs whose stylesheet is done; each pack task appends its id here and its checks to PACK_CHECKS. */
const PACKS_DONE = ["neo-brutalism", "swiss-grid", "liquid-glass", "terminal-tui", "accessible-calm", "risograph-duotone", "editorial-magazine", "soft-neumorphism", "claymorphism", "memphis-pop", "dopamine-playful", "comic-halftone", "paper-collage", "botanical-earth", "synthwave-grid", "neon-maximalism", "dark-futuristic", "noir-cinematic", "art-deco-luxe", "blueprint-technical", "pixel-art", "aurora-gradient", "grainy-gradient", "organic-fluid", "y2k-chrome", "retro-desktop", "skeuo-hardware", "wabi-sabi-minimal", "bento-grid", "anti-design-chaos", "isometric-world", "scrollytelling", "kinetic-typography", "conversational-ui", "command-palette-saas", "data-dense-dashboard", "rpg-quest-ui", "spatial-ui", "immersive-3d", "spotlight-cursor"] as const;

/** For every declaration of a property, the preludes of the blocks around it, joined with " | ". */
function declarationParents(css: string, property: string): string[] {
  const out: string[] = [];
  const open: string[] = [];
  let start = 0;
  let quote = "";
  for (let i = 0; i < css.length; i += 1) {
    const ch = css[i]!;
    if (quote) {
      if (ch === quote) quote = "";
    } else if (ch === '"') quote = ch;
    else if (ch === "{" || ch === "}" || ch === ";") {
      const text = css.slice(start, i).replace(/\/\*[\s\S]*?\*\//g, "").trim();
      if (ch === "{") open.push(text);
      else if (new RegExp(`^(?:-webkit-)?${property}:`).test(text) && !/:none$/.test(text)) out.push(open.join(" | "));
      if (ch === "}") open.pop();
      start = i + 1;
    }
  }
  return out;
}

it("declarationParents finds declarations and the blocks around them", () => {
  const css = '@media (a){@supports (x:view()){.b{content:"{;";x:view();y:1}}}.c{x:1;x:none}';
  expect(declarationParents(css, "x")).toEqual(["@media (a) | @supports (x:view()) | .b", ".c"]);
});

/** What every pack of Plan 11 keeps, whatever it looks like. */
function commonChecks(css: string): void {
  expect(css).toContain(".wf-form__status:empty{display:none}");
  expect(css).toMatch(/:focus-visible[^{}]*\{[^}]*outline:(?:[^;}]*[^.\d;}])?([2-9]|\d{2,})px/);
  // Romanian comma-below needs line-height >= 1.1, also where the base rules are more specific.
  for (const m of css.matchAll(/\.wf-hero__title\{[^}]*?line-height:([\d.]+)/g)) expect(Number(m[1]), m[0]).toBeGreaterThanOrEqual(1.1);
  expect(css).toMatch(/\.wf-hero--editorial \.wf-hero__title\{[^}]*?line-height:1\.[1-9]/);
  expect(css).toMatch(/\.wf-cta \.wf-cta__heading\{[^}]*?line-height:1\.[1-9]/);
  // The scrim over a fullbleed picture belongs to the base stylesheet.
  expect(css).not.toMatch(/\.wf-hero--fullbleed[^{},]*\.wf-hero__media::after/);
  expect(css).toContain(".wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}");
  // The page's reduced-motion rule shortens timed animations; scroll timelines ignore durations.
  for (const parents of declarationParents(css, "animation-timeline")) {
    expect(parents).toMatch(/@media \(prefers-reduced-motion:no-preference\)/);
    expect(parents).toContain("@supports (animation-timeline:");
  }
  // Pointer variables always have a fallback: touch, keyboard and the editor preview never set them.
  expect(css).not.toMatch(/var\(--wf-(?:px|py|mx|my|tx|ty)\)/);
  // Motion that starts by itself and goes on for more than 5 seconds needs a pause button (WCAG 2.2.2).
  expect(css).not.toMatch(/\binfinite\b/);
  for (const parents of declarationParents(css, "backdrop-filter")) expect(parents).toMatch(/@supports[^|]*backdrop-filter/);
}

/** Pack-specific assertions, keyed by pack id. */
const PACK_CHECKS: Record<(typeof PACKS_DONE)[number], (css: string) => void> = {
  "bento-grid": (css) => {
    commonChecks(css);
    // Tiles of several sizes on a dense grid.
    expect(css).toContain("grid-auto-flow:dense");
    expect(css).toMatch(/grid-column:span 2/);
    expect(css).toMatch(/grid-row:span 2/);
    expect(css).toContain("translateY(-3px)");
  },
  "anti-design-chaos": (css) => {
    commonChecks(css);
    expect(css).toContain("steps(");
    expect(css).toContain("rotate(");
    expect(css).toContain("var(--color-x1)");
    for (const m of css.matchAll(/border-radius:\s*([^;}]+)/g)) expect(m[1]!.trim(), m[0]).toBe("0");
  },
  "isometric-world": (css) => {
    commonChecks(css);
    expect(css).toContain('url("data:image/svg+xml');
    expect(css).toContain("translateY(-8px)");
  },
  scrollytelling: (css) => {
    commonChecks(css);
    expect(css).toContain("animation-timeline:scroll(");
    expect(css).toContain("animation-timeline:view(");
    expect(css).toContain("position:sticky");
  },
  "kinetic-typography": (css) => {
    commonChecks(css);
    expect(declarationParents(css, "font-weight").some((p) => p.includes("@keyframes"))).toBe(true);
    expect(css).toContain("var(--wf-tx,0)");
  },
  "conversational-ui": (css) => {
    commonChecks(css);
    // The tail corner, on alternating sides.
    expect(css).toContain("border-bottom-left-radius:6px");
    expect(css).toContain("border-bottom-right-radius:6px");
    expect(css).toContain(":nth-child(even)");
  },
  "command-palette-saas": (css) => {
    commonChecks(css);
    expect(css).toContain("ui-monospace");
    expect(css).toContain("border-bottom-width:2px");
  },
  "data-dense-dashboard": (css) => {
    commonChecks(css);
    expect(css).toContain("tabular-nums");
    expect(css).toContain(":nth-child(even)");
  },
  "rpg-quest-ui": (css) => {
    commonChecks(css);
    expect(css).toContain("inset 0 0 0 2px");
    expect(css).toMatch(/:active[^{}]*\{[^}]*translateY\(3px\)/);
  },
  "spatial-ui": (css) => {
    commonChecks(css);
    expect(css).toContain("backdrop-filter:blur(");
    expect(css).toContain("var(--wf-mx,50%)");
  },
  "immersive-3d": (css) => {
    commonChecks(css);
    expect(css).toContain("transform-style:preserve-3d");
    expect(css).toContain("translateZ(");
    expect(css).toContain("var(--wf-tx,0)");
  },
  "spotlight-cursor": (css) => {
    commonChecks(css);
    expect(css).toContain("var(--wf-px,50vw)");
    expect(css).toContain("var(--wf-mx,50%)");
  },
  "wabi-sabi-minimal": (css) => {
    // Slow 900ms motion, the SVG ink line, and no shadows at all.
    expect(css.includes("900ms") || css.includes("var(--dur)")).toBe(true);
    expect(css).toContain('url("data:image/svg+xml');
    for (const m of css.matchAll(/box-shadow:\s*([^;}]*)/g)) expect(m[1]!.trim(), m[0]).toBe("none");
    // The empty form status is hidden at rest; Romanian comma-below needs line-height >= 1.1.
    expect(css).toContain(".wf-form__status:empty{display:none}");
    for (const m of css.matchAll(/\.wf-hero__title\{[^}]*?line-height:([\d.]+)/g)) expect(Number(m[1]), m[0]).toBeGreaterThanOrEqual(1.1);
  },
  "skeuo-hardware": (css) => {
    // Brushed metal grain, and keys that sink 2px when pressed.
    expect(css).toContain("repeating-linear-gradient");
    expect(css).toMatch(/:active[^{]*\{[^}]*translateY\(2px\)/);
    // The empty form status is hidden at rest; Romanian comma-below needs line-height >= 1.1.
    expect(css).toContain(".wf-form__status:empty{display:none}");
    for (const m of css.matchAll(/\.wf-hero__title\{[^}]*?line-height:([\d.]+)/g)) expect(Number(m[1]), m[0]).toBeGreaterThanOrEqual(1.1);
    // The base editorial title (.98) and CTA heading (1.08) must be beaten by a rule of at least equal specificity.
    expect(css).toMatch(/\.wf-hero--editorial \.wf-hero__title\{[^}]*?line-height:1\.[1-9]/);
    expect(css).toMatch(/\.wf-cta \.wf-cta__heading\{[^}]*?line-height:1\.[1-9]/);
  },
  "retro-desktop": (css) => {
    // Bevel borders, stepped motion, square corners only.
    expect(css).toMatch(/\b(?:outset|inset)\b/);
    expect(css).toContain("steps(1");
    for (const m of css.matchAll(/border-radius:\s*([^;}]+)/g)) expect(m[1]!.trim(), m[0]).toBe("0");
    // Boxed cards keep padding on the item; the empty form status is hidden at rest.
    expect(css).toContain(".wf-cards--boxed .wf-cards__item{padding:1.25rem}");
    expect(css).toContain(".wf-form__status:empty{display:none}");
    // Romanian comma-below needs line-height of at least 1.1.
    for (const m of css.matchAll(/\.wf-hero__title\{[^}]*?line-height:([\d.]+)/g)) expect(Number(m[1]), m[0]).toBeGreaterThanOrEqual(1.1);
  },
  "y2k-chrome": (css) => {
    // Metallic 180deg gradients and the pressed gel (inset).
    expect(css).toContain("linear-gradient(180deg");
    expect(css).toContain("inset");
    // The empty form status is hidden at rest; Romanian comma-below needs line-height of at least 1.1.
    expect(css).toContain(".wf-form__status:empty{display:none}");
    for (const m of css.matchAll(/\.wf-hero__title\{[^}]*?line-height:([\d.]+)/g)) expect(Number(m[1]), m[0]).toBeGreaterThanOrEqual(1.1);
  },
  "organic-fluid": (css) => {
    // The asymmetric blob radius and the SVG wave divider.
    expect(css).toContain("var(--radius)");
    expect(css).toContain('url("data:image/svg+xml');
    // The empty form status is hidden at rest; boxed card padding lives on the item.
    expect(css).toContain(".wf-form__status:empty{display:none}");
    expect(css).toMatch(/\.wf-cards--boxed \.wf-cards__item\{padding:var\(--cpad\)/);
    // Romanian comma-below needs line-height of at least 1.1.
    for (const m of css.matchAll(/\.wf-hero__title\{[^}]*?line-height:([\d.]+)/g)) expect(Number(m[1]), m[0]).toBeGreaterThanOrEqual(1.1);
  },
  "grainy-gradient": (css) => {
    // The film grain is an SVG turbulence mask; the warm gradients are radial.
    expect(css).toContain("feTurbulence");
    expect(css).toContain("radial-gradient");
    // Boxed cards keep padding on the item; the empty form status is hidden at rest.
    expect(css).toContain(".wf-cards--boxed .wf-cards__item{padding:1.625rem}");
    expect(css).toContain(".wf-form__status:empty{display:none}");
    // Every backdrop-filter is inside @supports.
    expect(css.split("@supports")[0]).not.toMatch(/backdrop-filter:/);
    // The grain never intercepts the pointer.
    expect(css).toContain("pointer-events:none");
    // Romanian comma-below needs line-height of at least 1.1.
    for (const m of css.matchAll(/\.wf-hero__title\{[^}]*?line-height:([\d.]+)/g)) expect(Number(m[1]), m[0]).toBeGreaterThanOrEqual(1.1);
  },
  "aurora-gradient": (css) => {
    // A blurred decorative aurora layer behind the content, using the extra ink.
    expect(css).toContain("filter:blur(");
    expect(css).toContain("var(--color-x1)");
    expect(css).toContain("position:fixed");
    // Boxed cards keep padding on the item; the empty form status is hidden at rest.
    expect(css).toContain(".wf-cards--boxed .wf-cards__item{padding:1.625rem}");
    expect(css).toContain(".wf-form__status:empty{display:none}");
    // Every backdrop-filter is inside @supports.
    expect(css.split("@supports")[0]).not.toMatch(/backdrop-filter:/);
    // Romanian comma-below needs line-height of at least 1.1.
    for (const m of css.matchAll(/\.wf-hero__title\{[^}]*?line-height:([\d.]+)/g)) expect(Number(m[1]), m[0]).toBeGreaterThanOrEqual(1.1);
  },
  "pixel-art": (css) => {
    expect(css).toContain("image-rendering:pixelated");
    expect(css).toContain("steps(");
    // Boxed cards keep padding on all sides; the image bleeds with matching negative margins.
    expect(css).toContain(".wf-cards--boxed .wf-cards__item{padding:1.25rem}");
    expect(css).toContain("margin:-1.25rem -1.25rem .875rem");
    expect(css).not.toContain("padding:0 0 1.25rem");
    // The empty form status is hidden at rest.
    expect(css).toContain(".wf-form__status:empty{display:none}");
    // Square corners only: every border-radius value is 0.
    for (const m of css.matchAll(/border-radius:\s*([^;}]+)/g)) expect(m[1]!.trim(), m[0]).toBe("0");
  },
  "blueprint-technical": (css) => {
    // Romanian comma-below needs line-height of at least 1.1.
    for (const m of css.matchAll(/\.wf-hero__title\{[^}]*?line-height:([\d.]+)/g)) expect(Number(m[1]), m[0]).toBeGreaterThanOrEqual(1.1);
    // Graph paper: 8px minor and 64px major lines drawn with linear-gradient; dashed dimension lines.
    expect(css).toContain("linear-gradient(rgba(255,255,255,.08) 1px,transparent 1px)");
    expect(css).toContain("background-size:64px 64px,64px 64px,8px 8px,8px 8px");
    expect(css).toContain("dashed");
  },
  "art-deco-luxe": (css) => {
    expect(css).toContain(".wf-form__status:empty{display:none}");
    // The gallery focus ring sits outside the link (an inner ring is painted over by the zoomed image).
    expect(css).toMatch(/\.wf-gallery__link:focus-visible\{outline-offset:2px/);
    expect(css).not.toMatch(/outline-offset:-\d/);
    // Fan ornaments are SVG data URIs used as masks; frames are double lines.
    expect(css).toContain('url("data:image/svg+xml');
    expect(css).toContain("double");
  },
  "noir-cinematic": (css) => {
    expect(css).toContain("feTurbulence");
    expect(css).toContain("radial-gradient");
    // Boxed cards pad the item top/bottom so text-only cards do not touch the frame; the image bleeds up.
    expect(css).toContain(".wf-cards--boxed .wf-cards__item{padding:1.25rem 0}");
    expect(css).toContain(".wf-cards--boxed .wf-cards__img{width:100%;margin:-1.25rem 0 1rem}");
    expect(css).toContain(".wf-form__status:empty{display:none}");
    // The gallery focus ring sits outside the link (an inner ring is painted over by the zoomed image).
    expect(css).toContain(".wf-gallery__link:focus-visible{outline-offset:2px}");
    expect(css).not.toMatch(/outline-offset:-\d/);
    // Romanian comma-below needs room: hero title line-height of at least 1.1.
    for (const m of css.matchAll(/\.wf-hero__title\{[^}]*?line-height:([\d.]+)/g)) expect(Number(m[1]), m[0]).toBeGreaterThanOrEqual(1.1);
  },
  "dark-futuristic": (css) => {
    expect(css).toContain("clip-path:polygon(");
    expect(css).toContain("steps(");
    // Focused/pressed buttons in the fullbleed image hero keep scrim-readable colours.
    expect(css).toMatch(/\.wf-hero--fullbleed\.wf-hero--with-image \.wf-btn:focus-visible[^{}]*\{[^}]*color:var\(--color-scrim\)/);
    // Boxed cards: padding on the item (text-only cards clear the frame); the image bleeds with matching negative margins.
    expect(css).toContain(".wf-cards--boxed .wf-cards__item{padding:1.25rem 0}");
    expect(css).toContain("width:100%;border-radius:0;border-bottom:1px solid");
    expect(css).toContain("margin:-1.25rem 0 .25rem");
    expect(css).toContain(".wf-form__status:empty{display:none}");
    // Romanian comma-below needs line-height of at least 1.1.
    for (const m of css.matchAll(/\.wf-hero__title\{[^}]*?line-height:([\d.]+)/g)) expect(Number(m[1]), m[0]).toBeGreaterThanOrEqual(1.1);
  },
  "neon-maximalism": (css) => {
    // Triple-layer glow: one text-shadow declaration with at least three comma-separated layers.
    expect(css).toMatch(/text-shadow:[^;}]*,[^;}]*,[^;}]*[;}]/);
    expect(css).toContain("steps(");
    expect(css).toContain("rotate(-4deg)");
  },
  "synthwave-grid": (css) => {
    expect(css).toMatch(/perspective\(|perspective:/);
    expect(css).toContain("text-shadow");
  },
  "botanical-earth": (css) => {
    expect(css).toContain('url("data:image/svg+xml');
    expect(css).toContain("var(--shadow)");
  },
  "neo-brutalism": (css) => {
    expect(css).toContain("var(--shadow)");
    // The sticky bar must not cover anchor targets.
    expect(css).toMatch(/html\{scroll-padding-top:[^}]+\}/);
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
  "soft-neumorphism": (css) => {
    expect(css).toContain("var(--shadow)");
    expect(css).toContain("inset");
    expect(css).toMatch(/\.wf-btn[^{}]*:active[^{}]*\{/);
    // Mandatory focus ring: at least 2px.
    expect(css).toMatch(/:focus-visible[^{}]*\{[^}]*outline:[^;}]*\b([2-9]|\d{2,})px/);
    // Inputs keep a boundary that does not rely on the shadow.
    expect(css).toMatch(/\.wf-form__input\{[^}]*(border|box-shadow):[^;}]*var\(--color-muted\)/);
  },
  claymorphism: (css) => {
    expect(css).toContain("var(--shadow)");
    expect(css).toMatch(/:active[^{}]*\{[^}]*scale\(0?\.94/);
  },
  "memphis-pop": (css) => {
    expect(css.split('url("data:image/svg+xml').length - 1).toBeGreaterThanOrEqual(2);
    expect(css).toContain("rotate(");
    expect(css).toContain(".wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}");
  },
  "comic-halftone": (css) => {
    expect(css).toContain("radial-gradient");
    expect(css).toContain("rotate(");
    expect(css).toContain(".wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}");
    expect(css).toContain(".wf-navbar__panel :focus-visible{outline-color:var(--color-text)}");
  },
  "paper-collage": (css) => {
    expect(css).toContain("clip-path");
    expect(css).toContain("rotate(");
    expect(css).toContain("feTurbulence");
    // clip-path cuts an outside outline, so clipped controls drop the clip while focused.
    expect(css).toMatch(/\.wf-navbar__links a:focus-visible[^{}]*\{[^}]*clip-path:none/);
  },
  "dopamine-playful": (css) => {
    expect(css).toMatch(/\.wf-btn:hover\{[^}]*translateY\(-3px\)/);
    expect(css).toMatch(/\.wf-btn:active\{[^}]*box-shadow:none/);
    expect(css).toContain(".wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}");
  },
  "editorial-magazine": (css) => {
    expect(css).toContain(".wf-hero--editorial");
    expect(css).toContain("::first-letter");
    // Paragraphs may split across the text columns (an unsplittable paragraph leaves a column nearly empty).
    expect(css).not.toContain(".wf-text__body--editorial>*{break-inside:avoid-column}");
    expect(css).toMatch(/\.wf-text__body--editorial>p\{[^}]*orphans:3;widows:3/);
    expect(css).toMatch(/\.wf-text__body--editorial\{[^}]*overflow-wrap:break-word/);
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
  it("scopes its 404 rules as main.wf-404 so they win over NOT_FOUND_CSS, which comes after the pack", () => {
    expect(css).toContain("main.wf-404");
    expect(css).not.toMatch(/(^|[\s,}])\.wf-404[\s{:]/);
  });
  it("meets its pack-specific checks", () => {
    PACK_CHECKS[id](css);
  });
});
