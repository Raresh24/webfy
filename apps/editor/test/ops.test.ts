import { SECTION_TYPES } from "@webfy/renderer";
import { createStarterSite, SiteDocumentSchema, type SiteDocument } from "@webfy/schema";
import { describe, expect, it } from "vitest";
import {
  addPage,
  addSection,
  clearElementStyle,
  duplicateSection,
  moveItem,
  moveSection,
  pageSlugError,
  removePage,
  removeSection,
  replaceSectionProps,
  renameSite,
  setElementStyle,
  setPack,
  setSectionBackground,
  setSectionLook,
  setSectionVariant,
  slugifyPage,
  updatePage,
  updateSectionProp,
  updateTheme,
} from "../src/editor/ops";

const starter = () => createStarterSite("Acme");
const valid = (d: SiteDocument) => expect(SiteDocumentSchema.safeParse(d).success).toBe(true);

describe("section ops", () => {
  it("addSection inserts before a trailing footer with fresh id and cloned defaults", () => {
    const doc = starter();
    const home = doc.pages[0]!;
    const { doc: next, sectionId } = addSection(doc, home.id, "hero");
    const sections = next.pages[0]!.sections;
    expect(sections.length).toBe(home.sections.length + 1);
    expect(sections[sections.length - 2]!.id).toBe(sectionId);
    expect(sections[sections.length - 1]!.type).toBe("footer");
    const added = sections.find((s) => s.id === sectionId)!;
    expect(home.sections.some((s) => s.id === sectionId)).toBe(false);
    expect(added.variant).toBe(SECTION_TYPES.hero.variants[0]);
    expect(added.props).toEqual(SECTION_TYPES.hero.defaultProps);
    expect(added.props).not.toBe(SECTION_TYPES.hero.defaultProps);
    expect(next.pages[1]).toBe(doc.pages[1]);
    valid(next);
  });

  it("addSection appends without a footer and honours an index", () => {
    const doc = starter();
    const home = doc.pages[0]!;
    const noFooter = removeSection(doc, home.id, home.sections[3]!.id);
    const a = addSection(noFooter, home.id, "text");
    expect(a.doc.pages[0]!.sections.at(-1)!.id).toBe(a.sectionId);
    const b = addSection(doc, home.id, "text", 0);
    expect(b.doc.pages[0]!.sections[0]!.id).toBe(b.sectionId);
  });

  it("moveSection reorders", () => {
    const doc = starter();
    const home = doc.pages[0]!;
    const ids = home.sections.map((s) => s.id);
    const next = moveSection(doc, home.id, 0, 2);
    expect(next.pages[0]!.sections.map((s) => s.id)).toEqual([ids[1], ids[2], ids[0], ids[3]]);
    expect(next.pages[1]).toBe(doc.pages[1]);
    valid(next);
  });

  it("duplicateSection places a copy right after with a new id", () => {
    const doc = starter();
    const home = doc.pages[0]!;
    const orig = home.sections[1]!;
    const { doc: next, sectionId } = duplicateSection(doc, home.id, orig.id);
    const s = next.pages[0]!.sections;
    expect(s[1]!.id).toBe(orig.id);
    expect(s[2]!.id).toBe(sectionId);
    expect(sectionId).not.toBe(orig.id);
    expect(s[2]!.props).toEqual(orig.props);
    expect(s[2]!.props).not.toBe(orig.props);
    valid(next);
  });

  it("removeSection removes only that section", () => {
    const doc = starter();
    const home = doc.pages[0]!;
    const next = removeSection(doc, home.id, home.sections[1]!.id);
    expect(next.pages[0]!.sections.length).toBe(3);
    expect(next.pages[0]!.sections[0]).toBe(home.sections[0]);
    valid(next);
  });

  it("updateSectionProp changes only the targeted value, immutably", () => {
    const doc = starter();
    const home = doc.pages[0]!;
    const footer = home.sections[3]!;
    const before = structuredClone(doc);
    const next = updateSectionProp(doc, home.id, footer.id, "links.1.label", "X");
    expect(doc).toEqual(before);
    const links = next.pages[0]!.sections[3]!.props.links as { label: string; href: string }[];
    expect(links[1]!.label).toBe("X");
    expect(links[1]!.href).toBe("/about/");
    expect(links[0]).toBe((footer.props.links as unknown[])[0]);
    expect(next.pages[0]!.sections[0]).toBe(home.sections[0]);
    valid(next);
  });

  it("updateSectionProp supports nested paths, creation and undefined-deletes", () => {
    const doc = starter();
    const home = doc.pages[0]!;
    const hero = home.sections[1]!;
    const a = updateSectionProp(doc, home.id, hero.id, "primary.label", "Go");
    expect((a.pages[0]!.sections[1]!.props.primary as { label: string }).label).toBe("Go");
    const b = updateSectionProp(doc, home.id, hero.id, "eyebrow", undefined);
    expect("eyebrow" in b.pages[0]!.sections[1]!.props).toBe(false);
    valid(a);
    valid(b);
  });

  it("setSectionVariant and setSectionBackground", () => {
    const doc = starter();
    const home = doc.pages[0]!;
    const id = home.sections[2]!.id;
    const v = setSectionVariant(doc, home.id, id, "two-column");
    expect(v.pages[0]!.sections[2]!.variant).toBe("two-column");
    const bg = setSectionBackground(doc, home.id, id, "surface");
    expect(bg.pages[0]!.sections[2]!.style).toEqual({ background: "surface" });
    const back = setSectionBackground(bg, home.id, id, "default");
    expect("style" in back.pages[0]!.sections[2]!).toBe(false);
    valid(bg);
    valid(back);
  });

  it("setSectionBackground default keeps other style keys", () => {
    const doc = starter();
    const home = doc.pages[0]!;
    const id = home.sections[2]!.id;
    const withStyle = {
      ...doc,
      pages: doc.pages.map((p, i) =>
        i === 0 ? { ...p, sections: p.sections.map((s) => (s.id === id ? { ...s, style: { background: "surface", other: 1 } } : s)) } : p,
      ),
    };
    const next = setSectionBackground(withStyle, home.id, id, "default");
    expect(next.pages[0]!.sections[2]!.style).toEqual({ other: 1 });
  });
});

