import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStarterSite, type SiteDocument } from "@webfy/schema";
import type { ComponentProps } from "react";
import type PreviewFrame from "../src/editor/canvas/PreviewFrame";

vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return { ...actual, api: { getSite: vi.fn(), saveSite: vi.fn(), me: vi.fn() } };
});

type FrameProps = ComponentProps<typeof PreviewFrame>;
const frame = vi.hoisted(() => ({ props: null as unknown }));
vi.mock("../src/editor/canvas/PreviewFrame", () => ({
  default: (p: unknown) => {
    frame.props = p;
    return null;
  },
}));

import { api } from "../src/lib/api";
import EditorPage from "../src/editor/EditorPage";

const canvas = () => frame.props as FrameProps;
const hint = () => screen.queryByRole("note", { name: "How the page works" });

async function open(doc: SiteDocument = createStarterSite("Cafe")) {
  vi.mocked(api.getSite).mockResolvedValue({
    site: { id: "s1", slug: "cafe", name: "Cafe", updatedAt: 1, url: "https://cafe.webfy.site", publishedAt: null, messageCount: 0, kind: "builder", document: doc },
  } as Awaited<ReturnType<typeof api.getSite>>);
  const view = render(
    <MemoryRouter initialEntries={["/sites/s1/edit"]}>
      <Routes>
        <Route path="/sites/:id/edit" element={<EditorPage />} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByRole("heading", { name: doc.name });
  return view;
}

describe("the first-time hint", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("says how to select, write and move", async () => {
    await open();
    for (const line of ["Click to select.", "Double-click to write.", "Drag to move."]) expect(hint()).toHaveTextContent(line);
  });

  it("says what a finger does where there is one", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)", addEventListener() {}, removeEventListener() {} }));
    await open();
    for (const line of ["Tap to select.", "Tap again to write.", "Hold a card to move it."]) expect(hint()).toHaveTextContent(line);
    expect(hint()).not.toHaveTextContent("lick");
    vi.unstubAllGlobals();
  });

  it("goes away with Got it, for good", async () => {
    const view = await open();
    await userEvent.click(screen.getByRole("button", { name: "Got it" }));
    expect(hint()).toBeNull();
    view.unmount();
    await open();
    expect(hint()).toBeNull();
  });

  it("goes away once a text is being written", async () => {
    const view = await open();
    act(() => canvas().onWriting?.(null));
    expect(hint()).not.toBeNull();
    act(() => canvas().onWriting?.({ rich: false, bold: false, italic: false }));
    expect(hint()).toBeNull();
    view.unmount();
    await open();
    expect(hint()).toBeNull();
  });

  it("goes away after the first drag", async () => {
    await open();
    expect(hint()).not.toBeNull();
    act(() => canvas().onDragged?.());
    expect(hint()).toBeNull();
  });

  it("waits until the page has something to click", async () => {
    const doc = createStarterSite("Cafe");
    doc.pages[0]!.sections = [];
    await open(doc);
    expect(hint()).toBeNull();
  });

  it("still shows and closes when the browser refuses storage", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Got it" }));
    expect(hint()).toBeNull();
  });
});
