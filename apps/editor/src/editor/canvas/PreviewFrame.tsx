import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Plus } from "lucide-react";
import { elementStyleAt, renderPreviewHtml, renderPreviewParts, type PreviewOptions, type PreviewParts } from "@webfy/renderer";
import type { SiteDocument } from "@webfy/schema";
import { mediaBase } from "../../lib/api";
import { previewFontUrl } from "../../lib/fonts";
import type { Shown } from "../inspector/elementStyling";
import { clampDelta, toDesignPx } from "./geometry";
import {
  ELEMENT_SELECTOR,
  asElement,
  caretRect,
  elementAt,
  elementPath,
  fieldValue,
  findElement,
  findSection,
  hasRect,
  isEditableTarget,
  restingRect,
  sectionOf,
} from "./frameDom";
import SelectionOverlay from "./SelectionOverlay";
import { useCanvasDrag, type DragMarks } from "./useCanvasDrag";
import { createWriter } from "./writer";

export type Device = "desktop" | "tablet" | "phone";

export const DEVICE_WIDTHS: Record<Device, number> = { desktop: 1280, tablet: 768, phone: 375 };
const DEVICE_LABELS: Record<Device, string> = { desktop: "Desktop", tablet: "Tablet", phone: "Phone" };

/** How the selected element shows in the page. `size` (px in the frame) only for a text or button. */
export type Measured = Shown & { size: number | null };

/** The text being written; `rich`: paragraph text, where the caret or selection is `bold` or `italic`. */
export type WritingState = { rich: boolean; bold: boolean; italic: boolean };

/** What controls outside the frame can do in it. */
export type CanvasApi = {
  /** Start writing in the selected element. */
  write: () => void;
  /** Make the selected words of the paragraph text being written bold or italic, or plain again. */
  format: (mark: "bold" | "italic") => void;
  /** Stop writing and keep the text. */
  done: () => void;
  /** Scroll to the selected section once the page shows the next change. */
  reveal: () => void;
};

type Props = {
  siteId: string;
  /** Address of the site (`https://cafe.webfy.site`), shown above the page. */
  siteUrl?: string;
  doc: SiteDocument;
  pageId: string;
  device: Device;
  selectedSectionId: string | null;
  /** Path of the selected element in the selected section (`title`, `primary.label`, `items.2`), or null. */
  selectedElement: string | null;
  onSelect: (sectionId: string | null) => void;
  onSelectElement: (path: string | null) => void;
  onInlineEdit: (sectionId: string, path: string, value: string) => void;
  /** `x` and `y`: the offset from the element's own place, in px at 1280 wide. Moves sharing `key` are one undo step. */
  onMoveElement: (sectionId: string, path: string, x: number, y: number, key?: string) => void;
  onMoveItem: (sectionId: string, listKey: string, from: number, to: number) => void;
  onMoveSection: (from: number, to: number) => void;
  onDuplicateSection?: (sectionId: string) => void;
  onDeleteSection?: (sectionId: string) => void;
  /** Something was dragged to another place. */
  onDragged?: () => void;
  /** Something was picked up, or is let go. */
  onDragging?: (dragging: boolean) => void;
  onNotice: (message: string) => void;
  /** Open the section picker: for an empty page, or for a new section after the given one. */
  onAddSection?: (afterSectionId?: string) => void;
  /** How the selected element shows; null when none is selected. */
  onMeasure?: (measured: Measured | null) => void;
  /** The text being written; null when writing ends. */
  onWriting?: (writing: WritingState | null) => void;
  /** Filled with what controls outside the frame can do in it. */
  canvas?: { current: CanvasApi | null };
  /** Small screens: the page gets all the room, without the address bar above it and controls over it. */
  compact?: boolean;
  /** The sheet that is open, if any, and whether the dock shows: both take room from the page. */
  sheet?: string | null;
  docked?: boolean;
  /** Px at the bottom of the window that an on-screen keyboard, and what stands on it, cover. */
  covered?: number;
  /** Shown next to the selected element (see SelectionOverlay). */
  elementControls?: ReactNode;
};

/** Height of the address bar above the page, in px. */
const FRAME_BAR = 34;

/** How often in a row a lost preview document is written again before giving up. */
const MAX_REPAIRS = 3;

/** How long a section stays hovered after the pointer left the frame: time to reach its "+". */
const HOVER_GRACE_MS = 250;
/** The "+" sits half over the next section; WebKit reports that section before the button is entered. */
const HOVER_DELAY_MS = 60;
/** The click of a tap comes a moment after the finger is up; when none came by then, there is none. */
const TAP_CLICK_MS = 350;

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

