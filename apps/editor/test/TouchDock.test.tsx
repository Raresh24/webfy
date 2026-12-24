import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStarterSite, type SiteDocument } from "@webfy/schema";

vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return { ...actual, api: { getSite: vi.fn(), saveSite: vi.fn(), me: vi.fn() } };
});

const frame = vi.hoisted(() => ({ doc: null as null | SiteDocument }));
vi.mock("../src/editor/canvas/PreviewFrame", async (orig) => {
  const actual = await orig<typeof import("../src/editor/canvas/PreviewFrame")>();
  return {
    ...actual,
    default: (p: Parameters<typeof actual.default>[0]) => {
      frame.doc = p.doc;
      return actual.default(p);
    },
  };
});

import { api } from "../src/lib/api";
import EditorPage from "../src/editor/EditorPage";
import { addSection, setElementStyle, updateSectionProp } from "../src/editor/ops";
import { loadFrame, touch } from "./canvasHarness";
import { stubWidth } from "./screenSize";

const start = createStarterSite("Cafe");
const home = start.pages[0]!;
const heroId = home.sections[1]!.id;
const { doc: withCards, sectionId: cardsId } = addSection(start, home.id, "cards", 2);
const doc = updateSectionProp(withCards, home.id, heroId, "image", { src: "https://example.com/a.jpg", alt: "Shop" });

