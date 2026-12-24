import { describe, expect, it } from "vitest";
import { fontBytes } from "@webfy/fonts/data";
import { createStarterSite, type Section, type SiteDocument } from "@webfy/schema";
import { COLOR_TOKENS, FONT_OPTIONS, SECTION_TYPES, STYLE_PACK_IDS, elementColors, elementCss, elementStyleAt, elementStyles, fontOptionCss, readElementStyle, renderPreviewParts, renderSite } from "../src/index";
import { LIST_KEYS } from "../src/elements";
import { contrast } from "../src/packs/color";
import { themeVars } from "../src/theme";

const section = (over: Partial<Section> = {}): Section => ({
  id: "hero1",
  type: "hero",
  variant: "split",
  props: structuredClone(SECTION_TYPES.hero.defaultProps) as Record<string, unknown>,
  ...over,
});
const site = (sections: Section[], theme: Partial<SiteDocument["theme"]> = {}): SiteDocument => {
  const doc = createStarterSite("Acme");
  return { ...doc, theme: { ...doc.theme, ...theme }, pages: [{ id: "home", slug: "", title: "Home", seo: {}, sections }] };
};
const styled = (elements: Record<string, unknown>, over: Partial<Section> = {}) => section({ style: { elements }, ...over });
const cards = (styles: unknown[], over: Partial<Section> = {}): Section => ({
  id: "cards1",
  type: "cards",
  variant: "grid",
  props: { items: styles.map((_style, i) => ({ title: `T${i}`, text: "x", link: { label: "More", href: "/" }, ...(_style ? { _style } : {}) })) },
  ...over,
});
const publish = (doc: SiteDocument) => {
  const files = renderSite(doc, { isDemo: false, fontBytes, siteUrl: "https://acme.example.com" });
  return { html: files.find((f) => f.path === "index.html")!.body as string, css: files.find((f) => f.path.endsWith(".css"))!.body as string };
};

describe("readElementStyle", () => {
  it("keeps valid values", () => {
    const style = { look: "midnight", color: "accent", background: "#FfE600", font: "inter", size: 48, bold: true, italic: false, align: "center", x: -64, y: 12 };
    expect(readElementStyle(style)).toEqual(style);
  });
  it("drops everything invalid", () => {
    expect(readElementStyle({ color: "red;}body{display:none", font: "Nope", size: 9999, align: "x", x: "1", look: "zzz" })).toEqual({});
    expect(readElementStyle({ color: "#fff", background: "toString", size: NaN, bold: "yes", y: 1201, look: "constructor", font: "__proto__" })).toEqual({});
    for (const v of [null, undefined, "x", 3, [], [{ size: 20 }]]) expect(readElementStyle(v)).toEqual({});
  });
});

describe("elementColors", () => {
  it("gives the hexes that end up in the stylesheet, in the look the element has", () => {
    for (const over of [{}, { look: "neo-brutalism" }, { look: "midnight" }]) {
      const s = styled({ title: { color: "accent", background: "surface", ...over } });
      const doc = site([s]);
      const { color, background, tokens } = elementColors(doc, s, "title");
      expect(color).toBe(tokens.accent);
      expect(elementCss(doc)).toContain(`background:${background}!important;color:${color}!important`);
    }
  });
  it("has none for what was not picked, and puts a card's text on the card's colours", () => {
    const s = cards([{ box: { look: "midnight", background: "bg", color: "muted" }, title: { color: "#101010" }, "link.label": { background: "#FFFFFF" } }], {
      style: { look: "ocean" },
    });
    const at = (path: string) => elementColors(site([s]), s, path);
    expect(at("heading")).toMatchObject({ color: null, background: null, tokens: { accent: "#0A6680" } });
    expect(at("items.0")).toMatchObject({ color: "#A6B0C8", background: "#0F1527" });
    expect(at("items.0.title")).toMatchObject({ color: "#101010", background: "#0F1527", tokens: { accent: "#93A5FF" } });
    expect(at("items.0.text")).toMatchObject({ color: "#A6B0C8", background: "#0F1527" });
    expect(at("items.0.link.label")).toMatchObject({ color: null, background: "#FFFFFF" }); // gets a readable colour by itself
  });
});

describe("fontOptionCss", () => {
  it("has a face for every font on offer", () => {
    const css = fontOptionCss((face) => `/f/${face.file}`);
    for (const { stack } of FONT_OPTIONS) expect(css).toContain(`font-family:${stack.slice(0, stack.indexOf('"', 1) + 1)}`);
  });
});

