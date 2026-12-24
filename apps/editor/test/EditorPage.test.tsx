import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { flushSync } from "react-dom";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStarterSite, type SiteDocument } from "@webfy/schema";

vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return { ...actual, api: { getSite: vi.fn(), saveSite: vi.fn(), me: vi.fn() } };
});

// Wrap the real hook so the test can observe undo/redo calls.
const spies = vi.hoisted(() => ({ undo: vi.fn(), redo: vi.fn() }));
vi.mock("../src/editor/useEditor", async (orig) => {
  const actual = await orig<typeof import("../src/editor/useEditor")>();
  return {
    ...actual,
    useEditor: (initial: Parameters<typeof actual.useEditor>[0]) => {
      const ed = actual.useEditor(initial);
      return {
        ...ed,
        undo: () => {
          spies.undo();
          ed.undo();
        },
        redo: () => {
          spies.redo();
          ed.redo();
        },
      };
    },
  };
});

// Record what the editor hands the media library.
const mediaProps = vi.hoisted(() => ({ last: null as null | { isDemo: boolean; flush?: () => Promise<unknown> } }));
vi.mock("../src/editor/media/useMedia", async (orig) => {
  const actual = await orig<typeof import("../src/editor/media/useMedia")>();
  return {
    ...actual,
    MediaProvider: (p: Parameters<typeof actual.MediaProvider>[0]) => {
      mediaProps.last = p;
      return actual.MediaProvider(p);
    },
  };
});

// What the canvas gets.
const frameProps = vi.hoisted(() => ({ last: null as null | { doc: SiteDocument; selectedElement: string | null } }));
vi.mock("../src/editor/canvas/PreviewFrame", async (orig) => {
  const actual = await orig<typeof import("../src/editor/canvas/PreviewFrame")>();
  return {
    ...actual,
    default: (p: Parameters<typeof actual.default>[0]) => {
      frameProps.last = p;
      return actual.default(p);
    },
  };
});

// Lets a test break the inspector.
const inspector = vi.hoisted(() => ({ broken: false }));
vi.mock("../src/editor/inspector/Inspector", async (orig) => {
  const actual = await orig<typeof import("../src/editor/inspector/Inspector")>();
  return {
    default: (p: Parameters<typeof actual.default>[0]) => {
      if (inspector.broken) throw new Error("broken panel");
      return actual.default(p);
    },
  };
});

import { ApiError, api } from "../src/lib/api";
import { markDemoSession } from "../src/lib/demo";
import EditorPage from "../src/editor/EditorPage";
import { addSection } from "../src/editor/ops";
import { dragBy, layOut, loadFrame, moveTo, press, touch, type Box } from "./canvasHarness";
import { stubWidth } from "./screenSize";

const doc = createStarterSite("Corner Cafe");
const site = { id: "s1", slug: "corner-cafe", name: "Corner Cafe", updatedAt: 100, url: "https://x", publishedAt: null, messageCount: 0, kind: "builder" as const, document: doc };

