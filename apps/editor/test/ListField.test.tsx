import { act, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SECTION_TYPES } from "@webfy/renderer";
import { createStarterSite, type SiteDocument } from "@webfy/schema";
import SectionForm from "../src/editor/inspector/SectionForm";
import { addSection, updateSectionProp } from "../src/editor/ops";
import type { Editor } from "../src/editor/useEditor";
import { setupEditor } from "./inspectorHarness";

type Item = Record<string, unknown>;

function setupCards(mutate?: (doc: SiteDocument, pageId: string, sectionId: string) => SiteDocument) {
  const base = createStarterSite("Cafe");
  const home = base.pages[0]!;
  const added = addSection(base, home.id, "cards", 2);
  const sectionId = added.sectionId;
  const initial = mutate ? mutate(added.doc, home.id, sectionId) : added.doc;
  const ui = (ed: Editor) => {
    const section = ed.doc.pages[0]!.sections.find((s) => s.id === sectionId)!;
    return <SectionForm doc={ed.doc} section={section} pageId={home.id} apply={ed.apply} />;
  };
  const env = setupEditor(ui, initial);
  const items = () => env.ed().doc.pages[0]!.sections.find((s) => s.id === sectionId)!.props.items as Item[];
  return { ...env, sectionId, items };
}

const cardsGroup = () => screen.getByRole("group", { name: "Cards" });
const rows = () => within(cardsGroup()).getAllByRole("listitem");
const titles = (items: Item[]) => items.map((i) => i.title);

describe("ListField", () => {
  it("shows one collapsed row per item, titled by the item's first text value", async () => {
    const { user } = setupCards();
    expect(rows()).toHaveLength(3);
    const toggles = rows().map((r) => within(r).getByRole("button", { name: /^(Design|Build|Support)$/ }));
    expect(toggles.map((t) => t.getAttribute("aria-expanded"))).toEqual(["false", "false", "false"]);
    expect(within(cardsGroup()).queryByRole("textbox", { name: "Title" })).not.toBeInTheDocument();
    await user.click(toggles[1]!);
    expect(toggles[1]).toHaveAttribute("aria-expanded", "true");
    expect(within(rows()[1]!).getByRole("textbox", { name: "Title" })).toHaveValue("Build");
  });

  it("an item without a text value is called by its item label and number", () => {
    setupCards((d, p, s) => updateSectionProp(d, p, s, "items.2.title", ""));
    expect(within(rows()[2]!).getByRole("button", { name: "Card 3" })).toBeInTheDocument();
  });

  it("editing items.1.title writes only that path, as one typing burst", async () => {
    const { user, items, keys, sectionId, initial } = setupCards();
    const before = structuredClone(initial.pages[0]!.sections[2]!.props.items) as Item[];
    await user.click(within(rows()[1]!).getByRole("button", { name: "Build" }));
    const title = within(rows()[1]!).getByRole("textbox", { name: "Title" });
    keys.length = 0;
    await user.type(title, "ing");
    expect(items()[1]!.title).toBe("Building");
    expect(items()[0]).toEqual(before[0]);
    expect(items()[2]).toEqual(before[2]);
    expect(items()[1]).toEqual({ ...before[1], title: "Building" });
    expect(new Set(keys)).toEqual(new Set([`field:${sectionId}:items.1.title`]));
  });

  it("Add appends newItem, opens it, and is one undo step", async () => {
    const { user, items, ed } = setupCards();
    await user.click(within(cardsGroup()).getByRole("button", { name: /^Add card/ }));
    const def = SECTION_TYPES.cards.fields.find((f) => f.key === "items");
    expect(def?.kind).toBe("list");
    expect(items()).toHaveLength(4);
    expect(items()[3]).toEqual(def?.kind === "list" ? def.newItem : null);
    expect(within(rows()[3]!).getByRole("button", { name: "New card" })).toHaveAttribute("aria-expanded", "true");
    act(() => ed().undo());
    expect(items()).toHaveLength(3);
  });

  it("Remove deletes the item; it is disabled at min", async () => {
    const { user, items } = setupCards();
    await user.click(within(cardsGroup()).getByRole("button", { name: "Remove card 2" }));
    expect(titles(items())).toEqual(["Design", "Support"]);
    await user.click(within(cardsGroup()).getByRole("button", { name: "Remove card 2" }));
    expect(titles(items())).toEqual(["Design"]);
    const remove = within(cardsGroup()).getByRole("button", { name: "Remove card 1" });
    expect(remove).toBeDisabled();
    expect(remove).toHaveAttribute("data-tooltip", "At least 1 card");
  });

  it("Move up and Move down reorder items, each as one undo step", async () => {
    const { user, items, ed } = setupCards();
    expect(within(cardsGroup()).getByRole("button", { name: "Move card 1 up" })).toBeDisabled();
    expect(within(cardsGroup()).getByRole("button", { name: "Move card 3 down" })).toBeDisabled();
    await user.click(within(cardsGroup()).getByRole("button", { name: "Move card 1 down" }));
    expect(titles(items())).toEqual(["Build", "Design", "Support"]);
    await user.click(within(cardsGroup()).getByRole("button", { name: "Move card 3 up" }));
    expect(titles(items())).toEqual(["Build", "Support", "Design"]);
    act(() => ed().undo());
    expect(titles(items())).toEqual(["Build", "Design", "Support"]);
  });

  it("an open item stays open when it moves", async () => {
    const { user } = setupCards();
    await user.click(within(rows()[0]!).getByRole("button", { name: "Design" }));
    await user.click(within(cardsGroup()).getByRole("button", { name: "Move card 1 down" }));
    expect(within(rows()[1]!).getByRole("button", { name: "Design" })).toHaveAttribute("aria-expanded", "true");
    expect(within(rows()[0]!).getByRole("button", { name: "Build" })).toHaveAttribute("aria-expanded", "false");
  });

  it("Add is disabled at max, with a tooltip", () => {
    setupCards((d, p, s) =>
      updateSectionProp(d, p, s, "items", Array.from({ length: 12 }, (_, i) => ({ title: `Card ${i + 1}`, text: "x" }))),
    );
    const add = within(cardsGroup()).getByRole("button", { name: /^Add card/ });
    expect(add).toBeDisabled();
    expect(add).toHaveAttribute("data-tooltip", "Up to 12 cards");
  });

  it("the gallery's images field is the image list editor", () => {
    const base = createStarterSite("Cafe");
    const home = base.pages[0]!;
    const { doc, sectionId } = addSection(base, home.id, "gallery", 2);
    setupEditor((ed) => {
      const section = ed.doc.pages[0]!.sections.find((s) => s.id === sectionId)!;
      return <SectionForm doc={ed.doc} section={section} pageId={home.id} apply={ed.apply} />;
    }, doc);
    expect(within(screen.getByRole("group", { name: "Images" })).getByRole("button", { name: /^Add images/ })).toBeInTheDocument();
  });
});
