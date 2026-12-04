import { act, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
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

  it("site name applies valid values and keeps an empty one local", async () => {
    const { user, ed } = setup();
    const name = screen.getByRole("textbox", { name: "Site name" });
    await user.clear(name);
    expect(screen.getByText("Add a site name")).toBeInTheDocument();
    expect(ed().doc.name).toBe("Cafe");
    await user.type(name, "Corner");
    expect(ed().doc.name).toBe("Corner");
  });
});

describe("Inspector", () => {
  it("has Selection and Theme tabs; selecting a section brings Selection back", async () => {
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
