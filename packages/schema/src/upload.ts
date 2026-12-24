export const UPLOAD_MAX_FILES = 2000;
export const UPLOAD_MAX_BYTES = 50 * 1024 * 1024;
export const UPLOAD_MAX_FILE_BYTES = 25 * 1024 * 1024;
export const UPLOAD_MAX_PATH = 200;
export const UPLOAD_MAX_DEPTH = 12;
export const UPLOAD_SITES_PER_USER = 10;
export const UPLOAD_KEEP_DEPLOYS = 5;
export const UPLOAD_PENDING_TTL_MS = 2 * 60 * 60 * 1000;

export type SiteKind = "builder" | "upload";

const TEXT = "; charset=utf-8";

/** Lower-case extension (no dot) to the Content-Type the server stores. */
export const UPLOAD_TYPES: Record<string, string> = {
  html: `text/html${TEXT}`,
  htm: `text/html${TEXT}`,
  css: `text/css${TEXT}`,
  js: `text/javascript${TEXT}`,
  mjs: `text/javascript${TEXT}`,
  json: `application/json${TEXT}`,
  map: `application/json${TEXT}`,
  webmanifest: "application/manifest+json",
  txt: `text/plain${TEXT}`,
  md: `text/plain${TEXT}`,
  csv: `text/plain${TEXT}`,
  xml: `application/xml${TEXT}`,
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
  ico: "image/x-icon",
  woff2: "font/woff2",
  woff: "font/woff",
  ttf: "font/ttf",
  otf: "font/otf",
  mp4: "video/mp4",
  webm: "video/webm",
  mp3: "audio/mpeg",
  ogg: "audio/ogg",
  wav: "audio/wav",
  m4a: "audio/mp4",
  aac: "audio/aac",
  flac: "audio/flac",
  oga: "audio/ogg",
  opus: "audio/ogg",
  weba: "audio/webm",
  pdf: "application/pdf",
  wasm: "application/wasm",
};

// Letters and digits of any script, emoji, and punctuation that is common in file names. Left out
// on purpose: characters with a meaning in URLs or HTML (# ? % : < > " \), controls, bidi marks.
const SEGMENT_RE =
  /^[\p{L}\p{N}\p{Extended_Pictographic}_\-~()+@,'’‘“”–—…·•°・&!=;$[\]][\p{L}\p{M}\p{N}\p{Extended_Pictographic}_\-~()+@,'’‘“”–—…·•°・&!=;$[\]. ]*$/u;
// Characters that draw nothing, some of which count as letters. U+FE0F only styles an emoji.
const INVISIBLE_RE = /(?!\uFE0F)\p{Default_Ignorable_Code_Point}/u;

/** Content-Type for the file's extension (case-insensitive), or null when not allowed. */
export function uploadContentType(path: string): string | null {
  const name = path.slice(path.lastIndexOf("/") + 1);
  const dot = name.lastIndexOf(".");
  if (dot < 0) return null;
  const ext = name.slice(dot + 1).toLowerCase();
  return Object.prototype.hasOwnProperty.call(UPLOAD_TYPES, ext) ? UPLOAD_TYPES[ext]! : null;
}

export type UploadPathResult =
  | { ok: true }
  | { ok: false; reason: "too_long" | "too_deep" | "bad_segment" | "reserved" | "bad_type" };

export function validateUploadPath(path: string): UploadPathResult {
  if (path.length > UPLOAD_MAX_PATH) return { ok: false, reason: "too_long" };
  // One spelling per name: "î" can also be "i" plus a combining mark, which is a different R2 key.
  if (path !== path.normalize("NFC")) return { ok: false, reason: "bad_segment" };
  const segments = path.split("/");
  if (segments.length > UPLOAD_MAX_DEPTH) return { ok: false, reason: "too_deep" };
  for (const s of segments) {
    if (!SEGMENT_RE.test(s) || INVISIBLE_RE.test(s) || s.endsWith(" ") || s.endsWith(".")) {
      return { ok: false, reason: "bad_segment" };
    }
  }
  if (segments[0]!.toLowerCase() === "_webfy") return { ok: false, reason: "reserved" };
  if (uploadContentType(path) === null) return { ok: false, reason: "bad_type" };
  return { ok: true };
}
