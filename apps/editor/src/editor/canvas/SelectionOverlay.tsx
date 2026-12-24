import { useCallback, useEffect, useLayoutEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Copy, GripVertical, Plus, Trash2 } from "lucide-react";
import type { Section } from "@webfy/schema";
import { sectionLabel } from "../panels/sectionMeta";
import { findElement, findSection, visibleRect } from "./frameDom";
import { BAR_HEIGHT, barTop, type Rect } from "./geometry";
import type { DragMarks } from "./useCanvasDrag";
import "./canvas.css";

type Props = {
  frameDoc: () => Document | null;
  scale: () => number;
  marks: DragMarks;
  /** Whether a text is being written in; its own outline shows then. */
  isWriting: () => boolean;
  /** Filled with the function that draws the overlay at once. */
  redrawRef: { current: () => void };
  sections: Section[];
  selectedSectionId: string | null;
  selectedElement: string | null;
  hoveredSectionId: string | null;
  /** Element of the frame under the pointer; `redraw` after changing it. */
  hoveredElement: { current: HTMLElement | null };
  onHoverControls: (inside: boolean) => void;
  onHandleDown: (e: PointerEvent, sectionId: string) => void;
  onMoveSection: (from: number, to: number) => void;
  onDuplicateSection: (sectionId: string) => void;
  onDeleteSection: (sectionId: string) => void;
  onAddAfter: (sectionId: string) => void;
  /** Computed font size of the selected text, in frame px; null for anything else. */
  onMeasure?: (sizePx: number | null) => void;
  /**
   * Controls for the selected element. They live in a box that covers it on screen, with `data-side="below"` when
   * there is no room above it.
   */
  elementControls?: ReactNode;
};

/** Room above an element that its controls need, in screen px. */
const CONTROLS_ROOM = 48;

/**
 * Outlines, guides and section controls drawn over the preview, in the parent page. Positions are written straight
 * to the nodes, only when they change.
 */
