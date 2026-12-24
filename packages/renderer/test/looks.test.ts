import { describe, expect, it } from "vitest";
import { fontBytes } from "@webfy/fonts/data";
import { createStarterSite, type Section, type SiteDocument } from "@webfy/schema";
import { FONT_OPTIONS, LOOKS, PALETTES, SECTION_TYPES, STYLE_PACKS, STYLE_PACK_IDS, lookCss, renderSite, renderSiteCss, scopeCss, sectionLook, siteFontFaces, fontFacesFor } from "../src/index";
import { BOXED_GRID, BOXED_NUMBERED, BOXED_TESTIMONIALS, CORNER_NUMBERED, FLAT_TESTIMONIALS, PADDED_GRID, STACKED_NUMBERED } from "../src/looks";

const W = ":where(.s)";
const site = (looks: (string | null)[], theme: Partial<SiteDocument["theme"]> = {}, elements?: Record<string, unknown>): SiteDocument => {
  const doc = createStarterSite("Acme");
  const sections = looks.map((look, i): Section => ({
    id: `s${i}`,
    type: "hero",
    variant: "split",
    props: structuredClone(SECTION_TYPES.hero.defaultProps) as Record<string, unknown>,
    ...(look || elements ? { style: { ...(look ? { look } : {}), ...(elements ? { elements } : {}) } } : {}),
  }));
  return { ...doc, theme: { ...doc.theme, ...theme }, pages: [{ id: "home", slug: "", title: "Home", seo: {}, sections }] };
};

/** Preludes of every rule, at-rules first-class; strings are blanked so braces inside them do not count. */
function preludes(css: string): string[] {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/"(?:[^"\\]|\\.)*"/g, '""');
  return [...clean.matchAll(/(?:^|[{};])([^{};]+)\{/g)].map((m) => m[1]!.trim());
}
const styleRules = (css: string) => preludes(css).filter((p) => !p.startsWith("@") && !/^(from|to|[\d.]+%)/.test(p));

describe("LOOKS", () => {
  it("lists the palettes, then the packs, with their colours", () => {
    expect(LOOKS.map((l) => l.id)).toEqual([...Object.keys(PALETTES), ...STYLE_PACK_IDS]);
    expect(LOOKS).toHaveLength(45);
    for (const l of LOOKS) for (const c of Object.values(l.colors)) expect(c, l.id).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(LOOKS.find((l) => l.id === "midnight")).toMatchObject({ kind: "palette", scheme: "dark", name: "Midnight" });
  });
  it("sectionLook accepts known ids only", () => {
    expect(sectionLook({ look: "liquid-glass" })).toBe("liquid-glass");
    for (const v of [undefined, null, [], { look: "zzz" }, { look: "toString" }, { look: 3 }]) expect(sectionLook(v)).toBeNull();
  });
});

describe("scopeCss", () => {
  it("adds the scope to the last compound, before a pseudo-element", () => {
    expect(scopeCss(".a,.b::before{x:y}", W, null)).toBe(`.a${W},.b${W}::before{x:y}`);
    expect(scopeCss("@media(min-width:1px){.a:hover{}}", W, null)).toBe(`@media(min-width:1px){.a:hover${W}{}}`);
    expect(scopeCss("a:not(.x,.y) > b{}", W, null)).toBe(`a:not(.x,.y) > b${W}{}`);
    expect(scopeCss(".a:has(> .b::before) .c{}", W, null)).toBe(`.a:has(> .b::before) .c${W}{}`);
    expect(scopeCss("::selection{x:y}", W, null)).toBe(`${W}::selection{x:y}`);
    expect(scopeCss(':where(.a+.b)::before{content:"},{"}', W, null)).toBe(`:where(.a+.b)${W}::before{content:"},{"}`);
  });
  it("leaves keyframes and font faces alone", () => {
    const css = "@keyframes k{from{a:b}50%{a:c}}\n@font-face{font-family:x}";
    expect(scopeCss(css, W, "B")).toBe(css);
  });
  it("turns body into the look root and drops the rest of the page chrome", () => {
    expect(scopeCss("body{x:y}@media(a){body{z:w}}", W, "ROOT")).toBe("ROOT{x:y}\n@media(a){ROOT{z:w}}");
    expect(scopeCss("html{x:y}body::before{x:y}body .a{x:y}:root{x:y}", W, "ROOT")).toBe("");
    expect(scopeCss("html,.a{x:y}", W, "ROOT")).toBe(`.a${W}{x:y}`);
  });
  it("keeps the variables a pack declares on :root", () => {
    expect(scopeCss(":root{--a:1;color:red}", W, "ROOT")).toBe("ROOT{--a:1}");
  });
  it.each(STYLE_PACK_IDS)("%s stays balanced and keeps every other rule", (id) => {
    const src = STYLE_PACKS[id]!.css;
    const out = scopeCss(src, W, "ROOT");
    let depth = 0;
    for (const ch of out.replace(/"(?:[^"\\]|\\.)*"/g, '""')) {
      if (ch === "{") depth += 1;
      if (ch === "}") depth -= 1;
      expect(depth).toBeGreaterThanOrEqual(0);
    }
    expect(depth).toBe(0);
    const page = (p: string) => p.split(",").every((s) => /^(html|body::|body\s)/.test(s.trim()));
    const dropped = styleRules(src).filter(page).length;
    expect(styleRules(out)).toHaveLength(styleRules(src).length - dropped);
    for (const p of styleRules(out)) expect(p === "ROOT" || p.includes(W), p).toBe(true);
    // Without a look root (the page's own pack) nothing is dropped.
    expect(styleRules(scopeCss(src, W, null))).toHaveLength(styleRules(src).length);
  });
});

