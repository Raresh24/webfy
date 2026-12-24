import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createStarterSite, type SiteDocument } from "@webfy/schema";
import ElementToolbar from "../src/editor/canvas/ElementToolbar";
import type { WritingState } from "../src/editor/canvas/PreviewFrame";
import { addSection, setElementStyle } from "../src/editor/ops";
import { setupEditor } from "./inspectorHarness";

const start = createStarterSite("Cafe");
const home = start.pages[0]!;
const heroId = home.sections[1]!.id;
const { doc: withCards, sectionId: cardsId } = addSection(start, home.id, "cards", 2);
const { doc: site, sectionId: textId } = addSection(withCards, home.id, "text", 2);

function setup(id: string, path: string, { doc = site, writing = null as WritingState | null } = {}) {
  const canvas = { write: vi.fn(), format: vi.fn(), done: vi.fn(), reveal: vi.fn() };
  const onColour = vi.fn();
  const at = (d: SiteDocument) => d.pages[0]!.sections.find((s) => s.id === id)!;
  const env = setupEditor(
    (ed) => (
      <ElementToolbar
        doc={ed.doc}
        section={at(ed.doc)}
        pageId={home.id}
        path={path}
        measuredSize={48}
        shown={{ bold: true, italic: false, align: "left", color: "rgb(1, 2, 3)", background: "rgb(255, 255, 255)" }}
        writing={writing}
        canvas={{ current: canvas }}
        apply={ed.apply}
        onColour={onColour}
      />
    ),
    doc,
  );
  return { ...env, canvas, onColour, style: () => (at(env.ed().doc).style?.elements as Record<string, unknown> | undefined)?.[path] };
}
const names = () => screen.getAllByRole("button").map((b) => b.getAttribute("aria-label") ?? b.textContent);
const button = (name: string) => screen.getByRole("button", { name });

describe("ElementToolbar", () => {
  it("has named buttons for what the element takes", () => {
    const { ed } = setup(heroId, "title");
    expect(ed()).toBeTruthy();
    expect(screen.getByRole("toolbar", { name: "Title" })).toBeInTheDocument();
    expect(names()).toEqual(["Write", "Smaller text", "Larger text", "Bold", "Italic", "Text colour"]);
    document.body.replaceChildren();
    setup(cardsId, "items.0");
    expect(names()).toEqual(["Text colour"]);
    document.body.replaceChildren();
    setup(heroId, "image");
    expect(screen.queryByRole("toolbar")).toBeNull();
    document.body.replaceChildren();
    setup(heroId, "image", { doc: setElementStyle(site, home.id, heroId, "image", { x: 9 }) });
    expect(names()).toEqual(["Reset position"]);
  });

  it("writes, styles and resets", async () => {
    const { user, canvas, onColour, style } = setup(heroId, "title", { doc: setElementStyle(site, home.id, heroId, "title", { x: 9, y: 9 }) });
    await user.click(button("Write"));
    expect(canvas.write).toHaveBeenCalled();
    await user.click(button("Larger text"));
    await user.click(button("Bold")); // bold on the page already: off
    await user.click(button("Italic"));
    expect(style()).toEqual({ x: 9, y: 9, size: 52, bold: false, italic: true });
    expect(button("Bold")).toHaveAttribute("aria-pressed", "false");
    await user.click(button("Reset position"));
    expect(style()).toEqual({ size: 52, bold: false, italic: true });
    await user.click(button("Text colour"));
    expect(onColour).toHaveBeenCalled();
    expect(canvas.format).not.toHaveBeenCalled();
  });

  it("in paragraph text being written, bold and italic are for the selected words", async () => {
    const { user, canvas, style } = setup(textId, "body", { writing: { rich: true, bold: false, italic: true } });
    expect(button("Bold")).toHaveAttribute("aria-pressed", "false");
    expect(button("Italic")).toHaveAttribute("aria-pressed", "true");
    await user.click(button("Bold"));
    await user.click(button("Italic"));
    expect(canvas.format.mock.calls).toEqual([["bold"], ["italic"]]);
    expect(style()).toBeUndefined();
  });

  it("is one stop for Tab; arrows, Home and End go through its buttons", async () => {
    const { user } = setup(heroId, "title");
    const stops = () => screen.getAllByRole("button").filter((b) => b.tabIndex === 0).map((b) => b.getAttribute("aria-label"));
    expect(stops()).toEqual(["Write"]);
    await user.tab();
    expect(button("Write")).toHaveFocus();
    for (const [key, name] of [["ArrowRight", "Smaller text"], ["ArrowLeft", "Write"], ["ArrowLeft", "Text colour"], ["ArrowRight", "Write"], ["End", "Text colour"], ["Home", "Write"], ["ArrowRight", "Smaller text"]] as const) {
      await user.keyboard(`{${key}}`);
      expect(button(name)).toHaveFocus();
      expect(stops()).toEqual([name]);
    }
    await user.tab();
    expect(screen.getByRole("toolbar")).not.toContainElement(document.activeElement as HTMLElement);
    await user.tab({ shift: true });
    expect(button("Smaller text")).toHaveFocus();
  });

  it("still has a stop for Tab when the button that was it goes away", async () => {
    const { user } = setup(heroId, "title", { doc: setElementStyle(site, home.id, heroId, "title", { x: 9 }) });
    act(() => button("Reset position").focus());
    await user.keyboard("{Enter}");
    expect(button("Write").tabIndex).toBe(0);
  });

  it("says a new size to screen readers, and only then", async () => {
    const { user, ed } = setup(heroId, "title");
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("");
    await user.click(button("Larger text"));
    expect(status).toHaveTextContent("Size 52");
    act(() => ed().undo());
    expect(status).toHaveTextContent("");
    await user.click(button("Larger text"));
    expect(status).toHaveTextContent("Size 52");
  });

  it("never takes the focus from the page: a press on it is not a press anywhere else", () => {
    setup(heroId, "title");
    for (const b of [...screen.getAllByRole("button"), screen.getByRole("toolbar")]) expect(fireEvent.mouseDown(b)).toBe(false);
  });
});
