import { describe, expect, it } from "vitest";
import { BAR_HEIGHT, barTop, clampDelta, dropIndex, dropLine, nearestIndex, placeBeside, snapDelta, toDesignPx, type Rect } from "../src/editor/canvas/geometry";

const rect = (left: number, top: number, width: number, height: number): Rect => ({ left, top, width, height });
const section = rect(0, 100, 1280, 600);

describe("clampDelta", () => {
  const el = rect(100, 200, 300, 50);

  it("lets an element move freely inside its section", () => {
    expect(clampDelta(el, section, 40, -30)).toEqual({ dx: 40, dy: -30 });
  });

  it("stops at all four sides", () => {
    expect(clampDelta(el, section, -500, 0)).toEqual({ dx: -100, dy: 0 });
    expect(clampDelta(el, section, 5000, 0)).toEqual({ dx: 880, dy: 0 });
    expect(clampDelta(el, section, 0, -500)).toEqual({ dx: 0, dy: -100 });
    expect(clampDelta(el, section, 0, 5000)).toEqual({ dx: 0, dy: 450 });
  });

  it("does not move an element larger than its section", () => {
    expect(clampDelta(rect(-10, 90, 1300, 620), section, 25, -25)).toEqual({ dx: 0, dy: 0 });
  });

  it("lets an element that is outside move back in, never further out", () => {
    const outside = rect(1200, 650, 200, 100);
    expect(clampDelta(outside, section, -300, -200)).toEqual({ dx: -300, dy: -200 });
    expect(clampDelta(outside, section, 50, 50)).toEqual({ dx: 0, dy: 0 });
    expect(clampDelta(rect(-50, 200, 100, 50), section, -20, 0)).toEqual({ dx: 0, dy: 0 });
    expect(clampDelta(rect(-50, 200, 100, 50), section, 20, 0)).toEqual({ dx: 20, dy: 0 });
  });
});

describe("snapDelta", () => {
  const home = rect(100, 200, 300, 50);

  it("snaps back to the original place", () => {
    const moved = rect(180, 260, 300, 50);
    expect(snapDelta(moved, home, section, [], -76, -57, 6)).toEqual({ dx: -80, dy: -60, guides: { x: [100], y: [200] } });
  });

  it("snaps to the centre of the section on both axes", () => {
    // Centre of the element: 250, 225. Centre of the section: 640, 400.
    expect(snapDelta(home, home, section, [], 387, 172, 6)).toEqual({ dx: 390, dy: 175, guides: { x: [640], y: [400] } });
  });

  it("snaps to the left, centre and right of the other elements", () => {
    const other = rect(700, 500, 200, 40);
    expect(snapDelta(home, home, section, [other], 603, 90, 6)).toEqual({ dx: 600, dy: 90, guides: { x: [700], y: [] } });
    expect(snapDelta(home, home, section, [other], 548, 90, 6)).toEqual({ dx: 550, dy: 90, guides: { x: [800], y: [] } });
    expect(snapDelta(home, home, section, [other], 497, 90, 6)).toEqual({ dx: 500, dy: 90, guides: { x: [900], y: [] } });
  });

  it("takes the nearest line and leaves the element alone beyond the tolerance", () => {
    const others = [rect(150, 500, 10, 10), rect(154, 500, 10, 10)];
    expect(snapDelta(home, home, section, others, 53, 90, 6).dx).toBe(54);
    expect(snapDelta(home, home, section, [], 30, 90, 6)).toEqual({ dx: 30, dy: 90, guides: { x: [], y: [] } });
  });
});

describe("toDesignPx", () => {
  it("turns frame px into px at 1280 wide", () => {
    expect(toDesignPx(100, 1280)).toBe(100);
    expect(toDesignPx(100, 1600)).toBe(100);
    expect(toDesignPx(100, 1000)).toBe(128);
    expect(toDesignPx(10.4, 1280)).toBe(10);
    expect(Object.is(toDesignPx(-0.2, 1280), 0)).toBe(true);
  });
});

describe("nearestIndex and dropIndex", () => {
  const cards = [rect(0, 0, 100, 100), rect(120, 0, 100, 100), rect(0, 120, 100, 100)];

  it("finds the item under or nearest to the pointer", () => {
    expect(nearestIndex({ x: 150, y: 50 }, cards)).toBe(1);
    expect(nearestIndex({ x: 10, y: 500 }, cards)).toBe(2);
    expect(nearestIndex({ x: 112, y: 50 }, cards)).toBe(1);
    expect(nearestIndex({ x: 0, y: 0 }, [])).toBe(-1);
  });

  it("finds the gap before, between and after, by midpoints", () => {
    const rows = [rect(0, 0, 10, 100), rect(0, 100, 10, 200)];
    expect(dropIndex(-20, rows)).toBe(0);
    expect(dropIndex(49, rows)).toBe(0);
    expect(dropIndex(51, rows)).toBe(1);
    expect(dropIndex(199, rows)).toBe(1);
    expect(dropIndex(201, rows)).toBe(2);
    expect(dropIndex(900, rows)).toBe(2);
  });
});

