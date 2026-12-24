import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useCompact } from "../src/editor/useCompact";
import { stubWidth } from "./screenSize";

afterEach(() => vi.unstubAllGlobals());

describe("useCompact", () => {
  it("is false where matchMedia is missing", () => {
    expect(renderHook(() => useCompact()).result.current).toBe(false);
  });

  it("is true up to 899 px and follows the window", () => {
    const screen = stubWidth(899);
    const { result, unmount } = renderHook(() => useCompact());
    expect(result.current).toBe(true);
    screen.resize(900);
    expect(result.current).toBe(false);
    screen.resize(375);
    expect(result.current).toBe(true);
    unmount();
    expect(screen.listeners.size).toBe(0);
  });

  it.each([
    ["a big phone on its side", 932, 430, true, true],
    ["a low window with a mouse", 932, 430, false, false],
    ["a tablet on its side", 1180, 820, true, false],
    ["a tablet on its side whose window the keyboard made low", 1180, 420, true, false],
    ["the widest phone on its side", 1000, 480, true, true],
    ["a small tablet on its side with a keyboard", 1001, 480, true, false],
  ])("%s", (_, width, height, coarse, compact) => {
    stubWidth(width, { height, coarse });
    expect(renderHook(() => useCompact()).result.current).toBe(compact);
  });
});
