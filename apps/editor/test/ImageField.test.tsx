import { act, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createStarterSite, type SiteDocument } from "@webfy/schema";
import SectionForm from "../src/editor/inspector/SectionForm";
import { addSection, updateSectionProp } from "../src/editor/ops";
import type { Editor } from "../src/editor/useEditor";
import { listMedia } from "../src/lib/api";
import { setupEditor } from "./inspectorHarness";
import { item, thumbOf } from "./mediaFixtures";

vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return { ...actual, listMedia: vi.fn(), uploadMedia: vi.fn(), deleteMedia: vi.fn() };
});

function setupHero(mutate?: (doc: SiteDocument, pageId: string, sectionId: string) => SiteDocument) {
  const base = createStarterSite("Cafe");
  const home = base.pages[0]!;
  const sectionId = home.sections.find((s) => s.type === "hero")!.id;
  const initial = mutate ? mutate(base, home.id, sectionId) : base;
  const env = setupEditor((ed: Editor) => {
    const section = ed.doc.pages[0]!.sections.find((s) => s.id === sectionId)!;
    return <SectionForm doc={ed.doc} section={section} pageId={home.id} apply={ed.apply} />;
  }, initial);
  const props = () => env.ed().doc.pages[0]!.sections.find((s) => s.id === sectionId)!.props;
  return { ...env, props };
}

const group = () => screen.getByRole("group", { name: "Image" });
const library = () => screen.getByRole("dialog", { name: "Media library" });

async function pickFromLibrary(user: ReturnType<typeof setupHero>["user"], index: number) {
  const tiles = await within(library()).findAllByRole("button", { name: /^Image \d+,/ });
  await user.click(tiles[index]!);
  await user.click(within(library()).getByRole("button", { name: "Use image" }));
}

beforeEach(() => vi.mocked(listMedia).mockReset());

describe("ImageField", () => {
  it("Choose image writes the full image object in one undo step", async () => {
    const pic = item(5, { widths: [480, 960, 1600] });
    vi.mocked(listMedia).mockResolvedValue([item(1), pic]);
    const { user, props, ed } = setupHero();
    expect(within(group()).queryByRole("textbox", { name: "Alt text" })).not.toBeInTheDocument();
    await user.click(within(group()).getByRole("button", { name: "Choose image" }));
    await pickFromLibrary(user, 1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(props().image).toEqual({ src: pic.src, alt: "", width: pic.width, height: pic.height, widths: pic.widths });
    // The preview shows the smallest variant from the media host.
    expect(group().querySelector("img")).toHaveAttribute("src", thumbOf(pic));
    const alt = within(group()).getByRole("textbox", { name: "Alt text" });
    expect(alt).toHaveAccessibleDescription("Describe the image for people who can't see it.");
    act(() => ed().undo());
    expect("image" in props()).toBe(false);
  });

  it("Replace keeps the alt text; one undo restores the previous image", async () => {
    const before = { src: "https://x.test/a.jpg", alt: "A cup of coffee" };
    const pic = item(2);
    vi.mocked(listMedia).mockResolvedValue([pic]);
    const { user, props, ed } = setupHero((d, p, s) => updateSectionProp(d, p, s, "image", before));
    expect(within(group()).queryByRole("button", { name: "Choose image" })).not.toBeInTheDocument();
    await user.click(within(group()).getByRole("button", { name: "Replace" }));
    await pickFromLibrary(user, 0);
    expect(props().image).toEqual({ src: pic.src, alt: "A cup of coffee", width: pic.width, height: pic.height, widths: pic.widths });
    act(() => ed().undo());
    expect(props().image).toEqual(before);
  });

  it("Remove clears the key", async () => {
    const { user, props } = setupHero((d, p, s) => updateSectionProp(d, p, s, "image", { src: item(1).src, alt: "Cup" }));
    await user.click(within(group()).getByRole("button", { name: "Remove" }));
    expect("image" in props()).toBe(false);
    expect(within(group()).getByRole("button", { name: "Choose image" })).toHaveFocus();
  });

  it("typing alt text updates the image under one coalesce key", async () => {
    const { user, props, keys } = setupHero((d, p, s) => updateSectionProp(d, p, s, "image", { src: item(1).src, alt: "" }));
    keys.length = 0;
    await user.type(within(group()).getByRole("textbox", { name: "Alt text" }), "Cup");
    expect(props().image).toEqual({ src: item(1).src, alt: "Cup" });
    expect(new Set(keys).size).toBe(1);
  });

  it("the image link fallback is collapsed, writes the URL and warns on javascript:", async () => {
    const { user, props } = setupHero();
    const toggle = within(group()).getByRole("button", { name: "Use an image link instead" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(within(group()).queryByRole("textbox", { name: "Image URL" })).not.toBeInTheDocument();
    await user.click(toggle);
    const url = within(group()).getByRole("textbox", { name: "Image URL" });
    await user.type(url, "https://x.test/a.jpg");
    expect(props().image).toEqual({ src: "https://x.test/a.jpg", alt: "" });
    await user.clear(url);
    expect("image" in props()).toBe(false);
    await user.type(url, "javascript:x");
    expect(within(group()).getByText("Image links must start with https://")).toBeInTheDocument();
    expect(url).toHaveAttribute("aria-invalid", "true");
  });

  it("an existing image link opens the fallback", () => {
    setupHero((d, p, s) => updateSectionProp(d, p, s, "image", { src: "https://x.test/a.jpg", alt: "" }));
    expect(within(group()).getByRole("textbox", { name: "Image URL" })).toHaveValue("https://x.test/a.jpg");
  });

  it("works inside list items with nested keys", async () => {
    const pic = item(3);
    vi.mocked(listMedia).mockResolvedValue([pic]);
    const base = createStarterSite("Cafe");
    const home = base.pages[0]!;
    const { doc, sectionId } = addSection(base, home.id, "cards", 2);
    const { user, ed } = setupEditor((e) => {
      const section = e.doc.pages[0]!.sections.find((s) => s.id === sectionId)!;
      return <SectionForm doc={e.doc} section={section} pageId={home.id} apply={e.apply} />;
    }, doc);
    const cards = screen.getByRole("group", { name: "Cards" });
    await user.click(within(cards).getAllByRole("button", { name: /^(Design|Build|Support)$/ })[0]!);
    await user.click(within(cards).getByRole("button", { name: "Choose image" }));
    await pickFromLibrary(user, 0);
    const items = ed().doc.pages[0]!.sections.find((s) => s.id === sectionId)!.props.items as Record<string, unknown>[];
    expect(items[0]!.image).toEqual({ src: pic.src, alt: "", width: pic.width, height: pic.height, widths: pic.widths });
    expect(items[1]!.image).toBeUndefined();
  });
});
