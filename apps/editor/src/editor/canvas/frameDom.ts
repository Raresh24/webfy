import { SECTION_TYPES, elementKind, fieldAt, isSectionType, type FieldDef } from "@webfy/renderer";
import type { Section, SiteDocument } from "@webfy/schema";
import type { Rect } from "./geometry";

// Helpers for the preview document. Its nodes belong to another realm, so `instanceof` is always false there.

/** What a click can select: a text or button, a picture's box, a repeated item. */
export const ELEMENT_SELECTOR = "[data-wf-field],[data-wf-box],[data-wf-item]";

export function sectionOf(doc: SiteDocument, pageId: string, sectionId: string): Section | null {
  return doc.pages.find((p) => p.id === pageId)?.sections.find((s) => s.id === sectionId) ?? null;
}

/** The field a `data-wf-field` path (e.g. `subtitle`, `primary.label`, `items.1.text`) points at. */
export function fieldOf(section: Section | null, path: string): FieldDef | null {
  if (!section || !isSectionType(section.type)) return null;
  return fieldAt(SECTION_TYPES[section.type].fields, path);
}

/**
 * How the element at `path` is written in place. `fieldAt` resolves a sub-path of a non-list field
 * (`links.0.label`, `images.2.caption`) to the top-level field, so the sub-key decides: a whole image or
 * collection is edited in the inspector.
 */
export function writeMode(el: Element, field: FieldDef | null, path: string): "plain" | "rich" | null {
  if (!field || el.tagName === "IMG") return null;
  switch (field.kind) {
    case "text":
    case "textarea":
    case "link":
      return "plain";
    case "richtext":
      return "rich";
    case "links":
    case "navLinks":
    case "images":
      return path.split(".").length > 2 ? "plain" : null; // `links.0.label`, `images.0.caption`; not the collection itself
    default:
      return null; // image, list
  }
}

/** The stored string at a dot path in a section's props (e.g. `primary.label`), or null. */
export function fieldValue(section: Section | null, path: string): string | null {
  let v: unknown = section?.props;
  for (const key of path.split(".")) {
    if (v === null || typeof v !== "object") return null;
    v = (v as Record<string, unknown>)[key];
  }
  return typeof v === "string" ? v : null;
}

/** Plain text of an edited element; `<br>` (inserted by some browsers for Enter) counts as a newline. */
export function readText(node: Node): string {
  let out = "";
  node.childNodes.forEach((child) => {
    if (child.nodeType === 3) out += (child as Text).data;
    else if (child.nodeName === "BR") out += "\n";
    else out += readText(child);
  });
  return out;
}

/** Put the caret at a point of the frame, or at the end of the text without one (or with one outside the text). */
export function placeCaret(doc: Document, el: HTMLElement, point: { x: number; y: number } | null) {
  const sel = doc.getSelection();
  if (!sel) return;
  let range: Range | null = null;
  const d = doc as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  if (point && d.caretPositionFromPoint) {
    const pos = d.caretPositionFromPoint(point.x, point.y);
    if (pos && el.contains(pos.offsetNode)) {
      range = doc.createRange();
      range.setStart(pos.offsetNode, pos.offset);
    }
  } else if (point && d.caretRangeFromPoint) {
    const r = d.caretRangeFromPoint(point.x, point.y);
    if (r && el.contains(r.startContainer)) range = r;
  }
  if (range) {
    range.collapse(true);
  } else {
    range = doc.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
  }
  sel.removeAllRanges();
  sel.addRange(range);
}

