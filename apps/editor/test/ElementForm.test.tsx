import { act, fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FONT_OPTIONS } from "@webfy/renderer";
import { createStarterSite, type SiteDocument } from "@webfy/schema";
import ElementForm from "../src/editor/inspector/ElementForm";
import Inspector from "../src/editor/inspector/Inspector";
import { stepSize, type Shown } from "../src/editor/inspector/elementStyling";
import { addSection, setElementStyle } from "../src/editor/ops";
import { setupEditor } from "./inspectorHarness";

const start = createStarterSite("Cafe");
const home = start.pages[0]!;
const heroId = home.sections[1]!.id;
const { doc: site, sectionId: cardsId } = addSection(start, home.id, "cards", 2);

function setup(path: string, { id = heroId, doc = site, size = 48 as number | null, shown = null as Shown | null } = {}) {
  const onClose = vi.fn();
  const onSelectElement = vi.fn();
  const at = (d: SiteDocument) => d.pages[0]!.sections.find((s) => s.id === id)!;
  const env = setupEditor(
    (ed) => <ElementForm doc={ed.doc} section={at(ed.doc)} pageId={home.id} path={path} measuredSize={size} shown={shown} apply={ed.apply} onClose={onClose} onSelectElement={onSelectElement} />,
    doc,
  );
  const style = () => (at(env.ed().doc).style?.elements as Record<string, unknown> | undefined)?.[path];
  const item = (i: number) => (at(env.ed().doc).props.items as Record<string, unknown>[])[i]!._style;
  const group = (name: string) => within(screen.getByRole("group", { name }));
  return { ...env, onClose, onSelectElement, style, item, group };
}
const button = (name: string | RegExp) => screen.getByRole("button", { name });