describe("elementStyles", () => {
  it("maps top-level and item styles to full paths", () => {
    const map = elementStyles(cards([null, { box: { background: "#111111" }, title: { bold: true }, "link.label": { italic: true } }], { style: { elements: { heading: { size: 30 } } } }));
    expect([...map]).toEqual([
      ["heading", { size: 30 }],
      ["items.1", { background: "#111111" }],
      ["items.1.title", { bold: true }],
      ["items.1.link.label", { italic: true }],
    ]);
  });
  it("ignores offsets on items, looks on texts inside items, and paths that are not elements", () => {
    const s = cards([{ box: { x: 10, y: 5 }, title: { look: "ocean", x: 3 }, 'a"]{}': { size: 20 } }], {
      style: { elements: { "items.0": { size: 20 }, 'x"y': { size: 20 }, "": { size: 20 } } },
    });
    expect(elementStyles(s).size).toBe(0);
    expect(elementStyleAt(s, "items.0")).toEqual({});
  });
  it("treats a zero offset as none, and never throws on odd data", () => {
    expect(elementStyles(styled({ title: { x: 0, y: 0 } })).size).toBe(0);
    expect(elementStyles(section({ style: { elements: [1] } })).size).toBe(0);
    expect(elementStyles(section({ props: { items: "x", images: [null, 3, { _style: 4 }] } })).size).toBe(0);
  });
  it("reads the list fields of the section type only, up to 24 items each", () => {
    const many = Array.from({ length: 30 }, () => ({ _style: { box: { bold: true } } }));
    const s = section({ type: "gallery", props: { images: many, items: many, junk: many } });
    expect([...elementStyles(s).keys()]).toEqual(Array.from({ length: 24 }, (_, i) => `images.${i}`));
    expect(elementStyles(section({ props: { items: many } })).size).toBe(0);
    for (const type of ["toString", "nope"]) expect(elementStyles(section({ type, props: { items: many } })).size).toBe(0);
  });
  it("knows every list field that can hold item styles", () => {
    for (const [type, def] of Object.entries(SECTION_TYPES)) {
      const keys = def.fields.filter((f) => f.kind === "list" || f.kind === "links" || f.kind === "images").map((f) => f.key);
      expect(LIST_KEYS[type] ?? [], type).toEqual(keys);
    }
  });
  it("only keeps offsets of a picture", () => {
    expect(elementStyleAt(styled({ image: { x: 5, look: "ocean", color: "text" } }), "image")).toEqual({ x: 5 });
  });
});