function renderEditor() {
  return render(
    <MemoryRouter initialEntries={["/sites/s1/edit"]}>
      <Routes>
        <Route path="/" element={<h1>Dashboard route</h1>} />
        <Route path="/login" element={<h1>Login route</h1>} />
        <Route path="/try" element={<h1>Try route</h1>} />
        <Route path="/sites/:id/edit" element={<EditorPage />} />
        <Route path="/sites/:id/upload" element={<h1>Upload route</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.mocked(api.getSite).mockReset();
  spies.undo.mockReset();
  spies.redo.mockReset();
});
afterEach(() => localStorage.clear());

describe("EditorPage", () => {
  it("loads the site and shows its name in the top bar", async () => {
    vi.mocked(api.getSite).mockResolvedValue({ site });
    renderEditor();
    expect(await screen.findByRole("heading", { name: "Corner Cafe" })).toBeInTheDocument();
    expect(api.getSite).toHaveBeenCalledWith("s1");
    expect(screen.getByTitle("Site preview")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All sites" })).toHaveAttribute("href", "/");
  });

  it("shows the doesn't-exist copy with a link back for a 404", async () => {
    vi.mocked(api.getSite).mockRejectedValue(new ApiError(404, "not_found"));
    renderEditor();
    expect(await screen.findByText("This site doesn't exist or isn't yours.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to your sites" })).toHaveAttribute("href", "/");
  });

  it("sends an uploaded site to its upload page", async () => {
    vi.mocked(api.getSite).mockResolvedValue({ site: { ...site, kind: "upload" } });
    renderEditor();
    expect(await screen.findByRole("heading", { name: "Upload route" })).toBeInTheDocument();
  });

  it("sends a 401 to /login", async () => {
    vi.mocked(api.getSite).mockRejectedValue(new ApiError(401, "unauthorized"));
    renderEditor();
    expect(await screen.findByRole("heading", { name: "Login route" })).toBeInTheDocument();
  });

  it("a demo- slug words the media limit for demos even without the demo marker, and deletes can flush autosave", async () => {
    vi.mocked(api.getSite).mockResolvedValue({ site: { ...site, slug: "demo-k3j9x2" } });
    renderEditor();
    await screen.findByRole("heading", { name: "Corner Cafe" });
    expect(mediaProps.last?.isDemo).toBe(true);
    expect(typeof mediaProps.last?.flush).toBe("function");
  });

  it("a regular slug is not a demo", async () => {
    vi.mocked(api.getSite).mockResolvedValue({ site });
    renderEditor();
    await screen.findByRole("heading", { name: "Corner Cafe" });
    expect(mediaProps.last?.isDemo).toBe(false);
  });

  it("sends a demo 401 to /try", async () => {
    markDemoSession();
    vi.mocked(api.getSite).mockRejectedValue(new ApiError(401, "unauthorized"));
    renderEditor();
    expect(await screen.findByRole("heading", { name: "Try route" })).toBeInTheDocument();
  });

  it("⌘Z undoes and ⌘⇧Z / Ctrl+Y redo, but not while an input is focused", async () => {
    vi.mocked(api.getSite).mockResolvedValue({ site });
    renderEditor();
    await screen.findByRole("heading", { name: "Corner Cafe" });

    // The site arrives outside act(); let React flush the editor's effects (the key listener).
    await act(async () => {});
    fireEvent.keyDown(window, { key: "z", metaKey: true });
    expect(spies.undo).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { key: "z", ctrlKey: true, shiftKey: true });
    fireEvent.keyDown(window, { key: "y", ctrlKey: true });
    expect(spies.redo).toHaveBeenCalledTimes(2);

    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    fireEvent.keyDown(input, { key: "z", metaKey: true });
    expect(spies.undo).toHaveBeenCalledTimes(1);

    const editable = document.createElement("div");
    editable.setAttribute("contenteditable", "true");
    document.body.appendChild(editable);
    fireEvent.keyDown(editable, { key: "z", ctrlKey: true });
    expect(spies.undo).toHaveBeenCalledTimes(1);
    input.remove();
    editable.remove();
  });

  it("fills the left column with the pages and sections panels; the canvas empty state opens the section picker", async () => {
    const empty = createStarterSite("Corner Cafe");
    empty.pages[1]!.sections = [];
    vi.mocked(api.getSite).mockResolvedValue({ site: { ...site, document: empty } });
    renderEditor();
    await screen.findByRole("heading", { name: "Corner Cafe" });
    expect(screen.getByRole("list", { name: "Pages" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Sections" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^About\b/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Add a section" }));
    const dialog = screen.getByRole("dialog", { name: "Add a section" });
    fireEvent.click(within(dialog).getByRole("button", { name: /^Text(?! \+)\b/ }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(within(screen.getByRole("list", { name: "Sections" })).getAllByRole("listitem")).toHaveLength(1);
    expect(screen.queryByText("This page is empty")).not.toBeInTheDocument();
  });

  it("a panel that failed comes back when the document changes", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      vi.mocked(api.getSite).mockResolvedValue({ site });
      renderEditor();
      await screen.findByRole("heading", { name: "Corner Cafe" });
      const panel = screen.getByRole("complementary", { name: "Inspector" });
      inspector.broken = true;
      fireEvent.click(within(screen.getByRole("list", { name: "Sections" })).getByRole("button", { name: /^Hero/ }));
      expect(within(panel).getByText("Something went wrong")).toBeInTheDocument();
      inspector.broken = false;
      expect(within(panel).getByText("Something went wrong")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Duplicate section", hidden: true }));
      expect(within(panel).queryByText("Something went wrong")).not.toBeInTheDocument();
    } finally {
      inspector.broken = false;
      quiet.mockRestore();
    }
  });

  describe("compact layout", () => {
    afterEach(() => vi.unstubAllGlobals());

    async function open(width: number, document: SiteDocument = doc) {
      const size = stubWidth(width);
      vi.mocked(api.getSite).mockResolvedValue({ site: { ...site, document } });
      renderEditor();
      await screen.findByRole("heading", { name: "Corner Cafe" });
      await act(async () => {});
      return size;
    }
    // Not by role: something hidden has no accessible name.
    const panel = (name: string) => document.querySelector<HTMLElement>(`aside[aria-label="${name}"]`)!;
    const structure = () => panel("Pages and sections");
    const settings = () => panel("Inspector");
    const bar = (name: string) => within(screen.getByRole("navigation", { name: "Editor" })).getByRole("button", { name });
    const expectClosed = () => {
      expect(structure()).toHaveAttribute("hidden");
      expect(settings()).toHaveAttribute("hidden");
    };

    it("starts with both panels closed; the bar opens the right panel and tab", async () => {
      await open(375);
      expectClosed();
      fireEvent.click(bar("Sections"));
      expect(structure()).not.toHaveAttribute("hidden");
      expect(settings()).toHaveAttribute("hidden");
      fireEvent.click(bar("Edit"));
      expect(structure()).toHaveAttribute("hidden");
      expect(settings()).not.toHaveAttribute("hidden");
      expect(screen.getByRole("tab", { name: "Selection", selected: true })).toBeInTheDocument();
      fireEvent.click(bar("Theme"));
      expect(settings()).not.toHaveAttribute("hidden");
      expect(screen.getByRole("tab", { name: "Theme", selected: true })).toBeInTheDocument();
      fireEvent.click(screen.getByRole("tab", { name: "Site" }));
      expect(bar("Edit")).toHaveAttribute("aria-expanded", "true");
    });

    it("the same button, Close and Escape close it, and the focus goes back to the button", async () => {
      await open(375);
      for (const [name, sheet] of [["Sections", structure], ["Edit", settings], ["Theme", settings]] as const) {
        const closings = [
          () => fireEvent.click(bar(name)),
          () => fireEvent.click(within(sheet()).getByRole("button", { name: "Close" })),
          () => fireEvent.keyDown(within(sheet()).getByRole("button", { name: "Close" }), { key: "Escape" }),
        ];
        for (const close of closings) {
          fireEvent.click(bar(name));
          within(sheet()).getByRole("button", { name: "Close" }).focus();
          close();
          expectClosed();
          expect(bar(name)).toHaveFocus();
        }
      }
    });

    it("Escape that something in the sheet used does not close the sheet", async () => {
      await open(375);
      fireEvent.click(bar("Sections"));
      fireEvent.click(screen.getByRole("button", { name: "Add page" }));
      fireEvent.keyDown(screen.getByRole("textbox", { name: "Page title" }), { key: "Escape" });
      expect(screen.queryByRole("textbox", { name: "Page title" })).not.toBeInTheDocument();
      expect(structure()).not.toHaveAttribute("hidden");
      fireEvent.click(screen.getByRole("button", { name: "Add section" }));
      fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(structure()).not.toHaveAttribute("hidden");
    });

    it("a sheet opens at its normal height again after a tall one was closed", async () => {
      await open(375);
      fireEvent.click(bar("Sections"));
      fireEvent.click(within(structure()).getByRole("button", { name: "Make taller" }));
      expect(within(structure()).getByRole("button", { name: "Make shorter" })).toBeInTheDocument();
      fireEvent.click(bar("Sections"));
      fireEvent.click(bar("Sections"));
      expect(within(structure()).getByRole("button", { name: "Make taller" })).toBeInTheDocument();
    });

    it("a text that is only committed on leaving the field is kept when its sheet closes", async () => {
      await open(375);
      fireEvent.click(bar("Sections"));
      fireEvent.click(screen.getByRole("button", { name: /^About\b/ }));
      fireEvent.click(bar("Edit"));
      const address = screen.getByRole("textbox", { name: /address/i });
      act(() => address.focus());
      fireEvent.change(address, { target: { value: "our-story" } });
      fireEvent.click(bar("Edit"));
      expect(frameProps.last?.doc.pages[1]!.slug).toBe("our-story");
    });

    it.each([
      [599, "Phone"],
      [600, "Tablet"],
    ])("at %i px the preview starts on %s", async (width, name) => {
      await open(width);
      expect(screen.getByRole("button", { name, pressed: true })).toBeInTheDocument();
    });

    it("the canvas opens the section picker with every sheet closed", async () => {
      const empty = structuredClone(doc);
      empty.pages[0]!.sections = [];
      await open(375, empty);
      fireEvent.click(screen.getByRole("button", { name: "Add a section" }));
      const dialog = screen.getByRole("dialog", { name: "Add a section" });
      expectClosed();
      fireEvent.click(within(dialog).getByRole("button", { name: /^Hero\b/ }));
      expect(frameProps.last?.doc.pages[0]!.sections).toHaveLength(1);
      expectClosed();
    });

    it("the preview has no address bar, and the top bar no second size toggle", async () => {
      const size = await open(375);
      expect(document.querySelector(".frame-bar")).toBeNull();
      expect(screen.getAllByRole("group", { name: "Preview size" })).toHaveLength(1);
      expect(within(screen.getByRole("banner")).queryByRole("group")).not.toBeInTheDocument();
      expect(screen.getByRole("link", { name: "All sites" })).toBeInTheDocument();
      const frame = screen.getByTitle("Site preview");
      size.resize(1200);
      expect(document.querySelector(".frame-bar")).not.toBeNull();
      expect(screen.getByTitle("Site preview")).toBe(frame); // not loaded again
    });

    it("the text colour of the element's toolbar opens the settings", async () => {
      await open(375);
      const d = loadFrame();
      fireEvent.click(d.querySelector('[data-wf-field="title"]')!);
      expectClosed();
      fireEvent.click(document.querySelector('.eltools [aria-label="Text colour"]')!);
      expect(settings()).not.toHaveAttribute("hidden");
      expect(bar("Edit")).toHaveAttribute("aria-expanded", "true");
    });

    it("growing to a wide window shows both panels again", async () => {
      const size = await open(375);
      fireEvent.click(bar("Theme"));
      size.resize(1200);
      expect(structure()).not.toHaveAttribute("hidden");
      expect(settings()).not.toHaveAttribute("hidden");
      expect(screen.queryByRole("navigation", { name: "Editor" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
    });

    it("turning compact while typing in a side panel opens that panel as the sheet, with the field and its draft", async () => {
      const size = await open(1200);
      fireEvent.click(screen.getByRole("button", { name: /^About\b/ }));
      const address = screen.getByRole("textbox", { name: /address/i });
      act(() => address.focus());
      fireEvent.change(address, { target: { value: "Not valid!" } });
      const left = vi.fn();
      address.addEventListener("blur", left);
      const wasHidden: boolean[] = [];
      const seen = new MutationObserver(() => wasHidden.push(settings().hidden));
      seen.observe(settings(), { attributes: true });
      size.resize(820);
      await act(async () => {});
      seen.disconnect();
      expect(settings()).not.toHaveAttribute("hidden");
      expect(wasHidden).not.toContain(true);
      expect(structure()).toHaveAttribute("hidden");
      expect(bar("Edit")).toHaveAttribute("aria-expanded", "true");
      expect(address).toHaveFocus();
      expect(address).toHaveValue("Not valid!");
      expect(left).not.toHaveBeenCalled();
      expect(document.querySelector(".editor")).not.toHaveAttribute("data-slide");
    });

    it("turning compact with the focus in the left panel opens that one, and with none in a panel no sheet", async () => {
      const size = await open(1200);
      fireEvent.click(screen.getByRole("button", { name: "Add page" }));
      const title = screen.getByRole("textbox", { name: "Page title" });
      act(() => title.focus());
      size.resize(820);
      expect(structure()).not.toHaveAttribute("hidden");
      expect(title).toHaveFocus();
      size.resize(1200);
      act(() => title.blur());
      size.resize(820);
      expectClosed();
    });

    it("Escape that belongs to a text being composed, a search or a dragged row does not close the sheet", async () => {
      await open(375);
      fireEvent.click(bar("Theme"));
      const search = within(settings()).getByRole("searchbox");
      fireEvent.keyDown(search, { key: "Escape", isComposing: true });
      expect(settings()).not.toHaveAttribute("hidden");
      fireEvent.change(search, { target: { value: "dark" } });
      fireEvent.keyDown(search, { key: "Escape" });
      expect(settings()).not.toHaveAttribute("hidden");
      fireEvent.change(search, { target: { value: "" } });
      fireEvent.keyDown(search, { key: "Escape" });
      expectClosed();

      fireEvent.click(bar("Sections"));
      const handle = screen.getByRole("button", { name: "Reorder Hero" });
      press(handle, 10, 10);
      moveTo(handle, 10, 40);
      await act(async () => {});
      expect(handle.closest(".srow")).toHaveAttribute("data-dragging");
      // Not in act: like in a browser, React is done with the end of the drag before the window hears of the key.
      document.addEventListener("keydown", () => flushSync(() => {}), { once: true });
      fireEvent.keyDown(handle, { key: "Escape", code: "Escape" });
      await act(async () => {});
      expect(handle.closest(".srow")).not.toHaveAttribute("data-dragging");
      expect(structure()).not.toHaveAttribute("hidden");
      fireEvent.keyDown(handle, { key: "Escape", code: "Escape" });
      expectClosed();
    });

    it("a press in the page closes an open menu: the page is another document", async () => {
      await open(375);
      const d = loadFrame();
      fireEvent.click(bar("Sections"));
      fireEvent.click(screen.getByRole("button", { name: "Options for Hero" }));
      expect(screen.getByRole("menu")).toBeInTheDocument();
      touch.tap(d.querySelector("[data-wf-section]")!);
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });

    it("on a wide window: no bottom bar, nothing hidden, the Desktop preview", async () => {
      await open(1200);
      expect(screen.queryByRole("navigation", { name: "Editor" })).not.toBeInTheDocument();
      expect(structure()).not.toHaveAttribute("hidden");
      expect(settings()).not.toHaveAttribute("hidden");
      expect(screen.getByRole("button", { name: "Desktop", pressed: true })).toBeInTheDocument();
    });
  });

  describe("dragging on the canvas", () => {
    const home = doc.pages[0]!;
    const heroId = home.sections[1]!.id;
    const { doc: withCards, sectionId: cardsId } = addSection(doc, home.id, "cards", 2);
    const inSection = (id: string, rest: string) => `[data-wf-section="${id}"] ${rest}`;
    const boxes: Record<string, Box> = {
      [`[data-wf-section="${heroId}"]`]: [0, 100, 1280, 600],
      [inSection(heroId, '[data-wf-field="title"]')]: [100, 200, 400, 100],
      [`[data-wf-section="${cardsId}"]`]: [0, 700, 1280, 400],
      [inSection(cardsId, '[data-wf-item="items.0"]')]: [100, 800, 300, 200],
      [inSection(cardsId, '[data-wf-item="items.1"]')]: [450, 800, 300, 200],
      [inSection(cardsId, '[data-wf-item="items.2"]')]: [800, 800, 300, 200],
    };

    /** The editor with a loaded, laid out preview; `current` is the document as the page last got it. */
    async function open(start: SiteDocument) {
      vi.mocked(api.getSite).mockResolvedValue({ site: { ...site, document: start } });
      renderEditor();
      await screen.findByRole("heading", { name: "Corner Cafe" });
      await act(async () => {});
      const d = loadFrame();
      layOut(d, boxes);
      return { d, current: () => frameProps.last?.doc, get: (id: string, rest: string) => d.querySelector(inSection(id, rest)) as HTMLElement };
    }

    it("one drag is one undo step, and undo gives the start document back", async () => {
      const { current, get } = await open(withCards);
      dragBy(get(heroId, '[data-wf-field="title"]'), [110, 210], [60, 30]);
      expect(current()?.pages[0]!.sections[1]!.style).toEqual({ elements: { title: { x: 60, y: 30 } } });
      fireEvent.click(screen.getByRole("button", { name: /^Undo/ }));
      expect(current()).toEqual(withCards);
      expect(screen.getByRole("button", { name: /^Undo/ })).toBeDisabled();
    });

    it("undo never lands on a required text left empty, however long the pause was", async () => {
      const { doc: withForm, sectionId: formId } = addSection(doc, home.id, "form", 2);
      const { current, get } = await open(withForm);
      const label = () => (current()?.pages[0]!.sections[2]!.props as { submitLabel: string }).submitLabel;
      const button = () => get(formId, '[data-wf-field="submitLabel"]');
      const now = vi.spyOn(Date, "now");
      const at = Date.now();
      fireEvent.doubleClick(button());
      const seen: string[] = [];
      ["Send", "", ""].forEach((text, i) => {
        now.mockReturnValue(at + i * 2000);
        button().textContent = text;
        fireEvent.input(button());
        seen.push(label());
      });
      now.mockReturnValue(at + 9000);
      fireEvent.blur(button());
      seen.push(label());
      const undo = screen.getByRole("button", { name: /^Undo/ });
      while (!(undo as HTMLButtonElement).disabled) {
        fireEvent.click(undo);
        seen.push(label());
      }
      now.mockRestore();
      expect(seen).not.toContain("");
      expect(current()).toEqual(withForm);
    });

    it("a moved card stays selected at its new place, and after undo at the old one", async () => {
      const { current, get } = await open(withCards);
      const titles = () => (current()?.pages[0]!.sections[2]!.props.items as { title: string }[]).map((i) => i.title);
      expect(titles()).toEqual(["Design", "Build", "Support"]);
      dragBy(get(cardsId, '[data-wf-field="items.0.title"]'), [110, 820], [750, 0]);
      expect(titles()).toEqual(["Build", "Support", "Design"]);
      expect(frameProps.last?.selectedElement).toBe("items.2");
      fireEvent.click(screen.getByRole("button", { name: /^Undo/ }));
      expect(current()).toEqual(withCards);
      expect(frameProps.last?.selectedElement).toBe("items.0");
    });

    it("the style panel stays as it is while the selected card changes place, and starts at the top for a new selection", async () => {
      const { get } = await open(withCards);
      const panel = document.querySelector<HTMLElement>(".editor__panel--right")!;
      const button = (name: string | RegExp) => within(panel).getByRole("button", { name });
      const click = (el: Element) => act(() => void fireEvent.click(el));
      const same = (path: string) => {
        expect(frameProps.last?.selectedElement).toBe(path);
        expect(button(/^Look:/)).toHaveAttribute("aria-expanded", "true");
        expect(panel.scrollTop).toBe(300);
      };
      click(get(cardsId, '[data-wf-item="items.1"]'));
      click(button(/^Look:/));
      panel.scrollTop = 300;
      same("items.1");
      click(button("Move card 2 up"));
      same("items.0");
      click(screen.getByRole("button", { name: /^Undo/ }));
      same("items.1");
      click(button("Remove card 1"));
      same("items.0");
      click(screen.getByRole("button", { name: /^Undo/ }));
      same("items.1");

      click(get(cardsId, '[data-wf-item="items.2"]'));
      expect(button(/^Look:/)).toHaveAttribute("aria-expanded", "false");
      expect(panel.scrollTop).toBe(0);
    });
  });
});
