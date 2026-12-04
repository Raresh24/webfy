import { describe, it, expect } from "vitest";
import { createStarterSite, type Section } from "@webfy/schema";
import { SECTION_TYPES, renderSection, makeRenderContext, type SectionType } from "../src/index";

const site = createStarterSite("Acme");
const home = site.pages[0]!;
const pub = makeRenderContext(site, home, { isDemo: false });
const prev = makeRenderContext(site, home, { isDemo: false, mode: "preview" });

const sec = (type: string, variant: string, props: unknown): Section => ({
  id: "s1",
  type,
  variant,
  props: props as Record<string, unknown>,
});
const MEDIA = "/media/0123456789abcdef01234567-960.webp";
const img = { src: MEDIA, alt: "A studio", width: 960, height: 640, widths: [480, 960] };

const SPECS: { type: SectionType; label: string; variants: string[] }[] = [
  { type: "text-image", label: "Text + image", variants: ["image-left", "image-right"] },
  { type: "cards", label: "Cards", variants: ["grid", "boxed", "numbered"] },
  { type: "testimonials", label: "Testimonials", variants: ["grid", "spotlight"] },
  { type: "cta", label: "Call to action", variants: ["banner", "centered", "split"] },
];

for (const spec of SPECS) {
  describe(spec.type, () => {
    const def = SECTION_TYPES[spec.type];
    const props = def.defaultProps as Record<string, unknown>;

    it("has the expected label and variants", () => {
      expect(def.label).toBe(spec.label);
      expect([...def.variants]).toEqual(spec.variants);
      expect(def.description.length).toBeGreaterThan(10);
    });

    for (const v of spec.variants) {
      it(`${v} renders one root with its class`, () => {
        const html = renderSection(sec(spec.type, v, props), pub);
        expect(html).toMatch(new RegExp(`^<section [^>]*class="[^"]*wf-${spec.type}--${v}[ "]`));
        expect(html.match(/<section /g)).toHaveLength(1);
        expect(html.trimEnd().endsWith("</section>")).toBe(true);
      });
    }

    it("default props pass the schema", () => {
      expect(def.propsSchema.safeParse(props).success).toBe(true);
    });

    it("fields and props keys match", () => {
      const keys = def.fields.map((f) => f.key).sort();
      const shape = Object.keys((def.propsSchema as unknown as { shape: object }).shape).sort();
      expect(keys).toEqual(shape);
    });

    it("publish mode has no data-wf-field", () => {
      expect(renderSection(sec(spec.type, spec.variants[0]!, props), pub)).not.toContain("data-wf-field");
    });

    it("escapes user text", () => {
      const evil = "<script>alert(1)</script>";
      const p: Record<string, unknown> = { ...props, heading: evil };
      if (spec.type === "cards") p.items = [{ title: evil, text: evil }];
      if (spec.type === "testimonials") p.items = [{ quote: evil, name: evil, role: evil }];
      const html = renderSection(sec(spec.type, spec.variants[0]!, p), pub);
      expect(html).not.toContain("<script>");
      expect(html).toContain("&lt;script&gt;");
    });
  });
}

describe("list limits", () => {
  const item = {
    cards: { title: "T", text: "x" },
    testimonials: { quote: "q", name: "n" },
  } as const;
  for (const type of ["cards", "testimonials"] as const) {
    it(`${type}: 0 and 13 items fail, 1 and 12 pass`, () => {
      const schema = SECTION_TYPES[type].propsSchema;
      const make = (n: number) => ({ items: Array.from({ length: n }, () => item[type]) });
      expect(schema.safeParse(make(0)).success).toBe(false);
      expect(schema.safeParse(make(13)).success).toBe(false);
      expect(schema.safeParse(make(1)).success).toBe(true);
      expect(schema.safeParse(make(12)).success).toBe(true);
    });
    it(`${type}: list field mirrors the limits`, () => {
      const f = SECTION_TYPES[type].fields.find((x) => x.key === "items");
      expect(f).toMatchObject({ kind: "list", min: 1, max: 12, itemLabel: type === "cards" ? "Card" : "Testimonial" });
    });
  }
  it("default props hold three items", () => {
    expect(SECTION_TYPES.cards.defaultProps.items).toHaveLength(3);
    expect(SECTION_TYPES.testimonials.defaultProps.items).toHaveLength(3);
  });
});

