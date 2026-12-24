import { act } from "@testing-library/react";
import { vi } from "vitest";

type Rest = { height?: number; coarse?: boolean };

/**
 * jsdom has no matchMedia: answers queries of `max-width`, `max-height` and `pointer: coarse` for a window
 * of this size, which `resize` changes.
 */
export function stubWidth(width: number, rest: Rest = {}) {
  const listeners = new Set<() => void>();
  let now = { width, height: 800, coarse: false, ...rest };
  const holds = (feature: string) => {
    const [, side, max] = /^\(max-(width|height): (\d+)px\)$/.exec(feature) ?? [];
    if (side) return now[side as "width" | "height"] <= Number(max);
    return feature === "(pointer: coarse)" && now.coarse;
  };
  vi.stubGlobal("innerWidth", width);
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return query.split(", ").some((part) => part.split(" and ").every(holds));
    },
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  }));
  return {
    listeners,
    resize: (to: number, rest: Rest = {}) =>
      act(() => {
        now = { ...now, width: to, ...rest };
        vi.stubGlobal("innerWidth", to);
        listeners.forEach((fn) => fn());
      }),
  };
}