describe("ElementForm", () => {
  it("is titled with the name of the element, with a way back to the section", async () => {
    const { user, onClose } = setup("title");
    expect(screen.getByRole("heading", { name: "Title" })).toBeInTheDocument();
    await user.click(button("Back to section"));
    expect(onClose).toHaveBeenCalled();
  });

  it.each([
    [heroId, "image", "Image"],
    [heroId, "primary.label", "Main button"],
    [cardsId, "items.1", "Card 2"],
    [cardsId, "items.1.title", "Card 2: Title"],
  ])("%s %s is called %s", (id, path, name) => {
    setup(path, { id });
    expect(screen.getByRole("heading", { name })).toBeInTheDocument();
  });

  it("leads from a text in a card to the card", async () => {
    const { user, onSelectElement } = setup("items.1.title", { id: cardsId });
    await user.click(button("Style the whole card"));
    expect(onSelectElement).toHaveBeenCalledWith("items.1");
    document.body.replaceChildren();
    setup("title");
    expect(screen.queryByRole("button", { name: /^Style the whole/ })).toBeNull();
  });

  it("offers each kind only what works on it", () => {
    const names = () => ["Look", "Text colour", "Background", "Font", "Size", "Bold and italic", "Align"].filter((n) => screen.queryAllByText(n).length > 0);
    const cases: [string, string, string[]][] = [
      [heroId, "title", ["Look", "Text colour", "Background", "Font", "Size", "Bold and italic", "Align"]],
      [heroId, "primary.label", ["Look", "Text colour", "Background", "Font", "Size", "Bold and italic"]],
      [cardsId, "items.0", ["Look", "Text colour", "Background"]],
      [cardsId, "items.0.title", ["Text colour", "Background", "Font", "Size", "Bold and italic", "Align"]],
      [heroId, "image", []],
    ];
    for (const [id, path, expected] of cases) {
      setup(path, { id });
      expect(names(), path).toEqual(expected);
      document.body.replaceChildren();
    }
  });

  it("theme colours have names; Same as page removes the key", async () => {
    const { user, style, group } = setup("title");
    expect(group("Text colour").getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual([
      "Main text", "Soft text", "Accent", "Page background", "Panel background", "Soft accent",
    ]);
    await user.click(group("Text colour").getByRole("button", { name: "Accent" }));
    expect(style()).toEqual({ color: "accent" });
    expect(group("Text colour").getByRole("button", { name: "Accent" })).toHaveAttribute("aria-pressed", "true");
    await user.click(group("Background").getByRole("button", { name: "Panel background" }));
    expect(style()).toEqual({ color: "accent", background: "surface" });
    await user.click(button("Text colour: Same as page"));
    expect(style()).toEqual({ background: "surface" });
    expect(screen.queryByRole("button", { name: "Text colour: Same as page" })).toBeNull();
  });

  it("a drag in the colour picker is one undo step", () => {
    const { ed, style, group } = setup("title");
    const own = group("Text colour").getByLabelText("Your own colour");
    for (const value of ["#110000", "#220000", "#cc2200"]) fireEvent.input(own, { target: { value } });
    fireEvent.change(own);
    expect(style()).toEqual({ color: "#cc2200" });
    act(() => ed().undo());
    expect(ed().doc).toEqual(site);
  });

  it("stays one undo step however long the pauses in the open picker are; closing it ends the step", () => {
    const { ed, style, group } = setup("title");
    const own = group("Text colour").getByLabelText("Your own colour");
    const now = vi.spyOn(Date, "now");
    let at = 1_000_000;
    const input = (value: string) => {
      now.mockReturnValue((at += 5000));
      fireEvent.input(own, { target: { value } });
    };
    for (const end of [() => fireEvent.change(own), () => fireEvent.blur(own)]) {
      input("#110000");
      input("#cc2200");
      end();
      now.mockReturnValue(at + 1); // at once, but in a new opening
      fireEvent.input(own, { target: { value: "#00aa00" } });
      fireEvent.change(own);
      expect(style()).toEqual({ color: "#00aa00" });
      act(() => ed().undo());
      expect(style()).toEqual({ color: "#cc2200" });
      act(() => ed().undo());
      expect(ed().doc).toEqual(site);
    }
    now.mockRestore();
  });

  describe("your own colour, when none is set", () => {
    const shown = (color: string, background: string): Shown => ({ bold: false, italic: false, align: "left", color, background });
    const own = (group: string) => within(screen.getByRole("group", { name: group })).getByLabelText<HTMLInputElement>("Your own colour");

    it("starts from the colours the page shows", () => {
      setup("title", { shown: shown("rgb(18, 52, 86)", "rgb(250, 240, 230)") });
      expect(own("Text colour").value).toBe("#123456");
      expect(own("Background").value).toBe("#faf0e6");
    });

    it("takes black when the page shows another colour", () => {
      const { style } = setup("title", { shown: shown("rgb(18, 52, 86)", "rgb(255, 255, 255)") });
      fireEvent.input(own("Text colour"), { target: { value: "#000000" } });
      expect(style()).toEqual({ color: "#000000" });
      fireEvent.input(own("Background"), { target: { value: "#000000" } });
      expect(style()).toEqual({ color: "#000000", background: "#000000" });
    });

    it("takes black when the page shows black already: from the picker's change, once", () => {
      const { ed, style } = setup("title", { shown: shown("rgb(0, 0, 0)", "rgb(255, 255, 255)") });
      expect(own("Text colour").value).toBe("#000000");
      fireEvent.change(own("Text colour"));
      expect(style()).toEqual({ color: "#000000" });
      act(() => ed().undo());
      expect(ed().doc).toEqual(site);
    });

    it("offers the shown colour once the picker was opened, as browsers say nothing when it is chosen there", async () => {
      const { user, style } = setup("title", { shown: shown("rgb(0, 0, 0)", "rgb(255, 255, 255)") });
      expect(screen.queryByRole("button", { name: /Use this colour/ })).toBeNull();
      await user.click(own("Text colour"));
      await user.click(button("Text colour: Use this colour, #000000"));
      expect(style()).toEqual({ color: "#000000" });
      expect(screen.queryByRole("button", { name: /Use this colour/ })).toBeNull();
      expect(own("Text colour")).toHaveFocus();
    });
  });

  it("lists every font in its own letters, and loads them only when the list opens", async () => {
    const { user, style, group } = setup("title");
    const faces = () => document.querySelectorAll("style[data-font-list]").length;
    expect(faces()).toBe(0);
    await user.click(button(/^Font:/));
    expect(faces()).toBe(1);
    const fonts = group("Font").getAllByRole("button");
    expect(fonts).toHaveLength(FONT_OPTIONS.length);
    expect(fonts[0]!.style.fontFamily).toBe(FONT_OPTIONS[0]!.stack);
    await user.click(fonts[0]!);
    expect(style()).toEqual({ font: FONT_OPTIONS[0]!.id });
    await user.click(button("Font: Same as page"));
    expect(style()).toBeUndefined();
  });

  it.each([
    [14, "Larger", 16], [24, "Larger", 28], [24, "Smaller", 22], [64, "Larger", 72], [64, "Smaller", 60], [72, "Smaller", 64],
    [158, "Larger", 160], [11, "Smaller", 10], [47.6, "Larger", 52],
  ])("size %d, %s: %d", async (size, name, expected) => {
    const { user, style } = setup("title", { size });
    await user.click(button(`${name} text`));
    expect(style()).toEqual({ size: expected });
  });

  it("stops at the ends, and asks for Desktop when the size there is not known", () => {
    setup("title", { size: 160 });
    expect(button("Larger text")).toHaveAttribute("aria-disabled", "true");
    expect(button("Larger text")).toBeEnabled(); // it keeps the focus
    document.body.replaceChildren();
    setup("title", { size: null });
    expect(button("Smaller text")).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText("Switch to Desktop to change the size.")).toBeInTheDocument();
  });

  it.each([[8, -1, 8], [8, 1, 10], [5, 1, 10], [200, 1, 200], [200, -1, 160], [9.6, -1, 9.6], [160, 1, 160]] as const)(
    "a size outside the range never steps the wrong way: %d, %d: %d",
    (size, direction, expected) => expect(stepSize(size, direction)).toBe(expected),
  );

  it("keeps the focus on the button that reaches the end, where a press does nothing more; says the size", async () => {
    const { user, ed, style } = setup("title", { size: 152 });
    const said = () => screen.getAllByRole("status").map((e) => e.textContent).join("");
    expect(said()).toBe("");
    await user.click(button("Larger text"));
    expect(button("Larger text")).toHaveFocus();
    expect(said()).toBe("Size 160");
    const before = ed().doc;
    await user.keyboard("{Enter}");
    expect(ed().doc).toBe(before);
    expect(style()).toEqual({ size: 160 });
  });

  it("writes bold, italic and alignment", async () => {
    const { user, style } = setup("title");
    await user.click(button("Bold"));
    await user.click(button("Italic"));
    await user.click(button("Center"));
    expect(style()).toEqual({ bold: true, italic: true, align: "center" });
    await user.click(button("Bold"));
    expect(style()).toEqual({ bold: false, italic: true, align: "center" });
    await user.click(button("Bold and italic: Same as page"));
    expect(style()).toEqual({ align: "center" });
    await user.click(button("Align: Same as page"));
    expect(style()).toBeUndefined();
  });

  it("gives one card a look", async () => {
    const { user, item } = setup("items.1", { id: cardsId });
    await user.click(button(/^Look:/));
    await user.click(button("Midnight"));
    expect(item(1)).toEqual({ box: { look: "midnight" } });
    expect(item(0)).toBeUndefined();
    await user.click(button("Same as page"));
    expect(item(1)).toBeUndefined();
  });

  it("says when the picked colours are hard to read; large text needs less contrast", () => {
    const hint = "This text may be hard to read.";
    const shows = (path: string, style: object, size: number, id = heroId) => {
      setup(path, { id, size, doc: setElementStyle(site, home.id, id, path, style) });
      const shown = screen.queryByText(hint) !== null;
      document.body.replaceChildren();
      return shown;
    };
    expect(shows("title", { color: "#888888", background: "#ffffff" }, 20)).toBe(true); // 3.5:1
    expect(shows("title", { color: "#888888", background: "#ffffff" }, 24)).toBe(false);
    expect(shows("title", { color: "#888888", background: "#ffffff", size: 16 }, 40)).toBe(true);
    expect(shows("title", { color: "#dddddd", background: "#ffffff" }, 60)).toBe(true);
    expect(shows("title", { color: "accent", background: "accent" }, 60)).toBe(true);
    expect(shows("title", { color: "accent", background: "bg" }, 16)).toBe(false);
    expect(shows("title", { background: "#777777" }, 16)).toBe(false); // the text colour follows by itself
    expect(shows("items.0", { color: "#888888", background: "#ffffff" }, 40, cardsId)).toBe(true); // small text in it
  });

  it("resets the position and the style on their own", async () => {
    const doc = setElementStyle(site, home.id, heroId, "title", { x: 20, y: -4, size: 60, color: "accent" });
    const { user, style } = setup("title", { doc });
    await user.click(button("Reset style"));
    expect(style()).toEqual({ x: 20, y: -4 });
    expect(screen.queryByRole("button", { name: "Reset style" })).toBeNull();
    await user.click(button("Reset position"));
    expect(style()).toBeUndefined();
    expect(screen.queryByRole("button", { name: "Reset position" })).toBeNull();
  });
});

