import { createContext, createElement, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { mediaFileName, parseMediaSrc } from "@webfy/schema";
import { safeImageSrc } from "@webfy/renderer";
import { ApiError, deleteMedia, listMedia, mediaBase, uploadMedia, type MediaItem } from "../../lib/api";
import { errorMessage } from "../../lib/errors";
import { ImageError, imageErrorMessage, prepareImage } from "../../lib/images";

export type MediaStatus = "loading" | "ready" | "error";
export type UploadEntry = { id: number; name: string; state: "preparing" | "uploading" | "done" | "error"; message?: string };

export type Media = {
  items: MediaItem[];
  status: MediaStatus;
  uploads: UploadEntry[];
  /** Fetches the library the first time it is needed (and again after a failed fetch). */
  load(): void;
  upload(files: File[]): Promise<MediaItem[]>;
  remove(id: string): Promise<void>;
};

export type MediaContextValue = Media & { siteId: string; isDemo: boolean };

function uploadMessage(err: unknown, isDemo: boolean): string {
  if (err instanceof ImageError) return imageErrorMessage(err.code);
  if (err instanceof ApiError) {
    if (err.code === "media_limit")
      return isDemo ? "Demo sites can hold up to 20 images." : "You've reached the image limit for this site.";
    if (err.code === "invalid_upload") return "This image couldn't be uploaded. Try a smaller or differently shaped image.";
    if (err.code === "media_too_large") return "This image is too large to upload, even after resizing.";
    return errorMessage(err.code);
  }
  return errorMessage("unknown");
}

/** Thrown by `remove` when the latest edits could not be saved first. */
export class UnsavedChangesError extends Error {
  constructor(conflict = false) {
    super(
      conflict
        ? "This site was changed elsewhere. Reload the editor before deleting images."
        : "Save your changes before deleting images.",
    );
  }
}

let nextUploadId = 1;

/**
 * The site's media library: fetched once per editor session, on first use. Uploads run one at a
 * time, in the order they were started; each new image goes to the front of the list.
 */
export function useMedia(siteId: string, opts: { isDemo?: boolean; flush?: () => Promise<boolean>; saveStatus?: string } = {}): Media {
  const isDemo = opts.isDemo ?? false;
  const flushRef = useRef(opts.flush);
  flushRef.current = opts.flush;
  const conflictRef = useRef(false);
  conflictRef.current = opts.saveStatus === "conflict";
  const [items, setItems] = useState<MediaItem[]>([]);
  const [status, setStatus] = useState<MediaStatus>("loading");
  const [uploads, setUploads] = useState<UploadEntry[]>([]);
  const loadingRef = useRef<"idle" | "busy" | "done">("idle");
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  const pendingRef = useRef(0); // upload batches started and not yet finished

  const load = useCallback(() => {
    if (loadingRef.current !== "idle") return;
    loadingRef.current = "busy";
    setStatus("loading");
    listMedia(siteId).then(
      (list) => {
        loadingRef.current = "done";
        // Keep anything uploaded while the list was on its way.
        setItems((prev) => [...prev, ...list.filter((m) => !prev.some((p) => p.id === m.id))]);
        setStatus("ready");
      },
      () => {
        loadingRef.current = "idle";
        setStatus("error");
      },
    );
  }, [siteId]);

  const upload = useCallback(
    (files: File[]): Promise<MediaItem[]> => {
      const entries: UploadEntry[] = files.map((f) => ({ id: nextUploadId++, name: f.name, state: "preparing" }));
      // A new batch replaces the finished one's progress; a batch queued behind a running one joins it.
      // Read the ref now: React may run the updater later, after pendingRef has changed.
      const joining = pendingRef.current > 0;
      setUploads((prev) => (joining ? [...prev, ...entries] : entries));
      pendingRef.current++;
      const patch = (id: number, next: Partial<UploadEntry>) =>
        setUploads((prev) => prev.map((u) => (u.id === id ? { ...u, ...next } : u)));

      const run = queueRef.current.then(async () => {
        const done: MediaItem[] = [];
        for (const [i, file] of files.entries()) {
          const id = entries[i]!.id;
          try {
            patch(id, { state: "preparing" });
            const prepared = await prepareImage(file);
            patch(id, { state: "uploading" });
            const item = await uploadMedia(siteId, prepared);
            setItems((prev) => [item, ...prev.filter((m) => m.id !== item.id)]);
            patch(id, { state: "done" });
            done.push(item);
          } catch (err) {
            patch(id, { state: "error", message: uploadMessage(err, isDemo) });
          }
        }
        return done;
      });
      queueRef.current = run.finally(() => {
        pendingRef.current--;
      });
      return run;
    },
    [siteId, isDemo],
  );

  const remove = useCallback(
    async (id: string) => {
      // Save pending edits first: the server refuses to delete an image its saved document still uses.
      // If they cannot be saved, the server would check a stale document, so do not delete.
      if (flushRef.current && !(await flushRef.current())) throw new UnsavedChangesError(conflictRef.current);
      await deleteMedia(siteId, id);
      setItems((prev) => prev.filter((m) => m.id !== id));
    },
    [siteId],
  );

  return useMemo(() => ({ items, status, uploads, load, upload, remove }), [items, status, uploads, load, upload, remove]);
}

const MediaContext = createContext<MediaContextValue | null>(null);

export function MediaProvider({
  siteId,
  isDemo,
  flush,
  saveStatus,
  children,
}: {
  siteId: string;
  isDemo: boolean;
  /** Saves pending edits; called before a delete. */
  flush?: () => Promise<boolean>;
  /** The autosave status; a conflict changes the message when a delete is refused. */
  saveStatus?: string;
  children: ReactNode;
}) {
  const media = useMedia(siteId, { isDemo, flush, saveStatus });
  const value = useMemo(() => ({ ...media, siteId, isDemo }), [media, siteId, isDemo]);
  return createElement(MediaContext.Provider, { value }, children);
}

export function useMediaContext(): MediaContextValue {
  const ctx = useContext(MediaContext);
  if (!ctx) throw new Error("useMediaContext needs a MediaProvider");
  return ctx;
}

/** URL of a library item's smallest variant. */
export function thumbUrl(siteId: string, item: Pick<MediaItem, "id" | "ext" | "widths" | "width">): string {
  const w = item.widths.length > 0 ? Math.min(...item.widths) : item.width;
  return `${mediaBase(siteId)}/${mediaFileName(item.id, w, item.ext)}`;
}

/**
 * Preview URL for an image prop: the smallest known variant of a `/media/` image from the media
 * host, an `https://` link as it is, and `null` for anything the site would not show.
 */
export function previewUrl(siteId: string, img: { src?: unknown; widths?: unknown }): string | null {
  const src = safeImageSrc(img.src);
  if (!src) return null;
  const media = parseMediaSrc(src);
  if (!media) return src;
  const widths = Array.isArray(img.widths) ? img.widths.filter((w): w is number => typeof w === "number" && w > 0) : [];
  return thumbUrl(siteId, { id: media.id, ext: media.ext, widths, width: media.width });
}
