import { useCallback, useRef, useState } from "react";
import type { SiteDocument } from "@webfy/schema";
import { canRedo, canUndo, commit, createHistory, redo as redoHistory, undo as undoHistory, type History } from "./history";

export type Selection = { pageId: string; sectionId: string | null };

type State = { history: History<SiteDocument>; selection: Selection };

function homePageId(doc: SiteDocument): string {
  return (doc.pages.find((p) => p.slug === "") ?? doc.pages[0])?.id ?? "";
}

/** Keep the selection pointing at things that exist: a missing page → home page, a missing section → null. */
export function repairSelection(doc: SiteDocument, sel: Selection): Selection {
  const page = doc.pages.find((p) => p.id === sel.pageId);
  if (!page) return { pageId: homePageId(doc), sectionId: null };
  if (sel.sectionId === null || page.sections.some((s) => s.id === sel.sectionId)) {
    return sel;
  }
  return { pageId: page.id, sectionId: null };
}

function withSelection(state: State, history: History<SiteDocument>, selection = state.selection): State {
  if (history === state.history && selection === state.selection) return state;
  const repaired = repairSelection(history.present, selection);
  const same = repaired.pageId === state.selection.pageId && repaired.sectionId === state.selection.sectionId;
  return { history, selection: same ? state.selection : repaired };
}

export function useEditor(initial: SiteDocument) {
  const [state, setState] = useState<State>(() => ({
    history: createHistory(initial),
    selection: { pageId: homePageId(initial), sectionId: null },
  }));
  // The latest state, updated synchronously so `fn` runs exactly once (never inside a state updater,
  // which StrictMode calls twice) and calls made in the same tick build on each other.
  const ref = useRef(state);

  const update = useCallback((fn: (s: State) => State) => {
    const next = fn(ref.current);
    if (next === ref.current) return;
    ref.current = next;
    setState(next);
  }, []);

  const select = useCallback((sel: Selection) => update((s) => withSelection(s, s.history, sel)), [update]);

  const apply = useCallback(
    (fn: (d: SiteDocument) => SiteDocument, opts?: { key?: string; hold?: boolean }) =>
      update((s) => withSelection(s, commit(s.history, fn(s.history.present), { ...opts, now: Date.now() }))),
    [update],
  );

  const undo = useCallback(() => update((s) => withSelection(s, undoHistory(s.history))), [update]);
  const redo = useCallback(() => update((s) => withSelection(s, redoHistory(s.history))), [update]);

  return {
    doc: state.history.present,
    selection: state.selection,
    select,
    apply,
    undo,
    redo,
    canUndo: canUndo(state.history),
    canRedo: canRedo(state.history),
  };
}

export type Editor = ReturnType<typeof useEditor>;