describe("elementCss", () => {
  const css = (elements: Record<string, unknown>, over: Partial<Section> = {}, theme = {}) => elementCss(site([styled(elements, over)], theme));

  it("is empty when nothing is set", () => {
    expect(elementCss(createStarterSite("Acme"))).toBe("");
  });
  it("scales sizes above 20 and keeps small ones", () => {
    expect(css({ title: { size: 48 } })).toBe('[data-wf-el="hero1:title"]{font-size:clamp(26px, 3.75vw, 48px)!important}');
    expect(css({ title: { size: 20 } })).toContain("font-size:20px!important");
    expect(css({ title: { size: 24 } })).toContain("clamp(18px, 1.875vw, 24px)");
  });
  it("applies offsets from 900px only and clips the section", () => {
    expect(css({ title: { x: -64, y: 32 } })).toBe(
      '@media (min-width:900px){[data-wf-el="hero1:title"]{translate:max(-64px, -5vw) min(32px, 2.5vw)!important;position:relative;z-index:1}[data-wf-section="hero1"]{overflow-x:clip}}',
    );
    expect(css({ title: { y: 32 } })).toContain("translate:0 min(32px, 2.5vw)");
  });
  it("picks the readable text colour on a background", () => {
    expect(css({ title: { background: "#111111" } })).toContain("color:#FFFFFF!important");
    expect(css({ title: { background: "#FFE600" } })).toContain("color:#17181A!important");
    expect(css({ title: { background: "#111111", color: "accent" } })).toContain("color:#3442C9!important");
    // `text` is dark in the neutral theme and light in midnight, whoever sets it: theme, section or element.
    const bg = { background: "text" };
    expect(css({ title: bg })).toContain("color:#FFFFFF!important");
    expect(css({ title: bg }, {}, { palette: "midnight" })).toContain("color:#17181A!important");
    expect(css({ title: { ...bg, look: "midnight" } })).toContain("color:#17181A!important");
    expect(css({}, { style: { look: "midnight", elements: { title: bg } } })).toContain("color:#17181A!important");
    expect(elementCss(site([cards([{ box: { look: "midnight" }, title: bg }])]))).toContain("color:#17181A!important");
  });
  it("writes theme colours as values, so that a pack redefining a variable changes nothing", () => {
    const out = elementCss(site([cards([{ title: { background: "muted" } }])], { pack: "neo-brutalism" }));
    const banner = section({ id: "cta1", type: "cta", variant: "banner", style: { elements: { heading: { background: "muted" } } }, props: structuredClone(SECTION_TYPES.cta.defaultProps) as Record<string, unknown> });
    for (const rule of [out, elementCss(site([banner], { pack: "neo-brutalism" }))]) {
      const [, bg, ink] = /\{background:(#[0-9A-Fa-f]{6})!important;color:(#[0-9A-Fa-f]{6})!important/.exec(rule)!;
      expect(contrast(bg!, ink!)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("is readable on every theme colour of every pack", () => {
    for (const pack of STYLE_PACK_IDS) {
      const theme = site([], { pack }).theme;
      for (const token of COLOR_TOKENS) {
        const hex = String(themeVars(theme).vars.find(([name]) => name === `--color-${token}`)![1]);
        const out = css({ title: { background: token } }, {}, { pack });
        const [, bg, ink] = /\{background:([^;!]+)!important;color:([^;!]+)!important/.exec(out)!;
        expect(bg, `${pack} ${token}`).toBe(hex);
        expect(contrast(hex, ink!), `${pack} ${token}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
  it("pads texts and items with a background, not buttons", () => {
    expect(css({ title: { background: "surface" } })).toContain("padding:.5em .75em!important;border-radius:var(--radius-control)!important");
    expect(css({ "primary.label": { background: "surface" } })).not.toContain("padding");
    expect(elementCss(site([cards([{ box: { background: "surface" } }])]))).toContain("padding:1.25rem!important;border-radius:var(--radius)!important");
  });
  it("lets a text of an item override the colour of its item", () => {
    const out = elementCss(site([cards([{ title: { color: "#00FF00" }, box: { color: "#FF0000" } }])]));
    expect(out.indexOf('"cards1:items.0"')).toBeLessThan(out.indexOf('"cards1:items.0.title"'));
  });
  it("writes nothing for an id that is not safe in a selector", () => {
    expect(css({ title: { size: 48, x: 5 } }, { id: 'a"]{}b' })).toBe("");
    expect(css({ title: { size: 48 } }, { id: "a".repeat(65) })).toBe("");
  });
});

describe("hooks in the HTML", () => {
  it("publishes data-wf-el on the styled element only", () => {
    const { html, css } = publish(site([styled({ title: { size: 48, look: "ocean" } })]));
    expect(html.match(/data-wf-el="/g)).toHaveLength(1);
    expect(html).toContain('<h1 class="wf-hero__title" data-wf-el="hero1:title" data-wf-el-look="ocean">');
    expect(html).not.toMatch(/data-wf-(field|item|box)=|style=/);
    expect(css).toContain('[data-wf-el="hero1:title"]{font-size:clamp(26px, 3.75vw, 48px)!important}');
  });
  it("gives the preview a hook on every item, picture and paragraph text, and the same override CSS", () => {
    const sections = Object.values(SECTION_TYPES).map((def): Section => ({ id: def.type, type: def.type, variant: def.variants[0]!, props: structuredClone(def.defaultProps) as Record<string, unknown> }));
    sections.find((s) => s.type === "gallery")!.props.images = [{ src: "https://x.test/a.png", alt: "" }];
    sections.find((s) => s.type === "hero")!.style = { look: "midnight", elements: { image: { x: 20 } } };
    const doc = site(sections);
    const parts = renderPreviewParts(doc, "home");
    const html = Object.fromEntries(parts.sections.map((p) => [p.id, p.html]));
    expect(html.cards).toContain('<li class="wf-cards__item" data-wf-item="items.2">');
    expect(html.testimonials).toContain('<figure class="wf-testimonials__item" data-wf-item="items.0">');
    expect(html.gallery).toContain('data-wf-item="images.0"');
    expect(html.footer).toContain('<li data-wf-item="links.1">');
    expect(html.hero).toContain('data-wf-box="image" data-wf-el="hero:image"');
    expect(html.hero).toContain('data-wf-look="midnight"');
    expect(html["text-image"]).toContain('data-wf-box="image"');
    expect(html.text).toContain('data-wf-field="body"');
    expect(html["text-image"]).toContain('data-wf-field="body"');
    expect(html.navbar!.match(/data-wf-field="cta.label"/g)).toHaveLength(2);
    expect(parts.css).toContain(elementCss(doc));
  });
  it("has no picture hook on the fullbleed hero", () => {
    const s = section({ variant: "fullbleed" });
    s.props.image = { src: "https://x.test/a.png", alt: "" };
    expect(renderPreviewParts(site([s]), "home").sections[0]!.html).not.toContain("data-wf-box");
  });
  it("ignores hostile looks and ids", () => {
    const { html, css } = publish(site([styled({ title: { size: 48 } }, { id: 'a"><script>', style: { look: '"><script>', elements: { title: { size: 48 } } } })]));
    expect(html).not.toMatch(/<script>|data-wf-el|data-wf-look/);
    expect(css).not.toContain("data-wf-el");
  });
});
