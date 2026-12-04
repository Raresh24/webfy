import { afterEach, describe, expect, it, vi } from "vitest";
import { clearDemoSession, markDemoSession, wasDemoSession } from "../src/lib/demo";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("demo session marker", () => {
  it("marks, reads and clears", () => {
    expect(wasDemoSession()).toBe(false);
    markDemoSession();
    expect(localStorage.getItem("webfy:demo")).not.toBeNull();
    expect(wasDemoSession()).toBe(true);
    clearDemoSession();
    expect(wasDemoSession()).toBe(false);
  });

  it("never throws when storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("denied"); });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("denied"); });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => { throw new Error("denied"); });
    expect(() => markDemoSession()).not.toThrow();
    expect(() => clearDemoSession()).not.toThrow();
    expect(wasDemoSession()).toBe(false);
  });
});
