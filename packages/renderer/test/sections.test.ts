import { describe, it, expect } from "vitest";
import { createStarterSite, type Section, type SiteDocument } from "@webfy/schema";
import { renderRichText } from "../src/inline";
import { SECTION_TYPES, renderSection, RenderError, makeRenderContext, type RenderContext } from "../src/index";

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
  it("defines the four section types", () => {
    expect(Object.keys(SECTION_TYPES).sort()).toEqual(["footer", "hero", "navbar", "text"]);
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
    for (const type of ["gallery", "toString", "__proto__"]) {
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
