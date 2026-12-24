import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { flushSync } from "react-dom";
import { elementStyleAt } from "@webfy/renderer";
import type { Section, SiteDocument } from "@webfy/schema";
import { clampDelta, dropIndex, dropLine, nearestIndex, snapDelta, toDesignPx, type Rect } from "./geometry";
import { ELEMENT_SELECTOR, elementAt, elementPath, findSection, hasRect, restingRect, sectionOf, visibleRect } from "./frameDom";

/** Screen px the pointer travels before a press becomes a drag, so a click never moves anything. */
const DRAG_THRESHOLD = 4;
/** A finger that keeps still this long picks up what is under it; until then its moves scroll the page. */
const HOLD_MS = 400;
/** Screen px a finger may travel and still be still. */
const HOLD_TRAVEL = 8;
const SNAP_TOLERANCE = 6;
/** Screen px from the top and bottom edge of the frame where a drag scrolls it. */
const SCROLL_EDGE = 48;
const SCROLL_SPEED = 14;
/** The furthest offset the renderer accepts. */
const MAX_OFFSET = 1200;

/** What the overlay draws for a drag, in frame px. */
export type DragMarks = {
  dragging: "move" | "item" | "section" | null;
  guides: { x: number[]; y: number[]; section: Rect } | null;
  /** Where an item or section comes in: a rect with no width or no height. */
  line: Rect | null;
};

export type DragEnv = {
  iframe: () => HTMLIFrameElement | null;
  /** The loaded preview document. */
  frameDoc: () => Document | null;
  scale: () => number;
  /** Width the frame lays its page out at. */
  frameWidth: () => number;
  /** Free moves are made for the desktop layout only. */
  canMove: () => boolean;
  doc: () => SiteDocument;
  pageId: () => string;
  marks: DragMarks;
  redraw: () => void;
  onDragging: (dragging: boolean) => void;
  onSelect: (sectionId: string, path: string | null) => void;
  onMoveElement: (sectionId: string, path: string, x: number, y: number) => void;
  onMoveItem: (sectionId: string, listKey: string, from: number, to: number) => void;
  onMoveSection: (from: number, to: number) => void;
  onNotice: (message: string) => void;
  /** The pointer is up or the drag is off: page changes that waited can be shown, after a tap once its click is over. */
  onRelease: (tap: boolean) => void;
};

type Point = { x: number; y: number };
type Drag = {
  /** Follow the pointer; `delta` is its way since the press, scrolling included. */
  update: (delta: Point) => void;
  /** Px (positive) the frame may still scroll up and down for this drag. */
  room: () => { up: number; down: number };
  /** Scroll something else than the page (a carousel). */
  scrollInner?: (pointer: Point) => void;
  /** Take the live styles off the page. */
  restore: () => void;
  /** Hand the result to the document. */
  commit: () => void;
};

type Press = {
  pointerId: number;
  touch: boolean;
  start: Point;
  startScroll: number;
  begin: () => Drag | null;
  /** There is nothing to drag here. */
  dead: boolean;
  /** The pointer travelled far enough: what it holds follows it. */
  moved: boolean;
  /** A finger: waits until it was held still, and then `onStill` if there was nothing to pick up. */
  hold?: { timer: ReturnType<typeof setTimeout>; onStill: () => void };
};

const setLive = (el: HTMLElement, x: number, y: number) =>
  // `important`: an element that was moved before has an important `translate` in the page's styles.
  el.style.setProperty("translate", `${x}px ${y}px`, "important");

const isClear = (el: Element) => {
  const s = el.ownerDocument.defaultView?.getComputedStyle(el);
  return !s || (s.backgroundImage === "none" && (s.backgroundColor === "transparent" || /,\s*0\)$/.test(s.backgroundColor)));
};

/** The background colour an element without one is seen on. */
function surfaceBehind(el: Element): string {
  let at: Element | null = el.parentElement;
  while (at && isClear(at)) at = at.parentElement;
  return (at && at.ownerDocument.defaultView?.getComputedStyle(at).backgroundColor) || "transparent";
}

