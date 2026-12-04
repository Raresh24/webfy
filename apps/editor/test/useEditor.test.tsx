import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createStarterSite } from "@webfy/schema";
import { addPage, removeSection, updateSectionProp } from "../src/editor/ops";
import { useEditor } from "../src/editor/useEditor";

const site = createStarterSite("Cafe");
const home = site.pages[0]!;
const hero = home.sections[1]!;

describe("useEditor", () => {
  it("starts on the home page with nothing selected", () => {
    const { result } = renderHook(() => useEditor(site));
    expect(result.current.doc).toBe(site);
    expect(result.current.selection).toEqual({ pageId: home.id, sectionId: null });
    expect(result.current.canUndo).toBe(false);
  });

  it("clears the section selection after the selected section is removed", () => {
    const { result } = renderHook(() => useEditor(site));
    act(() => result.current.select({ pageId: home.id, sectionId: hero.id }));
    expect(result.current.selection.sectionId).toBe(hero.id);
    act(() => result.current.apply((d) => removeSection(d, home.id, hero.id)));
    expect(result.current.selection).toEqual({ pageId: home.id, sectionId: null });
    expect(result.current.canUndo).toBe(true);
  });

  it("falls back to the home page after undoing an addPage while that page was selected", () => {
    const { result } = renderHook(() => useEditor(site));
    let newPageId = "";
    act(() =>
      result.current.apply((d) => {
        const r = addPage(d, "Menu");
        newPageId = r.pageId;
        return r.doc;
      }),
    );
    act(() => result.current.select({ pageId: newPageId, sectionId: null }));
    expect(result.current.selection.pageId).toBe(newPageId);
    act(() => result.current.undo());
    expect(result.current.doc).toBe(site);
    expect(result.current.selection).toEqual({ pageId: home.id, sectionId: null });
    expect(result.current.canRedo).toBe(true);
    act(() => result.current.redo());
    expect(result.current.doc.pages).toHaveLength(site.pages.length + 1);
  });

  it("repairs a selection to a section id that does not exist", () => {
    const { result } = renderHook(() => useEditor(site));
    act(() => result.current.select({ pageId: home.id, sectionId: "nope" }));
    expect(result.current.selection).toEqual({ pageId: home.id, sectionId: null });
  });

  it("coalesces edits that share a key into one undo step", () => {
    const { result } = renderHook(() => useEditor(site));
    act(() => result.current.apply((d) => updateSectionProp(d, home.id, hero.id, "title", "A"), { key: "k" }));
    act(() => result.current.apply((d) => updateSectionProp(d, home.id, hero.id, "title", "AB"), { key: "k" }));
    act(() => result.current.undo());
    expect(result.current.doc).toBe(site);
    expect(result.current.canUndo).toBe(false);
  });
});