describe("lookCss", () => {
  it("is empty without looks", () => {
    expect(lookCss(site([null]))).toBe("");
    expect(renderSiteCss(site([null], { pack: "neo-brutalism" }), { isDemo: false })).toContain(STYLE_PACKS["neo-brutalism"]!.css);
  });
  it("keeps the variables of two looks apart", () => {
    const css = lookCss(site(["midnight", "liquid-glass"]));
    expect(css).toMatch(/\[data-wf-look="midnight"\]\)\{color-scheme:dark;[^}]*--color-bg:#0F1527;/);
    expect(css).toMatch(new RegExp(`\\[data-wf-look="liquid-glass"\\]\\)\\{color-scheme:dark;[^}]*--color-bg:${STYLE_PACKS["liquid-glass"]!.tokens.vars["--color-bg"]};`));
  });
  it("keeps the page's pack out of looks only when there are some", () => {
    const css = renderSiteCss(site(["midnight"], { pack: "neo-brutalism" }), { isDemo: false });
    expect(css).toContain(".wf-btn:hover:where(:not([data-wf-look],[data-wf-look] *,[data-wf-el-look],[data-wf-el-look] *)){");
  });
  it("passes keyframes through once when a pack is used on a section and on an element", () => {
    const css = lookCss(site(["neo-brutalism"], {}, { title: { look: "neo-brutalism" } }));
    expect(css.match(/@keyframes wf-nb-marquee/g)).toHaveLength(1);
    expect(css).toContain('.wf-btn:where([data-wf-el-look="neo-brutalism"],[data-wf-el-look="neo-brutalism"] *){');
  });
  it("keeps a look root opaque where its pack counts on the page background", () => {
    const css = lookCss(site(["liquid-glass"], {}, { title: { look: "synthwave-grid" } }));
    // A transparent bar, a tinted band, and a title painted with a clipped gradient.
    expect(css).toContain('.wf-navbar:where([data-wf-look="liquid-glass"]){background-color:var(--color-bg)}');
    expect(css).toMatch(/\.wf-btn--secondary:where\(\[data-wf-look="liquid-glass"\]\)\{background-color:var\(--color-bg\);background-image:linear-gradient\(rgba/);
    expect(css).toContain('.wf-hero__title:where([data-wf-el-look="synthwave-grid"]){background:var(--color-bg);color:var(--color-text);-webkit-text-fill-color:currentColor}');
  });
  it("writes theme colours into the variables a pack derives from them", () => {
    const ink = STYLE_PACKS["grainy-gradient"]!.tokens.vars["--color-text"];
    expect(lookCss(site(["grainy-gradient"]))).toContain(`:where([data-wf-look="grainy-gradient"]){--gg-ink:${ink}}`);
  });
  it("pads items only where the look's own design does not", () => {
    const doc = site([null]);
    const css = (look: string) => {
      const items = [{ title: "a", text: "b", _style: { box: { look } } }];
      return lookCss({ ...doc, pages: [{ ...doc.pages[0]!, sections: [{ id: "c", type: "cards", variant: "grid", props: { items } }] }] });
    };
    expect(css("terminal-tui")).toContain('.wf-cards--grid .wf-cards__item:where([data-wf-el-look="terminal-tui"]){padding:1.25rem}');
    expect(css("neo-brutalism")).not.toContain('.wf-cards--grid .wf-cards__item:where([data-wf-el-look="neo-brutalism"]){padding:1.25rem}');
  });
  it("puts element styles after the look sheets", () => {
    const css = renderSiteCss(site(["neo-brutalism"], {}, { title: { size: 40 } }), { isDemo: false });
    expect(css.indexOf('[data-wf-el="s0:title"]')).toBeGreaterThan(css.lastIndexOf('[data-wf-look="neo-brutalism"]'));
  });
});

describe("siteFontFaces", () => {
  const families = (doc: SiteDocument) => [...new Set(siteFontFaces(doc).map((f) => f.family))].sort();
  it("equals the theme's faces without overrides", () => {
    for (const theme of [{}, { pack: "comic-halftone" }, { fontPair: "classic" }]) {
      const doc = site([null], theme);
      expect(siteFontFaces(doc)).toEqual(fontFacesFor(doc.theme));
    }
  });
  it("adds the fonts of looks and elements, each once, to the CSS and the files", () => {
    const pack = STYLE_PACKS["neo-brutalism"]!;
    const extra = FONT_OPTIONS.find((f) => f.label === "JetBrains Mono")!;
    const doc = site(["neo-brutalism", "neo-brutalism"], {}, { title: { font: extra.id } });
    expect(families(doc)).toEqual([...new Set(["Inter Variable", "JetBrains Mono Variable", pack.fonts.heading, pack.fonts.body])].sort());
    const files = renderSite(doc, { isDemo: false, fontBytes, siteUrl: "https://a.example.com" });
    const fonts = files.filter((f) => f.contentType === "font/woff2").map((f) => f.path);
    expect(new Set(fonts).size).toBe(fonts.length);
    const css = files.find((f) => f.path.endsWith(".css"))!.body as string;
    expect(css.match(/@font-face\{/g)).toHaveLength(siteFontFaces(doc).length);
    for (const p of fonts) expect(css.split(`url("/${p}")`)).toHaveLength(2);
  });
});

describe("item padding lists", () => {
  it.each([
    ["grid cards", [BOXED_GRID, PADDED_GRID]],
    ["numbered cards", [BOXED_NUMBERED, STACKED_NUMBERED, CORNER_NUMBERED]],
    ["testimonials", [BOXED_TESTIMONIALS, FLAT_TESTIMONIALS]],
  ])("has every pack on exactly one side for %s: classify a new pack in looks.ts", (_name, lists) => {
    for (const id of STYLE_PACK_IDS) expect(lists.filter((l) => l.has(id)), id).toHaveLength(1);
    for (const list of lists) for (const id of list) expect(STYLE_PACK_IDS).toContain(id);
  });
});

describe("FONT_OPTIONS", () => {
  it("is unique, sorted and hosted", () => {
    const labels = FONT_OPTIONS.map((f) => f.label);
    expect(new Set(labels).size).toBe(labels.length);
    expect(new Set(FONT_OPTIONS.map((f) => f.id)).size).toBe(labels.length);
    expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b, "en")));
    for (const f of FONT_OPTIONS) {
      expect(f.id).toMatch(/^[a-z0-9-]+$/);
      expect(families1(f.stack).length, f.label).toBeGreaterThan(0);
    }
  });
  const families1 = (stack: string) => siteFontFaces(site([null], {}, {})).concat(allFaces()).filter((f) => stack.startsWith(`"${f.family}"`));
  const allFaces = () => STYLE_PACK_IDS.flatMap((pack) => fontFacesFor({ ...site([null]).theme, pack })).concat(["inter", "classic", "mono-accent"].flatMap((fontPair) => fontFacesFor({ ...site([null]).theme, fontPair })));
});

