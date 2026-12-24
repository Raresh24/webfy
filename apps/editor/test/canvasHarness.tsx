import { fireEvent, screen } from "@testing-library/react";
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
  const win = d.defaultView as unknown as (Window & { Element: typeof Element }) | null;
  if (win) {
    win.Element.prototype.scrollIntoView = () => {}; // not in jsdom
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
export function pointer(target: Element | Window, type: string, x: number, y: number, buttons = 1): boolean {
  const win = ("ownerDocument" in target ? target.ownerDocument.defaultView : target) as Window & { MouseEvent: typeof MouseEvent };
  const event = new win.MouseEvent(type, { clientX: x, clientY: y, button: 0, buttons, bubbles: true, cancelable: true });
  Object.assign(event, { pointerId: 1, pointerType: "mouse" });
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