export function createCanvasDrag(env: DragEnv) {
  let press: Press | null = null;
  let drag: Drag | null = null;
  let held = false; // the last touch was held: a click it still makes does not count, however late
  let pointer: Point = { x: 0, y: 0 };
  let frame = 0;
  let suppressClick = false;

  const scroller = () => env.frameDoc()?.scrollingElement ?? null;
  const viewHeight = () => env.frameDoc()?.defaultView?.innerHeight ?? 0;

  function moveElement(section: HTMLElement, el: HTMLElement, path: string): Drag | null {
    const sectionId = section.dataset.wfSection ?? "";
    const style = elementStyleAt(sectionOf(env.doc(), env.pageId(), sectionId) ?? ({ props: {} } as Section), path);
    const width = env.frameWidth();
    const perDesignPx = Math.min(1, width / 1280);
    const old = { x: (style.x ?? 0) * perDesignPx, y: (style.y ?? 0) * perDesignPx };
    const rect = restingRect(el);
    const home = { ...rect, left: rect.left - old.x, top: rect.top - old.y };
    const bounds = toBounds(section);
    // Texts, buttons and pictures of the section, and its items as wholes.
    const others = Array.from(section.querySelectorAll<HTMLElement>(ELEMENT_SELECTOR))
      .filter((o) => !o.contains(el) && !el.contains(o) && !o.parentElement?.closest("[data-wf-item]") && hasRect(o))
      .map(visibleRect);
    const limit = (d: number, from: number) => {
      const max = MAX_OFFSET * perDesignPx;
      return Math.min(Math.max(0, max - from), Math.max(Math.min(0, -max - from), d));
    };
    const fit = (dx: number, dy: number) => {
      const d = clampDelta(rect, bounds, dx, dy);
      return { dx: limit(d.dx, old.x), dy: limit(d.dy, old.y) };
    };
    let at = { x: old.x, y: old.y };
    return {
      update(delta) {
        const free = fit(delta.x, delta.y);
        const snapped = snapDelta(rect, home, bounds, others, free.dx, free.dy, SNAP_TOLERANCE / env.scale());
        // Pushed against the edge: it stays there, whatever line is near.
        const { dx, dy } = fit(free.dx === delta.x ? snapped.dx : free.dx, free.dy === delta.y ? snapped.dy : free.dy);
        at = { x: old.x + dx, y: old.y + dy };
        setLive(el, at.x, at.y);
        const scrolled = scrolledBy();
        env.marks.guides = {
          x: dx === snapped.dx ? snapped.guides.x : [],
          y: dy === snapped.dy ? snapped.guides.y.map((y) => y - scrolled) : [],
          section: { ...bounds, top: bounds.top - scrolled },
        };
      },
      room: () => sectionRoom(section),
      restore: () => el.style.removeProperty("translate"),
      commit() {
        const x = toDesignPx(at.x, width);
        const y = toDesignPx(at.y, width);
        if (x !== (style.x ?? 0) || y !== (style.y ?? 0)) env.onMoveElement(sectionId, path, x, y);
      },
    };
  }

  function moveItem(section: HTMLElement, el: HTMLElement): Drag | null {
    const sectionId = section.dataset.wfSection ?? "";
    const path = el.dataset.wfItem ?? "";
    const listKey = path.slice(0, path.lastIndexOf("."));
    const indexOf = (item: HTMLElement) => Number((item.dataset.wfItem ?? "").slice(listKey.length + 1));
    const items = Array.from(section.querySelectorAll<HTMLElement>("[data-wf-item]")).filter(
      (item) => (item.dataset.wfItem ?? "").startsWith(`${listKey}.`) && hasRect(item),
    );
    const from = items.indexOf(el);
    if (from < 0 || items.length < 2) return null;
    const rects = items.map((item) => ({ ...toBounds(item) }));
    const before = sectionOf(env.doc(), env.pageId(), sectionId);
    const start = { ...press!.start };
    // A carousel: its items scroll inside the list, which also cuts off what leaves it.
    const list = el.parentElement!;
    const maxScroll = list.scrollWidth - list.clientWidth;
    const scrolls = maxScroll > 1 && /auto|scroll/.test(list.ownerDocument.defaultView?.getComputedStyle(list).overflowX ?? "");
    const startLeft = list.scrollLeft;
    if (scrolls) list.style.setProperty("scroll-snap-type", "none", "important");
    // Most items have no background of their own: their words would run into the ones below.
    if (isClear(el)) el.style.setProperty("background-color", surfaceBehind(el));
    let to = from;
    return {
      update(delta) {
        const inner = scrolls ? list.scrollLeft - startLeft : 0;
        setLive(el, delta.x + inner, scrolls ? 0 : delta.y);
        to = nearestIndex({ x: start.x + delta.x + inner, y: start.y + delta.y }, rects);
        const line = dropLine(rects, from, to);
        env.marks.line = line && { ...line, left: line.left - inner, top: line.top - scrolledBy() };
      },
      room: () => sectionRoom(section),
      scrollInner(p) {
        if (!scrolls) return;
        const r = list.getBoundingClientRect();
        const edge = SCROLL_EDGE / env.scale();
        const by = p.x < r.left + edge ? -1 : p.x > r.right - edge ? 1 : 0;
        // The dragged item widens what can be scrolled, so the limit is the one from before the drag.
        if (by !== 0) list.scrollLeft = Math.min(maxScroll, Math.max(0, list.scrollLeft + (by * SCROLL_SPEED) / env.scale()));
      },
      restore() {
        el.style.removeProperty("translate");
        el.style.removeProperty("background-color");
        list.style.removeProperty("scroll-snap-type");
      },
      commit() {
        // The list changed under the drag (it cannot from here, but a finished upload may): places no longer match.
        if (to !== from && sectionOf(env.doc(), env.pageId(), sectionId)?.props[listKey] === before?.props[listKey]) {
          env.onMoveItem(sectionId, listKey, indexOf(el), indexOf(items[to]!));
        }
      },
    };
  }

  function moveSection(section: HTMLElement): Drag | null {
    const sections = Array.from(section.parentElement?.children ?? []) as HTMLElement[];
    const from = sections.indexOf(section);
    if (from < 0 || sections.length < 2) return null;
    const rects = sections.map(toBounds);
    const y0 = press!.start.y;
    let gap = from;
    return {
      update(delta) {
        gap = dropIndex(y0 + delta.y, rects);
        const first = rects[0]!;
        const above = rects[gap - 1];
        const top = above ? above.top + above.height : first.top;
        const stays = gap === from || gap === from + 1;
        env.marks.line = stays ? null : { left: first.left, top: top - scrolledBy(), width: first.width, height: 0 };
      },
      room: () => ({ up: Infinity, down: Infinity }),
      restore: () => {},
      commit() {
        const to = gap > from ? gap - 1 : gap;
        if (to !== from) env.onMoveSection(from, to);
      },
    };
  }

  /** An element's box at the start of the drag (nothing has scrolled yet). */
  const toBounds = (el: HTMLElement): Rect => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return { left, top, width, height };
  };
  const scrolledBy = () => (press ? (scroller()?.scrollTop ?? 0) - press.startScroll : 0);
  const sectionRoom = (section: HTMLElement) => {
    const r = section.getBoundingClientRect();
    return { up: Math.max(0, -r.top), down: Math.max(0, r.bottom - viewHeight()) };
  };

  function update() {
    if (!drag || !press) return;
    drag.update({ x: pointer.x - press.start.x, y: pointer.y - press.start.y + scrolledBy() });
    env.redraw();
  }

  /** While dragging: scroll near the edges of the frame, and keep up with any other scrolling. */
  function tick() {
    if (!drag) return;
    const el = scroller();
    const edge = SCROLL_EDGE / env.scale();
    const height = viewHeight();
    const over = pointer.y < edge ? pointer.y - edge : pointer.y > height - edge ? pointer.y - (height - edge) : 0;
    if (el && over !== 0) {
      const step = (Math.max(-1, Math.min(1, over / edge)) * SCROLL_SPEED) / env.scale();
      const { up, down } = drag.room();
      el.scrollTop += Math.max(-up, Math.min(down, step));
    }
    drag.scrollInner?.(pointer);
    update();
    frame = requestAnimationFrame(tick);
  }

  function setBusy(el: HTMLElement | null, kind: DragMarks["dragging"]) {
    const root = env.frameDoc()?.documentElement;
    env.marks.dragging = kind;
    env.onDragging(kind !== null);
    if (el && kind) {
      root?.setAttribute("data-wf-busy", "");
      el.setAttribute("data-wf-drag", kind);
      return;
    }
    root?.removeAttribute("data-wf-busy");
    root?.querySelectorAll("[data-wf-drag]").forEach((x) => x.removeAttribute("data-wf-drag"));
  }

  function stop(): Drag | null {
    const done = drag;
    clearTimeout(press?.hold?.timer);
    cancelAnimationFrame(frame);
    drag = null;
    press = null;
    listen(false);
    if (done) {
      done.restore();
      setBusy(null, null);
      Object.assign(env.marks, { guides: null, line: null });
      env.redraw();
    }
    return done;
  }

  /** The click of a press, if any, comes right after the pointer is up: from then on clicks count again. */
  const settle = () => void setTimeout(() => (suppressClick = held), 0);

  function cancel() {
    if (!press) return;
    stop();
    // The button is still down; it may come up over the page or over the frame (see `release`).
    if (suppressClick) window.addEventListener("pointerup", settle, { capture: true, once: true });
    env.onRelease(false);
  }

  function track(e: PointerEvent, at: Point) {
    if (!press || e.pointerId !== press.pointerId) return;
    if (e.buttons === 0) return cancel(); // the button came up where nobody could see it
    pointer = at;
    if (!press.moved) {
      const way = Math.hypot(at.x - press.start.x, at.y - press.start.y) * env.scale();
      if (press.hold && !drag) {
        if (way > HOLD_TRAVEL) cancel(); // it scrolls the page
        return;
      }
      if (press.dead || way < DRAG_THRESHOLD) return;
      drag ??= press.begin();
      if (!drag) {
        press.dead = true;
        return;
      }
      press.moved = true;
      suppressClick = true;
      frame = requestAnimationFrame(tick);
    }
    update();
  }

  /** The finger was held still: pick up what is under it. It follows once the finger moves. */
  function pickUp() {
    if (!press) return;
    held = true;
    suppressClick = true;
    // The drag is measured from here.
    press.start = pointer;
    press.startScroll = scroller()?.scrollTop ?? 0;
    drag = press.begin();
    if (!drag) {
      press.dead = true;
      return;
    }
    navigator.vibrate?.(10);
    env.redraw();
  }

  function release(e: PointerEvent) {
    if (!press) return settle();
    if (e.pointerId !== press.pointerId) return;
    const { moved, dead, hold, touch } = press;
    const done = stop();
    // At once, so the page never shows the old place for a frame.
    if (done && moved) flushSync(() => done.commit());
    if (dead) hold?.onStill();
    settle();
    env.onRelease(touch && !held && !moved);
  }

  // The parent page sees the pointer once it leaves the frame in browsers that do not keep sending it there.
  const fromHost = (e: PointerEvent): Point => {
    const r = env.iframe()?.getBoundingClientRect();
    return { x: (e.clientX - (r?.left ?? 0)) / env.scale(), y: (e.clientY - (r?.top ?? 0)) / env.scale() };
  };
  const host = {
    // A second finger outside the frame; one inside it comes to `pressFrame`.
    pointerdown: (e: PointerEvent) => {
      if (press?.touch && e.pointerId !== press.pointerId) cancel();
    },
    pointermove: (e: PointerEvent) => track(e, fromHost(e)),
    pointerup: release,
    pointercancel: (e: PointerEvent) => {
      if (e.pointerId === press?.pointerId) cancel();
    },
    keydown: (e: KeyboardEvent) => {
      if (!drag) return;
      e.preventDefault();
      e.stopImmediatePropagation(); // no undo or other shortcut in the middle of a drag
      if (e.key === "Escape") cancel();
    },
  };
  function listen(on: boolean) {
    for (const [type, fn] of Object.entries(host)) {
      if (on) window.addEventListener(type, fn as EventListener, true);
      else window.removeEventListener(type, fn as EventListener, true);
    }
  }

  /** A new press: what the last one left behind does not count any more. */
  function forget() {
    cancel();
    suppressClick = false;
    held = false;
  }

  function start(e: PointerEvent, at: Point, begin: () => Drag | null, onStill?: () => void) {
    forget();
    pointer = at;
    press = { pointerId: e.pointerId, touch: e.pointerType === "touch", start: at, startScroll: scroller()?.scrollTop ?? 0, begin, dead: false, moved: false };
    if (onStill) press.hold = { timer: setTimeout(pickUp, HOLD_MS), onStill };
    listen(true);
    const target = e.target as Element;
    try {
      target.setPointerCapture?.(e.pointerId);
    } catch {
      // The pointer is already up: the next event ends the press.
    }
  }

  const inFrame = (e: PointerEvent): Point => ({ x: e.clientX, y: e.clientY });

  return {
    /** A press inside the frame: may become a drag of the element or item under it, by touch after a hold. */
    pressFrame(e: PointerEvent, target: Element | null) {
      const touch = e.pointerType === "touch";
      const onStill = () => {
        const section = target?.closest<HTMLElement>("[data-wf-section]");
        const el = elementAt(target);
        if (section) env.onSelect(section.dataset.wfSection ?? "", el && elementPath(el));
      };
      const begin = () => {
        const el = elementAt(target);
        const section = el?.closest<HTMLElement>("[data-wf-section]");
        if (!el || !section || !el.isConnected) return null;
        const item = el.closest<HTMLElement>("[data-wf-item]");
        if (item) {
          const d = moveItem(section, item);
          if (d) {
            setBusy(item, "item");
            env.onSelect(section.dataset.wfSection ?? "", item.dataset.wfItem ?? "");
          }
          return d;
        }
        if (el.closest(".wf-navbar__panel") || !hasRect(el)) return null;
        if (!env.canMove()) {
          env.onNotice("Switch to Desktop to move this freely");
          return null;
        }
        const path = elementPath(el);
        const d = moveElement(section, el, path);
        if (d) {
          setBusy(el, "move");
          env.onSelect(section.dataset.wfSection ?? "", path);
        }
        return d;
      };
      start(e, inFrame(e), begin, touch ? onStill : undefined);
    },
    /** A press on the section handle, in the parent page. */
    pressSection(e: ReactPointerEvent, sectionId: string) {
      if (e.button !== 0 || (e.pointerType === "touch" && !e.isPrimary)) return;
      e.preventDefault();
      start(e.nativeEvent, fromHost(e.nativeEvent), () => {
        const d = env.frameDoc();
        const section = d && findSection(d, sectionId);
        const next = section ? moveSection(section) : null;
        if (next) setBusy(section, "section");
        return next;
      });
    },
    move: (e: PointerEvent) => track(e, inFrame(e)),
    release,
    cancel,
    forget,
    pressed: () => press !== null,
    dragging: () => drag !== null,
    /** Whether the click being handled is the end of a drag. */
    ignoresClick: () => suppressClick,
    /** Whether the touch that ends now was a hold, not a tap. */
    held: () => held,
  };
}

export type CanvasDrag = ReturnType<typeof createCanvasDrag>;

/** One drag controller for the life of the canvas; `env` must read the latest values itself. */
export function useCanvasDrag(env: DragEnv): CanvasDrag {
  const ref = useRef<CanvasDrag | null>(null);
  ref.current ??= createCanvasDrag(env);
  const drag = ref.current;
  useEffect(() => () => drag.cancel(), [drag]);
  return drag;
}
