import { describe, it, expect } from "vitest";
import { createStarterSite, type Section, type SiteDocument } from "@webfy/schema";
import { renderRichText } from "../src/inline";
import {
  SECTION_TYPES,
  renderSection,
  RenderError,
  makeRenderContext,
  sectionBackground,
  SECTION_BACKGROUNDS,
  STYLE_CSS,
  type RenderContext,
} from "../src/index";

const site: SiteDocument = createStarterSite("Acme");
const home = site.pages[0]!;
const about = site.pages[1]!;
const ctx: RenderContext = makeRenderContext(site, home, { isDemo: false });

const sec = (type: string, variant: string, props: Record<string, unknown>, id = "s1"): Section => ({ id, type, variant, props });

describe("RenderContext", () => {
  it("builds page hrefs", () => {
    expect(ctx.hrefFor("")).toBe("/");
    expect(ctx.hrefFor("about")).toBe("/about/");
    expect(ctx.pages).toBe(site.pages);
  });
});

describe("SECTION_TYPES", () => {
  it("defines the section types", () => {
    expect(Object.keys(SECTION_TYPES).sort()).toEqual(["cards", "cta", "footer", "form", "gallery", "hero", "navbar", "testimonials", "text", "text-image", "video"]);
  });
  for (const def of Object.values(SECTION_TYPES)) {
    it(`${def.type}: defaultProps are valid`, () => {
      expect(def.propsSchema.safeParse(def.defaultProps).success).toBe(true);
    });
    for (const variant of def.variants) {
      it(`${def.type}/${variant} renders defaultProps`, () => {
        const html = renderSection(sec(def.type, variant, def.defaultProps as Record<string, unknown>), ctx);
        expect(html.trim().length).toBeGreaterThan(0);
        expect(html).toContain(`wf-${def.type}--${variant}`);
        expect(html).not.toContain("undefined");
      });
    }
    it(`${def.type}: css uses wf- classes and no hard-coded colours`, () => {
      expect(def.css).toContain(`.wf-${def.type}`);
      const selectors = def.css.match(/\.[a-zA-Z][\w-]*/g) ?? [];
      for (const s of selectors) expect(s.startsWith(".wf-") || /^\.\d/.test(s)).toBe(true);
      expect(def.css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(def.css).not.toMatch(/rgba?\(|hsla?\(/);
    });
  }
});

describe("starter site", () => {
  it("renders every section of every page", () => {
    for (const page of site.pages) {
      const pctx = makeRenderContext(site, page, { isDemo: false });
      for (const section of page.sections) {
        const html = renderSection(section, pctx);
        expect(html).toContain(`wf-${section.type}--${section.variant}`);
      }
    }
  });
  it("navbar auto lists both pages", () => {
    const html = renderSection(home.sections[0]!, ctx);
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/about/"');
    expect(html).toContain(">Home<");
    expect(html).toContain(">About<");
  });
  it("marks the current page in the navbar", () => {
    const html = renderSection(about.sections[0]!, makeRenderContext(site, about, { isDemo: false }));
    expect(html).toMatch(/href="\/about\/"[^>]*aria-current="page"/);
    expect(html).not.toMatch(/href="\/"[^>]*aria-current="page"/);
  });
});

describe("navbar", () => {
  it("accepts at most 8 explicit links", () => {
    const links = (n: number) => Array.from({ length: n }, (_, i) => ({ label: `L${i}`, href: `/p${i}/` }));
    const schema = SECTION_TYPES.navbar.propsSchema;
    expect(schema.safeParse({ brand: "b", links: links(8) }).success).toBe(true);
    expect(schema.safeParse({ brand: "b", links: links(9) }).success).toBe(false);
  });
  it("escapes the brand href", () => {
    const evil = { ...ctx, hrefFor: () => '/"><x' } as RenderContext;
    const html = renderSection(sec("navbar", "simple", { brand: "b", links: [] }), evil);
    expect(html).toContain('class="wf-navbar__brand" href="/&quot;&gt;&lt;x"');
  });
  it("uses <details> for the mobile menu", () => {
    const html = renderSection(home.sections[0]!, ctx);
    expect(html).toContain("<details");
    expect(html).toContain("<summary");
  });
  it("renders explicit links and escapes them", () => {
    const html = renderSection(
      sec("navbar", "centered", { brand: "<b>x</b>", links: [{ label: '"><i>', href: "javascript:x" }] }),
      ctx,
    );
    expect(html).not.toContain("<b>x</b>");
    expect(html).not.toContain("<i>");
    expect(html).toContain('href="#"');
    expect(html).not.toContain("javascript:");
  });
});

describe("hero", () => {
  it("escapes the title", () => {
    const html = renderSection(sec("hero", "split", { title: "<img src=x onerror=alert(1)>" }), ctx);
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
  });
  it("neutralises unsafe links and image sources", () => {
    const html = renderSection(
      sec("hero", "fullbleed", {
        title: "Hi",
        primary: { label: "Go", href: "javascript:x" },
        secondary: { label: "More", href: " data:text/html,x" },
        image: { src: "javascript:x", alt: '" onerror="alert(1)' },
      }),
      ctx,
    );
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("data:");
    expect(html).not.toContain('" onerror="');
    expect(html).toContain('href="#"');
  });
  it("renders an image when given", () => {
    for (const variant of SECTION_TYPES.hero.variants) {
      const html = renderSection(
        sec("hero", variant, { title: "Hi", image: { src: "https://img.example/a.jpg", alt: "A shop" } }),
        ctx,
      );
      expect(html).toContain('src="https://img.example/a.jpg"');
      expect(html).toContain('alt="A shop"');
    }
  });
  it("never emits inline styles (the CSP forbids them)", () => {
    for (const variant of SECTION_TYPES.hero.variants) {
      const html = renderSection(
        sec("hero", variant, { title: "Hi", image: { src: "https://img.example/a.jpg", alt: "" } }),
        ctx,
      );
      expect(html).not.toContain("style=");
    }
  });
});

describe("text", () => {
  it("supports bold, italic and safe links", () => {
    const html = renderSection(sec("text", "single", { body: "Hi **you** [x](javascript:y)" }), ctx);
    expect(html).toContain("<strong>you</strong>");
    expect(html).toContain('href="#"');
    expect(html).not.toContain("javascript:");
    const html2 = renderSection(sec("text", "single", { body: "An *aside* and [docs](https://a.b/?q=1&r=2)" }), ctx);
    expect(html2).toContain("<em>aside</em>");
    expect(html2).toContain('<a href="https://a.b/?q=1&amp;r=2">docs</a>');
  });
  it("splits paragraphs on blank lines and keeps single newlines as breaks", () => {
    const html = renderSection(sec("text", "two-column", { heading: "H", body: "one\nline\n\n  \ntwo" }), ctx);
    expect(html.match(/<p>/g)).toHaveLength(2);
    expect(html).toContain("one<br>line");
  });
  it("escapes raw HTML in the body", () => {
    const html = renderSection(sec("text", "single", { body: "<script>alert(1)</script> **<b>**" }), ctx);
    expect(html).not.toContain("<script");
    expect(html).toContain("<strong>&lt;b&gt;</strong>");
  });
  it("renders pathological input in linear time", () => {
    for (const unit of ["**a ", "[a ", "[a](x", "*a "]) {
      const body = unit.repeat(Math.ceil(40_000 / unit.length));
      const t0 = performance.now();
      renderRichText(body);
      expect(performance.now() - t0, unit).toBeLessThan(100);
    }
  });
  it("rejects bodies over 10,000 characters", () => {
    const def = SECTION_TYPES["text"]!;
    expect(def.propsSchema.safeParse({ ...def.defaultProps, body: "x".repeat(10_001) }).success).toBe(false);
    expect(def.propsSchema.safeParse({ ...def.defaultProps, body: "x".repeat(10_000) }).success).toBe(true);
  });
  it("leaves unmatched markers alone", () => {
    const html = renderSection(sec("text", "single", { body: "2 * 3 = 6 and **open" }), ctx);
    expect(html).toContain("2 * 3 = 6 and **open");
  });
});

describe("footer", () => {
  it("renders text and links with safe hrefs", () => {
    const html = renderSection(
      sec("footer", "columns", { text: "<b>Acme</b>", links: [{ label: "Bad", href: "javascript:x" }, { label: "Ok", href: "/about/" }] }),
      ctx,
    );
    expect(html).toContain("&lt;b&gt;Acme&lt;/b&gt;");
    expect(html).toContain('href="#"');
    expect(html).toContain('href="/about/"');
  });
});

describe("renderSection errors", () => {
  it("throws unknown_section for an unknown type", () => {
    for (const type of ["video-reel", "toString", "__proto__"]) {
      try {
        renderSection(sec(type, "x", {}, "abc"), ctx);
        expect.unreachable();
      } catch (e) {
        expect(e).toBeInstanceOf(RenderError);
        expect((e as RenderError).code).toBe("unknown_section");
        expect((e as RenderError).sectionId).toBe("abc");
      }
    }
  });
  it("throws invalid_props for bad props", () => {
    try {
      renderSection(sec("hero", "split", { subtitle: "no title" }, "h1"), ctx);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(RenderError);
      expect((e as RenderError).code).toBe("invalid_props");
      expect((e as RenderError).sectionId).toBe("h1");
      expect((e as RenderError).message).toMatch(/title/);
    }
  });
  it("falls back to the first variant for an unknown variant", () => {
    const html = renderSection(sec("text", "nope", { body: "x" }), ctx);
    expect(html).toContain("wf-text--single");
  });
  it("is deterministic", () => {
    const s = home.sections[1]!;
    expect(renderSection(s, ctx)).toBe(renderSection(s, ctx));
  });
});

describe("section roots and preview hooks", () => {
  for (const def of Object.values(SECTION_TYPES)) {
    for (const variant of def.variants) {
      it(`${def.type}/${variant} renders exactly one root element`, () => {
        const html = renderSection(sec(def.type, variant, def.defaultProps as Record<string, unknown>), ctx);
        expect(html).toMatch(/^<(\w+)[\s>][\s\S]*<\/\1>$/);
        expect(html.match(/data-wf-section=/g)).toHaveLength(1);
      });
    }
  }

  const previewCtx = (page = home) => makeRenderContext(site, page, { isDemo: false, mode: "preview" });

  it("publish mode never emits data-wf-field", () => {
    for (const page of site.pages) {
      const c = makeRenderContext(site, page, { isDemo: false });
      for (const s of page.sections) expect(renderSection(s, c)).not.toContain("data-wf-field");
    }
  });

  it("hero editorial renders masthead, deck and a caption only with an image", () => {
    const withImg = renderSection(
      sec("hero", "editorial", { eyebrow: "E", title: "T", subtitle: "S", image: { src: "https://img.example/a.jpg", alt: "A <b> shop" } }),
      ctx,
    );
    for (const c of ["wf-hero--editorial", "wf-hero--with-image", "wf-hero__masthead", "wf-hero__deck", "wf-hero__figure"]) expect(withImg).toContain(c);
    expect(withImg).toContain('<figcaption class="wf-hero__caption">A &lt;b&gt; shop</figcaption>');
    const noImg = renderSection(sec("hero", "editorial", { title: "T" }), ctx);
    expect(noImg).toContain("wf-hero__masthead");
    expect(noImg).not.toContain("figcaption");
    expect(noImg).not.toContain("wf-hero--with-image");
    const noAlt = renderSection(sec("hero", "editorial", { title: "T", image: { src: "https://img.example/a.jpg", alt: "" } }), ctx);
    expect(noAlt).toContain("<figure");
    expect(noAlt).not.toContain("figcaption");
  });
  it("text editorial marks the body", () => {
    expect(renderSection(sec("text", "editorial", { body: "Hi" }), ctx)).toContain("wf-text__body--editorial");
    expect(renderSection(sec("text", "single", { body: "Hi" }), ctx)).not.toContain("wf-text__body--editorial");
  });
  it("preview editorial variants keep the field hooks", () => {
    const hero = renderSection(sec("hero", "editorial", { eyebrow: "E", title: "T", subtitle: "S" }), previewCtx());
    for (const p of ["eyebrow", "title", "subtitle"]) expect(hero).toContain(`data-wf-field="${p}"`);
    expect(renderSection(sec("text", "editorial", { heading: "H", body: "b" }), previewCtx())).toContain('data-wf-field="heading"');
  });

  it("preview hero marks title and primary.label", () => {
    const html = renderSection(sec("hero", "split", { title: "T", primary: { label: "Go", href: "/" } }), previewCtx());
    expect(html).toContain('data-wf-field="title"');
    expect(html).toContain('data-wf-field="primary.label"');
    expect(html).toContain('<h1 class="wf-hero__title" data-wf-field="title">T</h1>');
  });

  it("preview marks the other plain-text fields", () => {
    const hero = renderSection(
      sec("hero", "split", { eyebrow: "E", title: "T", subtitle: "S", secondary: { label: "B", href: "/" } }),
      previewCtx(),
    );
    for (const p of ["eyebrow", "subtitle", "secondary.label"]) expect(hero).toContain(`data-wf-field="${p}"`);
    const nav = renderSection(sec("navbar", "simple", { brand: "B", links: "auto", cta: { label: "C", href: "/" } }), previewCtx());
    expect(nav).toContain('data-wf-field="brand"');
    expect(nav).toContain('data-wf-field="cta.label"');
    const txt = renderSection(sec("text", "single", { heading: "H", body: "b" }), previewCtx());
    expect(txt).toContain('data-wf-field="heading"');
    expect(txt).not.toContain('data-wf-field="body"');
  });

  it("preview does not mark auto navbar links", () => {
    const nav = renderSection(sec("navbar", "simple", { brand: "B", links: "auto" }), previewCtx());
    expect(nav.match(/data-wf-field/g)).toHaveLength(1);
  });

  it("preview footer marks text and each link label", () => {
    const html = renderSection(
      sec("footer", "simple", { text: "x", links: [{ label: "A", href: "/" }, { label: "B", href: "/b" }] }),
      previewCtx(),
    );
    expect(html).toContain('data-wf-field="text"');
    expect(html).toContain('data-wf-field="links.0.label"');
    expect(html).toContain('data-wf-field="links.1.label"');
  });

  it("marks the current page link with aria-current, with or without a trailing slash", () => {
    const c = makeRenderContext(site, about, { isDemo: false });
    for (const href of ["/about", "/about/"]) {
      const html = renderSection(sec("navbar", "simple", { brand: "B", links: [{ label: "About", href }] }), c);
      expect(html).toContain('aria-current="page"');
    }
    const other = renderSection(sec("navbar", "simple", { brand: "B", links: [{ label: "About", href: "/about" }] }), ctx);
    expect(other).not.toContain("aria-current");
  });
});

describe("section background style", () => {
  const withStyle = (style: Record<string, unknown>) =>
    renderSection({ ...sec("text", "single", { body: "x" }), style }, ctx);
  it("adds wf-bg-surface", () => {
    const html = withStyle({ background: "surface" });
    expect(html).toMatch(/^<section data-wf-section="s1" class="[^"]*\bwf-bg-surface\b[^"]*"/);
  });
  it("adds wf-bg-accent-soft", () => expect(withStyle({ background: "accent-soft" })).toContain("wf-bg-accent-soft"));
  it("adds nothing for default or unknown values", () => {
    expect(withStyle({ background: "default" })).not.toContain("wf-bg-");
    expect(withStyle({ background: "red" })).not.toContain("wf-bg-");
    expect(withStyle({})).not.toContain("wf-bg-");
    const evil = withStyle({ background: 'x" onload="' });
    expect(evil).not.toContain("wf-bg-");
    expect(evil).not.toContain("onload");
  });
  it("sectionBackground normalises input", () => {
    expect(sectionBackground(undefined)).toBe("default");
    expect(sectionBackground(null)).toBe("default");
    expect(sectionBackground("surface")).toBe("default");
    expect(sectionBackground({ background: "surface" })).toBe("surface");
    expect(sectionBackground({ background: 3 })).toBe("default");
    expect(SECTION_BACKGROUNDS).toEqual(["default", "surface", "accent-soft"]);
  });
  it("STYLE_CSS defines both classes", () => {
    expect(STYLE_CSS).toContain(".wf-bg-surface{background:var(--color-surface)}");
    expect(STYLE_CSS).toContain(".wf-bg-accent-soft{background:var(--color-accent-soft)}");
  });
});

describe("hero image", () => {
  it("renders srcset for media images and keeps the old shape valid", () => {
    const id = "c".repeat(24);
    const html = renderSection(sec("hero", "split", { title: "T", image: { src: `/media/${id}-960.webp`, alt: "A", width: 960, height: 540, widths: [480, 960] } }), ctx);
    expect(html).toContain("srcset=");
    expect(html).toContain("wf-hero__img");
    expect(SECTION_TYPES.hero.propsSchema.safeParse({ title: "T", image: { src: "https://a.test/x.jpg", alt: "A" } }).success).toBe(true);
  });
});
