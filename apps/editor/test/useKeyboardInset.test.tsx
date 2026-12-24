import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useKeyboardInset } from "../src/editor/useKeyboardInset";

/** A window 667 px high, of which `height` px from `offsetTop` can be seen. */
function stubViewport() {
  const viewport = Object.assign(new EventTarget(), { height: 667, offsetTop: 0 });
  vi.stubGlobal("innerHeight", 667);
  vi.stubGlobal("visualViewport", viewport);
  return (to: { height?: number; offsetTop?: number }, type = "resize") =>
    act(() => {
      Object.assign(viewport, to);
      viewport.dispatchEvent(new Event(type));
    });
}

describe("useKeyboardInset", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is what the keyboard covers, also when the page was moved up under it", () => {
    const show = stubViewport();
    const { result } = renderHook(() => useKeyboardInset(true));
    expect(result.current).toBe(0);
    show({ height: 367 });
    expect(result.current).toBe(300);
    show({ offsetTop: 80 }, "scroll");
    expect(result.current).toBe(220);
    show({ height: 667, offsetTop: 0 });
    expect(result.current).toBe(0);
  });

  it("does not take the browser's own bars for a keyboard", () => {
    const show = stubViewport();
    const { result } = renderHook(() => useKeyboardInset(true));
    show({ height: 548 });
    expect(result.current).toBe(0);
    show({ height: 547 });
    expect(result.current).toBe(120);
  });

  it("is 0 while it is not asked for, and where there is no visualViewport", () => {
    const show = stubViewport();
    const { result, rerender } = renderHook(({ on }) => useKeyboardInset(on), { initialProps: { on: false } });
    show({ height: 367 });
    expect(result.current).toBe(0);
    rerender({ on: true }); // the keyboard was up already
    expect(result.current).toBe(300);
    rerender({ on: false });
    expect(result.current).toBe(0);
    vi.stubGlobal("visualViewport", undefined);
    expect(renderHook(() => useKeyboardInset(true)).result.current).toBe(0);
  });
});
