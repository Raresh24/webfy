# Webfy — Plan 9: Uploaded Sites and Site Deletion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a signed-in (invited) user host a static site built outside Webfy (a `.zip` or a folder of HTML/CSS/JS and assets) on `slug.webfy.page`, with versions and rollback like a built site; and let every user delete a site from the dashboard.

**Architecture:** A site gets a `kind` (`builder` | `upload`). An upload is a pending deploy: the browser unpacks the zip (or reads the folder) itself, checks every path and type against shared rules in `@webfy/schema`, then calls `POST /sites/:id/uploads` (start), `PUT /sites/:id/uploads/:uploadId/file?path=…` once per file (raw body streamed into R2 at `sites/{siteId}/deploys/{uploadId}/{path}`, quota counters bumped atomically in D1), and `POST …/finish`, which turns the upload into an ordinary `deploys` row and activates it. The sites worker serves `upload` sites case-sensitively with pretty URLs, an optional single-page-app fallback and a looser CSP that allows inline and external scripts. Deleting already exists in the API (`DELETE /sites/:id`); this plan adds the dashboard UI and makes it cover uploads.

**Tech Stack:** Existing stack (Hono, D1, R2, Vitest 4 with `@cloudflare/vitest-pool-workers`, React 19, Vite, react-router 7). One new dependency, in the editor only: `fflate` (^0.8, MIT) for unzipping in the browser. No new API dependency (the API worker is at 84% of the free-plan 3 MiB gzip limit).

**Spec:** rares's request (2026-12-19, project thread): "add the option to upload external sites, like forme-atlas and fantasy-pulse; and add an option to delete a site, I can't delete the ones already created in Webfy." Design spec: `docs/superpowers/specs/2026-12-03-platforma-site-builder-design.md` (domains, demo rules). Open items: `docs/superpowers/notes/carryover.md`.

## Findings that shaped the design

- **forme-atlas** (github.com/Raresh24/forme-atlas): 1596 files, about 25 MB without `.md`; static HTML with inline `<script>` blocks, ES modules, a service worker (`sw.js`), `fetch` of relative JSON. Its `/api/ai-status` and `/api/suggest` are Vercel functions and will not exist on Webfy; the atlas must degrade on its own. [Certain, read from the repo]
- **fantasy-pulse-fpl** (only the Netlify build exists): a Vite/React app that fetches `/fpl-api/bootstrap-static/` and `/fpl-api/fixtures/`, which Netlify proxies to the Fantasy Premier League API (that API sends no CORS headers). Static hosting cannot serve that, so on Webfy the shell loads but the data does not. A server-side proxy is out of scope (it is an open-proxy risk) and is listed under "From Plan 9 (open)". [Certain for the calls; Likely that the proxy is a Netlify rewrite]
- `DELETE /sites/:id` exists since Plan 1 and is tested; the editor has no button for it. [Certain]

## Global Constraints