describe("dropLine", () => {
  it("is a vertical line beside the target in a grid, on the side the item comes in", () => {
    const row = [rect(0, 0, 100, 80), rect(120, 0, 100, 80), rect(240, 0, 100, 80)];
    expect(dropLine(row, 0, 2)).toEqual(rect(340, 0, 0, 80));
    expect(dropLine(row, 0, 1)).toEqual(rect(230, 0, 0, 80)); // the middle of the gap
    expect(dropLine(row, 2, 0)).toEqual(rect(0, 0, 0, 80));
    expect(dropLine(row, 2, 1)).toEqual(rect(110, 0, 0, 80));
  });

  it("is a horizontal line where items are stacked (one column, masonry)", () => {
    const column = [rect(0, 0, 100, 80), rect(0, 100, 100, 50), rect(200, 0, 100, 60)];
    expect(dropLine(column, 2, 1)).toEqual(rect(0, 90, 100, 0));
    expect(dropLine(column, 0, 1)).toEqual(rect(0, 150, 100, 0));
  });

  it("is nothing for the item's own place", () => {
    expect(dropLine([rect(0, 0, 1, 1)], 0, 0)).toBeNull();
  });
});

describe("barTop", () => {
  it("sits inside a tall section and stays in view while it scrolls", () => {
    expect(barTop(100, 500, 600)).toBe(108);
    expect(barTop(-200, 300, 600)).toBe(8);
    expect(barTop(-480, 20, 600)).toBe(20 - BAR_HEIGHT - 8);
  });

  it("sits next to a short section: above it, or below at the top of the page", () => {
    expect(barTop(0, 60, 600)).toBe(64);
    expect(barTop(540, 600, 600)).toBe(540 - BAR_HEIGHT - 4);
  });

  it("is hidden with its section", () => {
    expect(barTop(-300, 0, 600)).toBeNull();
    expect(barTop(600, 900, 600)).toBeNull();
  });
});

describe("placeBeside", () => {
  const view = rect(-20, -20, 1040, 740);
  const size = { width: 200, height: 36 };
  const free = (at: { left: number; top: number } | null, others: Rect[]) =>
    at !== null &&
    at.left >= view.left && at.left + size.width <= view.left + view.width &&
    at.top >= view.top && at.top + size.height <= view.top + view.height &&
    others.every((o) => at.left >= o.left + o.width || at.left + size.width <= o.left || at.top >= o.top + o.height || at.top + size.height <= o.top);

  it("goes above, and below when there is no room above", () => {
    expect(placeBeside(rect(100, 200, 300, 50), size, view, [])).toEqual({ left: 100, top: 156, side: "above" });
    expect(placeBeside(rect(100, 5, 300, 50), size, view, [])).toEqual({ left: 100, top: 63, side: "below" });
  });

  it("stays in view at the right edge", () => {
    expect(placeBeside(rect(950, 200, 60, 50), size, view, [])).toMatchObject({ left: 820, side: "above" });
  });

  it("goes beside what fills the height, and nowhere when there is no room at all", () => {
    expect(placeBeside(rect(300, -100, 300, 2000), size, view, [])).toMatchObject({ left: 608, side: "right" });
    expect(placeBeside(rect(500, -100, 500, 2000), size, view, [])).toMatchObject({ left: 292, side: "left" });
    expect(placeBeside(rect(0, -100, 1000, 2000), size, view, [])).toBeNull();
  });

  it("moves along to keep clear of the section bar", () => {
    const bar = rect(8, 160, 220, 32);
    const el = rect(40, 200, 600, 50);
    const at = placeBeside(el, size, view, [bar]);
    expect(at).toMatchObject({ side: "above", left: 236 });
    expect(free(at, [bar, el])).toBe(true);
  });

  it("never covers the element or leaves the view, wherever it is", () => {
    for (const left of [-50, 0, 400, 900]) for (const top of [-300, -10, 30, 400, 690]) for (const w of [20, 300, 900]) for (const h of [10, 60, 500]) {
      const el = rect(left, top, w, h);
      const at = placeBeside(el, size, view, [rect(8, 8, 220, 32)]);
      if (at) expect(free(at, [el]), JSON.stringify(el)).toBe(true);
    }
  });
});
