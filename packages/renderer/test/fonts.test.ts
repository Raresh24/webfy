import { describe, expect, it } from "vitest";
import { createStarterSite } from "@webfy/schema";
import { FONT_FACES } from "@webfy/fonts";
import { fontBytes } from "@webfy/fonts/data";
import { FONT_PAIRS, fontAssetPath, fontFaceCss, renderPreviewParts, renderSite, renderSiteCss } from "../src/index";

const FONT_RE = /^assets\/fonts\/[a-z0-9-]+\.[0-9a-f]{8}\.woff2$/;
const themeOf = (fontPair: string) => ({ ...createStarterSite("Acme").theme, fontPair });
const site = (fontPair: string) => {
  const doc = createStarterSite("Acme");
  doc.theme.fontPair = fontPair as never;
  return doc;
};

describe("font pairs", () => {
  it("start with the hosted family and keep system fallbacks", () => {
    expect(FONT_PAIRS.inter.heading).toMatch(/^"Inter Variable", /);
    expect(FONT_PAIRS.inter.body).toMatch(/^"Inter Variable", /);
    expect(FONT_PAIRS.classic.heading).toMatch(/^"Source Serif 4 Variable", /);
    expect(FONT_PAIRS.classic.body).toMatch(/^"Inter Variable", /);
    expect(FONT_PAIRS["mono-accent"].heading).toMatch(/^"JetBrains Mono Variable", /);
    expect(FONT_PAIRS["mono-accent"].body).toMatch(/^"Inter Variable", /);
    for (const f of Object.values(FONT_PAIRS)) {
      expect(f.heading).toMatch(/(sans-serif|serif|monospace)$/);
      expect(f.body).toMatch(/sans-serif$/);
    }
  });
});

describe("fontFaceCss", () => {
  const url = (face: (typeof FONT_FACES)[number]) => `/x/${face.file}`;

  it("emits only the faces of the pair, with swap and unicode-range", () => {
    const css = fontFaceCss(themeOf("classic"), url);
    expect(css.match(/@font-face\{/g)).toHaveLength(4);
    expect(css).toContain('font-family:"Source Serif 4 Variable"');
    expect(css).toContain('font-family:"Inter Variable"');
    expect(css).not.toContain("JetBrains");
    expect(css.match(/font-display:swap/g)).toHaveLength(4);
    expect(css.match(/unicode-range:U\+/g)).toHaveLength(4);
    expect(css).toContain('url("/x/source-serif-4-latin-ext.woff2") format("woff2")');
  });

  it("inter uses two faces and unknown pairs fall back to inter", () => {
    expect(fontFaceCss(themeOf("inter"), url).match(/@font-face\{/g)).toHaveLength(2);
    expect(fontFaceCss(themeOf("nope"), url)).toBe(fontFaceCss(themeOf("inter"), url));
  });

  it("asset path is hashed", () => {
    const face = FONT_FACES.find((f) => f.file === "inter-latin.woff2")!;
    expect(fontAssetPath(face)).toBe(`assets/fonts/inter-latin.${face.hash}.woff2`);
  });
});

describe("published fonts", () => {
  it("classic emits exactly 4 woff2 files whose paths appear in the CSS", () => {
    const files = renderSite(site("classic"), { isDemo: false, fontBytes, siteUrl: "https://acme.example.com" });
    const fonts = files.filter((f) => f.contentType === "font/woff2");
    expect(fonts).toHaveLength(4);
    const css = files.find((f) => f.path.endsWith(".css"))!.body as string;
    for (const f of fonts) {
      expect(f.path).toMatch(FONT_RE);
      expect(f.body).toBeInstanceOf(Uint8Array);
      expect(css).toContain(`url("/${f.path}")`);
    }
    expect(fonts.some((f) => f.path.includes("jetbrains"))).toBe(false);
    const serif = fonts.find((f) => f.path.startsWith("assets/fonts/source-serif-4-latin."))!;
    expect(serif.body).toEqual(fontBytes("source-serif-4-latin.woff2"));
  });

  it("publishes Romanian stand-in files only for packs whose family has one, each file once", () => {
    const publish = (pack?: string) => {
      const doc = createStarterSite("Acme");
      if (pack) doc.theme.pack = pack as never;
      return renderSite(doc, { isDemo: false, fontBytes, siteUrl: "https://acme.example.com" })
        .filter((f) => f.contentType === "font/woff2")
        .map((f) => f.path);
    };
    const comic = publish("comic-halftone");
    expect(comic.some((p) => p.startsWith("assets/fonts/comic-relief-latin-ext-400."))).toBe(true);
    expect(comic.some((p) => p.startsWith("assets/fonts/comic-relief-latin-ext-700."))).toBe(true);
    for (const paths of [publish(), publish("swiss-grid"), publish("terminal-tui")]) {
      expect(paths.some((p) => /comic-relief|caveat-brush|baloo-2-latin-ext-800/.test(p))).toBe(false);
      expect(new Set(paths).size).toBe(paths.length);
    }
    for (const pack of ["memphis-pop", "dopamine-playful", "claymorphism", "comic-halftone", "paper-collage"]) {
      const paths = publish(pack);
      expect(new Set(paths).size, pack).toBe(paths.length);
    }
  });

  it("renderSiteCss takes a font url override", () => {
    const css = renderSiteCss(site("mono-accent"), { isDemo: false, fontUrl: (f) => `https://cdn.test/${f.file}` });
    expect(css).toContain('url("https://cdn.test/jetbrains-mono-latin.woff2")');
    expect(css).not.toContain("assets/fonts/");
  });

  it("preview passes fontUrl and mediaBase through", () => {
    const doc = site("inter");
    const hero = doc.pages[0]!.sections.find((s) => s.type === "hero")!;
    (hero.props as Record<string, unknown>).image = { src: "/media/0123456789abcdef01234567-960.webp", alt: "", widths: [960] };
    const parts = renderPreviewParts(doc, doc.pages[0]!.id, {
      mediaBase: "https://api.test/media/site1",
      fontUrl: (f) => `https://api.test/fonts/${f.file}`,
    });
    expect(parts.css).toContain('url("https://api.test/fonts/inter-latin.woff2")');
    expect(parts.sections.map((s) => s.html).join("")).toContain("https://api.test/media/site1/0123456789abcdef01234567-960.webp");
  });
});
