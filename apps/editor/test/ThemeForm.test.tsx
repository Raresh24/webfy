import { act, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createStarterSite } from "@webfy/schema";
import { STYLE_PACK_IDS } from "@webfy/renderer";
import ThemeForm from "../src/editor/inspector/ThemeForm";
import { setupEditor } from "./inspectorHarness";

const setup = () => setupEditor((ed) => <ThemeForm doc={ed.doc} apply={ed.apply} />);

describe("ThemeForm", () => {
  it("shows five palette cards with the current one pressed", () => {
    setup();
    const palettes = within(screen.getByRole("group", { name: "Palette" })).getAllByRole("button");
    expect(palettes.map((b) => b.textContent)).toEqual(["Neutral", "Ocean", "Forest", "Sunset", "Midnight"]);
    expect(screen.getByRole("button", { name: "Neutral" })).toHaveAttribute("aria-pressed", "true");
  });

  it("picking midnight applies theme.palette, one undo step", async () => {
    const { user, ed } = setup();
    await user.click(screen.getByRole("button", { name: "Midnight" }));
    expect(ed().doc.theme.palette).toBe("midnight");
    expect(screen.getByRole("button", { name: "Midnight" })).toHaveAttribute("aria-pressed", "true");
    act(() => ed().undo());
    expect(ed().doc.theme.palette).toBe("neutral");
  });

  it("fonts, corners and spacing apply; re-picking the current value adds no undo step", async () => {
    const { user, ed } = setup();
    const fonts = within(screen.getByRole("group", { name: "Fonts" })).getAllByRole("button");
    expect(fonts).toHaveLength(3);
    expect(fonts.every((f) => f.textContent?.includes("Aa"))).toBe(true);
    await user.click(screen.getByRole("button", { name: /Classic/ }));
    expect(ed().doc.theme.fontPair).toBe("classic");
    await user.click(within(screen.getByRole("group", { name: "Corners" })).getByRole("button", { name: "Large" }));
    expect(ed().doc.theme.radius).toBe("lg");
    await user.click(within(screen.getByRole("group", { name: "Spacing" })).getByRole("button", { name: "Relaxed" }));
    expect(ed().doc.theme.spacing).toBe("relaxed");
    await user.click(within(screen.getByRole("group", { name: "Spacing" })).getByRole("button", { name: "Relaxed" }));
    act(() => ed().undo());
    expect(ed().doc.theme.spacing).toBe("normal");
  });
});