describe("page ops", () => {
  it("slugifyPage", () => {
    expect(slugifyPage("Our Café & Bar", new Set())).toBe("our-cafe-bar");
    expect(slugifyPage("About", new Set(["about"]))).toBe("about-2");
    expect(slugifyPage("About", new Set(["about", "about-2"]))).toBe("about-3");
    expect(slugifyPage("Assets", new Set())).toBe("assets-2");
    expect(slugifyPage("!!!", new Set())).toBe("page");
    expect(slugifyPage("Ăâî Șț", new Set())).toBe("aai-st");
    expect(slugifyPage("x".repeat(60), new Set()).length).toBe(40);
    expect(slugifyPage("Straße Øl Łódź", new Set())).toBe("strasse-ol-lodz");
  });

  it("addPage copies navbar and footer and adds a text section", () => {
    const doc = starter();
    const { doc: next, pageId } = addPage(doc, "Contact");
    const page = next.pages.find((p) => p.id === pageId)!;
    expect(page.slug).toBe("contact");
    expect(page.title).toBe("Contact");
    expect(page.sections.map((s) => s.type)).toEqual(["navbar", "text", "footer"]);
    expect(page.sections[1]!.props.heading).toBe("Contact");
    expect(page.sections[1]!.props.body).toBe(SECTION_TYPES.text.defaultProps.body);
    const homeIds = doc.pages[0]!.sections.map((s) => s.id);
    expect(page.sections.some((s) => homeIds.includes(s.id))).toBe(false);
    expect(page.sections[0]!.props).toEqual(doc.pages[0]!.sections[0]!.props);
    expect(next.pages[0]).toBe(doc.pages[0]);
    valid(next);
  });

  it("updatePage patches title, slug and description", () => {
    const doc = starter();
    const about = doc.pages[1]!;
    const n = updatePage(doc, about.id, { title: "Us", slug: "us", description: "Hi" });
    expect(n.pages[1]).toMatchObject({ title: "Us", slug: "us", seo: { description: "Hi" } });
    const cleared = updatePage(n, about.id, { description: "" });
    expect("description" in cleared.pages[1]!.seo).toBe(false);
    expect(n.pages[0]).toBe(doc.pages[0]);
    valid(n);
  });

  it("pageSlugError", () => {
    const doc = starter();
    const [home, about] = [doc.pages[0]!, doc.pages[1]!];
    expect(pageSlugError(doc, about.id, "Bad Slug")).toBe("Invalid page address");
    expect(pageSlugError(doc, about.id, "")).toBe("Invalid page address");
    expect(pageSlugError(doc, about.id, "assets")).toBe("Reserved page address");
    const { doc: d2, pageId } = addPage(doc, "Contact");
    expect(pageSlugError(d2, pageId, "about")).toBe("Duplicate page address");
    expect(pageSlugError(d2, pageId, "contact")).toBeNull();
    expect(pageSlugError(doc, about.id, "about")).toBeNull();
    expect(pageSlugError(doc, home.id, "")).toBeNull();
    expect(pageSlugError(doc, home.id, "home")).toBe("Invalid page address");
  });

  it("removePage", () => {
    const doc = starter();
    expect(() => removePage(doc, doc.pages[0]!.id)).toThrow("cannot_remove_home");
    const n = removePage(doc, doc.pages[1]!.id);
    expect(n.pages.length).toBe(1);
    expect(n.pages[0]).toBe(doc.pages[0]);
    valid(n);
  });

  it("updateTheme and renameSite", () => {
    const doc = starter();
    const t = updateTheme(doc, { radius: "lg" });
    expect(t.theme).toEqual({ ...doc.theme, radius: "lg" });
    expect(t.pages).toBe(doc.pages);
    expect(renameSite(doc, "New").name).toBe("New");
    valid(t);
  });
});

