/** Variant widths generated for an uploaded image. */
export const MEDIA_WIDTHS = [480, 960, 1600, 2400] as const;
export const MEDIA_EXTS = ["webp", "jpg", "gif"] as const;
export type MediaExt = (typeof MEDIA_EXTS)[number];

/** `{id}-{width}.{ext}`: id is 24 lowercase hex chars, width 2 to 5 digits without a leading zero. */
export const MEDIA_FILE_RE = /^[a-f0-9]{24}-[1-9][0-9]{1,4}\.(webp|jpg|gif)$/;
/** `/media/{file}` with the same file rule. */
export const MEDIA_SRC_RE = /^\/media\/[a-f0-9]{24}-[1-9][0-9]{1,4}\.(webp|jpg|gif)$/;

const PARSE_RE = /^\/media\/([a-f0-9]{24})-([1-9][0-9]{1,4})\.(webp|jpg|gif)$/;

export function mediaFileName(id: string, width: number, ext: MediaExt): string {
  return `${id}-${width}.${ext}`;
}

export function parseMediaSrc(src: string): { id: string; width: number; ext: MediaExt } | null {
  const m = PARSE_RE.exec(src);
  if (!m) return null;
  return { id: m[1]!, width: Number(m[2]), ext: m[3] as MediaExt };
}

/** Widths to generate: ladder entries below the original, plus `min(original, 2400)`; ascending, at most 5. */
export function targetWidths(originalWidth: number): number[] {
  const widths = new Set<number>(MEDIA_WIDTHS.filter((w) => w < originalWidth));
  widths.add(Math.min(originalWidth, 2400));
  return [...widths].sort((a, b) => a - b);
}