describe("Inspector with a selected element", () => {
  it("comes back to the Selection tab for it, above the section's settings, and takes the focus to its colour", async () => {
    let path: string | null = null;
    let focusColour = false;
    const onColourFocused = vi.fn();
    const { user, ed } = setupEditor(
      (e) => (
        <Inspector
          doc={e.doc}
          selection={{ pageId: home.id, sectionId: heroId }}
          apply={e.apply}
          selectedElement={path}
          focusColour={focusColour}
          onColourFocused={onColourFocused}
        />
      ),
      site,
    );
    const again = () => act(() => ed().apply((d) => ({ ...d })));
    await user.click(screen.getByRole("tab", { name: "Theme" }));
    path = "title";
    again();
    const headings = screen.getAllByRole("heading").map((h) => h.textContent);
    expect(headings).toEqual(["Title", "Hero"]);
    await user.click(screen.getByRole("tab", { name: "Theme" }));
    focusColour = true;
    again();
    expect(within(screen.getByRole("group", { name: "Text colour" })).getAllByRole("button")[0]).toHaveFocus();
    expect(onColourFocused).toHaveBeenCalled();
  });

  it.each([false, true])("points the colour out, without movement when that is asked for (%s)", (reduced) => {
    const animate = vi.fn();
    Object.assign(Element.prototype, { animate });
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: reduced && query === "(prefers-reduced-motion: reduce)" }));
    try {
      setupEditor(
        (e) => (
          <Inspector doc={e.doc} selection={{ pageId: home.id, sectionId: heroId }} apply={e.apply} selectedElement="title" focusColour onColourFocused={() => {}} />
        ),
        site,
      );
      expect(animate).toHaveBeenCalledTimes(1);
      expect(animate.mock.calls[0]![1].easing).toBe(reduced ? "steps(1, end)" : "ease-in");
    } finally {
      vi.unstubAllGlobals();
      delete (Element.prototype as { animate?: unknown }).animate;
    }
  });
});
