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
});
