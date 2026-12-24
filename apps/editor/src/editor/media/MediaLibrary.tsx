import { useEffect, useId, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Check, ImageOff, ImageUp, LoaderCircle, RotateCw, Trash2, TriangleAlert, X } from "lucide-react";
import { ApiError, type MediaItem } from "../../lib/api";
import { errorMessage } from "../../lib/errors";
import { useBackdropClose } from "../panels/useBackdropClose";
import { thumbUrl, UnsavedChangesError, useMediaContext, type UploadEntry } from "./useMedia";
import "../panels/panels.css";
import "./media.css";

type Props = {
  open: boolean;
  /** `single` picks one image ("Use image"), `multiple` picks several in the order they were selected. */
  mode: "single" | "multiple";
  /** Most images `multiple` may pick, e.g. the free slots left in a gallery. */
  limit?: number;
  onPick: (items: MediaItem[]) => void;
  onClose: () => void;
};

const ACCEPT = "image/jpeg,image/png,image/webp,image/avif,image/gif";
const FOCUSABLE = 'button:not(:disabled), [href], input:not(:disabled), [tabindex]:not([tabindex="-1"])';
const DELETE_WARNING = "Delete this image? Pages that still use it will show nothing, and older published versions that use it lose it.";

const STATE_TEXT: Record<UploadEntry["state"], string> = {
  preparing: "Preparing…",
  uploading: "Uploading…",
  done: "Added",
  error: "",
};

export default function MediaLibrary(props: Props) {
  return props.open ? <LibraryDialog {...props} /> : null;
}

function deleteMessage(err: unknown): string {
  if (err instanceof UnsavedChangesError) return err.message;
  if (err instanceof ApiError && (err.status === 409 || err.code === "media_in_use"))
    return "This image is used on a page. Remove it there first.";
  return err instanceof ApiError ? errorMessage(err.code) : errorMessage("unknown");
}