const previewOptions = (siteId: string): PreviewOptions => ({ mediaBase: mediaBase(siteId), fontUrl: previewFontUrl });

/** Put pictures that are already loaded into a section's new markup, so they do not blink. */
function keepPictures(old: Element, fresh: Element) {
  const loaded = Array.from(old.querySelectorAll("img"));
  fresh.querySelectorAll("img").forEach((img) => {
    const i = loaded.findIndex((o) => o.getAttribute("src") === img.getAttribute("src") && o.getAttribute("srcset") === img.getAttribute("srcset"));
    const kept = loaded.splice(i, i < 0 ? 0 : 1)[0];
    if (!kept) return;
    for (const { name } of Array.from(kept.attributes)) if (!img.hasAttribute(name)) kept.removeAttribute(name);
    for (const { name, value } of Array.from(img.attributes)) if (kept.getAttribute(name) !== value) kept.setAttribute(name, value);
    img.replaceWith(kept);
  });
}

/** Give a section that is being written in the style hooks of its new markup, and leave everything else. */
function updateHooks(live: Element, fresh: Element) {
  const all = Array.from(live.querySelectorAll<HTMLElement>(ELEMENT_SELECTOR));
  fresh.querySelectorAll<HTMLElement>(ELEMENT_SELECTOR).forEach((next) => {
    for (const el of all.filter((e) => elementPath(e) === elementPath(next))) {
      for (const name of ["data-wf-el", "data-wf-el-look"]) {
        const value = next.getAttribute(name);
        if (value === null) el.removeAttribute(name);
        else if (el.getAttribute(name) !== value) el.setAttribute(name, value);
      }
    }
  });
}

