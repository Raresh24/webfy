import { describe, it, expect } from "vitest";
import { SiteDocumentSchema, createEmptySite, createStarterSite, PAGE_SLUG_RE, RESERVED_PAGE_SLUGS } from "../src/site";

describe("SiteDocumentSchema", () => {
  it("parses an empty site", () => {
    const doc = SiteDocumentSchema.parse(createEmptySite("Test"));
    expect(doc.pages).toHaveLength(1);
    expect(doc.pages[0]?.slug).toBe("");
    expect(doc.pages[0]?.title).toBe("Home");
    expect(doc.theme).toEqual({ palette: "neutral", fontPair: "inter", radius: "md", spacing: "normal" });
  });
  it("rejects version 2", () => {
    const bad = { ...createEmptySite("T"), version: 2 };
    expect(SiteDocumentSchema.safeParse(bad).success).toBe(false);
  });
  it("rejects empty pages", () => {
    const bad = { ...createEmptySite("T"), pages: [] };
    expect(SiteDocumentSchema.safeParse(bad).success).toBe(false);
  });
  it("rejects more than 20 pages", () => {
    const s = createEmptySite("T");
    const mk = (n: number) => ({
      ...s,
      pages: Array.from({ length: n }, (_, i) => ({ ...s.pages[0]!, id: `p${i}`, slug: i === 0 ? "" : `s${i}` })),
    });
    expect(SiteDocumentSchema.safeParse(mk(20)).success).toBe(true);
    const r = SiteDocumentSchema.safeParse(mk(21));
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues.some((i) => i.code === "too_big")).toBe(true);
  });
  it("rejects duplicate section ids across the site", () => {
    const s = createEmptySite("T");
    const sec = (id: string) => ({ id, type: "text", variant: "single", props: {} });
    const page = (id: string, slug: string, ids: string[]) => ({ ...s.pages[0]!, id, slug, sections: ids.map(sec) });
    const bad = { ...s, pages: [page("p0", "", ["a", "b"]), page("p1", "x", ["c", "a"])] };
    const r = SiteDocumentSchema.safeParse(bad);
    expect(r.success).toBe(false);
    if (!r.success) {
      const i = r.error.issues.find((x) => x.message === "Duplicate section id");
      expect(i?.path).toEqual(["pages", 1, "sections", 1, "id"]);
    }
    const ok = { ...s, pages: [page("p0", "", ["a"]), page("p1", "x", ["b"])] };
    expect(SiteDocumentSchema.safeParse(ok).success).toBe(true);
  });
  it("accepts unknown section type", () => {
    const s = createEmptySite("T");
    const doc = {
      ...s,
      pages: [{ ...s.pages[0], sections: [{ id: "s1", type: "totally-unknown", variant: "a", props: { x: 1 } }] }],
    };
    expect(SiteDocumentSchema.safeParse(doc).success).toBe(true);
  });
  it("trims the name and rejects blank or over-80-char names", () => {
    const ok = SiteDocumentSchema.parse({ ...createEmptySite("T"), name: "  Hi  " });
    expect(ok.name).toBe("Hi");
    expect(SiteDocumentSchema.safeParse({ ...createEmptySite("T"), name: "   " }).success).toBe(false);
    expect(SiteDocumentSchema.safeParse({ ...createEmptySite("T"), name: "" }).success).toBe(false);
    expect(SiteDocumentSchema.safeParse({ ...createEmptySite("T"), name: "x".repeat(81) }).success).toBe(false);
    expect(SiteDocumentSchema.safeParse({ ...createEmptySite("T"), name: "x".repeat(80) }).success).toBe(true);
  });

  describe("page address rules", () => {
    const withSlugs = (slugs: string[]) => {
      const s = createEmptySite("T");
      const base = s.pages[0]!;
      return { ...s, pages: slugs.map((slug, i) => ({ ...base, id: `p${i}`, slug, title: `P${i}` })) };
    };
    const messages = (doc: unknown) => {
      const r = SiteDocumentSchema.safeParse(doc);
      return r.success ? [] : r.error.issues.map((i) => i.message);
    };

    it("exposes the slug regex and reserved list", () => {
      expect(PAGE_SLUG_RE.test("about")).toBe(true);
      expect(RESERVED_PAGE_SLUGS).toEqual(["assets"]);
    });
    it("rejects duplicate slugs", () => {
      expect(messages(withSlugs(["", "about", "about"]))).toContain("Duplicate page address");
    });
    it("rejects two home pages", () => {
      expect(messages(withSlugs(["", ""]))).toContain("Only one home page is allowed");
    });
    it("rejects a site with no home page", () => {
      expect(messages(withSlugs(["about"]))).toContain("A home page is required");
    });
    it("rejects invalid and reserved slugs", () => {
      expect(messages(withSlugs(["", "Assets"]))).toContain("Invalid page address");
      expect(messages(withSlugs(["", "-x"]))).toContain("Invalid page address");
      expect(messages(withSlugs(["", "assets"]))).toContain("Reserved page address");
    });
    it("reports the issue on the slug path", () => {
      const r = SiteDocumentSchema.safeParse(withSlugs(["", "about", "about"]));
      expect(r.success).toBe(false);
      if (!r.success) expect(r.error.issues.find((i) => i.message === "Duplicate page address")?.path).toEqual(["pages", 2, "slug"]);
    });
    it("enforces the 40-char limit", () => {
      const ok = "a" + "b".repeat(38) + "c";
      expect(ok).toHaveLength(40);
      expect(SiteDocumentSchema.safeParse(withSlugs(["", ok])).success).toBe(true);
      expect(SiteDocumentSchema.safeParse(withSlugs(["", ok + "d"])).success).toBe(false);
    });
  });

  describe("createStarterSite", () => {
    it("parses and has Home and About pages", () => {
      const doc = SiteDocumentSchema.parse(createStarterSite("Acme"));
      expect(doc.pages.map((p) => p.slug)).toEqual(["", "about"]);
      expect(doc.pages[0]?.sections.map((s) => s.type)).toEqual(["navbar", "hero", "text", "footer"]);
      expect(doc.pages[1]?.sections.map((s) => s.type)).toEqual(["navbar", "text", "footer"]);
      const hero = doc.pages[0]?.sections.find((s) => s.type === "hero");
      expect(hero?.props.title).toContain("Acme");
      const nav = doc.pages[0]?.sections[0];
      expect(nav?.props.brand).toBe("Acme");
      expect(doc.theme).toEqual(createEmptySite("x").theme);
    });
    it("uses unique ids", () => {
      const doc = createStarterSite("Acme");
      const ids = [...doc.pages.map((p) => p.id), ...doc.pages.flatMap((p) => p.sections.map((s) => s.id))];
      expect(new Set(ids).size).toBe(ids.length);
    });
  });

  describe("page title", () => {
    const withTitle = (title: string) => {
      const d = createEmptySite("T");
      d.pages[0]!.title = title;
      return SiteDocumentSchema.safeParse(d);
    };
    it("rejects a blank title", () => expect(withTitle("   ").success).toBe(false));
    it("rejects a title over 60 characters", () => expect(withTitle("x".repeat(61)).success).toBe(false));
    it("accepts 60 characters", () => expect(withTitle("x".repeat(60)).success).toBe(true));
    it("trims the title", () => {
      const r = withTitle(" About ");
      expect(r.success && r.data.pages[0]!.title).toBe("About");
    });
  });
  it("parses old documents without favicon or a social image, and accepts both", () => {
    const old = createEmptySite("T");
    expect(SiteDocumentSchema.safeParse(old).success).toBe(true);
    const doc = { ...old, favicon: "/media/x.webp", pages: [{ ...old.pages[0]!, seo: { image: "https://x.test/a.png" } }] };
    expect(SiteDocumentSchema.safeParse(doc).success).toBe(true);
  });
  it("rejects a favicon over 200 chars and a social image over 2048", () => {
    const old = createEmptySite("T");
    expect(SiteDocumentSchema.safeParse({ ...old, favicon: "a".repeat(200) }).success).toBe(true);
    expect(SiteDocumentSchema.safeParse({ ...old, favicon: "a".repeat(201) }).success).toBe(false);
    const page = { ...old.pages[0]!, seo: { image: "a".repeat(2049) } };
    expect(SiteDocumentSchema.safeParse({ ...old, pages: [page] }).success).toBe(false);
  });
});