describe("ThemeForm style packs", () => {
  it("renders Webfy classic and one card per pack", () => {
    setup();
    const cards = within(screen.getByRole("group", { name: "Styles" })).getAllByRole("button");
    expect(cards).toHaveLength(1 + STYLE_PACK_IDS.length);
    expect(cards[0]).toHaveTextContent("Webfy classic");
    expect(cards[0]).toHaveAttribute("aria-pressed", "true");
  });

  it("a pack id that names an Object.prototype key counts as no pack: classic pressed, classic controls shown", () => {
    const doc = createStarterSite("Cafe");
    doc.theme.pack = "constructor";
    setupEditor((ed) => <ThemeForm doc={ed.doc} apply={ed.apply} />, doc);
    expect(screen.getByRole("button", { name: /Webfy classic/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("group", { name: "Palette" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Fonts" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Corners" })).toBeInTheDocument();
  });

  it("picking Swiss Grid applies once, hides palette/fonts/corners and explains why; one undo step", async () => {
    const { user, ed, keys } = setup();
    await user.click(screen.getByRole("button", { name: "Swiss Grid" }));
    expect(keys).toHaveLength(1);
    expect(ed().doc.theme.pack).toBe("swiss-grid");
    expect(screen.getByRole("button", { name: "Swiss Grid" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("group", { name: "Palette" })).toBeNull();
    expect(screen.queryByRole("group", { name: "Fonts" })).toBeNull();
    expect(screen.queryByRole("group", { name: "Corners" })).toBeNull();
    expect(screen.getByRole("group", { name: "Spacing" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Colours, fonts and corners come from the Swiss Grid style. Choose Webfy classic to customise them.",
      ),
    ).toBeInTheDocument();
    act(() => ed().undo());
    expect("pack" in ed().doc.theme).toBe(false);
    expect(screen.getByRole("group", { name: "Palette" })).toBeInTheDocument();
  });

  it("Editorial switches heroes and text to editorial; undo restores; going back to classic keeps them", async () => {
    const { user, ed, initial } = setup();
    const variants = (d: typeof initial) => d.pages.flatMap((p) => p.sections.map((s) => s.variant));
    const before = variants(initial);
    await user.click(screen.getByRole("button", { name: "Editorial Magazine" }));
    expect(screen.getByText("Headers and text blocks switched to the editorial layout.")).toBeInTheDocument();
    const after = ed().doc.pages.flatMap((p) => p.sections);
    expect(after.filter((s) => s.type === "hero" || s.type === "text").every((s) => s.variant === "editorial")).toBe(
      true,
    );
    act(() => ed().undo());
    expect(variants(ed().doc)).toEqual(before);
    expect("pack" in ed().doc.theme).toBe(false);
    await user.click(screen.getByRole("button", { name: "Editorial Magazine" }));
    await user.click(screen.getByRole("button", { name: "Webfy classic" }));
    expect("pack" in ed().doc.theme).toBe(false);
    const heroes = ed()
      .doc.pages.flatMap((p) => p.sections)
      .filter((s) => s.type === "hero");
    expect(heroes.length).toBeGreaterThan(0);
    expect(heroes.every((s) => s.variant === "editorial")).toBe(true);
  });
});

describe("ThemeForm style filter", () => {
  const names = () =>
    within(screen.getByRole("group", { name: "Styles" }))
      .getAllByRole("button")
      .map((b) => b.textContent);

  it("filters styles by name", async () => {
    const { user } = setup();
    await user.type(screen.getByRole("searchbox", { name: "Filter styles" }), "neu");
    expect(names()).toEqual(["Webfy classic", "Soft Neumorphism"]);
  });

  it("filters ignoring case and diacritics", async () => {
    const { user } = setup();
    await user.type(screen.getByRole("searchbox", { name: "Filter styles" }), "NE\u00da");
    expect(names()).toEqual(["Webfy classic", "Soft Neumorphism"]);
  });

  it("shows a message when nothing matches", async () => {
    const { user } = setup();
    await user.type(screen.getByRole("searchbox", { name: "Filter styles" }), "zzz");
    expect(screen.getByText("No style matches \u201czzz\u201d.")).toBeInTheDocument();
    expect(names()).toEqual(["Webfy classic"]);
  });

  it("keeps the selection after filtering", async () => {
    const doc = createStarterSite("Cafe");
    doc.theme.pack = "swiss-grid";
    const { user, ed, keys } = setupEditor((e) => <ThemeForm doc={e.doc} apply={e.apply} />, doc);
    const filter = screen.getByRole("searchbox", { name: "Filter styles" });
    await user.type(filter, "glass");
    await user.click(screen.getByRole("button", { name: "Liquid Glass" }));
    expect(keys).toHaveLength(1);
    expect(ed().doc.theme.pack).toBe("liquid-glass");
    await user.clear(filter);
    expect(screen.getByRole("button", { name: "Liquid Glass" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Swiss Grid" })).toHaveAttribute("aria-pressed", "false");
  });
});

describe("Inspector", () => {
  it("selecting a section brings the Selection tab back", async () => {
    const { default: Inspector } = await import("../src/editor/inspector/Inspector");
    const { user, ed, initial } = setupEditor((e) => <Inspector doc={e.doc} selection={e.selection} apply={e.apply} />);
    expect(screen.getByRole("tab", { name: "Selection" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("heading", { name: "Page settings" })).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Theme" }));
    expect(screen.getByRole("group", { name: "Palette" })).toBeInTheDocument();
    const home = initial.pages[0]!;
    act(() => ed().select({ pageId: home.id, sectionId: home.sections[1]!.id }));
    expect(screen.getByRole("tab", { name: "Selection" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("heading", { name: "Hero" })).toBeInTheDocument();
  });
});