/** Where the caret is, or the moving end of the selection; null outside `el`. */
export function caretRect(el: HTMLElement): DOMRect | null {
  const sel = el.ownerDocument.getSelection();
  const node = sel?.focusNode;
  if (!sel || !node || !el.contains(node)) return null;
  const range = el.ownerDocument.createRange();
  range.setStart(node, sel.focusOffset);
  const caret = range.getBoundingClientRect();
  if (caret.height > 0) return caret;
  // Safari gives a caret no size: take the letter before it. An empty line has no letters, only its box.
  if (node.nodeType === 3 && sel.focusOffset > 0) {
    range.setStart(node, sel.focusOffset - 1);
    const letter = range.getBoundingClientRect();
    if (letter.height > 0) return letter;
  }
  const line = node.childNodes[sel.focusOffset] ?? node;
  return asElement(line)?.getBoundingClientRect() ?? null;
}

/** The element an event targets. */
export function asElement(t: EventTarget | null): Element | null {
  const n = t as Node | null;
  if (!n || typeof n.nodeType !== "number") return null;
  if (n.nodeType === 1) return n as Element;
  return n.parentElement;
}

export function isEditableTarget(t: EventTarget | null): boolean {
  return asElement(t)?.closest("[contenteditable]") != null;
}

export function elementPath(el: HTMLElement): string {
  return el.dataset.wfField ?? el.dataset.wfBox ?? el.dataset.wfItem ?? "";
}

/** The selectable element at an event target, inside its section. */
export function elementAt(target: Element | null): HTMLElement | null {
  const el = target?.closest<HTMLElement>(ELEMENT_SELECTOR) ?? null;
  return el?.closest("[data-wf-section]") ? el : null;
}

export function findSection(d: Document, id: string | null): HTMLElement | null {
  if (id === null) return null;
  return Array.from(d.querySelectorAll<HTMLElement>("[data-wf-section]")).find((e) => e.dataset.wfSection === id) ?? null;
}

export function hasRect(el: Element): boolean {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

/** The element at a path; of several copies (the navbar button is also in the menu) the one that shows. */
export function findElement(section: Element, path: string): HTMLElement | null {
  const all = Array.from(section.querySelectorAll<HTMLElement>(ELEMENT_SELECTOR)).filter((e) => elementPath(e) === path);
  return all.find(hasRect) ?? all[0] ?? null;
}

const toRect = (r: { left: number; top: number; width: number; height: number }): Rect => ({
  left: r.left,
  top: r.top,
  width: r.width,
  height: r.height,
});

/** Whether the element's box shows by itself: a background, border or shadow, not only letters. */
function hasVisibleBox(el: HTMLElement): boolean {
  const s = el.ownerDocument.defaultView?.getComputedStyle(el);
  if (!s) return true;
  const clear = s.backgroundColor === "transparent" || /,\s*0\)$/.test(s.backgroundColor);
  const letters = (s.webkitBackgroundClip || s.backgroundClip) === "text";
  const border = [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth].some((w) => parseFloat(w) > 0);
  return (!letters && (!clear || s.backgroundImage !== "none")) || border || s.boxShadow !== "none";
}

/**
 * What people see as the element, in frame px. A plain text is as wide as its words: a short heading in a wide
 * column could otherwise hardly be moved sideways, and "centred" would mean nothing.
 */
export function visibleRect(el: HTMLElement): Rect {
  const box = toRect(el.getBoundingClientRect());
  if (el.dataset.wfField === undefined || elementKind(el.dataset.wfField) !== "text") return box;
  const range = el.ownerDocument.createRange();
  range.selectNodeContents(el);
  if (typeof range.getBoundingClientRect !== "function" || hasVisibleBox(el)) return box;
  const words = range.getBoundingClientRect();
  return words.width > 0 ? { ...box, left: words.left, width: words.width } : box;
}

/** `visibleRect` without the shift some style packs give an element while it is hovered or pressed. */
export function restingRect(el: HTMLElement): Rect {
  const rect = visibleRect(el);
  const shift = /^matrix\(1, 0, 0, 1, ([-\d.e]+), ([-\d.e]+)\)$/.exec(el.ownerDocument.defaultView?.getComputedStyle(el).transform ?? "");
  return shift ? { ...rect, left: rect.left - Number(shift[1]), top: rect.top - Number(shift[2]) } : rect;
}
