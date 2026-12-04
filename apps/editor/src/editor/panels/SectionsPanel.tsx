import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type Modifier,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, Copy, GripVertical, Plus, Trash2 } from "lucide-react";
import type { SectionType } from "@webfy/renderer";
import type { Section, SiteDocument } from "@webfy/schema";
import { addSection, duplicateSection, moveSection, removeSection } from "../ops";
import type { Editor, Selection } from "../useEditor";
import AddSectionDialog from "./AddSectionDialog";
import RowMenu from "./RowMenu";
import { SectionIcon, sectionLabel, variantName } from "./sectionMeta";
import "./panels.css";

type Props = {
  doc: SiteDocument;
  selection: Selection;
  apply: Editor["apply"];
  select: Editor["select"];
  /** Controlled dialog state, so the canvas empty state can open the same picker. Uncontrolled when omitted. */
  dialogOpen?: boolean;
  onDialogOpenChange?: (open: boolean) => void;
};

const lockToVerticalAxis: Modifier = ({ transform }) => ({ ...transform, x: 0 });

const INSTRUCTIONS =
  "To reorder a section, press Space or Enter on its handle. Use the up and down arrow keys to move it, " +
  "Space or Enter to drop it in its new place, or Escape to cancel.";

export default function SectionsPanel({ doc, selection, apply, select, dialogOpen, onDialogOpenChange }: Props) {
  const headingId = useId();
  const [ownOpen, setOwnOpen] = useState(false);
  const open = dialogOpen ?? ownOpen;
  const setOpen = (v: boolean) => (onDialogOpenChange ? onDialogOpenChange(v) : setOwnOpen(v));
  const [message, setMessage] = useState("");
  const focusRowRef = useRef<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const page = doc.pages.find((p) => p.id === selection.pageId);
  const sections = page?.sections ?? [];
  const pageId = page?.id ?? selection.pageId;
  const ids = sections.map((s) => s.id);
  const n = sections.length;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // After a delete, keep keyboard users in the list: focus the row that took the deleted one's place.
  useEffect(() => {
    const id = focusRowRef.current;
    if (id === null) return;
    focusRowRef.current = null;
    listRef.current?.querySelector<HTMLElement>(`[data-section-id="${cssEscape(id)}"] .srow__main`)?.focus();
  });

  const labelOf = (id: UniqueIdentifier) => {
    const s = sections.find((x) => x.id === id);
    return s ? sectionLabel(s.type) : "Section";
  };
  const position = (id: UniqueIdentifier | undefined) => (id === undefined ? -1 : ids.indexOf(String(id)));

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${labelOf(active.id)}. It is in position ${position(active.id) + 1} of ${n}.`,
    onDragOver: ({ active, over }) =>
      over ? `${labelOf(active.id)} is over position ${position(over.id) + 1} of ${n}.` : `${labelOf(active.id)} is no longer over the list.`,
    onDragEnd: ({ active, over }) =>
      over ? `${labelOf(active.id)} was dropped at position ${position(over.id) + 1} of ${n}.` : `${labelOf(active.id)} was dropped.`,
    onDragCancel: ({ active }) => `Reordering cancelled. ${labelOf(active.id)} is back in position ${position(active.id) + 1} of ${n}.`,
  };

  const move = (from: number, to: number) => {
    const s = sections[from];
    if (!s || to < 0 || to >= n || from === to) return;
    apply((d) => moveSection(d, pageId, from, to));
    select({ pageId, sectionId: s.id });
    return s;
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    move(position(active.id), position(over.id));
  };

  const moveFromMenu = (from: number, to: number) => {
    const s = move(from, to);
    if (s) setMessage(`${sectionLabel(s.type)} moved to position ${to + 1} of ${n}.`);
  };

  const duplicate = (s: Section) => {
    let newId = "";
    apply((d) => {
      const r = duplicateSection(d, pageId, s.id);
      newId = r.sectionId !== s.id ? r.sectionId : "";
      return r.doc;
    });
    if (newId) {
      select({ pageId, sectionId: newId });
      setMessage(`${sectionLabel(s.type)} duplicated.`);
    }
  };

  const remove = (s: Section, index: number) => {
    const neighbour = sections[index + 1] ?? sections[index - 1];
    focusRowRef.current = neighbour?.id ?? null;
    apply((d) => removeSection(d, pageId, s.id));
    setMessage(`${sectionLabel(s.type)} deleted. Undo is available.`);
  };

  const pick = (type: SectionType) => {
    const at = selection.sectionId ? ids.indexOf(selection.sectionId) : -1;
    let newId = "";
    apply((d) => {
      const r = addSection(d, pageId, type, at >= 0 ? at + 1 : undefined);
      newId = r.doc !== d ? r.sectionId : "";
      return r.doc;
    });
    setOpen(false);
    if (newId) select({ pageId, sectionId: newId });
  };

  const selectedIndex = selection.sectionId ? ids.indexOf(selection.sectionId) : -1;
  const selected = selectedIndex >= 0 ? sections[selectedIndex] : undefined;
  const hint = selected
    ? `It goes after the selected ${sectionLabel(selected.type).toLowerCase()} section.`
    : sections[n - 1]?.type === "footer"
      ? "It goes just above the footer."
      : "It goes at the end of the page.";

  return (
    <section className="lpanel__group lpanel__group--sections" aria-labelledby={headingId}>
      <header className="lpanel__head">
        <h2 id={headingId} className="lpanel__title">
          Sections
        </h2>
        {page && (
          <span className="lpanel__context" title={page.title}>
            {page.title}
          </span>
        )}
      </header>

      {n === 0 ? (
        <div className="srows-empty">
          <p className="srows-empty__title">No sections yet</p>
          <p className="srows-empty__text">Add one to start building this page.</p>
        </div>
      ) : null}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[lockToVerticalAxis]}
        onDragEnd={onDragEnd}
        accessibility={{ announcements, screenReaderInstructions: { draggable: INSTRUCTIONS } }}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <ul ref={listRef} className="srows" aria-label="Sections" hidden={n === 0}>
            {sections.map((s, i) => (
              <SortableRow
                key={s.id}
                section={s}
                handleLabel={handleLabel(sections, i)}
                index={i}
                count={n}
                selected={s.id === selection.sectionId}
                onSelect={() => select({ pageId, sectionId: s.id })}
                onMove={moveFromMenu}
                onDuplicate={() => duplicate(s)}
                onDelete={() => remove(s, i)}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>

      <button type="button" className="lpanel__add" onClick={() => setOpen(true)} disabled={!page}>
        <Plus size={15} aria-hidden="true" />
        Add section
      </button>

      <p className="sr-only" role="status" aria-live="polite">
        {message}
      </p>

      {open && <AddSectionDialog onPick={pick} onClose={() => setOpen(false)} hint={hint} />}
    </section>
  );
}

/** "Reorder Hero", or "Reorder Hero (2 of 3)" when the page has more than one section of that type. */
function handleLabel(sections: Section[], index: number): string {
  const type = sections[index]!.type;
  const same = sections.filter((s) => s.type === type);
  const label = `Reorder ${sectionLabel(type)}`;
  if (same.length < 2) return label;
  return `${label} (${same.indexOf(sections[index]!) + 1} of ${same.length})`;
}

/** `CSS.escape` (the global one; `CSS` in this file is dnd-kit's helper). */
function cssEscape(id: string): string {
  return globalThis.CSS?.escape ? globalThis.CSS.escape(id) : id.replace(/["\\]/g, "\\$&");
}

type RowProps = {
  section: Section;
  handleLabel: string;
  index: number;
  count: number;
  selected: boolean;
  onSelect: () => void;
  onMove: (from: number, to: number) => void;
  onDuplicate: () => void;
  onDelete: () => void;
};

function SortableRow({ section, handleLabel, index, count, selected, onSelect, onMove, onDuplicate, onDelete }: RowProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
  });
  const label = sectionLabel(section.type);
  const style: CSSProperties = { transform: CSS.Transform.toString(transform), transition };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === "Delete" || e.key === "Backspace") && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      if (e.repeat) return; // a held key must not chew through the neighbouring rows
      onDelete();
    }
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className="srow"
      data-selected={selected || undefined}
      data-dragging={isDragging || undefined}
      data-section-id={section.id}
      data-section-index={index}
      data-section-label={label}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        className="srow__handle"
        data-tooltip="Drag to reorder"
        data-tooltip-side="top"
        {...attributes}
        {...listeners}
        aria-label={handleLabel}
      >
        <GripVertical size={14} aria-hidden="true" />
      </button>
      <button type="button" className="srow__main" aria-current={selected ? "true" : undefined} onClick={onSelect} onKeyDown={onKeyDown}>
        <span className="srow__icon">
          <SectionIcon type={section.type} size={14} />
        </span>
        <span className="srow__label">{label}</span>
        <span className="srow__variant">{variantName(section.variant)}</span>
      </button>
      <RowMenu
        label={`Options for ${label}`}
        items={[
          { label: "Move up", icon: <ArrowUp size={15} aria-hidden="true" />, disabled: index === 0, onSelect: () => onMove(index, index - 1) },
          {
            label: "Move down",
            icon: <ArrowDown size={15} aria-hidden="true" />,
            disabled: index === count - 1,
            onSelect: () => onMove(index, index + 1),
          },
          { label: "Duplicate", icon: <Copy size={15} aria-hidden="true" />, onSelect: onDuplicate },
          { label: "Delete", icon: <Trash2 size={15} aria-hidden="true" />, danger: true, onSelect: onDelete },
        ]}
      />
    </li>
  );
}
