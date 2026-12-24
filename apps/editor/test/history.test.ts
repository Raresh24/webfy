import { describe, expect, it } from "vitest";
import { canRedo, canUndo, commit, createHistory, redo, undo } from "../src/editor/history";

describe("history", () => {
  it("coalesces commits with the same key within 1000ms", () => {
    let h = createHistory(0);
    h = commit(h, 1, { key: "a", now: 0 });
    h = commit(h, 2, { key: "a", now: 500 });
    h = commit(h, 3, { key: "a", now: 900 });
    expect(h.past).toEqual([0]);
    h = undo(h);
    expect(h.present).toBe(0);
    expect(canUndo(h)).toBe(false);
  });

  it("starts a new step after the window or a different key", () => {
    let h = createHistory(0);
    h = commit(h, 1, { key: "a", now: 0 });
    h = commit(h, 2, { key: "a", now: 2000 });
    expect(h.past).toEqual([0, 1]);
    h = commit(h, 3, { key: "b", now: 2100 });
    expect(h.past).toEqual([0, 1, 2]);
  });

  it("a held key has no time limit, and ends with another key or an undo", () => {
    let h = createHistory(0);
    h = commit(h, 1, { key: "a", hold: true, now: 0 });
    h = commit(h, 2, { key: "a", hold: true, now: 60_000 });
    expect(h.past).toEqual([0]);
    h = commit(h, 3, { key: "b", hold: true, now: 60_001 });
    expect(h.past).toEqual([0, 2]);
    h = commit(undo(h), 4, { key: "b", hold: true, now: 60_002 });
    expect(h.past).toEqual([0, 2]);
  });

  it("keys without a key never coalesce", () => {
    let h = createHistory(0);
    h = commit(h, 1, { now: 0 });
    h = commit(h, 2, { now: 1 });
    expect(h.past).toEqual([0, 1]);
  });

  it("caps past at 100", () => {
    let h = createHistory(0);
    for (let i = 1; i <= 150; i++) h = commit(h, i, { now: i });
    expect(h.past.length).toBe(100);
    expect(h.past[0]).toBe(50);
  });

  it("is a no-op for the same value", () => {
    const h = createHistory({ a: 1 });
    expect(commit(h, h.present)).toBe(h);
  });

  it("clears future on commit and supports redo", () => {
    let h = createHistory(0);
    h = commit(h, 1, { now: 0 });
    h = commit(h, 2, { now: 5000 });
    h = undo(h);
    expect(canRedo(h)).toBe(true);
    expect(redo(h).present).toBe(2);
    h = commit(h, 9, { now: 9000 });
    expect(h.future).toEqual([]);
    expect(canRedo(h)).toBe(false);
  });

  it("undo resets coalescing", () => {
    let h = createHistory(0);
    h = commit(h, 1, { key: "a", now: 0 });
    h = undo(h);
    h = commit(h, 2, { key: "a", now: 100 });
    h = commit(h, 3, { key: "a", now: 200 });
    expect(h.past).toEqual([0]);
    h = commit(undo(h), 4, { key: "a", now: 300 });
    expect(h.past).toEqual([0]);
  });

  it("undo after a delete returns the exact previous object", () => {
    const before = { sections: [1, 2, 3] };
    let h = createHistory(before);
    h = commit(h, { sections: [1, 3] });
    expect(undo(h).present).toBe(before);
  });
});
