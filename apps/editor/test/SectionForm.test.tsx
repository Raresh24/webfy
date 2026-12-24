import { act, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SECTION_TYPES } from "@webfy/renderer";
import { createStarterSite, type SiteDocument } from "@webfy/schema";
import SectionForm from "../src/editor/inspector/SectionForm";
import type { Editor } from "../src/editor/useEditor";
import { setupEditor } from "./inspectorHarness";
import { asLinks } from "../src/editor/inspector/fields/types";

function setupSection(type: string, initial: SiteDocument = createStarterSite("Cafe")) {
  const home = initial.pages[0]!;
  const sectionId = home.sections.find((s) => s.type === type)!.id;
  const ui = (ed: Editor) => {
    const section = ed.doc.pages[0]!.sections.find((s) => s.id === sectionId)!;
    return <SectionForm doc={ed.doc} section={section} pageId={home.id} apply={ed.apply} />;
  };
  const env = setupEditor(ui, initial);
  const section = () => env.ed().doc.pages[0]!.sections.find((s) => s.id === sectionId)!;
  return { ...env, sectionId, pageId: home.id, section };
}

describe("SectionForm", () => {
  it("shows the section label as its title, a variant control and background swatches", () => {
    setupSection("hero");
    expect(screen.getByRole("heading", { name: "Hero" })).toBeInTheDocument();
    const variants = screen.getByRole("group", { name: "Variant" });
    expect(within(variants).getByRole("button", { name: "Split" })).toHaveAttribute("aria-pressed", "true");
    const bg = screen.getByRole("group", { name: "Background" });
    expect(
      within(bg)
        .getAllByRole("button")
        .map((b) => b.getAttribute("aria-label")),
    ).toEqual(["Default", "Surface", "Accent soft"]);
  });

  it("switching the variant and the background applies them", async () => {
    const { user, section } = setupSection("hero");
    await user.click(within(screen.getByRole("group", { name: "Variant" })).getByRole("button", { name: "Centered" }));
    expect(section().variant).toBe("centered");
    await user.click(within(screen.getByRole("group", { name: "Background" })).getByRole("button", { name: "Surface" }));
    expect(section().style).toEqual({ background: "surface" });
  });

  it("typing in the hero Title updates props.title, and the keystrokes share one coalesce key", async () => {
    const { user, section, keys, sectionId, ed, initial } = setupSection("hero");
    const title = screen.getByRole("textbox", { name: "Title" });
    await user.clear(title);
    keys.length = 0;
    await user.type(title, "Hello");
    expect(section().props.title).toBe("Hello");
    expect(keys).toHaveLength(5);
    expect(new Set(keys)).toEqual(new Set([`field:${sectionId}:title`]));
    expect(title).toHaveValue("Hello");
    // The input follows the document (e.g. an inline edit in the preview, or undo).
    act(() => ed().undo()); // clear + typing were one burst: one undo restores the original
    expect(title).toHaveValue(initial.pages[0]!.sections[1]!.props.title as string);
  });

  it("turning off Show button for the second button removes the key", async () => {
    const { user, section } = setupSection("hero", withHeroSecondary());
    const group = screen.getByRole("group", { name: "Second button" });
    const toggle = within(group).getByRole("switch", { name: "Show button" });
    expect(toggle).toHaveAttribute("aria-checked", "true");
    await user.click(toggle);
    expect("secondary" in section().props).toBe(false);
    expect(within(group).queryByRole("textbox", { name: "Label" })).not.toBeInTheDocument();
    await user.click(toggle);
    expect(section().props.secondary).toEqual({ label: "See our work", href: "#work" });
  });

  it("a javascript: URL shows the allowed-links warning", async () => {
    const { user, section } = setupSection("hero");
    const group = screen.getByRole("group", { name: "Main button" });
    const url = within(group).getByRole("textbox", { name: "Link" });
    expect(screen.queryByText("Links must start with https://, /, #, mailto: or tel:")).not.toBeInTheDocument();
    await user.clear(url);
    await user.type(url, "javascript:x");
    expect(section().props.primary).toEqual({ label: "Learn more", href: "javascript:x" });
    expect(within(group).getByText("Links must start with https://, /, #, mailto: or tel:")).toBeInTheDocument();
    expect(url).toHaveAttribute("aria-invalid", "true");
  });

  it('navLinks: Automatic on → "auto", off → the current pages as an explicit list', async () => {
    const { user, section } = setupSection("navbar");
    const toggle = screen.getByRole("switch", { name: "Automatic (all pages)" });
    expect(toggle).toHaveAttribute("aria-checked", "true");
    await user.click(toggle);
    expect(section().props.links).toEqual([
      { label: "Home", href: "/" },
      { label: "About", href: "/about/" },
    ]);
    // The list editor appears with one row per link.
    expect(screen.getAllByRole("textbox", { name: "Label" })).toHaveLength(3); // 2 links + the button
    await user.click(toggle);
    expect(section().props.links).toBe("auto");
  });

  it("links editor: a link keeps its own style when it moves", () => {
    expect(asLinks([{ label: "A", href: "/", _style: { label: { bold: true } } }, "x"])).toEqual([
      { label: "A", href: "/", _style: { label: { bold: true } } },
      { label: "", href: "" },
    ]);
  });

  it("links editor: add, reorder and remove", async () => {
    const { user, section } = setupSection("footer");
    await user.click(screen.getByRole("button", { name: "Move link 2 up" }));
    expect((section().props.links as { label: string }[]).map((l) => l.label)).toEqual(["About", "Home"]);
    await user.click(screen.getByRole("button", { name: "Remove link 1" }));
    expect((section().props.links as { label: string }[]).map((l) => l.label)).toEqual(["Home"]);
    await user.click(screen.getByRole("button", { name: "Add link" }));
    expect(section().props.links).toHaveLength(2);
  });

  it("image: the image link fallback writes the URL", async () => {
    const { user, section } = setupSection("hero");
    await user.click(screen.getByRole("button", { name: "Use an image link instead" }));
    await user.type(screen.getByRole("textbox", { name: "Image URL" }), "https://x.test/a.jpg");
    expect(section().props.image).toEqual({ src: "https://x.test/a.jpg", alt: "" });
    await user.clear(screen.getByRole("textbox", { name: "Image URL" }));
    expect("image" in section().props).toBe(false);
  });

  it("richtext shows a formatting hint and a counter", () => {
    const { section } = setupSection("text");
    expect(screen.getByText(/\*\*bold\*\*/)).toBeInTheDocument();
    const body = screen.getByRole("textbox", { name: "Text" });
    expect(body.tagName).toBe("TEXTAREA");
    expect(screen.getByText(`${(section().props.body as string).length} / 10000`)).toBeInTheDocument();
  });

  it("a section with invalid props shows the problems and Reset to defaults restores defaultProps", async () => {
    const doc = createStarterSite("Cafe");
    const hero = doc.pages[0]!.sections.find((s) => s.type === "hero")!;
    hero.props = { title: 42 };
    const { user, section } = setupSection("hero", doc);
    expect(screen.getByRole("alert")).toHaveTextContent(/title/i);
    await user.click(screen.getByRole("button", { name: "Reset to defaults" }));
    expect(section().props).toEqual(SECTION_TYPES.hero.defaultProps);
    expect(screen.queryByRole("button", { name: "Reset to defaults" })).not.toBeInTheDocument();
  });
});

function withHeroSecondary(): SiteDocument {
  const doc = createStarterSite("Cafe");
  const hero = doc.pages[0]!.sections.find((s) => s.type === "hero")!;
  hero.props = { ...hero.props, secondary: { label: "See our work", href: "#work" } };
  return doc;
}
