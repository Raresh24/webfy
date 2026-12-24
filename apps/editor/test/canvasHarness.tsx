import { act, fireEvent, screen } from "@testing-library/react";
import { vi } from "vitest";
import type { ComponentProps } from "react";
import PreviewFrame from "../src/editor/canvas/PreviewFrame";

type FrameProps = ComponentProps<typeof PreviewFrame>;

export const frameCallbacks = () => ({
  onSelect: vi.fn(),
  onSelectElement: vi.fn(),
  onInlineEdit: vi.fn(),
  onMoveElement: vi.fn(),
  onMoveItem: vi.fn(),
  onMoveSection: vi.fn(),
  onDuplicateSection: vi.fn(),
  onDeleteSection: vi.fn(),
  onAddSection: vi.fn(),
  onNotice: vi.fn(),
  onMeasure: vi.fn(),
}) satisfies Partial<FrameProps>;

/** jsdom does not load srcdoc: write the preview into the frame and fire load by hand. */
export function loadFrame(): Document {
  const iframe = screen.getByTitle("Site preview") as HTMLIFrameElement;
  const d = iframe.contentDocument!;
  d.open();
  d.write(iframe.getAttribute("srcdoc") ?? "");
  d.close();
  const win = d.defaultView as unknown as (Window & { Element: typeof Element; Range: typeof Range }) | null;
  if (win) {
    win.Element.prototype.scrollIntoView = () => {}; // not in jsdom
    win.Range.prototype.getBoundingClientRect = () => new DOMRect(); // not in jsdom
    win.focus = () => {}; // "not implemented" in jsdom
  }
  fireEvent.load(iframe);
  return d;
}

export type Box = [left: number, top: number, width: number, height: number];

/** Give elements of the frame a place: jsdom has no layout. Keyed by selector; the rest stays 0 x 0. */
export function layOut(d: Document, boxes: Record<string, Box>) {
  const win = d.defaultView as unknown as { Element: typeof Element };
  win.Element.prototype.getBoundingClientRect = function (this: Element) {
    const [left, top, width, height] = Object.entries(boxes).find(([selector]) => this.matches(selector))?.[1] ?? [0, 0, 0, 0];
    return { left, top, width, height, x: left, y: top, right: left + width, bottom: top + height, toJSON: () => ({}) };
  };
}

/** jsdom has no PointerEvent: a MouseEvent with the pointer fields. Returns false when the default was prevented. */
export function pointer(target: Element | Window, type: string, x: number, y: number, buttons = 1, fields: object = {}): boolean {
  const win = ("ownerDocument" in target ? target.ownerDocument.defaultView : target) as Window & { MouseEvent: typeof MouseEvent };
  const event = new win.MouseEvent(type, { clientX: x, clientY: y, button: 0, buttons, bubbles: true, cancelable: true });
  Object.assign(event, { pointerId: 1, pointerType: "mouse", isPrimary: true, ...fields });
  return fireEvent(target, event);
}

export const press = (el: Element, x: number, y: number) => pointer(el, "pointerdown", x, y);
export const moveTo = (el: Element | Window, x: number, y: number) => pointer(el, "pointermove", x, y);
export const release = (el: Element | Window, x: number, y: number) => pointer(el, "pointerup", x, y, 0);

/** A drag from one point to another, in frame px, in two moves like a real one. */
export function dragBy(el: Element, [x, y]: [number, number], [dx, dy]: [number, number]) {
  press(el, x, y);
  moveTo(el, x + dx / 2, y + dy / 2);
  moveTo(el, x + dx, y + dy);
  release(el, x + dx, y + dy);
}

const FINGER = { pointerId: 7, pointerType: "touch" };
/** A touch event; whether the page let the browser do its own thing (scroll, click) with it. */
const touchEvent = (el: Element, type: "touchmove" | "touchend") => {
  const win = el.ownerDocument.defaultView as unknown as { Event: typeof Event };
  return fireEvent(el, new win.Event(type, { bubbles: true, cancelable: true }));
};

/** One finger, with the events in the order a browser sends them. Holding needs fake timers. */
export const touch = {
  down: (el: Element, x: number, y: number) => pointer(el, "pointerdown", x, y, 1, FINGER),
  /** False when the page keeps the browser from scrolling with it. */
  move(el: Element, x: number, y: number) {
    pointer(el, "pointermove", x, y, 1, FINGER);
    return touchEvent(el, "touchmove");
  },
  /** Lift the finger; false when no click follows. */
  up(el: Element, x: number, y: number) {
    pointer(el, "pointerup", x, y, 0, FINGER);
    if (!touchEvent(el, "touchend")) return false;
    fireEvent.click(el, { clientX: x, clientY: y });
    return true;
  },
  /** The browser took the touch, to scroll with it. */
  cancel: (el: Element) => pointer(el, "pointercancel", 0, 0, 0, FINGER),
  secondFinger: (el: Element, x: number, y: number) => pointer(el, "pointerdown", x, y, 1, { ...FINGER, pointerId: 8, isPrimary: false }),
  tap(el: Element, x = 0, y = 0) {
    touch.down(el, x, y);
    return touch.up(el, x, y);
  },
  hold(el: Element, x: number, y: number, ms = 400) {
    touch.down(el, x, y);
    act(() => void vi.advanceTimersByTime(ms));
  },
};
