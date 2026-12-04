import { act, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStarterSite } from "@webfy/schema";
import SectionForm from "../src/editor/inspector/SectionForm";
import { addSection, updateSectionProp } from "../src/editor/ops";
import { listMedia } from "../src/lib/api";
import { setupEditor } from "./inspectorHarness";
import { flush, item, thumbOf } from "./mediaFixtures";

vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return { ...actual, listMedia: vi.fn(), uploadMedia: vi.fn(), deleteMedia: vi.fn() };
});

type Img = { src: string; alt: string; caption?: string; width?: number; height?: number; widths?: number[] };

function setupGallery(images: Img[] = []) {
  const base = createStarterSite("Cafe");
  const home = base.pages[0]!;
  const added = addSection(base, home.id, "gallery", 2);
  const sectionId = added.sectionId;
  const initial = updateSectionProp(added.doc, home.id, sectionId, "images", images);
  const env = setupEditor((ed) => {
    const section = ed.doc.pages[0]!.sections.find((s) => s.id === sectionId)!;
    return <SectionForm doc={ed.doc} section={section} pageId={home.id} apply={ed.apply} />;
  }, initial);
  const images_ = () => env.ed().doc.pages[0]!.sections.find((s) => s.id === sectionId)!.props.images as Img[];
  return { ...env, images: images_ };
}

const group = () => screen.getByRole("group", { name: "Images" });
const rows = () => within(group()).queryAllByRole("listitem");
const library = () => screen.getByRole("dialog", { name: "Media library" });
const many = (n: number): Img[] => Array.from({ length: n }, (_, i) => ({ src: `https://x.test/${i}.jpg`, alt: `Photo ${i}` }));

beforeEach(() => vi.mocked(listMedia).mockReset());

describe("ImagesField", () => {
  it("shows an empty state and adds 3 picked images in one undo step", async () => {
    const lib = [item(1), item(2), item(3), item(4)];
    vi.mocked(listMedia).mockResolvedValue(lib);
    const { user, images, ed } = setupGallery();
    expect(within(group()).getByText("No images yet.")).toBeInTheDocument();
    await user.click(within(group()).getByRole("button", { name: /^Add images/ }));
    const tiles = await within(library()).findAllByRole("button", { name: /^Image \d+,/ });
    await user.click(tiles[0]!);
    await user.click(tiles[2]!);
    await user.click(tiles[3]!);
    await user.click(within(library()).getByRole("button", { name: "Add 3 images" }));
    expect(images()).toEqual(
      [lib[0]!, lib[2]!, lib[3]!].map((m) => ({ src: m.src, alt: "", width: m.width, height: m.height, widths: m.widths })),
    );
    expect(rows()).toHaveLength(3);
    expect(rows()[0]!.querySelector("img")).toHaveAttribute("src", thumbOf(lib[0]!));
    act(() => ed().undo());
    expect(images()).toEqual([]);
  });

  it("respects max: 24 — the library only lets you pick the remaining slots", async () => {
    vi.mocked(listMedia).mockResolvedValue([item(1), item(2), item(3)]);
    const { user, images } = setupGallery(many(22));
    const add = within(group()).getByRole("button", { name: /^Add images/ });
    expect(add).toHaveTextContent("22 of 24");
    await user.click(add);
    const tiles = await within(library()).findAllByRole("button", { name: /^Image \d+,/ });
    await user.click(tiles[0]!);
    await user.click(tiles[1]!);
    expect(tiles[2]).toBeDisabled();
    await user.click(within(library()).getByRole("button", { name: "Add 2 images" }));
    expect(images()).toHaveLength(24);
    expect(within(group()).getByRole("button", { name: /^Add images/ })).toBeDisabled();
    expect(within(group()).getByRole("button", { name: /^Add images/ })).toHaveAttribute("data-tooltip", "Up to 24 images");
  });

  it("edits alt text and caption per image, and removes an image", async () => {
    const { user, images, keys } = setupGallery(many(2));
    keys.length = 0;
    const second = rows()[1]!;
    await user.type(within(second).getByRole("textbox", { name: "Alt text" }), "!");
    expect(images()[1]!.alt).toBe("Photo 1!");
    await user.type(within(second).getByRole("textbox", { name: "Caption" }), "Our shop");
    expect(images()[1]!.caption).toBe("Our shop");
    await user.clear(within(second).getByRole("textbox", { name: "Caption" }));
    expect("caption" in images()[1]!).toBe(false);
    await user.click(within(group()).getByRole("button", { name: "Remove image 1" }));
    expect(images().map((i) => i.alt)).toEqual(["Photo 1!"]);
  });

  describe("keyboard reorder (dnd-kit keyboard sensor)", () => {
    let spy: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
      spy = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
        const li = this.closest("li[data-image-index]");
        const i = li ? Number(li.getAttribute("data-image-index")) : 0;
        const top = i * 80;
        return { x: 0, y: top, top, left: 0, right: 240, bottom: top + 80, width: 240, height: 80, toJSON: () => ({}) } as DOMRect;
      });
    });
    afterEach(() => spy.mockRestore());

    it("Space, ArrowDown, Space on a handle moves the image one down", async () => {
      const { user, images } = setupGallery(many(3));
      within(group()).getByRole("button", { name: "Reorder image 1" }).focus();
      for (const key of [" ", "{ArrowDown}", " "]) {
        await user.keyboard(key);
        await act(flush);
      }
      expect(images().map((i) => i.alt)).toEqual(["Photo 1", "Photo 0", "Photo 2"]);
      expect(document.body).toHaveTextContent("Image 1 was dropped at position 2 of 3.");
    });
  });
});
