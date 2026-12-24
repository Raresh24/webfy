import { unzip } from "fflate";
import {
  UPLOAD_MAX_BYTES,
  UPLOAD_MAX_FILE_BYTES,
  UPLOAD_MAX_FILES,
  uploadContentType,
  validateUploadPath,
} from "@webfy/schema";

export interface PickedFile {
  path: string;
  size: number;
  blob: Blob;
}
export interface Skipped {
  path: string;
  reason: "hidden" | "unsupported" | "invalid_path";
}
export interface Collected {
  files: PickedFile[];
  skipped: Skipped[];
  bytes: number;
}

export class CollectError extends Error {
  constructor(
    public code: "no_index" | "too_many_files" | "too_large" | "file_too_large" | "bad_zip" | "empty",
    public detail?: string,
  ) {
    super(detail ? `${code}: ${detail}` : code);
    this.name = "CollectError";
  }
}

// Created once at load; stands in for entries that are skipped and never inflated.
const EMPTY = new Blob([]);

function readBytes(b: Blob): Promise<Uint8Array> {
  if (typeof b.arrayBuffer === "function") return b.arrayBuffer().then((x) => new Uint8Array(x));
  // FileReader fallback: covers browsers without Blob.arrayBuffer (older Safari) and jsdom.
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(new Uint8Array(r.result as ArrayBuffer));
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(b);
  });
}

/** Forward slashes, and accents in one form (macOS stores "î" as "i" plus a combining mark). */
function normalizePath(p: string): string {
  return p.replace(/\\/g, "/").normalize("NFC");
}

/**
 * macOS writes UTF-8 names into a zip without setting the flag that says so; fflate then returns
 * one character per byte ("Ã®" for "î"). Names whose bytes are valid UTF-8 are read as UTF-8.
 */
function repairZipName(name: string): string {
  if (!/[\x80-\xff]/.test(name) || /[^\x00-\xff]/.test(name)) return name;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(name, (c) => c.charCodeAt(0)));
  } catch {
    return name;
  }
}

function isHidden(path: string): boolean {
  return path
    .split("/")
    .some((s) => s.startsWith(".") || s === "__MACOSX" || s === "node_modules");
}

export function normalizeEntries(
  entries: { path: string; size: number; blob: Blob }[],
): Collected {
  const skipped: Skipped[] = [];
  let live: PickedFile[] = [];
  for (const e of entries) {
    const path = normalizePath(e.path);
    if (path.endsWith("/")) continue;
    if (isHidden(path)) skipped.push({ path, reason: "hidden" });
    else live.push({ path, size: e.size, blob: e.blob });
  }

  if (!live.some((f) => f.path === "index.html")) {
    const first = live[0]?.path.split("/")[0];
    if (
      first &&
      live.every((f) => f.path.includes("/") && f.path.split("/")[0] === first) &&
      live.some((f) => f.path === `${first}/index.html`)
    ) {
      live = live.map((f) => ({ ...f, path: f.path.slice(first.length + 1) }));
    }
  }

  const files: PickedFile[] = [];
  const seen = new Set<string>();
  for (const f of live) {
    if (seen.has(f.path)) {
      skipped.push({ path: f.path, reason: "invalid_path" });
      continue;
    }
    seen.add(f.path);
    if (uploadContentType(f.path) === null) skipped.push({ path: f.path, reason: "unsupported" });
    else if (!validateUploadPath(f.path).ok) skipped.push({ path: f.path, reason: "invalid_path" });
    else files.push(f);
  }

  if (files.length === 0) throw new CollectError("empty");
  if (!files.some((f) => f.path === "index.html")) throw new CollectError("no_index");
  const big = files.find((f) => f.size > UPLOAD_MAX_FILE_BYTES);
  if (big) throw new CollectError("file_too_large", big.path);
  if (files.length > UPLOAD_MAX_FILES) throw new CollectError("too_many_files");
  const bytes = files.reduce((n, f) => n + f.size, 0);
  if (bytes > UPLOAD_MAX_BYTES) throw new CollectError("too_large");
  return { files, skipped, bytes };
}

export async function collectFromFiles(files: File[]): Promise<Collected> {
  return normalizeEntries(
    files.map((f) => ({ path: f.webkitRelativePath || f.name, size: f.size, blob: f })),
  );
}

export async function collectFromZip(zip: Blob): Promise<Collected> {
  // Memory cap: refuse before reading the archive into memory.
  if (zip.size > 4 * UPLOAD_MAX_BYTES) throw new CollectError("too_large");
  const data = await readBytes(zip);
  let declared = 0;
  let overBudget = false;
  const listed: { raw: string; path: string; size: number }[] = [];

  const result = await new Promise<Record<string, Uint8Array>>((resolve, reject) => {
    try {
      unzip(
        data,
        {
          // Limit failures are not thrown here: oversized entries are left uninflated
          // (placeholder with the declared size) so normalizeEntries can apply the
          // folder-path check order and ignore entries whose path is skipped anyway.
          filter(file) {
            const name = normalizePath(repairZipName(file.name));
            listed.push({ raw: file.name, path: name, size: file.originalSize });
            if (name.endsWith("/") || isHidden(name) || uploadContentType(name) === null) {
              return false;
            }
            if (file.originalSize > UPLOAD_MAX_FILE_BYTES) return false;
            if (declared + file.originalSize > UPLOAD_MAX_BYTES) {
              overBudget = true;
              return false;
            }
            declared += file.originalSize;
            return true;
          },
        },
        (err, out) => (err ? reject(err) : resolve(out)),
      );
    } catch (e) {
      reject(e);
    }
  }).catch(() => {
    throw new CollectError("bad_zip");
  });

  const entries = listed
    .filter((f) => !f.path.endsWith("/"))
    .map(({ raw, path, size }) => {
      const bytes = result[raw];
      return bytes
        ? { path, size: bytes.length, blob: new Blob([bytes as BlobPart]) }
        : { path, size, blob: EMPTY };
    });
  const out = normalizeEntries(entries);
  // A kept file that was left uninflated because the declared total ran over budget.
  if (overBudget && out.files.some((f) => f.blob === EMPTY && f.size > 0)) {
    throw new CollectError("too_large");
  }
  return out;
}