- Product text (UI, errors, README, code) in English.
- Only real (invited) accounts can create upload sites. Demo users get `403 demo_limit` on every upload route and never see the upload choice.
- Limits (in `packages/schema/src/upload.ts`, used by API and editor): `UPLOAD_MAX_FILES = 2000`, `UPLOAD_MAX_BYTES = 50 * 1024 * 1024` (whole version), `UPLOAD_MAX_FILE_BYTES = 10 * 1024 * 1024`, `UPLOAD_MAX_PATH = 200` characters, `UPLOAD_MAX_DEPTH = 12` segments, `UPLOAD_SITES_PER_USER = 10`, `UPLOAD_KEEP_DEPLOYS = 5` (builder sites keep 10), `UPLOAD_PENDING_TTL_MS = 2 * 60 * 60 * 1000`.
- Allowed extensions and the Content-Type the server stores (never the client's type): `html htm` text/html; charset=utf-8, `css` text/css; charset=utf-8, `js mjs` text/javascript; charset=utf-8, `json map` application/json; charset=utf-8, `webmanifest` application/manifest+json, `txt md csv` text/plain; charset=utf-8, `xml` application/xml; charset=utf-8, `svg` image/svg+xml, `png` image/png, `jpg jpeg` image/jpeg, `gif` image/gif, `webp` image/webp, `avif` image/avif, `ico` image/x-icon, `woff2` font/woff2, `woff` font/woff, `ttf` font/ttf, `otf` font/otf, `mp4` video/mp4, `webm` video/webm, `mp3` audio/mpeg, `ogg` audio/ogg, `wav` audio/wav, `pdf` application/pdf, `wasm` application/wasm. Extension match is case-insensitive.
- Path rule: `/`-separated, no leading `/`, no empty segment, no `.` or `..`, no segment starting with `.`, each segment matches `/^[A-Za-z0-9_\-~()+@,][A-Za-z0-9_\-~()+@,. ]*$/` and does not end with a space or `.`, first segment not `_webfy` (case-insensitive), last segment has an allowed extension. Paths are case-sensitive and stored as given.
- Upload-site CSP (exact): `default-src 'self' https: data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https: blob:; style-src 'self' 'unsafe-inline' https:; img-src 'self' https: data: blob:; font-src 'self' https: data:; media-src 'self' https: data: blob:; connect-src 'self' https: wss:; frame-src https:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self' https:; frame-ancestors 'none'`. Builder sites keep their current CSP unchanged.
- The API bundle must stay under 3 MiB gzip; report the `wrangler deploy --dry-run --outdir` size at the end (Task 8).
- The published HTML of builder sites must not change (the renderer is not touched).

## Review Focus

1. **A zip whose files sit in one top folder** (`forme-atlas-main/index.html`): people zip the folder, not its contents; expect the folder to be stripped so `index.html` lands at the root. Test in Task 6.
2. **macOS junk and dotfiles** (`__MACOSX/`, `.DS_Store`, `.git/`, `node_modules/`, `_redirects`): expect them skipped and listed as skipped, not a failed upload. Test in Task 6.
3. **Zip bomb / oversized entries**: a zip declaring a 2 GB entry must be refused before inflating (fflate `filter` on `originalSize`). Test in Task 6.
4. **Upper-case or spaced file names** (`Images/Logo Final.PNG`) must be served at exactly that URL (percent-encoded) and not redirected to lower case. Test in Task 4.
5. **A second tab or a reload mid-upload**: starting a new upload for the same site discards older pending uploads; finishing a discarded upload gives `404`, and the live site is unchanged. Test in Task 3.

---

### Task 1: Shared upload rules and migration

**Files:**
- Create: `packages/schema/src/upload.ts`, `packages/schema/test/upload.test.ts`, `apps/api/migrations/0006_uploads.sql`
- Modify: `packages/schema/src/index.ts` (export `./upload`)

**Interfaces:**
- Produces (`@webfy/schema`):
  - the constants in Global Constraints, exported with those names;
  - `UPLOAD_TYPES: Record<string, string>` (extension, lower case, without dot → Content-Type);
  - `uploadContentType(path: string): string | null`;
  - `validateUploadPath(path: string): { ok: true } | { ok: false; reason: "too_long" | "too_deep" | "bad_segment" | "reserved" | "bad_type" }`;
  - `type SiteKind = "builder" | "upload"`.
- Produces (D1, migration `0006_uploads.sql`):
  ```sql
  ALTER TABLE sites ADD COLUMN kind TEXT NOT NULL DEFAULT 'builder';
  ALTER TABLE deploys ADD COLUMN spa INTEGER NOT NULL DEFAULT 0;
  CREATE TABLE uploads (
    id TEXT PRIMARY KEY,
    site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    file_count INTEGER NOT NULL DEFAULT 0,
    bytes INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX idx_uploads_site ON uploads (site_id);
  CREATE INDEX idx_uploads_created ON uploads (created_at);
  ```

- [ ] **Step 1: Write failing tests** in `upload.test.ts`:
  - `validateUploadPath` accepts `index.html`, `assets/index-QfS9_Y82.js`, `Images/Logo Final.PNG`, `demos/soft-neumorphism.html`, `data/features.json`, `manifest.webmanifest`, `sw.js`;
  - rejects with the given reason: `/index.html` bad_segment, `a//b.html` bad_segment, `../x.html` bad_segment, `a/./b.html` bad_segment, `.env` bad_segment, `.git/config` bad_segment, `a/b .html ` bad_segment, `_webfy/forms.html` reserved, `_WEBFY/x.css` reserved, `run.php` bad_type, `README` bad_type, `x\\y.html` bad_segment, `"a/".repeat(12) + "x.html"` too_deep, `"a".repeat(196) + ".html"` too_long;
  - `uploadContentType("A/B.PNG") === "image/png"`, `uploadContentType("x.wasm") === "application/wasm"`, `uploadContentType("x.exe") === null`.
- [ ] **Step 2:** `pnpm --filter @webfy/schema test` → FAIL (module missing).
- [ ] **Step 3:** Implement `upload.ts`, export it, add the migration.
- [ ] **Step 4:** `pnpm --filter @webfy/schema test` → PASS; `pnpm --filter api test` and `pnpm --filter sites test` still PASS (both apply all migrations).
- [ ] **Step 5:** Commit `feat(schema): upload path rules and migration 0006`.

### Task 2: Site kind in the sites API, guards, delete covers uploads

**Files:**
- Modify: `apps/api/src/sites/routes.ts`, `apps/api/src/publish/routes.ts`, `apps/api/src/media/routes.ts`
- Test: `apps/api/test/sites.test.ts`, `apps/api/test/publish.test.ts`, `apps/api/test/admin.test.ts`

**Interfaces:**
- Consumes: `SiteKind`, `UPLOAD_SITES_PER_USER` (Task 1).
- Produces:
  - `POST /sites` body gains `kind?: "builder" | "upload"` (default `builder`). For `upload`: demo → `403 demo_limit`; ≥ `UPLOAD_SITES_PER_USER` upload sites for this owner → `403 upload_site_limit`; `template` is ignored and `document` stores `createSiteFromTemplate("blank", name)` so nothing that parses `sites.document` breaks.
  - `SiteSummary` gains `kind: SiteKind` (every route that returns a summary, including `GET /sites`, `GET /sites/:id`, `PATCH /sites/:id/slug`).
  - For a site with `kind = 'upload'`: `PUT /sites/:id` → `409 upload_site`; `POST /sites/:id/publish` → `409 upload_site`; `POST /sites/:id/media` → `409 upload_site`.
  - `prune(env, siteId, keep: number)` (exported from `publish/routes.ts`); `publishSite` keeps calling it with 10.
  - `DELETE /sites/:id` also runs `DELETE FROM uploads WHERE site_id = ?` in its batch (its `deletePrefix("sites/{id}/")` already removes pending upload objects).

- [ ] **Step 1: Write failing tests:**
  - `sites.test.ts`: "creates an upload site" (201, `site.kind === "upload"`, the row's document parses); "demo cannot create an upload site" (403 `demo_limit`); "the 11th upload site is refused" (403 `upload_site_limit`, builder sites do not count); "list includes kind" (`builder` for a template site); "PUT on an upload site is 409 upload_site"; "delete removes pending uploads" (insert an `uploads` row and an R2 object under `sites/{id}/deploys/{uploadId}/index.html`, delete the site, both are gone).
  - `publish.test.ts`: "publish on an upload site is 409 upload_site".
  - `admin.test.ts`: "republish skips upload sites" (an upload site with an active deploy whose `document` is NULL is counted in `skipped`, not `failed`).
- [ ] **Step 2:** `pnpm --filter api test -- sites publish admin` → the new tests FAIL.
- [ ] **Step 3:** Implement. Select `s.kind` in every summary query; one helper `assertBuilder(kind)` throwing `HttpError(409, "upload_site")`.
- [ ] **Step 4:** `pnpm --filter api test` → PASS.
- [ ] **Step 5:** Commit `feat(api): site kind, upload-site guards, delete covers uploads`.

### Task 3: Upload routes and stale-upload cleanup

**Files:**
- Create: `apps/api/src/uploads/routes.ts`, `apps/api/test/uploads.test.ts`
- Modify: `apps/api/src/sites/routes.ts` (mount `uploads` like `media`), `apps/api/src/index.ts` (CSRF guard exemption), `apps/api/src/cron/cleanup.ts` (stale uploads) (the cron test lives in `uploads.test.ts`)

**Interfaces:**
- Consumes: Task 1 constants, `validateUploadPath`, `uploadContentType`; `prune`, `deployPrefix`, `deletePrefix`, `siteUrl` (Task 2 / existing).
- Produces (all behind `requireUser`, site must be owned, `kind = 'upload'` else `409 not_upload_site`, demo → `403 demo_limit`):
  - `POST /sites/:id/uploads` (JSON `{}`) → `201 { upload: { id } }`. First deletes this site's other `uploads` rows and their R2 prefixes (a new upload replaces any unfinished one).
  - `PUT /sites/:id/uploads/:uploadId/file?path=<path>` with `Content-Type: application/octet-stream` and a `Content-Length` header; body is the raw file.
    - missing/invalid `Content-Length` → `411 length_required`; `> UPLOAD_MAX_FILE_BYTES` → `413 file_too_large`; invalid path → `400 invalid_path` with `{ reason }`.
    - Reserve quota in one statement: `UPDATE uploads SET file_count = file_count + 1, bytes = bytes + ?1 WHERE id = ?2 AND site_id = ?3 AND created_at > ?4 AND file_count < ?5 AND bytes + ?1 <= ?6`. On 0 changes: no row (or expired) → `404 not_found`; else `413 upload_too_large` (bytes) or `413 too_many_files` (count).
    - Then `SITES.put(deployPrefix(siteId, uploadId) + path, c.req.raw.body, { httpMetadata: { contentType: uploadContentType(path) }, onlyIf: If-None-Match * })`. `null` result → release the reservation (decrement both counters) and `409 duplicate_path`; thrown error → release and `500 upload_failed`.
    - `204` on success.
  - `POST /sites/:id/uploads/:uploadId/finish` (JSON `{ spa?: boolean }`) → requires `index.html` at the root (`SITES.head`), else `422 missing_index`. In one D1 batch: `DELETE FROM uploads WHERE id = ? AND site_id = ?` (guard: 0 changes → `404 not_found`, nothing inserted), `INSERT INTO deploys (id, site_id, created_at, file_count, bytes, document, spa)` with `id = uploadId`, `document = NULL`, then `UPDATE sites SET active_deploy_id = ?, updated_at = ?`. Use the same strictly increasing `created_at` rule as `publishSite`. Then `prune(env, siteId, UPLOAD_KEEP_DEPLOYS)`. Returns `201 { deploy: { id, createdAt, fileCount, bytes, active: true }, url }` (same shape as publish).
  - `DELETE /sites/:id/uploads/:uploadId` → deletes the row and prefix, `204` (the Cancel button).
  - CSRF middleware in `index.ts`: also accept `PUT` on `/^\/sites\/[^/]+\/uploads\/[^/]+\/file$/` with `application/octet-stream`. The Origin check stays.
  - `cleanupStaleUploads(env, now): Promise<void>` in `cron/cleanup.ts`, called from `scheduled` next to `cleanupExpiredDemos`: up to 50 rows with `created_at < now - UPLOAD_PENDING_TTL_MS`; for each, delete the row first, then the R2 prefix (logged, never throws).
  - The batch above must also be guarded so finishing on a site deleted in between inserts nothing: put the `DELETE FROM uploads` first and make the INSERT `INSERT … SELECT … WHERE EXISTS (SELECT 1 FROM sites WHERE id = ?)`.

- [ ] **Step 1: Write failing tests** in `uploads.test.ts` (use the `realUser`/`demoUser` helpers pattern from `sites.test.ts`):
  - "full upload serves as a deploy": start, PUT `index.html` and `Images/Logo Final.PNG`, finish with `{ spa: true }` → 201, `deploy.fileCount === 2`, the deploys row has `spa = 1` and `document IS NULL`, `sites.active_deploy_id === uploadId`, the R2 object `…/Images/Logo Final.PNG` has content type `image/png`.
  - "finish without index.html is 422 missing_index" and nothing becomes active.
  - "a bad path is 400 invalid_path" (`../x.html`, reason `bad_segment`); "an .exe is 400 invalid_path" (reason `bad_type`).
  - "file over 10 MiB is 413 file_too_large" (send a `new Uint8Array(10485761)` body; the route must refuse it from the header before touching R2).
  - "quota: the 2001st file is 413 too_many_files" — set `file_count = 2000` directly in D1, then PUT.
  - "quota: total bytes over 50 MiB is 413 upload_too_large" — set `bytes` to `UPLOAD_MAX_BYTES - 1`, PUT 2 bytes.
  - "same path twice is 409 duplicate_path and the counters do not move".
  - "a new upload discards the old one": start A, PUT a file, start B, finish A → 404; A's R2 prefix is empty.
  - "demo user is 403 demo_limit"; "builder site is 409 not_upload_site"; "another user's site is 404".
  - "missing Content-Length is 411"; "PUT with application/json body type is 415".
  - "keeps 5 versions": six finished uploads leave 5 deploys rows.
  - "cancel deletes the pending upload".
  - cron test: "stale uploads are removed after 2 hours, fresh ones stay".
- [ ] **Step 2:** `pnpm --filter api test -- uploads` → FAIL.
- [ ] **Step 3:** Implement `apps/api/src/uploads/routes.ts` and the wiring.
- [ ] **Step 4:** `pnpm --filter api test` and `pnpm typecheck` → PASS.
- [ ] **Step 5:** Commit `feat(api): upload routes for static sites`.

### Task 4: Serving upload sites

**Files:**
- Modify: `apps/sites/src/index.ts`, `apps/sites/src/headers.ts`
- Test: `apps/sites/test/serve.test.ts` (new `describe("upload sites")`; extend `seedSite` with `kind` and `spa`)

**Interfaces:**
- Consumes: `UPLOAD_TYPES`/`uploadContentType` (Task 1); D1 columns `sites.kind`, `deploys.spa`.
- Produces: `UPLOAD_CSP` (exact string in Global Constraints) and `securityHeaders(extra, csp = CSP)` in `headers.ts`.
- Behaviour for `kind = 'upload'` (builder sites unchanged; the site query joins `deploys d ON d.id = s.active_deploy_id` to read `spa`):
  - Every response for the site carries `UPLOAD_CSP` (plus `X-Content-Type-Options: nosniff`, the referrer policy) and `Cache-Control: public, max-age=0, must-revalidate`; ETag/304 as for builder sites; demo flag irrelevant (no demo uploads).
  - `POST /_webfy/forms` → `405`. No `/media/` special case. No lower-case redirect: the decoded path is looked up exactly.
  - Lookup order for decoded path `p` (after the existing `..`/NUL checks): `p` ends with `/` or is empty → `p + "index.html"`. Otherwise `p` exists → serve; `p + "/index.html"` exists → `301` to `p + "/"` (segments re-encoded, query kept); `p + ".html"` exists → serve it with 200; deploy `spa = 1` and the last segment has no `.` → serve `index.html` with 200; `404.html` exists → serve it with 404; else plain `404 Not found`.
- [ ] **Step 1: Write failing tests:** seed an upload site `ext` with files `index.html`, `about/index.html`, `pricing.html`, `Images/Logo Final.PNG`, `404.html`, and a second upload site `app` with `spa = 1` and only `index.html` + `assets/app.js`. Assert: `/` is 200 index with the upload CSP header string exactly; `/Images/Logo%20Final.PNG` is 200 (not 301), content type from R2 metadata; `/images/logo%20final.png` is 404 (case-sensitive); `/about` → 301 `/about/`; `/pricing` → 200 pricing; `/missing` → 404 with the `404.html` body; on `app`, `/team/42` → 200 index, `/assets/missing.js` → 404 plain; `POST /_webfy/forms` on `ext` → 405; `/../x` → 400; and the existing builder `alice` tests still see the old CSP.
- [ ] **Step 2:** `pnpm --filter sites test` → new tests FAIL.
- [ ] **Step 3:** Implement as a separate `serveUpload(request, env, site)` function in `apps/sites/src/upload.ts` called from `index.ts` when `kind === "upload"`, so the builder path is untouched.
- [ ] **Step 4:** `pnpm --filter sites test` → PASS.
- [ ] **Step 5:** Commit `feat(sites): serve uploaded static sites`.

### Task 5: Delete a site from the dashboard

**Files:**
- Create: `apps/editor/src/components/DeleteSiteDialog.tsx`, `apps/editor/test/DeleteSiteDialog.test.tsx`
- Modify: `apps/editor/src/lib/api.ts` (`deleteSite`, `kind` on `SiteSummary`), `apps/editor/src/components/SiteSettings.tsx` (a "Delete site" danger zone), `apps/editor/src/components/SiteRow.tsx` (`onDelete` prop), `apps/editor/src/pages/Dashboard.tsx` (removes the row), `apps/editor/src/styles/app.css`
- Test: `apps/editor/test/Dashboard.test.tsx`

**Interfaces:**
- Produces: `api.deleteSite(siteId: string): Promise<void>` (`DELETE /sites/:id`); `SiteSummary.kind: "builder" | "upload"`; `<DeleteSiteDialog site={SiteSummary} onDeleted={() => void} onCancel={() => void} onUnauthorized={() => void} />` rendered in a native `<dialog>` opened with `showModal()`, like the media library.
- Copy (exact): title `Delete {name}?`; body `This deletes the site, its published pages at {host}, all versions, images and messages. It can't be undone.`; field label `Type {slug} to confirm`; buttons `Delete site` (danger, disabled until the input equals the slug exactly) and `Cancel`; error `Couldn't delete the site. Please try again.`. For demo users the field is not shown (the slug is generated) and the button is enabled.
- After success: the row disappears from the list, focus moves to the "Sites" heading, and the site count updates.
- [ ] **Step 1: Write failing tests:** the button is disabled until the slug is typed; clicking it calls `DELETE /sites/s1` and the row disappears; a 500 shows the error and keeps the row; a 401 calls `onUnauthorized`; Escape / Cancel closes without a request.
- [ ] **Step 2:** `pnpm --filter editor test -- DeleteSite Dashboard` → FAIL.
- [ ] **Step 3:** Implement (use `frontend-design:frontend-design` for the danger-zone styling; reuse existing tokens).
- [ ] **Step 4:** `pnpm --filter editor test` and `pnpm --filter editor typecheck` → PASS.
- [ ] **Step 5:** Commit `feat(editor): delete a site from the dashboard`.

### Task 6: Reading a zip or a folder in the browser

**Files:**
- Create: `apps/editor/src/lib/uploadFiles.ts`, `apps/editor/test/uploadFiles.test.ts`
- Modify: `apps/editor/package.json` (`fflate`)

**Interfaces:**
- Consumes: Task 1 rules and limits.
- Produces:
  ```ts
  export interface PickedFile { path: string; size: number; blob: Blob }
  export interface Skipped { path: string; reason: "hidden" | "unsupported" | "invalid_path" }
  export interface Collected { files: PickedFile[]; skipped: Skipped[]; bytes: number }
  export class CollectError extends Error { constructor(public code: "no_index" | "too_many_files" | "too_large" | "file_too_large" | "bad_zip" | "empty", public detail?: string) }
  export function collectFromZip(zip: Blob): Promise<Collected>;          // throws CollectError
  export function collectFromFiles(files: File[]): Promise<Collected>;    // uses webkitRelativePath, falls back to name
  export function normalizeEntries(entries: { path: string; size: number; blob: Blob }[]): Collected; // shared by both
  ```
- Rules, in order: normalise `\` to `/`; drop directory entries; skip as `hidden` any path with a segment starting with `.` or equal to `__MACOSX` or `node_modules`; if no `index.html` at the root and every remaining path starts with the same first segment that contains an `index.html`, strip that segment; skip as `unsupported` files whose extension is not allowed (this covers `_redirects`, `README`, `LICENSE`); skip as `invalid_path` files failing `validateUploadPath`; then fail with `empty`, `no_index`, `file_too_large` (detail = path), `too_many_files` or `too_large`.
- Zip reading with `fflate.unzip` and a `filter` that rejects (as `too_large` / `file_too_large`, before inflating) when an entry's `originalSize > UPLOAD_MAX_FILE_BYTES` or the running total of `originalSize` passes `UPLOAD_MAX_BYTES`; a corrupt zip → `bad_zip`.
- [ ] **Step 1: Write failing tests** (build zips in the test with `fflate.zipSync`): single top folder stripped (`site-main/index.html` → `index.html`); `__MACOSX/._index.html`, `.DS_Store`, `.git/HEAD`, `node_modules/x/index.js` skipped as hidden; `_redirects` and `README` skipped as unsupported; no root index → `no_index`; nested folder with an `index.html` but other top-level files too → not stripped → `no_index`; an entry whose declared size exceeds 10 MiB → `file_too_large` without inflating (spy: `blob` never created); a corrupt buffer → `bad_zip`; `collectFromFiles` with `webkitRelativePath` `site/index.html` strips `site/`; total of 2001 tiny files → `too_many_files`.
- [ ] **Step 2:** `pnpm --filter editor test -- uploadFiles` → FAIL.
- [ ] **Step 3:** `pnpm --filter editor add fflate@^0.8`, implement.
- [ ] **Step 4:** tests PASS; `pnpm --filter editor typecheck` PASS.
- [ ] **Step 5:** Commit `feat(editor): read uploaded zips and folders in the browser`.

### Task 7: Upload flow in the editor app

**Files:**
- Create: `apps/editor/src/pages/UploadPage.tsx`, `apps/editor/src/pages/upload.css`, `apps/editor/test/UploadPage.test.tsx`
- Modify: `apps/editor/src/App.tsx` (route `/sites/:id/upload`), `apps/editor/src/lib/api.ts`, `apps/editor/src/lib/errors.ts`, `apps/editor/src/pages/Dashboard.tsx`, `apps/editor/src/components/SiteRow.tsx`
- Test: `apps/editor/test/Dashboard.test.tsx`

**Interfaces:**
- Consumes: Task 6 `collectFromZip`, `collectFromFiles`, `Collected`, `CollectError`; Task 3 routes; Task 5 `SiteSummary.kind`.
- Produces in `api.ts`: `createSite(name, slug, template, kind?: SiteKind)`; `startUpload(siteId): Promise<{ upload: { id: string } }>`; `putUploadFile(siteId, uploadId, path, blob): Promise<void>` (raw `fetch` with `credentials: "include"`, `Content-Type: application/octet-stream`, body = blob; maps errors to `ApiError` like `request`); `finishUpload(siteId, uploadId, spa: boolean): Promise<{ deploy: Deploy; url: string }>`; `cancelUpload(siteId, uploadId): Promise<void>`; and `uploadSite(siteId, collected, spa, onProgress: (done: number, total: number) => void, signal: AbortSignal): Promise<{ deploy: Deploy; url: string }>` which runs `start`, then the PUTs with at most 4 in flight, then `finish`; on any error or abort it calls `cancelUpload` (best effort) and rethrows.
- Dashboard (non-demo only): the New site panel gets a two-option radio group `Build in the editor` / `Upload a site` above the template picker; with Upload the template picker is hidden, the hint reads `Upload a .zip or a folder with an index.html at the top. HTML, CSS, JavaScript, images, fonts and media; up to 2,000 files and 50 MB.`, the button reads `Create and upload`, and creating navigates to `/sites/:id/upload`.
- SiteRow for `kind === "upload"`: `Edit` becomes a link `Upload new version` to `/sites/:id/upload`; the Publish button and Messages link are hidden; the versions list and Restore work as before; the list is trimmed to `UPLOAD_KEEP_DEPLOYS` (5).
- UploadPage: loads the site (`GET /sites/:id`; a builder site redirects to `/sites/:id/edit`); a drop zone that accepts a dropped `.zip` file and two buttons `Choose .zip` (`<input type="file" accept=".zip,application/zip">`) and `Choose folder` (`<input type="file" webkitdirectory>`); after reading, a summary (`{n} files, {size}`, a collapsible `Skipped ({k})` list with path and reason), a checkbox `Single-page app (send unknown addresses to index.html)` defaulting to on when `index.html` is the only `.html` file (a typical single-page build), else off; `Upload and publish` starts `uploadSite` with a progress bar (`Uploading {done} of {total}`) and a `Cancel` button; success shows `Live at {url}` with a link and a `Back to sites` link; errors use `errorMessage` with new codes in `errors.ts`: `no_index` `There's no index.html at the top of the upload.`, `too_many_files` `Too many files: the limit is 2,000.`, `too_large` `This upload is over 50 MB.`, `file_too_large` `A file is over 10 MB: {detail}.` (format in the page), `bad_zip` `This .zip can't be read.`, `empty` `There are no files to upload.`, `upload_too_large`, `missing_index`, `duplicate_path`, `upload_failed` `The upload failed. Your live site wasn't changed. Please try again.`, `upload_site_limit` `You can have up to 10 uploaded sites.`. Leaving the page during an upload aborts it (the `AbortSignal`).
- [ ] **Step 1: Write failing tests** (mock `fetch` like the existing page tests): UploadPage with a zip of `index.html` + `app.js` shows `2 files`; `Upload and publish` sends `POST …/uploads`, two `PUT …/file?path=` with `application/octet-stream`, then `POST …/finish` with `{"spa":true}`, and shows `Live at`; a `413 upload_too_large` on a PUT shows the message and calls `DELETE …/uploads/{id}`; a zip without index shows the `no_index` message and no request is sent; Dashboard: choosing `Upload a site` hides the template picker and creating navigates to `/sites/:id/upload` with `kind: "upload"` in the body; an upload SiteRow shows `Upload new version` and no Publish button; demo users see no radio group.
- [ ] **Step 2:** `pnpm --filter editor test -- UploadPage Dashboard` → FAIL.
- [ ] **Step 3:** Implement (use `frontend-design:frontend-design`; reuse `panel`, `btn`, `field` classes and the media library's drop-zone look).
- [ ] **Step 4:** `pnpm --filter editor test`, `pnpm typecheck` → PASS.
- [ ] **Step 5:** Commit `feat(editor): upload a static site`.

### Task 8: Smoke test, docs, carry-over, bundle size

**Files:**
- Modify: `apps/editor/e2e/editor_smoke.py`, `apps/editor/e2e/README.md`, `README.md`, `docs/SETUP.md` (only if a command changed), `docs/superpowers/notes/carryover.md`
- [ ] **Step 1:** Extend the smoke test (mock API): on the dashboard, choose `Upload a site`, create, land on the upload page, pick a small zip built in the script (`index.html`, `style.css`), upload, see `Live at`; back on the dashboard, open Settings of a site, delete it by typing its slug, and check the row is gone. Run `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers pnpm --filter editor e2e` → all checks pass; restore `docs/images/*.png` if they changed.
- [ ] **Step 2:** README: a short "Upload a site" feature paragraph (what is allowed, limits, that server-side functions and proxies like Netlify `_redirects` are not supported). `e2e/README.md`: list the new steps.
- [ ] **Step 3:** carryover.md: "Done in Plan 9" and "From Plan 9 (open)" with at least: fantasy-pulse needs the `/fpl-api/*` proxy (not supported; options: a narrow allow-listed proxy for one upstream, or the app fetching a static snapshot); forme-atlas's `/api/*` AI functions do not run; uploaded sites run arbitrary JavaScript on `*.webfy.page`, which makes the Public Suffix List item more pressing before outside users; `_redirects`/`_headers` are ignored; a file PUT racing a site delete can leave orphan R2 objects (only reachable by nobody, cleaned only manually); deploys of upload sites have no `document`, so Republish skips them by design.
- [ ] **Step 4:** Bundle check: `cd apps/api && npx wrangler deploy --dry-run --outdir /tmp/api-out --env production` and report the upload and gzip sizes against 3072 KiB; `pnpm test` and `pnpm typecheck` at the root → PASS.
- [ ] **Step 5:** Commit `docs: Plan 9 uploads and delete`.