describe("a pack on one element", () => {
  const css = (type: "hero" | "cta" | "footer", variant: string, path: string, pack: string) => {
    const doc = createStarterSite("T") as SiteDocument;
    const section = doc.pages[0]!.sections[0]!;
    Object.assign(section, { type, variant, style: { elements: { [path]: { look: pack } } } });
    return lookCss(doc);
  };
  it("does not take the ink of a banner, hero or footer that the element does not sit on", () => {
    // The element has its own background: these colours were picked for another one.
    expect(STYLE_PACKS["immersive-3d"]!.css).toMatch(/\.wf-cta--banner \.wf-btn--secondary\{color:/);
    expect(css("cta", "banner", "secondary.label", "immersive-3d")).not.toMatch(/\.wf-cta--banner \.wf-btn--secondary:where\([^{]*\{color:/);
    expect(STYLE_PACKS["bento-grid"]!.css).toMatch(/\.wf-hero--split \.wf-eyebrow/);
    expect(css("hero", "split", "eyebrow", "bento-grid")).not.toMatch(/\.wf-hero--split \.wf-eyebrow:where\([^{]*\{[^}]*(?<!-)color:var\(--color-on-accent-fill\)/);
    expect(css("footer", "columns", "text", "anti-design-chaos")).not.toMatch(/\.wf-footer--columns \.wf-footer__text:where\([^{]*\{[^}]*(?<!-)color:var\(--color-bg\)/);
  });
  it("keeps the hover colour of a button whose fill is painted by a pseudo-element", () => {
    expect(css("hero", "fullbleed", "primary.label", "art-deco-luxe")).toMatch(/\.wf-hero--fullbleed \.wf-btn:hover:where\([^{]*\{color:var\(--color-on-accent-fill\)/);
  });
  it("rounds a box of text without cutting off its letters", () => {
    expect(css("hero", "split", "title", "kinetic-typography")).toContain("border-radius:1.5rem;border:");
    expect(css("hero", "split", "title", "organic-fluid")).toContain("border-radius:1.5rem;border:");
    expect(css("hero", "split", "title", "bento-grid")).toContain("border-radius:var(--radius);border:");
  });
  it("keeps rules that paint the background as well", () => {
    expect(css("cta", "banner", "primary.label", "immersive-3d")).toMatch(/\.wf-cta--banner \.wf-btn--primary:where\([^{]*\{background:var\(--color-bg\);color:var\(--color-text\)/);
  });
});