async function open(width = 375, document_: SiteDocument = doc) {
  const size = stubWidth(width);
  vi.mocked(api.getSite).mockResolvedValue({
    site: { id: "s1", slug: "cafe", name: "Cafe", updatedAt: 1, url: "https://x", publishedAt: null, messageCount: 0, kind: "builder", document: document_ },
  });
  render(
    <MemoryRouter initialEntries={["/sites/s1/edit"]}>
      <Routes>
        <Route path="/sites/:id/edit" element={<EditorPage />} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByRole("heading", { name: "Cafe" });
  await act(async () => {});
  const d = loadFrame();
  const tap = (id: string, inner = "") => touch.tap(d.querySelector(`[data-wf-section="${id}"] ${inner}`.trim())!);
  return { d, tap, size };
}
const dock = () => document.querySelector<HTMLElement>(".dock");
const names = () =>
  within(dock()!)
    .getAllByRole("button")
    .map((b) => b.getAttribute("aria-label") ?? b.textContent);
const inDock = (name: string) => within(dock()!).getByRole("button", { name });
const settings = () => document.querySelector<HTMLElement>('aside[aria-label="Inspector"]')!;
const sections = () => frame.doc!.pages[0]!.sections;

it("goes on from the settings button when the section is selected from the keyboard", async () => {
  const { tap } = await open();
  tap(heroId, '[data-wf-field="title"]');
  const select = inDock("Select Hero section");
  act(() => select.focus());
  fireEvent.click(select);
  expect(inDock("Edit settings")).toHaveFocus();
});

describe("the dock of the selection", () => {
  beforeEach(() => localStorage.setItem("webfy:canvas-hint", "1"));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("is there in the compact layout only, and only with a selection", async () => {
    const { tap, size } = await open();
    expect(dock()).toBeNull();
    tap(heroId);
    expect(dock()).not.toBeNull();
    size.resize(1200);
    expect(dock()).toBeNull();
    expect(screen.getByRole("toolbar", { name: "Hero section", hidden: true })).toBeInTheDocument(); // over the page
  });

  it("section: moves, duplicates, deletes and opens the settings", async () => {
    const { tap } = await open();
    tap(heroId);
    expect(within(dock()!).getByRole("toolbar", { name: "Hero section" })).toHaveTextContent("Hero");
    expect(names()).toEqual(["Move section up", "Move section down", "Duplicate section", "Delete section", "Edit settings"]);
    fireEvent.click(inDock("Move section down"));
    expect(sections()[2]!.id).toBe(heroId);
    fireEvent.click(inDock("Move section up"));
    expect(sections()[1]!.id).toBe(heroId);
    fireEvent.click(inDock("Duplicate section"));
    expect(sections().map((s) => s.type).slice(1, 3)).toEqual(["hero", "hero"]);
    const count = sections().length;
    fireEvent.click(inDock("Delete section"));
    expect(sections()).toHaveLength(count - 1);
    expect(sections().some((s) => s.id === heroId)).toBe(true); // the copy was selected
  });

  it("text: the way back to its section, the quick controls and the settings", async () => {
    const { tap } = await open();
    tap(heroId, '[data-wf-field="title"]');
    expect(names()).toEqual(["Select Hero section", "Write", "Smaller text", "Larger text", "Bold", "Italic", "Text colour", "Edit settings"]);
    fireEvent.click(inDock("Select Hero section"));
    expect(names()[0]).toBe("Move section up");
  });

  it("image and card: what it is, and no buttons that do nothing", async () => {
    const { tap } = await open();
    tap(heroId, "[data-wf-box]");
    expect(dock()).toHaveTextContent(/^Image$/);
    expect(names()).toEqual(["Select Hero section", "Edit settings"]);
    tap(cardsId, '[data-wf-item="items.0"]');
    expect(names()).toEqual(["Select Cards section", "Text colour", "Edit settings"]);
  });

  it("Edit settings and Text colour open the settings, and the dock is away while they are", async () => {
    const { tap } = await open();
    tap(heroId, '[data-wf-field="title"]');
    const edit = screen.getByRole("button", { name: "Edit" });
    for (const name of ["Edit settings", "Text colour"]) {
      fireEvent.click(inDock(name));
      expect(settings()).not.toHaveAttribute("hidden");
      expect(within(settings()).getByRole("tab", { name: "Selection", selected: true })).toBeInTheDocument();
      expect(edit).toHaveAttribute("aria-expanded", "true");
      if (name === "Edit settings") expect(edit).toHaveFocus();
      expect(dock()).toBeNull();
      fireEvent.click(edit);
      expect(dock()).not.toBeNull();
    }
  });

  it("Write starts writing, Done takes its place and ends it", async () => {
    const { d, tap } = await open();
    tap(heroId, '[data-wf-field="title"]');
    fireEvent.click(inDock("Write"));
    expect(d.querySelector("[contenteditable]")).not.toBeNull();
    expect(names().slice(0, 3)).toEqual(["Select Hero section", "Done", "Smaller text"]);
    fireEvent.click(inDock("Done"));
    expect(d.querySelector("[contenteditable]")).toBeNull();
    expect(names()[1]).toBe("Write");
  });

  it("going to the section or the settings ends the writing", async () => {
    const { d, tap } = await open();
    for (const name of ["Select Hero section", "Edit settings"]) {
      tap(heroId, '[data-wf-field="title"]');
      if (!d.querySelector("[contenteditable]")) fireEvent.click(inDock("Write"));
      expect(d.querySelector("[contenteditable]")).not.toBeNull();
      fireEvent.click(inDock(name));
      expect(d.querySelector("[contenteditable]")).toBeNull();
    }
  });

  it("writing closes an open sheet, so that the dock can be reached", async () => {
    const { d, tap } = await open();
    tap(heroId, '[data-wf-field="title"]');
    fireEvent.click(inDock("Edit settings"));
    tap(heroId, '[data-wf-field="title"]');
    expect(d.querySelector("[contenteditable]")).not.toBeNull();
    expect(settings()).toHaveAttribute("hidden");
    expect(inDock("Done")).toBeInTheDocument();
  });

  it("never takes the focus from the page, so the keyboard stays open", async () => {
    const { tap } = await open();
    tap(heroId, '[data-wf-field="title"]');
    for (const b of within(dock()!).getAllByRole("button")) expect(fireEvent.mouseDown(b), b.getAttribute("aria-label") ?? "").toBe(false);
  });

  it("is moved above the keyboard while writing", async () => {
    const viewport = Object.assign(new EventTarget(), { height: 667, offsetTop: 0, scale: 1 });
    const { tap } = await open();
    vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(667);
    vi.stubGlobal("visualViewport", viewport);
    tap(heroId, '[data-wf-field="title"]');
    fireEvent.click(inDock("Write"));
    const editor = document.querySelector<HTMLElement>(".editor")!;
    expect(editor).not.toHaveAttribute("data-keyboard");
    act(() => {
      viewport.height = 367;
      viewport.dispatchEvent(new Event("resize"));
    });
    expect(editor).toHaveAttribute("data-keyboard");
    expect(editor.style.getPropertyValue("--keyboard")).toBe("300px");
    act(() => {
      viewport.offsetTop = 300; // the browser moved the page up by all of it
      viewport.dispatchEvent(new Event("scroll"));
    });
    expect(editor).toHaveAttribute("data-keyboard");
    expect(editor.style.getPropertyValue("--keyboard")).toBe("0px");
    fireEvent.click(inDock("Done"));
    expect(editor).not.toHaveAttribute("data-keyboard");
  });

  it("where the size is not known its buttons say what to do; a size that was set can be changed", async () => {
    const { tap } = await open();
    tap(heroId, '[data-wf-field="title"]');
    for (const name of ["Smaller text", "Larger text"]) {
      expect(inDock(name)).not.toHaveAttribute("aria-disabled");
      fireEvent.click(inDock(name));
      expect(screen.getByText("Switch to Desktop to change the size")).toBeInTheDocument();
    }
    expect(dock()!.querySelector(".eltools__size")).toBeNull();
    expect(frame.doc).toEqual(doc);
  });

  it("a size that was set can be changed in the phone preview too", async () => {
    const { tap } = await open(375, setElementStyle(doc, home.id, heroId, "title", { size: 48 }));
    tap(heroId, '[data-wf-field="title"]');
    expect(dock()!.querySelector(".eltools__size")).toHaveTextContent("48");
    fireEvent.click(inDock("Larger text"));
    expect(sections()[1]!.style).toMatchObject({ elements: { title: { size: 52 } } });
    expect(screen.queryByText("Switch to Desktop to change the size")).toBeNull();
  });
});
