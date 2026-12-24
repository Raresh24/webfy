import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LOOKS } from "@webfy/renderer";
import { createStarterSite } from "@webfy/schema";
import SectionForm from "../src/editor/inspector/SectionForm";
import { setupEditor } from "./inspectorHarness";

const site = createStarterSite("Cafe");
const home = site.pages[0]!;
const hero = (doc: typeof site) => doc.pages[0]!.sections[1]!;

function setup() {
  const env = setupEditor((ed) => <SectionForm doc={ed.doc} section={hero(ed.doc)} pageId={home.id} apply={ed.apply} />, site);
  const trigger = () => screen.getByRole("button", { name: /^Section look:/ });
  return { ...env, trigger, section: () => hero(env.ed().doc) };
}

describe("LookField, as the look of a section", () => {
  it("shows what is used, and opens to every palette and style", async () => {
    const { user, trigger } = setup();
    expect(trigger()).toHaveTextContent("Same as page");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("searchbox")).toBeNull();
    await user.click(trigger());
    const tiles = within(screen.getByRole("group", { name: "Section look" })).getAllByRole("button");
    expect(tiles.map((t) => t.textContent)).toEqual(["Same as page", ...LOOKS.map((l) => l.name)]);
    expect(tiles[0]).toHaveAttribute("aria-pressed", "true");
  });

  it("a click gives the section that look, and Same as page takes it off", async () => {
    const { user, trigger, section } = setup();
    await user.click(trigger());
    await user.click(screen.getByRole("button", { name: "Neo-Brutalism" }));
    expect(section().style).toEqual({ look: "neo-brutalism" });
    expect(trigger()).toHaveTextContent("Neo-Brutalism");
    expect(screen.getByRole("button", { name: "Neo-Brutalism" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Same as page" }));
    expect(section().style).toBeUndefined();
  });

  it("searches by name, and says when nothing matches", async () => {
    const { user, trigger } = setup();
    await user.click(trigger());
    const search = screen.getByRole("searchbox", { name: "Search looks" });
    await user.type(search, "MIDN");
    const names = () => within(screen.getByRole("group", { name: "Section look" })).getAllByRole("button").map((t) => t.textContent);
    expect(names()).toEqual(["Same as page", "Midnight"]);
    await user.type(search, "zzz");
    expect(screen.getByRole("status")).toHaveTextContent("No look matches");
  });

  it("shows the section's backgrounds in the colours of its look", async () => {
    const { user, trigger } = setup();
    await user.click(trigger());
    await user.click(screen.getByRole("button", { name: "Midnight" }));
    const chip = within(screen.getByRole("group", { name: "Background" })).getByRole("button", { name: "Default" }).firstElementChild;
    expect(chip).toHaveStyle({ background: "#0F1527" });
  });
});