export default function PreviewFrame(props: Props) {
  const { siteId, siteUrl, doc, pageId, device, selectedSectionId, selectedElement, onAddSection, compact = false, covered = 0 } = props;
  const stageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [lost, setLost] = useState(false); // the frame could not be repaired
  const [hovered, setHovered] = useState<string | null>(null); // section under the pointer

  // Latest props for the iframe's event listeners, which live as long as the iframe document.
  const latest = useRef(props);
  latest.current = props;

  const deviceWidth = DEVICE_WIDTHS[device];
  const scale = box.width > 0 ? Math.min(1, box.width / deviceWidth) : 1;
  const scaleRef = useRef(scale);
  scaleRef.current = scale;

  const loadedRef = useRef(false); // the iframe document for the current srcdoc is ready
  const renderedRef = useRef<{ css: string; html: Map<string, string> }>({ css: "", html: new Map() });
  const pendingRef = useRef<PreviewParts | null>(null); // the parts written into srcdoc, awaiting load
  const fromCanvasRef = useRef(false); // the current selection came from a click in the canvas
  const catchUpRef = useRef(false); // a patch waits until the click or drag is over
  const tapRef = useRef(false); // a tap is over, and its click is still to come
  const catchUpTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const revealRef = useRef(false); // scroll to the selected section after the next patch
  const writtenRef = useRef<{ sectionId: string; path: string } | null>(null); // to check after the next patch
  const repairsRef = useRef(0); // documents written again since the last good load
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hoveredElement = useRef<HTMLElement | null>(null);
  const redrawRef = useRef<() => void>(() => {});
  const marks = useRef<DragMarks>({ dragging: null, guides: null, line: null }).current;

  const frameDoc = useCallback(() => (loadedRef.current ? (iframeRef.current?.contentDocument ?? null) : null), []);
  const getScale = useCallback(() => scaleRef.current, []);

  const [writer] = useState(() =>
    createWriter({
      section: (id) => sectionOf(latest.current.doc, latest.current.pageId, id),
      onInlineEdit: (...args) => latest.current.onInlineEdit(...args),
      onNotice: (message) => latest.current.onNotice(message),
    }),
  );
  const isWriting = useCallback(() => writer.current() !== null, [writer]);
  const writeRef = useRef<(el: HTMLElement | null) => boolean>(() => false); // from the loaded document
  const caretClearRef = useRef<() => void>(() => {});
  const reported = useRef("null");
  const reportWriting = useCallback(() => {
    const now = writer.current();
    const on = (mark: string) => now !== null && now.rich && now.el.ownerDocument.queryCommandState?.(mark) === true;
    const state = now && { rich: now.rich, bold: on("bold"), italic: on("italic") };
    const key = JSON.stringify(state);
    if (key === reported.current) return;
    reported.current = key;
    latest.current.onWriting?.(state);
  }, [writer]);

  /** Select from the canvas: nothing scrolls. */
  const selectHere = useCallback((sectionId: string | null, path: string | null) => {
    const { selectedSectionId: current, selectedElement: element, onSelect, onSelectElement } = latest.current;
    if (sectionId !== current) {
      fromCanvasRef.current = sectionId !== null;
      onSelect(sectionId);
    }
    if (path !== element || sectionId !== current) onSelectElement(path);
  }, []);

  const flushRef = useRef<() => void>(() => {});
  const endRef = useRef<(opts: { deferPatch: boolean }) => void>(() => {});
  const drag = useCanvasDrag({
    iframe: () => iframeRef.current,
    frameDoc,
    scale: getScale,
    frameWidth: () => DEVICE_WIDTHS[latest.current.device],
    canMove: () => latest.current.device === "desktop",
    doc: () => latest.current.doc,
    pageId: () => latest.current.pageId,
    marks,
    redraw: () => redrawRef.current(),
    onDragging: (dragging) => latest.current.onDragging?.(dragging),
    onSelect: (...args) => {
      endRef.current({ deferPatch: true }); // a touch does not end the writing before it is a tap or a hold
      selectHere(...args);
    },
    onMoveElement: (...args) => {
      latest.current.onMoveElement(...args);
      latest.current.onDragged?.();
    },
    onMoveItem: (...args) => {
      latest.current.onMoveItem(...args);
      latest.current.onDragged?.();
    },
    onMoveSection: (from, to) => {
      revealRef.current = true;
      latest.current.onMoveSection(from, to);
      latest.current.onDragged?.();
    },
    onNotice: (message) => latest.current.onNotice(message),
    // The click (if any) is dispatched right after the pointer comes up, that of a tap later; catch up once it has been handled.
    onRelease: (tap) => {
      tapRef.current = tap;
      clearTimeout(catchUpTimer.current);
      catchUpTimer.current = setTimeout(() => flushRef.current(), tap ? TAP_CLICK_MS : 0);
    },
  });

  // Selection/hover outlines are drawn at 2 / scale CSS px so they stay 2 px on screen (CSSOM, never a style attribute in HTML).
  const applyScale = useCallback(() => {
    iframeRef.current?.contentDocument?.documentElement.style.setProperty("--wf-ed-scale", String(scaleRef.current));
  }, []);

  const markSelection = useCallback(() => {
    const d = frameDoc();
    if (!d) return null;
    const el = findSection(d, latest.current.selectedSectionId);
    d.querySelectorAll("[data-wf-selected]").forEach((other) => other !== el && other.removeAttribute("data-wf-selected"));
    el?.setAttribute("data-wf-selected", "");
    return el;
  }, [frameDoc]);

  /** After writing, once the page shows the result: an empty text is gone from most of them. */
  const checkWritten = useCallback((d: Document) => {
    const written = writtenRef.current;
    if (!written) return;
    writtenRef.current = null;
    const { doc: current, pageId: page, onNotice } = latest.current;
    const { sectionId, path } = written;
    const section = findSection(d, sectionId);
    if (!section || fieldValue(sectionOf(current, page, sectionId), path)?.trim() !== "") return;
    if (!findElement(section, path)) onNotice("Empty text removed. Undo to bring it back.");
  }, []);

  /** Bring the live iframe document in line with the latest document without reloading it. */
  const patch = useCallback(() => {
    const d = frameDoc();
    if (!d) return;
    if (drag.pressed() || tapRef.current) {
      // Replacing what is under the pointer would lose the click or the drag.
      catchUpRef.current = true;
      return;
    }
    catchUpRef.current = false;
    const parts = renderPreviewParts(latest.current.doc, latest.current.pageId, previewOptions(latest.current.siteId));
    const rendered = renderedRef.current;
    if (parts.css !== rendered.css) {
      const style = d.querySelector("style[data-wf-preview-css]");
      if (style) style.textContent = parts.css;
      rendered.css = parts.css;
    }
    const main = d.querySelector("main[data-wf-preview-main]");
    if (!main) return;
    const existing = new Map<string, Element>();
    for (const child of Array.from(main.children)) {
      const id = child.getAttribute("data-wf-section");
      if (id !== null && !existing.has(id)) existing.set(id, child);
      else child.remove();
    }
    const wanted = new Set(parts.sections.map((s) => s.id));
    // Undo or a panel changed the text being written, or deleted or moved its section: stop editing first, so the
    // editing state never points at a detached (or relocated, no longer focused) element.
    const editing = writer.current();
    if (editing) {
      const before = [...existing.keys()].filter((id) => wanted.has(id));
      const after = parts.sections.map((s) => s.id).filter((id) => existing.has(id));
      if (writer.outdated() || !wanted.has(editing.sectionId) || before.indexOf(editing.sectionId) !== after.indexOf(editing.sectionId)) {
        writer.stop();
        rendered.html.delete(editing.sectionId); // re-render it from the document below
      }
    }
    const editingId = writer.current()?.sectionId ?? null;
    for (const [id, el] of existing) {
      if (!wanted.has(id)) {
        el.remove();
        existing.delete(id);
        rendered.html.delete(id);
      }
    }
    const build = (html: string): Element | null => {
      const tpl = d.createElement("template");
      tpl.innerHTML = html; // renderer output only
      return tpl.content.firstElementChild;
    };
    let cursor: Element | null = main.firstElementChild;
    for (const { id, html } of parts.sections) {
      let el = existing.get(id) ?? null;
      if (el && id === editingId) {
        const fresh = build(html);
        if (fresh) updateHooks(el, fresh);
      } else if (el && rendered.html.get(id) !== html) {
        const fresh = build(html);
        if (fresh) {
          el.replaceWith(fresh);
          keepPictures(el, fresh);
          if (cursor === el) cursor = fresh;
          el = fresh;
          rendered.html.set(id, html);
        }
      } else if (!el) {
        el = build(html);
        if (!el) continue;
        rendered.html.set(id, html);
      }
      if (el !== cursor) main.insertBefore(el, cursor);
      cursor = el.nextElementSibling;
    }
    const selected = markSelection();
    if (revealRef.current) selected?.scrollIntoView({ block: "nearest" });
    revealRef.current = false;
    if (!editingId) {
      checkWritten(d);
      // An element that is not on the page any more (removed, emptied, another layout) cannot stay selected.
      const { selectedElement: path, onSelectElement } = latest.current;
      if (selected && path !== null && !findElement(selected, path)) onSelectElement(null);
    }
    redrawRef.current();
  }, [checkWritten, drag, frameDoc, markSelection, writer]);

  /**
   * Stop writing. The section was frozen meanwhile, so it is re-rendered from the document.
   * `deferPatch`: when writing ends because of a press inside the frame, re-rendering now would detach the
   * element under the pointer and swallow the click, so the catch-up waits until the click is handled.
   */
  const endEditing = useCallback(
    (opts?: { deferPatch?: boolean }) => {
      const was = writer.stop();
      if (!was) return;
      if (was.held) {
        if (was.last !== was.original) latest.current.onInlineEdit(was.sectionId, was.path, was.original);
        latest.current.onNotice("This text can't be empty, so it was put back.");
      } else if (was.changed) {
        writtenRef.current = { sectionId: was.sectionId, path: was.path };
      }
      renderedRef.current.html.delete(was.sectionId); // force a re-render from the document
      if (opts?.deferPatch) catchUpRef.current = true;
      else patch();
    },
    [patch, writer],
  );

  endRef.current = endEditing;

  const flushCatchUp = useCallback(() => {
    if (catchUpRef.current) patch();
  }, [patch]);
  /** No click of a tap is waited for any more. */
  const endTap = useCallback(() => {
    tapRef.current = false;
    clearTimeout(catchUpTimer.current);
    flushCatchUp();
  }, [flushCatchUp]);
  flushRef.current = endTap;
  useEffect(() => () => clearTimeout(catchUpTimer.current), []);

  /** Load a whole new frame document from the latest document. */
  const writeDocument = useCallback(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const { siteId: site, doc: current, pageId: page } = latest.current;
    writer.stop();
    drag.cancel();
    loadedRef.current = false;
    catchUpRef.current = false;
    tapRef.current = false;
    writtenRef.current = null;
    const opts = previewOptions(site);
    pendingRef.current = renderPreviewParts(current, page, opts);
    iframe.setAttribute("srcdoc", renderPreviewHtml(current, page, opts));
  }, [drag, writer]);

  /** Load the frame from scratch, with a fresh count of repairs. */
  const reload = useCallback(() => {
    repairsRef.current = 0;
    setLost(false);
    writeDocument();
  }, [writeDocument]);

  // A fresh document on mount and on page change; everything else is patched in place.
  useLayoutEffect(() => {
    reload();
  }, [siteId, pageId, reload]);

  // Before the browser paints: a dropped element must not show at its old place first.
  useLayoutEffect(() => {
    patch();
  }, [doc, patch]);

  useEffect(() => {
    const el = markSelection();
    if (el && !fromCanvasRef.current) {
      // Above a sheet the frame is lower than most sections: show where the section starts.
      const higher = latest.current.compact && el.getBoundingClientRect().height > (el.ownerDocument.defaultView?.innerHeight ?? 0);
      el.scrollIntoView({ block: higher ? "start" : "nearest" });
    }
    fromCanvasRef.current = false;
  }, [selectedSectionId, markSelection]);

  useEffect(() => {
    if (loadedRef.current) applyScale();
  }, [scale, applyScale]);

  const hoverSection = useCallback((id: string | null, delay: number) => {
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setHovered(id), delay);
  }, []);
  const leaveHover = useCallback(() => hoverSection(null, HOVER_GRACE_MS), [hoverSection]);
  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  const onLoad = useCallback(() => {
    const iframe = iframeRef.current;
    const d = iframe?.contentDocument;
    const parts = pendingRef.current;
    if (!parts) return; // the initial about:blank, before anything was written
    if (!d || !d.querySelector("main[data-wf-preview-main]")) {
      // The frame left our document (a navigation, a browser error page): put it back.
      loadedRef.current = false;
      if (repairsRef.current < MAX_REPAIRS) {
        repairsRef.current += 1;
        writeDocument();
      } else {
        drag.cancel();
        setLost(true);
      }
      return;
    }
    repairsRef.current = 0;
    setLost(false);
    loadedRef.current = true;
    applyScale();
    renderedRef.current = { css: parts.css, html: new Map(parts.sections.map((s) => [s.id, s.html])) };

    /** Write in the text at an element; false when there is nothing to write in. */
    const write = (el: HTMLElement | null, point: { x: number; y: number } | null): boolean => {
      const id = el?.closest<HTMLElement>("[data-wf-section]")?.dataset.wfSection;
      if (!el || id === undefined) return false;
      if (writer.current()?.el === el) return true;
      endEditing();
      // Ending re-renders the section it was in: find the element again.
      const section = findSection(d, id);
      const target = el.isConnected ? el : section && findElement(section, elementPath(el));
      if (!target || !writer.start(target, id, point)) return false;
      redrawRef.current();
      return true;
    };

    writeRef.current = (el) => write(el, null);

    let touch = false; // the last press was a finger's; not every browser says so of a click
    d.addEventListener("pointerdown", (e) => {
      // Presses in the frame never reach the editor's page: tell it, so that an open menu or popup there closes.
      iframeRef.current?.dispatchEvent(new Event("pointerdown", { bubbles: true }));
      touch = e.pointerType === "touch";
      if (touch && !e.isPrimary) return drag.cancel(); // a second finger: zooming, or a mistake
      if (touch) drag.forget();
      if (writer.has(e.target)) return; // the browser places the caret
      // A finger may be about to scroll: nothing changes before it is a tap (`click`) or was held.
      if (touch) return drag.pressFrame(e, asElement(e.target));
      endEditing({ deferPatch: true });
      if (e.button !== 0) return;
      // No text selection, no focus on fields and links of the page; keys go to the frame.
      e.preventDefault();
      d.defaultView?.focus();
      drag.pressFrame(e, asElement(e.target));
    });
    d.addEventListener("mousedown", (e) => {
      if (!writer.has(e.target)) e.preventDefault();
    });
    d.addEventListener("pointermove", drag.move);
    d.addEventListener("pointerup", (e) => {
      drag.release(e);
      setTimeout(flushCatchUp, 0);
    });
    d.addEventListener("pointercancel", () => {
      drag.cancel();
      setTimeout(flushCatchUp, 0);
    });

    // Not passive: a drag must not scroll the page. The browser asks at every move until it starts to scroll.
    d.addEventListener("touchmove", (e) => drag.dragging() && e.cancelable && e.preventDefault(), { passive: false });
    d.addEventListener("touchend", (e) => drag.held() && e.cancelable && e.preventDefault(), { passive: false });
    d.addEventListener("contextmenu", (e) => {
      if (touch && !writer.has(e.target)) e.preventDefault();
    });

    const hoverElement = (el: HTMLElement | null) => {
      if (hoveredElement.current === el) return;
      hoveredElement.current = el;
      redrawRef.current();
    };
    d.addEventListener("pointerover", (e) => {
      if (drag.pressed() || e.pointerType === "touch") return;
      const target = asElement(e.target);
      hoverElement(elementAt(target));
      hoverSection(target?.closest<HTMLElement>("[data-wf-section]")?.dataset.wfSection ?? null, HOVER_DELAY_MS);
    });
    d.documentElement.addEventListener("pointerleave", () => {
      hoverElement(null);
      leaveHover();
    });
    d.addEventListener("scroll", () => redrawRef.current(), { passive: true });

    d.addEventListener("click", (e) => {
      const target = asElement(e.target);
      // No navigation and no form submission; menu toggles (<summary>) still open and close.
      if (!target?.closest("summary") || drag.ignoresClick()) e.preventDefault();
      if (drag.ignoresClick() || writer.has(target)) return;
      const id = target?.closest<HTMLElement>("[data-wf-section]")?.dataset.wfSection ?? null;
      const el = elementAt(target);
      const path = el && elementPath(el);
      const { selectedSectionId, selectedElement: selectedPath } = latest.current;
      // The page under the finger is not needed any more, except by a menu button, which opens after this.
      if (tapRef.current && !target?.closest("summary")) endTap();
      endEditing();
      if (touch) {
        d.defaultView?.focus(); // a field outside the frame saves its text, and its keyboard goes
        // In here: iOS opens the keyboard only for something the person just did.
        if (path !== null && id === selectedSectionId && path === selectedPath && write(el, { x: e.clientX, y: e.clientY })) return;
      }
      selectHere(id, path);
    });
    d.addEventListener("click", () => tapRef.current && setTimeout(endTap, 0));
    d.addEventListener("dblclick", (e) => {
      if (drag.ignoresClick() || writer.has(e.target)) return;
      // The first click may have re-rendered the section under the pointer.
      const target = asElement(e.target);
      const at = target?.isConnected ? target : d.elementFromPoint(e.clientX, e.clientY);
      const el = elementAt(at);
      if (write(el, { x: e.clientX, y: e.clientY })) e.preventDefault();
    });
    d.addEventListener("auxclick", (e) => e.preventDefault());
    d.addEventListener("submit", (e) => e.preventDefault());
    d.addEventListener("dragstart", (e) => e.preventDefault());

    d.addEventListener("beforeinput", writer.beforeInput);
    d.addEventListener("input", (e) => {
      writer.input(e);
      caretClearRef.current();
    });
    d.addEventListener("selectionchange", () => caretClearRef.current());
    d.addEventListener("paste", writer.paste);

    /** Move the selected element by 1 px (10 with Shift), inside its section; false when it does not move freely. */
    const nudge = ([dx, dy]: [number, number], step: number): boolean => {
      const { doc: current, pageId: page, device: on, selectedSectionId: id, selectedElement: path } = latest.current;
      if (on !== "desktop" || id === null || path === null || /\.\d+(\.|$)/.test(path)) return false;
      const section = findSection(d, id);
      const el = section && findElement(section, path);
      const stored = sectionOf(current, page, id);
      if (!section || !el || !stored || el.closest(".wf-navbar__panel") || !hasRect(el)) return false;
      const { x = 0, y = 0 } = elementStyleAt(stored, path);
      const by = clampDelta(restingRect(el), section.getBoundingClientRect(), dx * step, dy * step);
      const limit = (n: number) => Math.max(-1200, Math.min(1200, toDesignPx(n, DEVICE_WIDTHS[on])));
      const to = { x: limit(x + by.dx), y: limit(y + by.dy) };
      // At once: the next key press of a held key measures the page again.
      if (to.x !== x || to.y !== y) flushSync(() => latest.current.onMoveElement(id, path, to.x, to.y, `nudge:${id}:${path}`));
      return true;
    };

    d.addEventListener("keydown", (e) => {
      if (drag.dragging()) {
        e.preventDefault(); // no undo or scrolling in the middle of a drag
        if (e.key === "Escape") drag.cancel();
        return;
      }
      if (writer.has(e.target)) {
        const end = writer.key(e);
        if (!end) return;
        e.preventDefault();
        if (end === "revert") writer.revert();
        endEditing();
        d.defaultView?.focus();
        return;
      }
      if (isEditableTarget(e.target)) return;
      // Keyboard events inside the iframe don't reach the editor: forward shortcuts to the host page.
      if (e.metaKey || e.ctrlKey) {
        const forwarded = new KeyboardEvent("keydown", {
          key: e.key,
          code: e.code,
          metaKey: e.metaKey,
          ctrlKey: e.ctrlKey,
          shiftKey: e.shiftKey,
          altKey: e.altKey,
          bubbles: true,
          cancelable: true,
        });
        if (!window.dispatchEvent(forwarded)) e.preventDefault();
        return;
      }
      const { selectedSectionId: id, selectedElement: path } = latest.current;
      const arrow = ARROWS[e.key];
      if (e.key === "Escape") {
        selectHere(path !== null ? id : null, null);
      } else if (e.key === "Enter" && path !== null) {
        const section = findSection(d, id);
        if (section && write(findElement(section, path), null)) e.preventDefault();
      } else if (arrow && !e.altKey && nudge(arrow, e.shiftKey ? 10 : 1)) {
        e.preventDefault();
      }
    });

    d.addEventListener(
      "blur",
      (e) => {
        if (writer.current()?.el === e.target) endEditing({ deferPatch: drag.pressed() });
      },
      true,
    );

    patch();
    const el = markSelection();
    el?.scrollIntoView({ block: "nearest" });
  }, [applyScale, drag, endEditing, endTap, flushCatchUp, hoverSection, leaveHover, markSelection, patch, selectHere, writeDocument, writer]);

  const { canvas } = props;
  useEffect(() => {
    if (!canvas) return;
    canvas.current = {
      write() {
        const { selectedSectionId: id, selectedElement: path } = latest.current;
        const d = frameDoc();
        const section = d && findSection(d, id);
        if (!section || path === null) return;
        d.defaultView?.focus();
        writeRef.current(findElement(section, path));
      },
      format(mark) {
        if (!writer.current()?.rich) return;
        frameDoc()?.execCommand(mark);
        redrawRef.current();
      },
      done() {
        if (!writer.current()) return;
        endEditing();
        frameDoc()?.defaultView?.focus();
      },
      reveal() {
        revealRef.current = true;
      },
    };
    return () => {
      canvas.current = null;
    };
  }, [canvas, endEditing, frameDoc, writer]);

  // Fit the device width into the stage: scale down, never up.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => {
      if (!entry) return;
      setBox({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  const frameHeight = box.height > 0 ? Math.max(0, box.height - (compact ? 0 : FRAME_BAR)) : 600;

  // A sheet, the dock or a turned phone takes room from the frame: keep what is selected in sight. Anything else
  // that does, such as the line of a save problem, leaves the page where the person scrolled it.
  const lastRoom = useRef({ width: box.width, height: frameHeight, sheet: false, docked: false });
  useEffect(() => {
    const { sheet, docked = false } = latest.current;
    const last = lastRoom.current;
    const now = { width: box.width, height: frameHeight, sheet: sheet != null, docked };
    lastRoom.current = now;
    const lost = last.height - frameHeight;
    if (!compact || lost <= 0 || drag.dragging()) return;
    if (isWriting()) {
      // Turned while writing: the text may be below the edge now.
      if (now.width !== last.width) writer.current()?.el.scrollIntoView({ block: "nearest" });
      return;
    }
    const reveal = now.sheet !== last.sheet ? now.sheet : now.width !== last.width;
    if (!reveal && !(docked && !last.docked)) return;
    const d = frameDoc();
    const { selectedSectionId: id, selectedElement: path } = latest.current;
    const section = d && findSection(d, id);
    if (!section) return;
    const target = (path !== null && findElement(section, path)) || section;
    if (reveal) {
      target.scrollIntoView({ block: "nearest" });
    } else {
      // It was just tapped, so it was in sight: as much of it as before, and no jump.
      const { top, bottom } = target.getBoundingClientRect();
      const by = Math.min(lost / scaleRef.current, bottom - frameHeight / scaleRef.current, top);
      if (by > 0) d.defaultView?.scrollBy(0, by);
    }
    redrawRef.current();
  }, [box.width, compact, drag, frameHeight, frameDoc, isWriting, writer]);

  // The browser moves the caret clear of the keyboard, but knows nothing of the dock on top of it.
  caretClearRef.current = () => {
    const el = writer.current()?.el;
    const iframe = iframeRef.current;
    if (covered === 0 || !el || !iframe) return;
    const { top, bottom } = caretRect(el) ?? el.getBoundingClientRect();
    const over = iframe.getBoundingClientRect().top + bottom * scaleRef.current + 8 - (document.documentElement.clientHeight - covered);
    // Never past its own start: a whole text may be higher than what is left of the page.
    const by = Math.min(over / scaleRef.current, Math.max(0, top));
    // At once: a page that scrolls smoothly would stay behind the letters.
    if (by > 0) el.ownerDocument.defaultView?.scrollBy({ top: by, behavior: "instant" });
  };
  useEffect(() => {
    const iframe = iframeRef.current;
    const root = iframe?.contentDocument?.documentElement;
    if (!iframe || !root) return;
    // The frame goes on under the keyboard: without room after its last section, that could not be scrolled above it.
    const hidden = covered === 0 ? 0 : iframe.getBoundingClientRect().bottom - (document.documentElement.clientHeight - covered);
    if (hidden > 0) root.style.setProperty("padding-bottom", `${Math.ceil(hidden / scaleRef.current)}px`);
    else root.style.removeProperty("padding-bottom");
    caretClearRef.current();
  }, [covered]);

  const page = doc.pages.find((p) => p.id === pageId);
  const isEmpty = page !== undefined && page.sections.length === 0;
  const address = [siteUrl?.replace(/^https?:\/\//, "").replace(/\/$/, ""), page?.slug].filter(Boolean).join("/");
  const percent = Math.round(scale * 100);

  return (
    <div className={`canvas canvas--${device}`}>
      <div className="canvas__stage" ref={stageRef}>
        <div
          className="canvas__device"
          style={{ width: deviceWidth * scale }}
          data-device={device}
        >
          {!compact && (
            <div className="frame-bar" style={{ height: FRAME_BAR }}>
              <span className="frame-bar__dots" aria-hidden="true" />
              <span className="frame-bar__address">{address}</span>
              <span className="frame-bar__size">
                <span className="sr-only">{DEVICE_LABELS[device]}, </span>
                {deviceWidth} px{percent < 100 ? `, ${percent}%` : ""}
              </span>
            </div>
          )}
          <div className="canvas__page" style={{ height: frameHeight }}>
            <div className="canvas__viewport">
              <iframe
                ref={iframeRef}
                className="canvas__iframe"
                title="Site preview"
                // allow-scripts: WebKit (Safari) runs no event listener in a frame without it, not even the ones
                // attached from here, so clicks were never seen and followed links. Scripts in the document are
                // still blocked by its CSP (`script-src 'none'`) and by renderer escaping.
                sandbox="allow-same-origin allow-scripts"
                onLoad={onLoad}
                style={{ width: deviceWidth, height: frameHeight / scale, transform: scale === 1 ? undefined : `scale(${scale})` }}
              />
            </div>
            {!lost && (
              <SelectionOverlay
                compact={compact}
                frameDoc={frameDoc}
                scale={getScale}
                marks={marks}
                isWriting={isWriting}
                redrawRef={redrawRef}
                sections={page?.sections ?? []}
                selectedSectionId={selectedSectionId}
                selectedElement={selectedElement}
                hoveredSectionId={hovered}
                hoveredElement={hoveredElement}
                onHoverControls={(inside) => (inside ? clearTimeout(hoverTimer.current) : leaveHover())}
                onHandleDown={drag.pressSection}
                onMoveSection={(from, to) => {
                  revealRef.current = true;
                  props.onMoveSection(from, to);
                }}
                onDuplicateSection={(id) => props.onDuplicateSection?.(id)}
                onDeleteSection={(id) => props.onDeleteSection?.(id)}
                onAddAfter={(id) => onAddSection?.(id)}
                onMeasure={props.onMeasure}
                onDrawn={reportWriting}
                elementControls={props.elementControls}
              />
            )}
            {lost && (
              <div className="canvas__lost" role="alert">
                <p>The preview stopped working. Your site is safe.</p>
                <button type="button" className="btn btn--primary" onClick={reload}>
                  Reload preview
                </button>
              </div>
            )}
            {isEmpty && !lost && (
              <div className="canvas__empty">
                <h2 className="canvas__empty-title">This page is empty</h2>
                <p className="canvas__empty-text">Add a section to start building it.</p>
                <button type="button" className="btn btn--primary" onClick={() => onAddSection?.()} disabled={!onAddSection}>
                  <Plus size={14} aria-hidden="true" />
                  Add a section
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
