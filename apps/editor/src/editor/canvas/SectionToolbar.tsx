import type { PointerEvent, ReactNode } from "react";
import { ArrowDown, ArrowUp, Copy, GripVertical, Trash2 } from "lucide-react";
import type { Section } from "@webfy/schema";
import { SectionTile, sectionLabel } from "../panels/sectionMeta";

type Props = {
  section: Section;
  index: number;
  count: number;
  /** A press on the handle that drags the section; without it there is no handle. */
  handle?: (e: PointerEvent) => void;
  onMove: (to: number) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  /** Buttons after the others. */
  extra?: ReactNode;
};

/** What can be done with the selected section: over the page, or in the dock of a small screen. */
export default function SectionToolbar({ section, index, count, handle, onMove, onDuplicate, onDelete, extra }: Props) {
  const label = sectionLabel(section.type);
  return (
    <div className="overlay__tools" role="toolbar" aria-label={`${label} section`}>
      {handle && (
        <button
          type="button"
          className="overlay__btn overlay__handle"
          tabIndex={-1} // the arrows do the same from the keyboard
          aria-label={`Drag to reorder ${label}`}
          data-tooltip="Drag to reorder"
          onPointerDown={handle}
        >
          <GripVertical size={14} aria-hidden="true" />
        </button>
      )}
      <SectionTile type={section.type} size="sm" />
      <span className="overlay__name">{label}</span>
      <button type="button" className="overlay__btn" aria-label="Move section up" data-tooltip="Move up" disabled={index === 0} onClick={() => onMove(index - 1)}>
        <ArrowUp size={14} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="overlay__btn"
        aria-label="Move section down"
        data-tooltip="Move down"
        disabled={index === count - 1}
        onClick={() => onMove(index + 1)}
      >
        <ArrowDown size={14} aria-hidden="true" />
      </button>
      <button type="button" className="overlay__btn" aria-label="Duplicate section" data-tooltip="Duplicate" onClick={onDuplicate}>
        <Copy size={14} aria-hidden="true" />
      </button>
      <button type="button" className="overlay__btn" aria-label="Delete section" data-tooltip="Delete" onClick={onDelete}>
        <Trash2 size={14} aria-hidden="true" />
      </button>
      {extra}
    </div>
  );
}