describe("replaceSectionProps", () => {
  it("replaces props with a copy, leaving other sections alone", () => {
    const doc = starter();
    const home = doc.pages[0]!;
    const hero = home.sections[1]!;
    const props = { title: "Fresh" };
    const next = replaceSectionProps(doc, home.id, hero.id, props);
    expect(next.pages[0]!.sections[1]!.props).toEqual({ title: "Fresh" });
    expect(next.pages[0]!.sections[1]!.props).not.toBe(props);
    expect(next.pages[0]!.sections[0]).toBe(home.sections[0]);
    valid(next);
  });

  it("leaves its input document unchanged", () => {
    const doc = starter();
    const before = structuredClone(doc);
    const home = doc.pages[0]!;
    replaceSectionProps(doc, home.id, home.sections[1]!.id, { title: "Fresh" });
    expect(doc).toEqual(before);
  });
});

describe("setPack", () => {
  it("sets theme.pack and leaves palette, fontPair and radius alone", () => {
    const doc = starter();
    const next = setPack(doc, "swiss-grid");
    expect(next.theme).toEqual({ ...doc.theme, pack: "swiss-grid" });
    valid(next);
  });

  it("null removes the key", () => {
    const next = setPack(setPack(starter(), "swiss-grid"), null);
    expect("pack" in next.theme).toBe(false);
  });

  it("an editorial pack switches every hero and text section, others untouched", () => {
    const doc = starter();
    const next = setPack(doc, "editorial-magazine");
    const all = (d: SiteDocument) => d.pages.flatMap((p) => p.sections);
    all(next).forEach((s, i) => {
      const old = all(doc)[i]!;
      if (s.type === "hero" || s.type === "text") expect(s.variant).toBe("editorial");
      else expect(s).toBe(old);
    });
    valid(next);
  });

  it("returns the same doc when nothing changes", () => {
    const doc = starter();
    expect(setPack(doc, null)).toBe(doc);
    const packed = setPack(doc, "swiss-grid");
    expect(setPack(packed, packed.theme.pack!)).toBe(packed);
    const ed = setPack(doc, "editorial-magazine");
    expect(setPack(ed, "editorial-magazine")).toBe(ed);
  });
});

