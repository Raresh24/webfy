import { useSyncExternalStore } from "react";

/**
 * The same as in compact.css and app.css. The second part: a big phone on its side is wide, but too low for the desktop
 * layout. A tablet is wider than that; its window can be as low while the keyboard is open, and must not change its layout.
 */
const QUERY = "(max-width: 899px), (max-height: 480px) and (max-width: 1000px) and (pointer: coarse)";

const query = () => (typeof window.matchMedia === "function" ? window.matchMedia(QUERY) : null);

function subscribe(onChange: () => void) {
  const list = query();
  list?.addEventListener("change", onChange);
  return () => list?.removeEventListener("change", onChange);
}

/** Whether the editor has its layout for small screens: the panels are sheets over a bottom bar. */
export function useCompact(): boolean {
  return useSyncExternalStore(subscribe, () => query()?.matches ?? false);
}
