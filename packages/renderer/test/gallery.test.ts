import { describe, it, expect } from "vitest";
import { createStarterSite, type Section } from "@webfy/schema";
import { SECTION_TYPES, renderSection, makeRenderContext, renderSite } from "../src/index";
import { fontBytes } from "@webfy/fonts/data";
import { GALLERY_JS, MENU_JS, siteJs } from "../src/js";

const site = createStarterSite("Acme");
const home = site.pages[0]!;
const pub = makeRenderContext(site, home, { isDemo: false });
const sec = (variant: string, props: unknown): Section => ({ id: "g1", type: "gallery", variant, props: props as Record<string, unknown> });
const img = (n: number) => ({ src: `/media/${"a".repeat(23)}${n}-960.webp`, alt: `Photo ${n}`, width: 960, height: 640, widths: [480, 960, 1600] });
const def = SECTION_TYPES.gallery;

describe("gallery", () => {
  it("has label, variants and images field", () => {
    expect(def.label).toBe("Gallery");
    expect([...def.variants]).toEqual(["grid", "masonry", "carousel"]);
    expect(def.fields.find((f) => f.key === "images")).toMatchObject({ kind: "images", max: 24 });
  });
  for (const v of ["grid", "masonry", "carousel"]) {
    it(`${v} renders one root`, () => {
      const html = renderSection(sec(v, { images: [img(1), img(2)] }), pub);
      expect(html).toMatch(new RegExp(`^<section [^>]*class="[^"]*wf-gallery--${v}[ "]`));
      expect(html.match(/<section/g)).toHaveLength(1);
    });
  }
  it("names links of images without alt text: caption, else position", () => {
    const html = renderSection(
      sec("grid", { images: [{ ...img(1), alt: " ", caption: "A <b>cap</b>" }, { ...img(2), alt: "" }, img(3)] }),
      pub,
    );
    expect(html).toContain('aria-label="A &lt;b&gt;cap&lt;/b&gt;"');
    expect(html).toContain('aria-label="Open image 2 of 3"');
    expect(html).not.toContain("Open image 3 of 3");
    expect(html.match(/aria-label="Open image/g)).toHaveLength(1);
  });
  it("rejects 25 images", () => {
    expect(def.propsSchema.safeParse({ images: Array.from({ length: 25 }, (_, i) => img(i)) }).success).toBe(false);
    expect(def.propsSchema.safeParse({ images: Array.from({ length: 24 }, (_, i) => img(i)) }).success).toBe(true);
  });
  it("renders three placeholder tiles when empty", () => {
    for (const v of ["grid", "carousel"]) {
      const html = renderSection(sec(v, { images: [] }), pub);
      expect(html.match(/wf-gallery__placeholder/g)).toHaveLength(3);
      expect(html).toContain("aria-hidden");
      expect(html).not.toContain("<img");
    }
  });
  it("links each image to its largest file", () => {
    const html = renderSection(sec("grid", { images: [img(1)] }), pub);
    expect(html).toContain(`<a class="wf-gallery__link" href="/media/${"a".repeat(23)}1-1600.webp" data-wf-lightbox>`);
    expect(html).not.toContain("<script");
  });
  it("uses the src width when no widths and links https images to themselves", () => {
    const html = renderSection(
      sec("grid", { images: [{ src: `/media/${"b".repeat(24)}-960.jpg`, alt: "x" }, { src: "https://example.com/a.png", alt: "y" }] }),
      pub,
    );
    expect(html).toContain(`href="/media/${"b".repeat(24)}-960.jpg"`);
    expect(html).toContain('href="https://example.com/a.png"');
  });
  it("escapes captions and skips hostile sources", () => {
    const html = renderSection(
      sec("grid", { images: [{ src: "javascript:alert(1)", alt: "bad" }, { ...img(2), caption: "<b>x</b>" }] }),
      pub,
    );
    expect(html).not.toContain("javascript:");
    expect(html).toContain("&lt;b&gt;x&lt;/b&gt;");
    expect(html.match(/<img /g)).toHaveLength(1);
  });
  it("carousel has hidden labelled buttons", () => {
    const html = renderSection(sec("carousel", { images: [img(1)] }), pub);
    expect(html).toContain('<button class="wf-gallery__nav wf-gallery__nav--prev" type="button" hidden data-wf-carousel-prev aria-label="Previous images">');
    expect(html).toContain('aria-label="Next images"');
  });
});

describe("site js", () => {
  const withSections = (types: string[]) => {
    const d = structuredClone(site);
    d.pages[0]!.sections = types.map((t, i) => ({
      id: `s${i}`,
      type: t,
      variant: SECTION_TYPES[t as "gallery"].variants[0]!,
      props: SECTION_TYPES[t as "gallery"].defaultProps as Record<string, unknown>,
    }));
    d.pages = [d.pages[0]!];
    return d;
  };
  const js = (d: typeof site) => renderSite(d, { isDemo: false, fontBytes, siteUrl: "https://acme.example.com" }).filter((f) => /\.js$/.test(f.path));
  it("emits nothing without navbar or gallery", () => expect(js(withSections(["text"]))).toHaveLength(0));
  it("gallery only has lightbox, no menu", () => {
    const f = js(withSections(["gallery"]));
    expect(f).toHaveLength(1);
    expect(f[0]!.body).toContain("wf-lightbox");
    expect(f[0]!.body).not.toContain("data-wf-menu");
  });
  it("both in one file", () => {
    const f = js(withSections(["navbar", "gallery"]));
    expect(f).toHaveLength(1);
    expect(f[0]!.body).toContain("wf-lightbox");
    expect(f[0]!.body).toContain("data-wf-menu");
  });
  it("siteJs and GALLERY_JS", () => {
    expect(siteJs({ menu: false, gallery: false, form: false, pointer: false })).toBeNull();
    expect(siteJs({ menu: true, gallery: false, form: false, pointer: false })).toBe(MENU_JS);
    expect(() => new Function(GALLERY_JS)).not.toThrow();
    expect(() => new Function(MENU_JS)).not.toThrow();
    expect(GALLERY_JS).not.toContain("innerHTML");
  });
});