export default function SelectionOverlay(props: Props) {
  const { selectedSectionId, hoveredSectionId, sections } = props;
  const latest = useRef(props);
  latest.current = props;
  const rootRef = useRef<HTMLDivElement>(null);
  const node = useRef<Record<string, HTMLElement | null>>({});
  const drawn = useRef(new WeakMap<HTMLElement, string>());
  const measured = useRef<number | null>(null);
  const set = (name: string) => (el: HTMLElement | null) => {
    node.current[name] = el;
  };

  const place = useCallback((name: string, box: Partial<Rect> | null) => {
    const el = node.current[name];
    if (!el) return;
    const key = box ? [box.left, box.top, box.width, box.height].map((n) => (n === undefined ? "" : Math.round(n * 10) / 10)).join() : "none";
    if (drawn.current.get(el) === key) return;
    drawn.current.set(el, key);
    el.hidden = !box;
    if (!box) return;
    for (const side of ["left", "top", "width", "height"] as const) {
      const n = box[side];
      if (n !== undefined) el.style[side] = `${Math.round(n * 10) / 10}px`;
    }
  }, []);

  const redraw = useCallback(() => {
    const { frameDoc, scale: getScale, marks, isWriting, selectedSectionId: sectionId, selectedElement, hoveredElement, hoveredSectionId: hovered, onMeasure } = latest.current;
    const d = frameDoc();
    const scale = getScale();
    const view = { width: (d?.defaultView?.innerWidth ?? 0) * scale, height: (d?.defaultView?.innerHeight ?? 0) * scale };
    const onScreen = (r: Rect): Rect => ({ left: r.left * scale, top: r.top * scale, width: r.width * scale, height: r.height * scale });
    const dragging = marks.dragging;
    rootRef.current?.toggleAttribute("data-dragging", dragging !== null);

    const section = d && findSection(d, sectionId);
    const box = section && onScreen(section.getBoundingClientRect());
    const top = box && !dragging ? barTop(box.top, box.top + box.height, view.height) : null;
    place("bar", top === null ? null : { top });

    const el = section && selectedElement !== null ? findElement(section, selectedElement) : null;
    const rect = el && onScreen(visibleRect(el));
    // A dragged item has a shadow instead: the outline would hide the drop line.
    place("element", rect && rect.width > 0 && !isWriting() && dragging !== "item" ? rect : null);
    const over = hoveredElement.current;
    const same = over !== null && over === el;
    place("hover", over?.isConnected && !same && !dragging && !over.hasAttribute("contenteditable") ? onScreen(visibleRect(over)) : null);
    const inView = rect && rect.width > 0 && !dragging && rect.top + rect.height > 0 && rect.top < view.height ? rect : null;
    place("controls", inView);
    if (inView) {
      const side = inView.top < CONTROLS_ROOM ? "below" : "above";
      const controls = node.current.controls;
      if (controls && controls.dataset.side !== side) controls.dataset.side = side;
    }
    const size = el?.dataset.wfField !== undefined ? parseFloat(d?.defaultView?.getComputedStyle(el).fontSize ?? "") : NaN;
    const next = Number.isFinite(size) ? size : null;
    if (next !== measured.current) {
      measured.current = next;
      onMeasure?.(next);
    }

    const plus = (name: string, id: string | null) => {
      const s = d && !dragging ? findSection(d, id) : null;
      const bottom = s ? s.getBoundingClientRect().bottom * scale : -1;
      // The end of the page: keep the whole button in the frame.
      place(name, bottom < 0 || bottom > view.height + 1 ? null : { top: Math.min(bottom, view.height - 14) });
    };
    plus("plusSelected", sectionId);
    plus("plusHovered", hovered === sectionId ? null : hovered);

    const { guides, line } = marks;
    const area = guides && onScreen(guides.section);
    for (const i of [0, 1, 2]) {
      const x = guides?.x[i];
      const y = guides?.y[i];
      place(`x${i}`, area && x !== undefined ? { left: x * scale, top: area.top, height: area.height } : null);
      place(`y${i}`, area && y !== undefined ? { left: area.left, top: y * scale, width: area.width } : null);
    }
    const l = line && onScreen(line);
    // 4 px thick, centred on the place, and never cut off at the edge of the frame.
    const inside = (n: number, max: number) => Math.max(0, Math.min(n - 2, max - 4));
    place(
      "line",
      l && (l.width === 0 ? { left: inside(l.left, view.width), top: l.top, width: 4, height: l.height } : { ...l, top: inside(l.top, view.height), height: 4 }),
    );
  }, [place]);

  props.redrawRef.current = redraw;
  useLayoutEffect(redraw);

  // Follow scrolling, fonts and pictures that load, and edits, for as long as something is selected.
  const active = selectedSectionId !== null;
  useEffect(() => {
    if (!active) return;
    let id = requestAnimationFrame(function loop() {
      redraw();
      id = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(id);
  }, [active, redraw]);

  const index = sections.findIndex((s) => s.id === selectedSectionId);
  const selected = sections[index];
  const hovered = sections.find((s) => s.id === hoveredSectionId);
  const hover = { onPointerEnter: () => props.onHoverControls(true), onPointerLeave: () => props.onHoverControls(false) };

  const plusButton = (name: string, section: Section | undefined) => (
    <div ref={set(name)} className="overlay__plus" hidden {...hover}>
      {section && (
        <button
          type="button"
          className="overlay__add"
          aria-label={`Add a section after ${sectionLabel(section.type)}`}
          data-tooltip="Add a section here"
          data-tooltip-side="top"
          onClick={() => props.onAddAfter(section.id)}
        >
          <Plus size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );

  return (
    <div ref={rootRef} className="overlay">
      <div className="overlay__marks" aria-hidden="true">
        <div ref={set("hover")} className="overlay__hover" hidden />
        <div ref={set("element")} className="overlay__element" hidden />
        {[0, 1, 2].map((i) => (
          <div key={`x${i}`} ref={set(`x${i}`)} className="overlay__guide overlay__guide--x" hidden />
        ))}
        {[0, 1, 2].map((i) => (
          <div key={`y${i}`} ref={set(`y${i}`)} className="overlay__guide overlay__guide--y" hidden />
        ))}
        <div ref={set("line")} className="overlay__line" hidden />
      </div>
      {plusButton("plusHovered", hovered)}
      {plusButton("plusSelected", selected)}
      <div ref={set("bar")} className="overlay__bar" style={{ height: BAR_HEIGHT }} hidden {...hover}>
        {selected && (
          <div className="overlay__tools" role="toolbar" aria-label={`${sectionLabel(selected.type)} section`}>
            <button
              type="button"
              className="overlay__btn overlay__handle"
              tabIndex={-1} // the arrows do the same from the keyboard
              aria-label={`Drag to reorder ${sectionLabel(selected.type)}`}
              data-tooltip="Drag to reorder"
              onPointerDown={(e) => props.onHandleDown(e, selected.id)}
            >
              <GripVertical size={14} aria-hidden="true" />
            </button>
            <span className="overlay__name">{sectionLabel(selected.type)}</span>
            <button
              type="button"
              className="overlay__btn"
              aria-label="Move section up"
              data-tooltip="Move up"
              disabled={index === 0}
              onClick={() => props.onMoveSection(index, index - 1)}
            >
              <ArrowUp size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="overlay__btn"
              aria-label="Move section down"
              data-tooltip="Move down"
              disabled={index === sections.length - 1}
              onClick={() => props.onMoveSection(index, index + 1)}
            >
              <ArrowDown size={14} aria-hidden="true" />
            </button>
            <button type="button" className="overlay__btn" aria-label="Duplicate section" data-tooltip="Duplicate" onClick={() => props.onDuplicateSection(selected.id)}>
              <Copy size={14} aria-hidden="true" />
            </button>
            <button type="button" className="overlay__btn" aria-label="Delete section" data-tooltip="Delete" onClick={() => props.onDeleteSection(selected.id)}>
              <Trash2 size={14} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      <div ref={set("controls")} className="overlay__controls" hidden>
        {props.elementControls}
      </div>
    </div>
  );
}
