import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { createStarterSite, type SiteDocument } from "@webfy/schema";
import PagesPanel from "../src/editor/panels/PagesPanel";
import { useEditor, type Editor } from "../src/editor/useEditor";

function setup(initial: SiteDocument = createStarterSite("Cafe")) {
  const ref: { current: Editor | null } = { current: null };
  function Harness() {
    const editor = useEditor(initial);
    ref.current = editor;
    return <PagesPanel doc={editor.doc} selection={editor.selection} apply={editor.apply} select={editor.select} />;
  }
  render(<Harness />);
  const ed = () => ref.current!;
  return { ed, user: userEvent.setup(), initial };
}

const row = (title: string) => screen.getByRole("button", { name: new RegExp(`^${title}\\b`) });

describe("PagesPanel", () => {
  it("lists the pages with home first and highlights the current one", () => {
    setup();
    const items = within(screen.getByRole("list", { name: "Pages" })).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Home");
    expect(row("Home")).toHaveAttribute("aria-current", "page");
    expect(row("About")).not.toHaveAttribute("aria-current");
  });

  it("clicking a page selects it", async () => {
    const { ed, user, initial } = setup();
    await user.click(row("About"));
    expect(ed().selection).toEqual({ pageId: initial.pages[1]!.id, sectionId: null });
    expect(row("About")).toHaveAttribute("aria-current", "page");
  });

  it("adds a page from the inline title input and selects it (one undo step)", async () => {
    const { ed, user } = setup();
    await user.click(screen.getByRole("button", { name: "Add page" }));
    const input = screen.getByRole("textbox", { name: "Page title" });
    expect(input).toHaveFocus();
    await user.type(input, "Contact{Enter}");
    expect(ed().doc.pages.map((p) => p.title)).toEqual(["Home", "About", "Contact"]);
    const contact = ed().doc.pages[2]!;
    expect(ed().selection).toEqual({ pageId: contact.id, sectionId: null });
    expect(row("Contact")).toHaveAttribute("aria-current", "page");
    expect(screen.queryByRole("textbox", { name: "Page title" })).not.toBeInTheDocument();
    act(() => ed().undo());
    expect(ed().doc.pages).toHaveLength(2);
  });

  it("rejects an empty page title and Escape cancels", async () => {
    const { ed, user } = setup();
    await user.click(screen.getByRole("button", { name: "Add page" }));
    const input = screen.getByRole("textbox", { name: "Page title" });
    await user.type(input, "   {Enter}");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Enter a page title.")).toBeInTheDocument();
    expect(ed().doc.pages).toHaveLength(2);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("textbox", { name: "Page title" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add page" })).toHaveFocus();
  });

  it("the home page has Page settings but no Delete", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Options for Home" }));
    const menu = screen.getByRole("menu");
    expect(within(menu).getByRole("menuitem", { name: "Page settings" })).toBeInTheDocument();
    expect(within(menu).queryByRole("menuitem", { name: /Delete/ })).not.toBeInTheDocument();
  });

  it("Page settings selects the page with no section", async () => {
    const { ed, user, initial } = setup();
    act(() => ed().select({ pageId: initial.pages[0]!.id, sectionId: initial.pages[0]!.sections[1]!.id }));
    await user.click(screen.getByRole("button", { name: "Options for About" }));
    await user.click(screen.getByRole("menuitem", { name: "Page settings" }));
    expect(ed().selection).toEqual({ pageId: initial.pages[1]!.id, sectionId: null });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("deletes a page after an inline confirmation; the selection moves to home; undo restores it", async () => {
    const { ed, user, initial } = setup();
    await user.click(row("About"));
    await user.click(screen.getByRole("button", { name: "Options for About" }));
    await user.click(screen.getByRole("menuitem", { name: "Delete" }));
    expect(screen.getByText("Delete page? Undo is available.")).toBeInTheDocument();
    expect(ed().doc.pages).toHaveLength(2); // not yet
    await user.click(screen.getByRole("button", { name: "Delete page" }));
    expect(ed().doc.pages.map((p) => p.title)).toEqual(["Home"]);
    expect(screen.queryByRole("button", { name: /^About\b/ })).not.toBeInTheDocument();
    expect(ed().selection).toEqual({ pageId: initial.pages[0]!.id, sectionId: null });
    act(() => ed().undo());
    expect(ed().doc.pages[1]!.id).toBe(initial.pages[1]!.id);
  });

  it("cancelling the delete confirmation keeps the page", async () => {
    const { ed, user } = setup();
    await user.click(screen.getByRole("button", { name: "Options for About" }));
    await user.click(screen.getByRole("menuitem", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(ed().doc.pages).toHaveLength(2);
    expect(screen.queryByText("Delete page? Undo is available.")).not.toBeInTheDocument();
  });

  it("the row menu is keyboard operable: arrows move, Escape closes and returns focus", async () => {
    const { user } = setup();
    const trigger = screen.getByRole("button", { name: "Options for About" });
    trigger.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("menuitem", { name: "Page settings" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
