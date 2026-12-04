import { mediaFileName } from "@webfy/schema";
import { mediaBase, type MediaItem } from "../src/lib/api";

/** A library item whose id is `n` repeated as 24 hex chars. */
export function item(n: number, opts: Partial<MediaItem> = {}): MediaItem {
  const id = String(n % 10).repeat(24);
  const widths = opts.widths ?? [480, 960];
  const ext = opts.ext ?? "webp";
  const top = widths[widths.length - 1]!;
  return {
    id,
    ext,
    width: top,
    height: Math.round(top * 0.75),
    widths,
    bytes: 1000 * n,
    createdAt: 1_700_000_000_000 - n,
    src: `/media/${mediaFileName(id, top, ext)}`,
    ...opts,
  };
}

/** URL of the item's smallest variant, as the library thumbnails use. */
export const thumbOf = (m: MediaItem) => `${mediaBase("s1")}/${mediaFileName(m.id, Math.min(...m.widths), m.ext)}`;

export function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

export const flush = () => new Promise((r) => setTimeout(r, 0));
