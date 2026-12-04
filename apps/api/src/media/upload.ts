import type { MediaExt } from "@webfy/schema";
import { HttpError } from "../errors";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
export const MAX_FILE_BYTES = 3 * 1024 * 1024;
export const MAX_FILES = 5;
const MAX_DIMENSION = 10_000;

export type UploadReason = "no_files" | "too_many_files" | "file_too_large" | "bad_type" | "mixed_types" | "bad_widths";

export type ParsedUpload = {
  width: number;
  height: number;
  ext: MediaExt;
  contentType: string;
  /** Ascending by width; the last entry is the original (largest) variant. */
  files: { width: number; bytes: Uint8Array }[];
};

const invalid = (reason: UploadReason) => new HttpError(400, "invalid_upload", { reason });

const FILE_FIELD_RE = /^w([1-9][0-9]{1,4})$/;
const INT_RE = /^[1-9][0-9]{0,4}$/;

const startsWith = (b: Uint8Array, sig: readonly number[], at = 0) =>
  b.length >= at + sig.length && sig.every((v, i) => b[at + i] === v);
const ascii = (s: string) => Array.from(s, (ch) => ch.charCodeAt(0));
const RIFF = ascii("RIFF");
const WEBP = ascii("WEBP");
const GIF87 = ascii("GIF87a");
const GIF89 = ascii("GIF89a");
const JPEG = [0xff, 0xd8, 0xff];

/** The image type, from magic bytes only (client file names and content types are ignored). */
export function sniffImage(b: Uint8Array): { ext: MediaExt; contentType: string } | null {
  if (startsWith(b, RIFF) && startsWith(b, WEBP, 8)) return { ext: "webp", contentType: "image/webp" };
  if (startsWith(b, JPEG)) return { ext: "jpg", contentType: "image/jpeg" };
  if (startsWith(b, GIF87) || startsWith(b, GIF89)) return { ext: "gif", contentType: "image/gif" };
  return null;
}

function dimension(v: File | string | null): number | null {
  if (typeof v !== "string" || !INT_RE.test(v)) return null;
  const n = Number(v);
  return n >= 1 && n <= MAX_DIMENSION ? n : null;
}

/** Validates an upload form: `width`, `height` and 1–5 files named `w{width}` (one for a GIF), all of one image type. */
export async function parseUpload(form: FormData): Promise<ParsedUpload> {
  const entries: { width: number; file: File }[] = [];
  let badField = false;
  for (const [name, value] of form.entries()) {
    if (name === "width" || name === "height") continue;
    const m = FILE_FIELD_RE.exec(name);
    if (!m || typeof value === "string") {
      badField = true;
      continue;
    }
    entries.push({ width: Number(m[1]), file: value });
  }

  if (entries.length === 0) throw invalid("no_files");
  if (entries.length > MAX_FILES) throw invalid("too_many_files");
  if (entries.some((e) => e.file.size > MAX_FILE_BYTES)) throw invalid("file_too_large");

  const files: ParsedUpload["files"] = [];
  let type: { ext: MediaExt; contentType: string } | null = null;
  for (const e of entries) {
    const bytes = new Uint8Array(await e.file.arrayBuffer());
    const t = sniffImage(bytes);
    if (!t) throw invalid("bad_type");
    if (type && type.ext !== t.ext) throw invalid("mixed_types");
    type = t;
    files.push({ width: e.width, bytes });
  }
  // GIFs are stored as uploaded (one variant at their own width) so their animation survives.
  if (type!.ext === "gif" && files.length !== 1) throw invalid("too_many_files");

  const width = dimension(form.get("width"));
  const height = dimension(form.get("height"));
  files.sort((a, b) => a.width - b.width);
  const widths = files.map((f) => f.width);
  if (
    badField ||
    width === null ||
    height === null ||
    new Set(widths).size !== widths.length ||
    widths[widths.length - 1] !== width
  ) {
    throw invalid("bad_widths");
  }

  return { width, height, ext: type!.ext, contentType: type!.contentType, files };
}

/** First 24 lowercase hex chars of SHA-256. */
export async function mediaId(bytes: Uint8Array): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  let hex = "";
  for (const b of digest.subarray(0, 12)) hex += b.toString(16).padStart(2, "0");
  return hex;
}
