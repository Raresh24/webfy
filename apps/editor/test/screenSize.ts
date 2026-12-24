import { act } from "@testing-library/react";
import { vi } from "vitest";

/** jsdom has no matchMedia: answers `max-width` queries for a window of this width, which `resize` changes. */
export function stubWidth(width: number) {
  const listeners = new Set<() => void>();
  let now = width;
  vi.stubGlobal("innerWidth", width);
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      const max = /^\(max-width: (\d+)px\)$/.exec(query)?.[1];
      return max !== undefined && now <= Number(max);
    },
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  }));
  return {
    listeners,
    resize: (to: number) =>
      act(() => {
        now = to;
        vi.stubGlobal("innerWidth", to);
        listeners.forEach((fn) => fn());
      }),
  };
}