describe("text-image", () => {
  const def = SECTION_TYPES["text-image"];
  it("shows placeholder art without an image", () => {
    const html = renderSection(sec("text-image", "image-left", def.defaultProps), pub);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("wf-text-image__art");
    expect(html).not.toContain("<img");
  });
  it("renders srcset and sizes with a media image", () => {
    const html = renderSection(sec("text-image", "image-right", { ...def.defaultProps, image: img }), pub);
    expect(html).toContain("srcset=");
    expect(html).toContain('sizes="(min-width: 900px) 50vw, 100vw"');
    expect(html).not.toContain("wf-text-image__art");
  });
  it("does not make the image an inline-edit target", () => {
    const html = renderSection(sec("text-image", "image-left", { ...def.defaultProps, image: img }), prev);
    expect(html).not.toMatch(/<img[^>]*data-wf-field/);
    expect(html).toContain('data-wf-field="heading"');
  });
  it("renders the body as rich text and a safe link", () => {
    const html = renderSection(
      sec("text-image", "image-left", { heading: "H", body: "a **b**", link: { label: "Go", href: "javascript:alert(1)" } }),
      pub,
    );
    expect(html).toContain("<strong>b</strong>");
    expect(html).toContain('href="#"');
  });
  it("orders the media first for image-left", () => {
    expect(def.css).toMatch(/\.wf-text-image--image-left \.wf-text-image__media\{[^}]*order:-1/);
  });
});

describe("cards", () => {
  const def = SECTION_TYPES.cards;
  it("preview mode marks item fields", () => {
    const html = renderSection(sec("cards", "grid", def.defaultProps), prev);
    expect(html).toContain('data-wf-field="items.1.title"');
    expect(html).toContain('data-wf-field="items.1.text"');
  });
  it("neutralises javascript: links", () => {
    const html = renderSection(
      sec("cards", "grid", { items: [{ title: "T", text: "x", link: { label: "More", href: "javascript:alert(1)" } }] }),
      pub,
    );
    expect(html).toContain('href="#"');
    expect(html).not.toContain("javascript:");
  });
  it("renders an item image", () => {
    const html = renderSection(sec("cards", "boxed", { items: [{ title: "T", text: "x", image: img }] }), pub);
    expect(html).toContain("srcset=");
  });
});

describe("few items leave no empty columns", () => {
  const items = (n: number) => Array.from({ length: n }, (_, i) => ({ title: `T${i}`, text: "x", quote: "q", name: `N${i}` }));
  for (const type of ["cards", "testimonials"] as const) {
    const def = SECTION_TYPES[type];
    it(`${type}: the list says how many items it holds when there are 1 or 2`, () => {
      for (const v of def.variants) {
        expect(renderSection(sec(type, v, { items: items(1) }), pub)).toContain(`wf-${type}__list wf-${type}__list--1"`);
        expect(renderSection(sec(type, v, { items: items(2) }), pub)).toContain(`wf-${type}__list wf-${type}__list--2"`);
        expect(renderSection(sec(type, v, { items: items(3) }), pub)).toContain(`class="wf-${type}__list"`);
      }
    });
    it(`${type}: CSS narrows the grid for 1 and 2 items on wide screens`, () => {
      expect(def.css).toMatch(new RegExp(`\\.wf-${type}__list--1\\{[^}]*grid-template-columns:minmax\\(0,`));
      const wide = def.css.slice(def.css.indexOf("@media (min-width:900px)"));
      expect(wide).toMatch(new RegExp(`\\.wf-${type}__list--2\\{grid-template-columns:repeat\\(2,minmax\\(0,1fr\\)\\)\\}`));
    });
  }
});

describe("testimonials", () => {
  const def = SECTION_TYPES.testimonials;
  it("uses figure, blockquote and figcaption", () => {
    const html = renderSection(sec("testimonials", "grid", def.defaultProps), pub);
    expect(html).toContain("<figure");
    expect(html).toContain("<blockquote");
    expect(html).toContain("<figcaption");
  });
  it("preview mode marks quotes", () => {
    const html = renderSection(sec("testimonials", "spotlight", def.defaultProps), prev);
    expect(html).toContain('data-wf-field="items.0.quote"');
  });
});

describe("cta", () => {
  it("renders both buttons and omits empty actions", () => {
    const def = SECTION_TYPES.cta;
    const html = renderSection(sec("cta", "banner", def.defaultProps), pub);
    expect(html).toContain("wf-btn--primary");
    expect(html).toContain("wf-btn--secondary");
    const bare = renderSection(sec("cta", "centered", { heading: "Hi" }), pub);
    expect(bare).not.toContain("wf-btn");
  });
});
