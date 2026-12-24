/** A box in the preview frame's CSS px. */
export type Rect = { left: number; top: number; width: number; height: number };

const centreX = (r: Rect) => r.left + r.width / 2;
const centreY = (r: Rect) => r.top + r.height / 2;

/** The part of `d` that keeps [pos, pos + size] inside the bounds; what is already outside may only come back. */
function clampAxis(pos: number, size: number, from: number, length: number, d: number): number {
  const min = Math.min(0, from - pos);
  const max = Math.max(0, from + length - (pos + size));
  return Math.min(max, Math.max(min, d)) + 0; // + 0: never -0
}

export function clampDelta(el: Rect, bounds: Rect, dx: number, dy: number): { dx: number; dy: number } {
  return {
    dx: clampAxis(el.left, el.width, bounds.left, bounds.width, dx),
    dy: clampAxis(el.top, el.height, bounds.top, bounds.height, dy),
  };
}

/** `d` moved onto the nearest line within `tolerance`, and every line the element then sits on. */
function snapAxis(d: number, lines: { d: number; at: number }[], tolerance: number): { d: number; guides: number[] } {
  let best: number | null = null;
  for (const line of lines) {
    const distance = Math.abs(line.d - d);
    if (distance <= tolerance && (best === null || distance < Math.abs(best - d))) best = line.d;
  }
  if (best === null) return { d, guides: [] };
  const to = best;
  return { d: to, guides: [...new Set(lines.filter((l) => Math.abs(l.d - to) < 0.5).map((l) => l.at))] };
}

/** Snap a move to the element's original place, the section's centre and the edges and centres of `others`. */
export function snapDelta(
  el: Rect,
  home: Rect,
  section: Rect,
  others: Rect[],
  dx: number,
  dy: number,
  tolerance: number,
): { dx: number; dy: number; guides: { x: number[]; y: number[] } } {
  const x = [
    { d: home.left - el.left, at: home.left },
    { d: centreX(section) - centreX(el), at: centreX(section) },
    ...others.flatMap((o) => [
      { d: o.left - el.left, at: o.left },
      { d: centreX(o) - centreX(el), at: centreX(o) },
      { d: o.left + o.width - (el.left + el.width), at: o.left + o.width },
    ]),
  ];
  const y = [
    { d: home.top - el.top, at: home.top },
    { d: centreY(section) - centreY(el), at: centreY(section) },
  ];
  const sx = snapAxis(dx, x, tolerance);
  const sy = snapAxis(dy, y, tolerance);
  return { dx: sx.d, dy: sy.d, guides: { x: sx.guides, y: sy.guides } };
}

/** Frame px as the renderer stores offsets: px on a page 1280 wide or wider, in proportion below that. */
export function toDesignPx(framePx: number, frameWidth: number): number {
  return Math.round(frameWidth >= 1280 ? framePx : (framePx * 1280) / frameWidth) + 0;
}

/** The rect under the point, or else the nearest one; -1 when there is none. */
export function nearestIndex(point: { x: number; y: number }, rects: Rect[]): number {
  let best = -1;
  let bestDistance = Infinity;
  rects.forEach((r, i) => {
    const dx = Math.max(r.left - point.x, 0, point.x - (r.left + r.width));
    const dy = Math.max(r.top - point.y, 0, point.y - (r.top + r.height));
    const distance = Math.hypot(dx, dy);
    if (distance < bestDistance) {
      best = i;
      bestDistance = distance;
    }
  });
  return best;
}

/** The gap (0..n) a dragged section falls into: before the first section whose middle is below `y`. */
export function dropIndex(y: number, rects: Rect[]): number {
  return rects.filter((r) => centreY(r) < y).length;
}

/**
 * Where an item dragged from `from` comes in when dropped on `to`: a line with no thickness, after the target when
 * moving forward and before it when moving back. Horizontal where the items around it are stacked.
 */
export function dropLine(rects: Rect[], from: number, to: number): Rect | null {
  const target = rects[to];
  if (!target || from === to) return null;
  const after = to > from;
  const beside = rects[after ? to + 1 : to - 1];
  const stacked = (r: Rect | undefined) =>
    r !== undefined && Math.abs(r.left - target.left) < 4 && (r.top >= target.top + target.height || target.top >= r.top + r.height);
  if (stacked(rects[to - 1]) || stacked(rects[to + 1])) {
    const edge = after ? target.top + target.height : target.top;
    const next = beside && stacked(beside) ? (after ? beside.top : beside.top + beside.height) : edge;
    return { left: target.left, top: (edge + next) / 2, width: target.width, height: 0 };
  }
  const edge = after ? target.left + target.width : target.left;
  const sameRow = beside && beside.top < target.top + target.height && target.top < beside.top + beside.height;
  const next = sameRow ? (after ? beside.left : beside.left + beside.width) : edge;
  return { left: (edge + next) / 2, top: target.top, width: 0, height: target.height };
}

/** Distance of the element's controls from it, and from the edges of the view, in px. */
const GAP = 8;

const overlaps = (a: Rect, b: Rect) =>
  a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;

/**
 * Where controls of the given size go next to an element: above it, else below, else beside it. They never cover
 * the element and stay inside the view; null when that is not possible. `avoid`: what they move along to keep
 * clear of, where there is room.
 */
export function placeBeside(
  el: Rect,
  size: { width: number; height: number },
  view: Rect,
  avoid: Rect[],
): { left: number; top: number; side: "above" | "below" | "left" | "right" } | null {
  const { width, height } = size;
  const right = view.left + view.width - width;
  const bottom = view.top + view.height - height;
  if (right < view.left || bottom < view.top) return null;
  const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
  const x = clamp(el.left, view.left, right);
  const y = clamp(el.top, view.top, bottom);
  const spots = [
    { side: "above" as const, left: x, top: el.top - height - GAP },
    { side: "below" as const, left: x, top: el.top + el.height + GAP },
    { side: "right" as const, left: el.left + el.width + GAP, top: y },
    { side: "left" as const, left: el.left - width - GAP, top: y },
  ].filter((s) => s.left >= view.left && s.left <= right && s.top >= view.top && s.top <= bottom);
  const clear = (s: { left: number; top: number }) => !avoid.some((a) => overlaps({ ...s, width, height }, a));
  for (const spot of spots) {
    if (clear(spot)) return spot;
    if (spot.side === "left" || spot.side === "right") continue;
    for (const a of avoid) {
      const moved = { ...spot, left: a.left + a.width + GAP };
      if (moved.left <= right && clear(moved)) return moved;
    }
  }
  return spots[0] ?? null;
}

/** Height of the section bar and its distance from the section's edge, in screen px. */
export const BAR_HEIGHT = 32;
const BAR_GAP = 8;

/**
 * Top of the bar of a section that shows between `top` and `bottom` in a view of the given height (screen px), or
 * null when the section is out of view. A tall section holds the bar in its padding, and keeps it in view while it
 * scrolls; a short one (navigation, footer) would be covered, so the bar goes next to it.
 */
export function barTop(top: number, bottom: number, viewHeight: number): number | null {
  if (bottom <= 0 || top >= viewHeight) return null;
  if (bottom - top >= BAR_HEIGHT * 4) {
    return Math.min(Math.max(top, 0) + BAR_GAP, bottom - BAR_HEIGHT - BAR_GAP);
  }
  const above = top - BAR_HEIGHT - BAR_GAP / 2;
  return above >= 0 ? above : bottom + BAR_GAP / 2;
}
