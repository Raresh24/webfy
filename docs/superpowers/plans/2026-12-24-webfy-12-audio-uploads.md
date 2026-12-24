# Audio in Uploaded Sites Implementation Plan (Plan 12)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A site uploaded as a .zip or folder keeps its audio files, and they play and seek on the published site, in Safari too.

**Architecture:** `mp3`, `ogg` and `wav` were already on the allow-list, but three things still broke audio: missing formats, no HTTP Range support (Safari refuses media without it; Plan 9 left it open), and file names typical for music (`It's My Life.mp3`, `Ploaie în mai.mp3`) being skipped. The allow-list and the path rule live in `packages/schema`, zip reading in the editor, Range in the sites worker's upload branch. Builder sites do not change.

**Tech Stack:** TypeScript, Zod-free helpers in `@webfy/schema`, Cloudflare Workers + R2, React editor, fflate, Vitest.

**Spec:** the request ("support audio files when uploading sites") and `docs/superpowers/notes/carryover.md`, "From Plan 9 (open)": Range support and non-ASCII file names.

## Global Constraints

- Builder sites publish and serve the same bytes and headers as before.
- The server, never the client, decides the Content-Type.
- Totals stay: 2,000 files, 50 MB per version, 200-character paths. Only the per-file limit goes from 10 MB to 25 MB (a five-minute 320 kbps mp3 is 12 MB).
- No migration, no new dependency.

## Review Focus

- Multi-range, malformed or non-byte `Range` headers: the full file with 200, never an error.
- `If-Range` from an older version of the site: the full new file, never a slice of it.
- `Range` on an address that ends in the 404 page: a normal 404.
- macOS zips: accented names in decomposed form and without the zip UTF-8 flag. The file is kept and its link works in either form.
- Names that stay forbidden: traversal, dot files, `#`, `?`, `%`, `:`, `<`, `>`, `"`, `*`, `|`, backslash, control and bidi characters.

---

### Task 1: Formats, names and size (schema, editor)

**Files:** `packages/schema/src/upload.ts`, `packages/schema/test/upload.test.ts`, `apps/editor/src/lib/uploadFiles.ts`, `apps/editor/src/lib/errors.ts`, `apps/editor/src/pages/Dashboard.tsx`, and their tests; `apps/api/test/uploads.test.ts`.

**Produces:** `UPLOAD_TYPES` with `m4a: audio/mp4`, `aac: audio/aac`, `flac: audio/flac`, `oga` and `opus: audio/ogg`, `weba: audio/webm`; `UPLOAD_MAX_FILE_BYTES = 25 * 1024 * 1024`; `validateUploadPath` that accepts Unicode letters, marks and digits plus emoji and `' ’ ‘ “ ” – — … · • ° ・ & ! [ ] = ; $`, rejects invisible characters, and rejects a path that is not in NFC as `bad_segment`.

- [x] Failing schema tests: each format's type; accepted and rejected names from Review Focus.
- [x] Implement in `upload.ts`.
- [x] Failing editor tests: a zip with `music/Ploaie în mai.mp3` whose name is NFD and has no UTF-8 flag gives the NFC path with its bytes; same for a folder; a 26 MB file is `file_too_large`.
- [x] Implement in `uploadFiles.ts`: unflagged names are decoded as UTF-8 (`filenameDecoder`; anything else is skipped and listed) and put in NFC. Copy: "A file is over 25 MB", and the dashboard hint names audio and video.
- [x] API test: PUT of `music/Ploaie în mai.m4a` stores `audio/mp4`.
- [x] Run the three packages' tests, commit.

### Task 2: Range requests (sites worker)

**Files:** create `apps/sites/src/range.ts`; modify `apps/sites/src/upload.ts`; test `apps/sites/test/serve.test.ts`.

**Produces:** `parseRange(header: string, size: number): { offset: number; length: number } | "unsatisfiable" | null` (null means: ignore the header).

- [x] Failing tests on an upload site with a 10-byte mp3: `bytes=0-1`, `bytes=4-`, `bytes=-3`, `bytes=8-99` give 206 with `Content-Range`, `Content-Length` and the right bytes; `bytes=10-` gives 416 with `Content-Range: bytes */10`; `bytes=0-1,3-4`, `bytes=5-2`, `items=0-1` give 200; matching and stale `If-Range`; `If-None-Match` wins with 304; HEAD ignores Range and sends `Accept-Ranges: bytes`; a missing file is 404; an accented name is found through its NFC and NFD address.
- [x] Implement: with a Range header the lookup uses `head()`, then one ranged or full `get()`.
- [x] Run tests and `pnpm typecheck`, commit.

### Task 3: Real playback, docs

- [x] Play and seek an uploaded audio file served by the real sites worker, in Chromium and in WebKitGTK.
- [x] README (limits, formats, test counts) and `carryover.md` (close the two Plan 9 items, note what stays open), commit.
