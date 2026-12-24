import { useCallback, useState } from "react";
import type { Section } from "@webfy/schema";

/**
 * The path of the same element after its section changed: a card is followed to its new place in the list (moving
 * keeps the item object), and a removed card has no path any more.
 */
export function followElement(before: Section, after: Section, path: string): string | null {
  const [, list = "", index = "", rest = ""] = /^([^.]+)\.(\d+)(\..+)?$/.exec(path) ?? [];
  if (list === "") return path;
  const old = before.props[list];
  const now = after.props[list];
  if (!Array.isArray(old) || !Array.isArray(now)) return null;
  if (old === now) return path;
  const moved = now.indexOf(old[Number(index)]);
  if (moved >= 0) return `${list}.${moved}${rest}`;
  // Not found: the item itself was edited, in place, or it is gone.
  return now.length >= old.length ? path : null;
}

/**
 * The selected element of the selected section. It goes with the section: another section selected means none.
 * `pick` changes with every selection someone makes, not when the element only gets another path.
 */
export function useSelectedElement(section: Section | undefined): [path: string | null, select: (path: string | null) => void, pick: number] {
  // `section`: the one `path` was right for; null until the first render after the selection.
  const [selected, setSelected] = useState<{ path: string; section: Section | null } | null>(null);
  const [pick, setPick] = useState(0);
  const select = useCallback((path: string | null) => {
    setSelected(path === null ? null : { path, section: null });
    setPick((n) => n + 1);
  }, []);

  let current = selected;
  if (selected && selected.section !== section) {
    const before = selected.section ?? section;
    const path = section && before?.id === section.id ? followElement(before, section, selected.path) : null;
    current = path === null || !section ? null : { path, section };
    setSelected(current); // during render, so nothing ever sees the old path with the new section
  }
  return [current?.path ?? null, select, pick];
}