function LibraryDialog({ mode, limit, onPick, onClose }: Props) {
  const media = useMediaContext();
  const { items, status, uploads, load, upload, remove, siteId } = media;
  const titleId = useId();
  const hintId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLUListElement>(null);
  const mounted = useRef(true);
  const backdrop = useBackdropClose(onClose);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const max = mode === "single" ? 1 : Math.max(0, limit ?? Infinity);
  const full = mode === "multiple" && selected.length >= max;

  useEffect(() => load(), [load]);

  // Focus the upload control on open; give focus back to whatever opened the library on close.
  useEffect(() => {
    mounted.current = true;
    const opener = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => {
      mounted.current = false;
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  // Forget selections of images that were deleted.
  useEffect(() => {
    setSelected((prev) => {
      const next = prev.filter((id) => items.some((m) => m.id === id));
      return next.length === prev.length ? prev : next;
    });
  }, [items]);

  const toggle = (id: string) => {
    setDeleteError(null);
    if (mode === "single") return setSelected([id]);
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < max ? [...prev, id] : prev));
  };

  const addFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setDeleteError(null);
    const added = await upload(files);
    if (!mounted.current || added.length === 0) return;
    // Select what just arrived, newest first, as far as the limit allows.
    const ids = added.map((m) => m.id).reverse();
    if (mode === "single") setSelected([ids[0]!]);
    else setSelected((prev) => [...prev, ...ids.filter((id) => !prev.includes(id))].slice(0, max));
  };

  // Handled on the whole modal: a file dropped anywhere (even on the backdrop) must never make the
  // browser open it in place of the editor. Drops inside the dialog upload.
  const onDragOver = (e: DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer?.types ?? []).includes("Files");
    const inside = dialogRef.current?.contains(e.target as Node) ?? false;
    if (e.dataTransfer) e.dataTransfer.dropEffect = files && inside ? "copy" : "none";
    setDragging(files && inside);
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (!dialogRef.current?.contains(e.target as Node)) return;
    void addFiles(Array.from(e.dataTransfer?.files ?? []));
  };

  const focusTile = (index: number) => {
    const tiles = gridRef.current?.querySelectorAll<HTMLElement>(".media-tile__pick");
    if (!tiles || tiles.length === 0) return inputRef.current?.focus();
    tiles[Math.min(index, tiles.length - 1)]?.focus();
  };

  const confirmDelete = async () => {
    const id = confirming;
    if (!id) return;
    const index = items.findIndex((m) => m.id === id);
    setDeleting(true);
    try {
      await remove(id);
      if (!mounted.current) return;
      setConfirming(null);
      requestAnimationFrame(() => focusTile(index));
    } catch (err) {
      if (!mounted.current) return;
      setConfirming(null);
      setDeleteError(deleteMessage(err));
      requestAnimationFrame(() => focusTile(index));
    } finally {
      if (mounted.current) setDeleting(false);
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const els = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    if (els.length === 0) return;
    const first = els[0]!;
    const last = els[els.length - 1]!;
    const active = document.activeElement;
    if (e.shiftKey && (active === first || !dialogRef.current?.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !dialogRef.current?.contains(active))) {
      e.preventDefault();
      first.focus();
    }
  };

  const picked = selected.map((id) => items.find((m) => m.id === id)).filter((m): m is MediaItem => m !== undefined);
  const pickLabel =
    mode === "single"
      ? "Use image"
      : picked.length === 0
        ? "Add images"
        : `Add ${picked.length} ${picked.length === 1 ? "image" : "images"}`;
  const confirmIndex = confirming ? items.findIndex((m) => m.id === confirming) : -1;
  const visibleUploads = uploads.filter((u) => u.state !== "done");

  return createPortal(
    <div
      className="modal"
      {...backdrop}
      onDragOver={onDragOver}
      onDragLeave={(e) => {
        if (!dialogRef.current?.contains(e.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={onDrop}
    >
      <div
        ref={dialogRef}
        className="modal__dialog media-lib"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={hintId}
        onKeyDown={onKeyDown}
      >
        <header className="modal__head">
          <div>
            <h2 id={titleId} className="modal__title">
              Media library
            </h2>
            <p id={hintId} className="modal__hint">
              {mode === "single"
                ? "Choose an image, or upload a new one."
                : Number.isFinite(max)
                  ? `Choose up to ${max} ${max === 1 ? "image" : "images"}, in the order they should appear.`
                  : "Choose images in the order they should appear."}
            </p>
          </div>
          <button type="button" className="icon-btn" aria-label="Close" data-tooltip="Close (Esc)" onClick={onClose}>
            <X size={16} aria-hidden="true" />
          </button>
        </header>

        <div className="media-lib__bar">
          <label className="btn btn--sm media-lib__upload">
            <ImageUp size={14} aria-hidden="true" />
            Upload images
            <input
              ref={inputRef}
              className="sr-only"
              type="file"
              accept={ACCEPT}
              multiple
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                e.target.value = "";
                void addFiles(files);
              }}
            />
          </label>
          <span className="media-lib__formats">JPG, PNG, WebP, AVIF or GIF, up to 15 MB each</span>
        </div>

        <ul className="media-lib__uploads" role="status" aria-live="polite">
          {visibleUploads.map((u) => (
            <li key={u.id} className="media-upload" data-state={u.state}>
              {u.state === "error" ? (
                <TriangleAlert size={14} className="media-upload__icon" aria-hidden="true" />
              ) : (
                <LoaderCircle size={14} className="media-upload__icon media-upload__icon--spin" aria-hidden="true" />
              )}
              <span className="media-upload__name">{u.name}</span>{" "}
              <span className="media-upload__state">{u.state === "error" ? u.message : STATE_TEXT[u.state]}</span>
            </li>
          ))}
        </ul>

        <div
          className="media-lib__body"
          data-dropzone
          data-dragging={dragging || undefined}
        >
          {status === "error" && items.length === 0 ? (
            <div className="media-lib__empty">
              <ImageOff size={22} aria-hidden="true" />
              <p className="media-lib__empty-title">Your images couldn't be loaded.</p>
              <button type="button" className="btn btn--sm" onClick={load}>
                <RotateCw size={13} aria-hidden="true" />
                Try again
              </button>
            </div>
          ) : status === "loading" && items.length === 0 ? (
            <p className="media-lib__loading" aria-busy="true">
              Loading images…
            </p>
          ) : items.length === 0 ? (
            <div className="media-lib__empty">
              <ImageUp size={22} aria-hidden="true" />
              <p className="media-lib__empty-title">No images yet</p>
              <p className="media-lib__empty-text">Drop images here, or use Upload images.</p>
            </div>
          ) : (
            <ul ref={gridRef} className="media-lib__grid" aria-label="Images">
              {items.map((m, i) => {
                const order = selected.indexOf(m.id);
                const on = order >= 0;
                return (
                  <li key={m.id} className="media-tile" data-selected={on || undefined}>
                    <button
                      type="button"
                      className="media-tile__pick"
                      aria-label={`Image ${i + 1}, ${m.width} × ${m.height}`}
                      aria-pressed={on}
                      disabled={!on && full}
                      onClick={() => toggle(m.id)}
                      onDoubleClick={() => {
                        if (mode === "single") onPick([m]);
                      }}
                    >
                      <img src={thumbUrl(siteId, m)} alt="" width={m.width} height={m.height} loading="lazy" decoding="async" />
                      {on && (
                        <span className="media-tile__badge" aria-hidden="true">
                          {mode === "multiple" ? order + 1 : <Check size={13} strokeWidth={3} />}
                        </span>
                      )}
                      {m.ext === "gif" && (
                        <span className="media-tile__tag" aria-hidden="true">
                          GIF
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      className="icon-btn media-tile__delete"
                      aria-label={`Delete image ${i + 1}`}
                      data-tooltip="Delete"
                      onClick={() => {
                        setDeleteError(null);
                        setConfirming(m.id);
                      }}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {dragging && (
            <div className="media-lib__drop" aria-hidden="true">
              <ImageUp size={22} />
              Drop to upload
            </div>
          )}
        </div>

        <footer className="media-lib__foot">
          {confirming && confirmIndex >= 0 ? (
            <DeleteConfirm
              label={`Delete image ${confirmIndex + 1}`}
              busy={deleting}
              onCancel={() => {
                setConfirming(null);
                requestAnimationFrame(() => focusTile(confirmIndex));
              }}
              onConfirm={() => void confirmDelete()}
            />
          ) : (
            <>
              {deleteError ? (
                <p className="media-lib__error" role="alert">
                  <TriangleAlert size={14} aria-hidden="true" />
                  {deleteError}
                </p>
              ) : (
                <p className="media-lib__count">
                  {mode === "multiple" && picked.length > 0
                    ? `${picked.length} selected`
                    : `${items.length} ${items.length === 1 ? "image" : "images"}`}
                </p>
              )}
              <div className="media-lib__actions">
                <button type="button" className="btn btn--sm btn--ghost" onClick={onClose}>
                  Cancel
                </button>
                <button type="button" className="btn btn--sm btn--primary" disabled={picked.length === 0} onClick={() => onPick(picked)}>
                  {pickLabel}
                </button>
              </div>
            </>
          )}
        </footer>
      </div>
    </div>,
    document.body,
  );
}

function DeleteConfirm({
  label,
  busy,
  onCancel,
  onConfirm,
}: {
  label: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const textId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => cancelRef.current?.focus(), []);
  return (
    <div
      className="media-confirm"
      role="group"
      aria-label={label}
      aria-describedby={textId}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          onCancel();
        }
      }}
    >
      <p id={textId} className="media-confirm__text">
        {DELETE_WARNING}
      </p>
      <div className="media-lib__actions">
        <button ref={cancelRef} type="button" className="btn btn--sm btn--ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="btn btn--sm btn--danger" disabled={busy} onClick={onConfirm}>
          <Trash2 size={13} aria-hidden="true" />
          Delete
        </button>
      </div>
    </div>
  );
}