describe("element styles and looks", () => {
  const base = () => {
    const doc = starter();
    const pageId = doc.pages[0]!.id;
    const added = addSection(doc, pageId, "cards");
    const hero = doc.pages[0]!.sections.find((s) => s.type === "hero")!.id;
    const get = (d: SiteDocument, id: string) => d.pages[0]!.sections.find((s) => s.id === id)!;
    return { doc: added.doc, pageId, cards: added.sectionId, hero, get };
  };
  const itemsOf = (s: { props: Record<string, unknown> }) => s.props.items as { title: string; _style?: Record<string, unknown> }[];

  it("sets and clears every kind of path back to the same document", () => {
    const { doc, pageId, cards, hero, get } = base();
    for (const [id, path] of [[hero, "title"], [hero, "primary.label"], [cards, "items.1"], [cards, "items.1.link.label"]] as const) {
      const set = setElementStyle(doc, pageId, id, path, { color: "accent", size: 30 });
      valid(set);
      expect(set).not.toEqual(doc);
      expect(clearElementStyle(set, pageId, id, path)).toEqual(doc);
      expect(setElementStyle(set, pageId, id, path, { color: undefined, size: undefined })).toEqual(doc);
      expect("style" in get(clearElementStyle(set, pageId, id, path), id)).toBe(false);
    }
  });
  it("stores item styles in the item and merges patches", () => {
    const { doc, pageId, cards, hero, get } = base();
    let d = setElementStyle(doc, pageId, cards, "items.2", { background: "#111111" });
    d = setElementStyle(d, pageId, cards, "items.2.title", { bold: true });
    d = setElementStyle(d, pageId, cards, "items.2.title", { size: 20 });
    expect(itemsOf(get(d, cards))[2]!._style).toEqual({ box: { background: "#111111" }, title: { bold: true, size: 20 } });
    d = setElementStyle(d, pageId, hero, "title", { x: 5 });
    expect(get(d, hero).style).toEqual({ elements: { title: { x: 5 } } });
    // Nothing to change: the same document, so no undo step.
    expect(setElementStyle(d, pageId, cards, "items.9", { bold: true })).toBe(d);
    expect(setElementStyle(d, pageId, hero, "title", { x: 5, y: undefined })).toBe(d);
    expect(clearElementStyle(d, pageId, hero, "subtitle")).toBe(d);
  });
  it("sets a look next to the other section styles", () => {
    const { doc, pageId, hero, get } = base();
    const bg = setSectionBackground(doc, pageId, hero, "surface");
    const d = setSectionLook(bg, pageId, hero, "midnight");
    expect(get(d, hero).style).toEqual({ background: "surface", look: "midnight" });
    expect(setSectionLook(d, pageId, hero, null)).toEqual(bg);
    expect(setSectionLook(setSectionLook(doc, pageId, hero, "ocean"), pageId, hero, null)).toEqual(doc);
    expect(setSectionLook(doc, pageId, hero, null)).toBe(doc);
  });
  it("moves an item together with its styles", () => {
    const { doc, pageId, cards, get } = base();
    const d = setElementStyle(doc, pageId, cards, "items.0", { look: "terminal-tui" });
    const moved = moveItem(d, pageId, cards, "items", 0, 2);
    expect(itemsOf(get(moved, cards)).map((i) => [i.title, i._style])).toEqual([
      ["Build", undefined],
      ["Support", undefined],
      ["Design", { box: { look: "terminal-tui" } }],
    ]);
    expect(moveItem(moved, pageId, cards, "items", 2, 0)).toEqual(d);
    for (const [key, from, to] of [["items", 0, 0], ["items", 0, 3], ["items", -1, 0], ["heading", 0, 1]] as const) {
      expect(moveItem(d, pageId, cards, key, from, to)).toBe(d);
    }
  });
  it("a new variant drops offsets only", () => {
    const { doc, pageId, hero, get } = base();
    let d = setElementStyle(doc, pageId, hero, "title", { x: 40, y: -10, size: 60 });
    d = setElementStyle(d, pageId, hero, "image", { x: 40 });
    const expected = { elements: { title: { size: 60 } } };
    expect(get(setSectionVariant(d, pageId, hero, "centered"), hero).style).toEqual(expected);
    expect(get(setPack(d, "editorial-magazine"), hero)).toMatchObject({ variant: "editorial", style: expected });
    expect(get(setPack(d, "neo-brutalism"), hero).style).toEqual(get(d, hero).style);
    const only = setElementStyle(doc, pageId, hero, "title", { x: 40 });
    expect("style" in get(setSectionVariant(only, pageId, hero, "centered"), hero)).toBe(false);
  });
});
