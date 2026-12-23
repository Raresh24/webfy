import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import {
  SECTION_TYPES,
  fieldAt,
  isSectionType,
  renderPreviewHtml,
  renderPreviewParts,
  type FieldDef,
  type PreviewOptions,
  type PreviewParts,
} from "@webfy/renderer";
import type { SiteDocument } from "@webfy/schema";
import { mediaBase } from "../../lib/api";
import { previewFontUrl } from "../../lib/fonts";

export type Device = "desktop" | "tablet" | "phone";

export const DEVICE_WIDTHS: Record<Device, number> = { desktop: 1280, tablet: 768, phone: 375 };
const DEVICE_LABELS: Record<Device, string> = { desktop: "Desktop", tablet: "Tablet", phone: "Phone" };

type Props = {
  siteId: string;
  doc: SiteDocument;
  pageId: string;
  device: Device;
  selectedSectionId: string | null;
  onSelect: (sectionId: string | null) => void;
  onInlineEdit: (sectionId: string, path: string, value: string) => void;
  onAddSection?: () => void;
};

type Editing = { el: HTMLElement; sectionId: string; path: string; multiline: boolean; original: string; changed: boolean };

/** The field a `data-wf-field` path (e.g. `subtitle`, `primary.label`, `items.1.text`) points at. */
function fieldOf(doc: SiteDocument, pageId: string, sectionId: string, path: string): FieldDef | null {
  const section = doc.pages.find((p) => p.id === pageId)?.sections.find((s) => s.id === sectionId);
  if (!section || !isSectionType(section.type)) return null;
  return fieldAt(SECTION_TYPES[section.type].fields, path);
}

/**
 * Whether the element at `path` holds plain text that can be edited in place. `fieldAt` resolves a
 * sub-path of a non-list field (`links.0.label`, `images.2.caption`) to the top-level field, so the
 * sub-key decides: a whole image or collection, and richtext (markup), are edited in the inspector.
 */
function isInlineText(el: Element, field: FieldDef | null, path: string): boolean {
  if (!field || el.tagName === "IMG") return false;
  switch (field.kind) {
    case "text":
    case "textarea":
    case "link":
      return true;
    case "links":
    case "navLinks":
    case "images":
      return path.split(".").length > 2; // `links.0.label`, `images.0.caption`; not the collection itself
    default:
      return false; // image, richtext, list
  }
}

/** How often in a row a lost preview document is written again before giving up. */
const MAX_REPAIRS = 3;

const previewOptions = (siteId: string): PreviewOptions => ({ mediaBase: mediaBase(siteId), fontUrl: previewFontUrl });

/** The stored string at a dot path in a section's props (e.g. `primary.label`), or null. */
function fieldValue(doc: SiteDocument, pageId: string, sectionId: string, path: string): string | null {
  const section = doc.pages.find((p) => p.id === pageId)?.sections.find((s) => s.id === sectionId);
  let v: unknown = section?.props;
  for (const key of path.split(".")) {
    if (v === null || typeof v !== "object") return null;
    v = (v as Record<string, unknown>)[key];
  }
  return typeof v === "string" ? v : null;
}

/** Plain text of an edited element; `<br>` (inserted by some browsers for Enter) counts as a newline. */
function readText(node: Node): string {
  let out = "";
  node.childNodes.forEach((child) => {
    if (child.nodeType === 3) out += (child as Text).data;
    else if (child.nodeName === "BR") out += "\n";
    else out += readText(child);
  });
  return out;
}

function placeCaret(doc: Document, el: HTMLElement, x: number, y: number) {
  const sel = doc.getSelection();
  if (!sel) return;
  let range: Range | null = null;
  const d = doc as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  if (d.caretPositionFromPoint) {
    const pos = d.caretPositionFromPoint(x, y);
    if (pos && el.contains(pos.offsetNode)) {
      range = doc.createRange();
      range.setStart(pos.offsetNode, pos.offset);
    }
  } else if (d.caretRangeFromPoint) {
    const r = d.caretRangeFromPoint(x, y);
    if (r && el.contains(r.startContainer)) range = r;
  }
  if (!range) {
    range = doc.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
  }
  range.collapse(true);
  sel.removeAllRanges();
  sel.addRange(range);
}

/** The element an event targets. Iframe nodes belong to another realm, so `instanceof Element` is always false. */
function asElement(t: EventTarget | null): Element | null {
  const n = t as Node | null;
  if (!n || typeof n.nodeType !== "number") return null;
  if (n.nodeType === 1) return n as Element;
  return n.parentElement;
}

function isEditableTarget(t: EventTarget | null): boolean {
  return asElement(t)?.closest("[contenteditable]") != null;
}

