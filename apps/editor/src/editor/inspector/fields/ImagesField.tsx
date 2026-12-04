import { useId, useState, type CSSProperties } from "react";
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
import { GripVertical, ImageOff, Plus, X } from "lucide-react";
import MediaLibrary from "../../media/MediaLibrary";
import { previewUrl, useMediaContext } from "../../media/useMedia";
import { ALT_HINT, imageFromMedia } from "./ImageField";
import { str, type FieldProps, type SetProp } from "./types";

type Img = Record<string, unknown>;

const asImages = (v: unknown): Img[] =>
  Array.isArray(v) ? v.map((x) => (typeof x === "object" && x !== null && !Array.isArray(x) ? (x as Img) : {})) : [];

const lockToVerticalAxis: Modifier = ({ transform }) => ({ ...transform, x: 0 });

const INSTRUCTIONS =
  "To reorder an image, press Space or Enter on its handle. Use the up and down arrow keys to move it, " +
  "Space or Enter to drop it in its new place, or Escape to cancel.";

const idOf = (i: number) => `image-${i}`;
const indexOf = (id: UniqueIdentifier | undefined) => (id === undefined ? -1 : Number(String(id).slice("image-".length)));

/** The gallery's image list: sortable rows with alt text and caption, filled from the media library. */
export default function ImagesField({ field, value, set }: FieldProps<"images">) {
  const { siteId } = useMediaContext();
  const legend = useId();
  const hintId = useId();
  const [libOpen, setLibOpen] = useState(false);
  const images = asImages(value);
  const n = images.length;
  const atMax = n >= field.max;
  const ids = images.map((_, i) => idOf(i));

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // Rows are named by where they were when the drag started.
  const name = (id: UniqueIdentifier) => `Image ${indexOf(id) + 1}`;
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${name(active.id)}. It is in position ${indexOf(active.id) + 1} of ${n}.`,
    onDragOver: ({ active, over }) =>
      over ? `${name(active.id)} is over position ${indexOf(over.id) + 1} of ${n}.` : `${name(active.id)} is no longer over the list.`,
    onDragEnd: ({ active, over }) =>
      over ? `${name(active.id)} was dropped at position ${indexOf(over.id) + 1} of ${n}.` : `${name(active.id)} was dropped.`,
    onDragCancel: ({ active }) => `Reordering cancelled. ${name(active.id)} is back in position ${indexOf(active.id) + 1} of ${n}.`,
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = indexOf(active.id);
    const to = indexOf(over.id);
    const next = [...images];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved!);
    set(field.key, next);
  };

  return (
    <fieldset className="insp-group" aria-labelledby={legend}>
      <div className="insp-group__head">
        <span id={legend} className="insp-label">
          {field.label}
        </span>
      </div>
      <div className="insp-list">
        {n === 0 && <p className="insp-hint">No images yet.</p>}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[lockToVerticalAxis]}
          onDragEnd={onDragEnd}
          accessibility={{ announcements, screenReaderInstructions: { draggable: INSTRUCTIONS } }}
        >
          <SortableContext items={ids} strategy={verticalListSortingStrategy}>
            <ol className="insp-list__items" hidden={n === 0}>
              {images.map((img, i) => (
                <ImageRow
                  key={i}
                  id={idOf(i)}
                  index={i}
                  path={`${field.key}.${i}`}
                  img={img}
                  thumb={previewUrl(siteId, img)}
                  altHintId={hintId}
                  set={set}
                  onRemove={() =>
                    set(
                      field.key,
                      images.filter((_, j) => j !== i),
                    )
                  }
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
        {n > 0 && (
          <p id={hintId} className="insp-hint">
            {ALT_HINT}
          </p>
        )}
        <button
          type="button"
          className="insp-add"
          disabled={atMax}
          data-tooltip={atMax ? `Up to ${field.max} images` : undefined}
          onClick={() => setLibOpen(true)}
        >
          <Plus size={14} aria-hidden="true" />
          Add images
          <span className="insp-add__count" aria-hidden="true">
            {n} of {field.max}
          </span>
        </button>
      </div>
      <MediaLibrary
        open={libOpen}
        mode="multiple"
        limit={field.max - n}
        onClose={() => setLibOpen(false)}
        onPick={(picked) => {
          setLibOpen(false);
          const added = picked.slice(0, Math.max(0, field.max - n)).map((m) => imageFromMedia(m, ""));
          if (added.length > 0) set(field.key, [...images, ...added]); // one undo step
        }}
      />
    </fieldset>
  );
}

type RowProps = {
  id: string;
  index: number;
  path: string;
  img: Img;
  thumb: string | null;
  altHintId: string;
  set: SetProp;
  onRemove: () => void;
};

function ImageRow({ id, index, path, img, thumb, altHintId, set, onRemove }: RowProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const altId = useId();
  const captionId = useId();
  const n = index + 1;
  const style: CSSProperties = { transform: CSS.Transform.toString(transform), transition };
  const caption = str(img.caption);
  return (
    <li ref={setNodeRef} style={style} className="insp-list__item img-row" data-dragging={isDragging || undefined} data-image-index={index}>
      <div className="img-row__bar">
        <button
          ref={setActivatorNodeRef}
          type="button"
          className="img-row__handle"
          data-tooltip="Drag to reorder"
          data-tooltip-side="top"
          {...attributes}
          {...listeners}
          aria-label={`Reorder image ${n}`}
        >
          <GripVertical size={14} aria-hidden="true" />
        </button>
        <span className="img-row__thumb" data-broken={thumb === null || undefined}>
          {thumb ? <img src={thumb} alt="" /> : <ImageOff size={14} aria-hidden="true" />}
        </span>
        <span className="insp-list__num">Image {n}</span>
        <button
          type="button"
          className="icon-btn insp-mini insp-mini--danger img-row__remove"
          aria-label={`Remove image ${n}`}
          data-tooltip="Remove"
          onClick={onRemove}
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="insp-link">
        <div className="insp-link__row">
          <label htmlFor={altId} className="insp-link__key">
            Alt text
          </label>
          <input
            id={altId}
            className="input insp-input"
            value={str(img.alt)}
            placeholder="What it shows"
            aria-describedby={altHintId}
            onChange={(e) => set(`${path}.alt`, e.target.value, true)}
          />
        </div>
        <div className="insp-link__row">
          <label htmlFor={captionId} className="insp-link__key">
            Caption
          </label>
          <input
            id={captionId}
            className="input insp-input"
            value={caption}
            placeholder="Optional"
            onChange={(e) => set(`${path}.caption`, e.target.value === "" ? undefined : e.target.value, true)}
          />
        </div>
      </div>
    </li>
  );
}
