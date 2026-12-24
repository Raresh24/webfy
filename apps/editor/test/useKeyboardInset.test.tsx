import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useKeyboardInset } from "../src/editor/useKeyboardInset";

/** A window 667 px high, of which `height` px from `offsetTop` can be seen. */
function stubViewport() {
  const viewport = Object.assign(new EventTarget(), { height: 667, offsetTop: 0, scale: 1 });
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(667);
  vi.stubGlobal("visualViewport", viewport);
  return (to: { height?: number; offsetTop?: number; scale?: number }, type = "resize") =>
    act(() => {
      Object.assign(viewport, to);
      viewport.dispatchEvent(new Event(type));
    });
}

describe("useKeyboardInset", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const none = { open: false, covered: 0 };
  const covers = (covered: number) => ({ open: true, covered });

  it("is what the keyboard covers, also when the page was moved up under it", () => {
    const show = stubViewport();
    const { result } = renderHook(() => useKeyboardInset(true));
    expect(result.current).toEqual(none);
    show({ height: 367 });
    expect(result.current).toEqual(covers(300));
    show({ offsetTop: 80 }, "scroll");
    expect(result.current).toEqual(covers(220));
    show({ height: 667, offsetTop: 0 });
    expect(result.current).toEqual(none);
  });

  it("stays open when the page was moved up so far that little or nothing is covered", () => {
    const show = stubViewport();
    const { result } = renderHook(() => useKeyboardInset(true));
    show({ height: 367, offsetTop: 190 });
    expect(result.current).toEqual(covers(110));
    show({ offsetTop: 300 }, "scroll");
    expect(result.current).toEqual(covers(0));
  });

  it("does not take a page that is zoomed in for a keyboard", () => {
    const show = stubViewport();
    const { result } = renderHook(() => useKeyboardInset(true));
    show({ scale: 2, height: 333.5 });
    expect(result.current).toEqual(none);
    show({ height: 183.5, offsetTop: 100 });
    expect(result.current).toEqual(covers(384)); // 667 - 100 - 183.5
  });

  it("does not take the browser's own bars for a keyboard", () => {
    const show = stubViewport();
    const { result } = renderHook(() => useKeyboardInset(true));
    show({ height: 548 });
    expect(result.current).toEqual(none);
    show({ height: 547 });
    expect(result.current).toEqual(covers(120));
  });

  it("is 0 while it is not asked for, and where there is no visualViewport", () => {
    const show = stubViewport();
    const { result, rerender } = renderHook(({ on }) => useKeyboardInset(on), { initialProps: { on: false } });
    show({ height: 367 });
    expect(result.current).toEqual(none);
    rerender({ on: true }); // the keyboard was up already
    expect(result.current).toEqual(covers(300));
    rerender({ on: false });
    expect(result.current).toEqual(none);
    vi.stubGlobal("visualViewport", undefined);
    expect(renderHook(() => useKeyboardInset(true)).result.current).toEqual(none);
  });
});