export default function PreviewFrame({ siteId, doc, pageId, device, selectedSectionId, onSelect, onInlineEdit, onAddSection }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });

  // Latest props for the iframe's event listeners, which live as long as the iframe document.
  const latest = useRef({ siteId, doc, pageId, selectedSectionId, onSelect, onInlineEdit });
  latest.current = { siteId, doc, pageId, selectedSectionId, onSelect, onInlineEdit };

  const deviceWidth = DEVICE_WIDTHS[device];
  const scale = box.width > 0 ? Math.min(1, box.width / deviceWidth) : 1;
  const scaleRef = useRef(scale);
  scaleRef.current = scale;

  const loadedRef = useRef(false); // the iframe document for the current srcdoc is ready
  const renderedRef = useRef<{ css: string; html: Map<string, string> }>({ css: "", html: new Map() });
  const pendingRef = useRef<PreviewParts | null>(null); // the parts written into srcdoc, awaiting load
  const editingRef = useRef<Editing | null>(null);
  const fromCanvasRef = useRef(false); // the current selection came from a click in the canvas
  const pointerDownRef = useRef(false); // a mouse button is down inside the frame
  const catchUpRef = useRef(false); // a catch-up patch is deferred until the click is handled
  const repairsRef = useRef(0); // documents written again since the last good load

  const frameDoc = () => (loadedRef.current ? (iframeRef.current?.contentDocument ?? null) : null);

  // Selection/hover outlines are drawn at 2 / scale CSS px so they stay 2 px on screen (CSSOM, never a style attribute in HTML).
  const applyScale = useCallback(() => {
    iframeRef.current?.contentDocument?.documentElement.style.setProperty("--wf-ed-scale", String(scaleRef.current));
  }, []);

  const markSelection = useCallback(() => {
    const d = frameDoc();
    if (!d) return null;
    d.querySelectorAll("[data-wf-selected]").forEach((el) => el.removeAttribute("data-wf-selected"));
    const id = latest.current.selectedSectionId;
    if (id === null) return null;
    const el = Array.from(d.querySelectorAll<HTMLElement>("[data-wf-section]")).find((e) => e.dataset.wfSection === id) ?? null;
    el?.setAttribute("data-wf-selected", "");
    return el;
  }, []);

  /** Bring the live iframe document in line with the latest document without reloading it. */
  const patch = useCallback(() => {
    const d = frameDoc();
    if (!d) return;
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
    // A panel edit deleted or moved the section being edited inline: stop editing first, so the
    // editing state never points at a detached (or relocated, no longer focused) element.
    const editing = editingRef.current;
    if (editing) {
      const before = [...existing.keys()].filter((id) => wanted.has(id));
      const after = parts.sections.map((s) => s.id).filter((id) => existing.has(id));
      if (!wanted.has(editing.sectionId) || before.indexOf(editing.sectionId) !== after.indexOf(editing.sectionId)) {
        editingRef.current = null;
        editing.el.removeAttribute("contenteditable");
        d.getSelection()?.removeAllRanges();
        rendered.html.delete(editing.sectionId); // re-render it from the document below
      }
    }
    const editingId = editingRef.current?.sectionId ?? null;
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
      if (el && id !== editingId && rendered.html.get(id) !== html) {
        const fresh = build(html);
        if (fresh) {
          el.replaceWith(fresh);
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
    markSelection();
  }, [markSelection]);

  /**
   * Stop editing. The section was frozen while editing, so it is re-rendered from the document.
   * `deferPatch`: when editing ends because a click inside the frame moved focus (blur fires on
   * mousedown), re-rendering now would detach the element under the pointer and swallow the click
   * (e.g. on another field of the same section), so the catch-up waits until the click is handled.
   */
  const endEditing = useCallback(
    (opts?: { deferPatch?: boolean }) => {
      const editing = editingRef.current;
      if (!editing) return;
      editingRef.current = null;
      editing.el.removeAttribute("contenteditable");
      editing.el.ownerDocument.getSelection()?.removeAllRanges();
      renderedRef.current.html.delete(editing.sectionId); // force a re-render from the document
      if (opts?.deferPatch) catchUpRef.current = true;
      else patch();
    },
    [patch],
  );

  const flushCatchUp = useCallback(() => {
    if (!catchUpRef.current) return;
    catchUpRef.current = false;
    patch();
  }, [patch]);

  /** Load a whole new frame document from the latest document. */
  const writeDocument = useCallback(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const { siteId: site, doc: current, pageId: page } = latest.current;
    editingRef.current = null;
    loadedRef.current = false;
    pointerDownRef.current = false;
    catchUpRef.current = false;
    const opts = previewOptions(site);
    pendingRef.current = renderPreviewParts(current, page, opts);
    iframe.setAttribute("srcdoc", renderPreviewHtml(current, page, opts));
  }, []);

  // A fresh document on mount and on page change; everything else is patched in place.
  useLayoutEffect(() => {
    repairsRef.current = 0;
    writeDocument();
  }, [siteId, pageId, writeDocument]);

  useEffect(() => {
    patch();
  }, [doc, patch]);

  useEffect(() => {
    const el = markSelection();
    if (el && !fromCanvasRef.current) el.scrollIntoView({ block: "nearest" });
    fromCanvasRef.current = false;
  }, [selectedSectionId, markSelection]);

  useEffect(() => {
    if (loadedRef.current) applyScale();
  }, [scale, applyScale]);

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
      }
      return;
    }
    repairsRef.current = 0;
    loadedRef.current = true;
    applyScale();
    renderedRef.current = { css: parts.css, html: new Map(parts.sections.map((s) => [s.id, s.html])) };

    /** The field under `target` that can be edited in place, or null (e.g. an image). */
    const inlineField = (target: Element | null, section: HTMLElement): HTMLElement | null => {
      const el = target?.closest<HTMLElement>("[data-wf-field]") ?? null;
      if (!el || !section.contains(el)) return null;
      const { doc: current, pageId: page } = latest.current;
      const field = fieldOf(current, page, section.dataset.wfSection ?? "", el.dataset.wfField ?? "");
      return isInlineText(el, field, el.dataset.wfField ?? "") ? el : null;
    };

    const startEditing = (el: HTMLElement, sectionId: string, e: MouseEvent) => {
      const path = el.dataset.wfField ?? "";
      const { doc: current, pageId: page } = latest.current;
      const multiline = fieldOf(current, page, sectionId, path)?.kind === "textarea";
      const original = fieldValue(current, page, sectionId, path) ?? readText(el);
      editingRef.current = { el, sectionId, path, multiline, original, changed: false };
      el.setAttribute("contenteditable", "plaintext-only");
      el.setAttribute("spellcheck", "true");
      el.focus({ preventScroll: true });
      placeCaret(d, el, e.clientX, e.clientY);
    };

    d.addEventListener(
      "mousedown",
      () => {
        pointerDownRef.current = true;
      },
      true,
    );
    d.addEventListener("mouseup", () => {
      pointerDownRef.current = false;
      // The click (if any) is dispatched right after mouseup; catch up once it has been handled.
      setTimeout(flushCatchUp, 0);
    });

    d.addEventListener("click", (e) => {
      const target = asElement(e.target);
      // No navigation and no form submission; menu toggles (<summary>) still open and close.
      if (!target?.closest("summary")) e.preventDefault();
      const editing = editingRef.current;
      if (editing && target && editing.el.contains(target)) return;
      const section = target?.closest<HTMLElement>("[data-wf-section]") ?? null;
      if (!section) {
        endEditing();
        latest.current.onSelect(null);
        return;
      }
      const id = section.dataset.wfSection ?? "";
      const field = inlineField(target, section);
      if (field && id === latest.current.selectedSectionId) {
        endEditing();
        startEditing(field, id, e);
        return;
      }
      endEditing();
      if (id !== latest.current.selectedSectionId) {
        fromCanvasRef.current = true;
        latest.current.onSelect(id);
      }
    });
    d.addEventListener("auxclick", (e) => e.preventDefault());
    d.addEventListener("submit", (e) => e.preventDefault());
    d.addEventListener("dragstart", (e) => e.preventDefault());

    d.addEventListener("input", (e) => {
      const editing = editingRef.current;
      if (!editing || e.target !== editing.el) return;
      const text = readText(editing.el);
      editing.changed = true;
      latest.current.onInlineEdit(editing.sectionId, editing.path, editing.multiline ? text : text.replace(/\r?\n/g, " "));
    });

    d.addEventListener("keydown", (e) => {
      const editing = editingRef.current;
      if (editing && e.target === editing.el) {
        if (e.key === "Escape") {
          // Escape reverts: put the value from edit start back (same coalesce key, so a quick
          // revert folds into the typing step), then stop editing.
          e.preventDefault();
          if (editing.changed) latest.current.onInlineEdit(editing.sectionId, editing.path, editing.original);
          endEditing();
          editing.el.blur();
        } else if (e.key === "Enter" && !editing.multiline && !e.isComposing) {
          e.preventDefault();
          endEditing();
          editing.el.blur();
        }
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
      }
    });

    d.addEventListener(
      "blur",
      (e) => {
        if (editingRef.current && e.target === editingRef.current.el) endEditing({ deferPatch: pointerDownRef.current });
      },
      true,
    );

    patch();
    const el = markSelection();
    el?.scrollIntoView({ block: "nearest" });
  }, [applyScale, endEditing, flushCatchUp, markSelection, patch, writeDocument]);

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

  const frameHeight = box.height > 0 ? box.height : 600;
  const page = doc.pages.find((p) => p.id === pageId);
  const isEmpty = page !== undefined && page.sections.length === 0;
  const percent = Math.round(scale * 100);

  return (
    <div className={`canvas canvas--${device}`}>
      <div className="canvas__stage" ref={stageRef}>
        <div
          className="canvas__device"
          style={{ width: deviceWidth * scale, height: frameHeight }}
          data-device={device}
        >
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
          {isEmpty && (
            <div className="canvas__empty">
              <h2 className="canvas__empty-title">This page is empty</h2>
              <p className="canvas__empty-text">Add a section to start building it.</p>
              <button type="button" className="btn btn--primary" onClick={onAddSection} disabled={!onAddSection}>
                <Plus size={14} aria-hidden="true" />
                Add a section
              </button>
            </div>
          )}
        </div>
      </div>
      <p className="canvas__caption">
        {DEVICE_LABELS[device]}, {deviceWidth} px wide{percent < 100 ? `, shown at ${percent}%` : ""}
      </p>
    </div>
  );
}
