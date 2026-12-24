import { useSyncExternalStore } from "react";

/** The same number as in compact.css. */
const QUERY = "(max-width: 899px)";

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
