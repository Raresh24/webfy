import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStarterSite, type SiteDocument } from "@webfy/schema";
import SectionsPanel from "../src/editor/panels/SectionsPanel";
import { useEditor, type Editor } from "../src/editor/useEditor";

function setup(initial: SiteDocument = createStarterSite("Cafe")) {
  const ref: { current: Editor | null } = { current: null };
  function Harness() {
    const editor = useEditor(initial);
    ref.current = editor;
    return <SectionsPanel doc={editor.doc} selection={editor.selection} apply={editor.apply} select={editor.select} />;
  }
  render(<Harness />);
  const ed = () => ref.current!;
  const types = () => ed().doc.pages[0]!.sections.map((s) => s.type);
  return { ed, types, user: userEvent.setup(), initial, home: initial.pages[0]! };
}

const rowsList = () => screen.getByRole("list", { name: "Sections" });
const rowLabels = () => within(rowsList()).getAllByRole("listitem").map((li) => li.getAttribute("data-section-label"));

describe("SectionsPanel", () => {
  it("lists the current page's sections with label and variant", () => {
    setup();
    expect(rowLabels()).toEqual(["Navigation bar", "Hero", "Text", "Footer"]);
    const hero = within(rowsList()).getAllByRole("listitem")[1]!;
    expect(hero).toHaveTextContent("Hero");
    expect(hero).toHaveTextContent("Split");
    expect(screen.getByRole("button", { name: "Reorder Hero" })).toBeInTheDocument();
  });

  it("numbers the drag handles of sections that share a type", () => {
    const doc = createStarterSite("Cafe");
    const home = doc.pages[0]!;
    const hero = home.sections[1]!;
    setup({ ...doc, pages: [{ ...home, sections: [...home.sections.slice(0, 2), { ...hero, id: "hero-2" }, ...home.sections.slice(2)] }, ...doc.pages.slice(1)] });
    expect(screen.getByRole("button", { name: "Reorder Hero (1 of 2)" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reorder Hero (2 of 2)" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reorder Text" })).toBeInTheDocument();
  });

  it("clicking a row selects the section", async () => {
    const { ed, user, home } = setup();
    await user.click(screen.getByRole("button", { name: /^Hero\b/ }));
    expect(ed().selection).toEqual({ pageId: home.id, sectionId: home.sections[1]!.id });
    expect(screen.getByRole("button", { name: /^Hero\b/ })).toHaveAttribute("aria-current", "true");
  });

  it("Move down on the first section reorders it (one undo step)", async () => {
    const { ed, types, user } = setup();
    await user.click(screen.getByRole("button", { name: "Options for Navigation bar" }));
    const menu = screen.getByRole("menu");
    expect(within(menu).getByRole("menuitem", { name: "Move up" })).toBeDisabled();
    await user.click(within(menu).getByRole("menuitem", { name: "Move down" }));
    expect(types()).toEqual(["hero", "navbar", "text", "footer"]);
    expect(rowLabels()).toEqual(["Hero", "Navigation bar", "Text", "Footer"]);
    expect(document.body).toHaveTextContent("Navigation bar moved to position 2 of 4.");
    act(() => ed().undo());
    expect(types()).toEqual(["navbar", "hero", "text", "footer"]);
  });

  // iOS sends no mouse events for a tap on plain ground, only pointer events.
  it("closes the row menu on a press outside", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Options for Hero" }));
    expect(screen.getByRole("menu")).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("Duplicate adds a copy right after and selects it", async () => {
    const { ed, types, user, home } = setup();
    await user.click(screen.getByRole("button", { name: "Options for Hero" }));
    await user.click(screen.getByRole("menuitem", { name: "Duplicate" }));
    expect(types()).toEqual(["navbar", "hero", "hero", "text", "footer"]);
    const copy = ed().doc.pages[0]!.sections[2]!;
    expect(copy.id).not.toBe(home.sections[1]!.id);
    expect(ed().selection.sectionId).toBe(copy.id);
  });

  it("Delete from the menu removes the section; undo brings it back with the same id", async () => {
    const { ed, types, user, home } = setup();
    await user.click(screen.getByRole("button", { name: "Options for Text" }));
    await user.click(screen.getByRole("menuitem", { name: "Delete" }));
    expect(types()).toEqual(["navbar", "hero", "footer"]);
    act(() => ed().undo());
    expect(ed().doc.pages[0]!.sections[2]!.id).toBe(home.sections[2]!.id);
  });

  it("Delete or Backspace on a focused row deletes it", async () => {
    const { types, user } = setup();
    screen.getByRole("button", { name: /^Text\b/ }).focus();
    await user.keyboard("{Delete}");
    expect(types()).toEqual(["navbar", "hero", "footer"]);
    // Focus moves to a neighbouring row so the keyboard flow continues.
    expect(screen.getByRole("button", { name: /^Footer\b/ })).toHaveFocus();
    await user.keyboard("{Backspace}");
    expect(types()).toEqual(["navbar", "hero"]);
  });

  it("a held Delete key (auto-repeat) deletes only one section", async () => {
    const { types, user } = setup();
    const row = screen.getByRole("button", { name: /^Text\b/ });
    row.focus();
    await user.keyboard("{Delete}");
    expect(types()).toEqual(["navbar", "hero", "footer"]);
    const next = screen.getByRole("button", { name: /^Footer\b/ });
    expect(next).toHaveFocus();
    fireEvent.keyDown(next, { key: "Delete", repeat: true });
    fireEvent.keyDown(next, { key: "Backspace", repeat: true });
    expect(types()).toEqual(["navbar", "hero", "footer"]);
  });

  it("the Add section dialog lists the section types; picking Text inserts it after the selected section and selects it", async () => {
    const { ed, types, user, home } = setup();
    act(() => ed().select({ pageId: home.id, sectionId: home.sections[1]!.id })); // Hero
    const opener = screen.getByRole("button", { name: "Add section" });
    await user.click(opener);
    const dialog = screen.getByRole("dialog", { name: "Add a section" });
    const options = within(dialog).getAllByRole("button", { name: /^(Navigation bar|Hero|Text(?! \+)|Footer)\b/ });
    expect(options).toHaveLength(4);
    expect(within(dialog).getByText("A heading with one or more paragraphs of text.")).toBeInTheDocument();
    expect(within(dialog).getAllByRole("listitem")).toHaveLength(11);
    expect(within(dialog).getByRole("button", { name: /^Gallery\b/ })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: /^Video\b/ })).toBeInTheDocument();
    expect(within(dialog).getAllByText("3 layouts").length).toBeGreaterThan(0); // hero (and cards, cta)
    await user.click(within(dialog).getByRole("button", { name: /^Text(?! \+)\b/ }));
    expect(types()).toEqual(["navbar", "hero", "text", "text", "footer"]);
    const added = ed().doc.pages[0]!.sections[2]!;
    expect(added.id).not.toBe(home.sections[2]!.id);
    expect(ed().selection).toEqual({ pageId: home.id, sectionId: added.id });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("with no section selected, a new section goes before the footer", async () => {
    const { types, user } = setup();
    await user.click(screen.getByRole("button", { name: "Add section" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: /^Hero\b/ }));
    expect(types()).toEqual(["navbar", "hero", "text", "hero", "footer"]);
  });

  it("Escape closes the dialog and focus returns to the opener; Tab stays inside", async () => {
    const { types, user } = setup();
    const opener = screen.getByRole("button", { name: "Add section" });
    await user.click(opener);
    const dialog = screen.getByRole("dialog");
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    for (let i = 0; i < 8; i++) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
    await user.tab({ shift: true });
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
    expect(types()).toHaveLength(4);
  });

  // Closed by the click, the last event of a tap: closed any earlier, the click would land on what is under it.
  it("a tap on the ground around the dialog closes it, at the click", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Add section" }));
    const ground = screen.getByRole("dialog").parentElement!;
    fireEvent.pointerDown(ground);
    fireEvent.mouseDown(ground);
    fireEvent.pointerUp(ground);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(ground);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("a press in the dialog that ends on the ground around it does not close it", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Add section" }));
    const ground = screen.getByRole("dialog").parentElement!;
    fireEvent.pointerDown(screen.getByRole("heading", { name: "Add a section" }));
    fireEvent.pointerUp(ground);
    fireEvent.click(ground); // the browser's click goes to what both have in common
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.pointerDown(ground);
    fireEvent.click(ground);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows an empty state for a page with no sections", () => {
    const site = createStarterSite("Cafe");
    site.pages[0]!.sections = [];
    setup(site);
    expect(screen.getByText("No sections yet")).toBeInTheDocument();
  });

  describe("keyboard drag (dnd-kit keyboard sensor)", () => {
    // jsdom has no layout: give each row a stacked 40 px box so the sensor can find neighbours.
    let spy: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
      spy = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
        const li = this.closest("li[data-section-index]");
        const i = li ? Number(li.getAttribute("data-section-index")) : 0;
        const top = i * 40;
        return { x: 0, y: top, top, left: 0, right: 240, bottom: top + 40, width: 240, height: 40, toJSON: () => ({}) } as DOMRect;
      });
    });
    afterEach(() => spy.mockRestore());

    it("Space, ArrowDown, Space on a handle moves the section one down and announces it", async () => {
      const { types, user } = setup();
      const handle = screen.getByRole("button", { name: "Reorder Hero" });
      handle.focus();
      await user.keyboard(" ");
      await act(async () => {
        await new Promise((r) => setTimeout(r, 0));
      });
      await user.keyboard("{ArrowDown}");
      await act(async () => {
        await new Promise((r) => setTimeout(r, 0));
      });
      await user.keyboard(" ");
      await act(async () => {
        await new Promise((r) => setTimeout(r, 0));
      });
      expect(types()).toEqual(["navbar", "text", "hero", "footer"]);
      expect(document.body).toHaveTextContent("Hero was dropped at position 3 of 4.");
    });
  });
});
