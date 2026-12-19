import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStarterSite } from "@webfy/schema";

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

import { ApiError, api } from "../src/lib/api";
import { markDemoSession } from "../src/lib/demo";
import EditorPage from "../src/editor/EditorPage";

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
});
