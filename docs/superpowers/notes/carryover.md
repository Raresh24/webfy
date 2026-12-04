# Carry-over notes

Decisions and open items each later plan must pick up, grouped by the plan that should do them.

## From Plan 1 (Foundation)

### Done in Plan 2
- Session cookie is `__Host-webfy_session`; the Origin + JSON content-type guard is on mutating routes.
- Demo cleanup deletes deploy rows and R2 objects under `sites/{siteId}/`, and the sites worker stops serving deleted or expired demo slugs.
- Page-slug rules: unique slugs per site, exactly one home page (`""`), `assets` reserved.
- The test-only `/health/echo` route is gated by `ENABLE_TEST_ROUTES`; the API no longer has a `ROOT_DOMAIN` at all.
- Vitest versions aligned; `@cloudflare/vitest-plugin` is used.

### Still open
- Buy the domain and move editor and API to `app.` and `api.` on it. Until then login on the deployed editor does not work (cross-site cookie).
- At the first production deploy: measure login CPU time with `wrangler tail --env production`; on error 1102 switch to Workers Paid ($5/month). Do not lower PBKDF2 iterations. Verify the cookie flow in Safari (only Chrome was tested).
- Done in Plan 3: Hono `HTTPException` is mapped in the error handler; the site document is capped at 512 KiB (`document_too_large`); an expired demo user on the dashboard's first load is sent to `/try`.
- Plan 5: store a SHA-256 of session ids instead of the raw id; make the demo rate limit atomic.

## From Plan 2 (Renderer and publishing)

### Done in the Plan 2 fix wave
- Inline markdown parsing is linear time and the text `body` is capped at 10,000 characters.
- Navbar brand href is escaped; section ids are unique across a site.
- Prune never deletes the currently active deploy (checked in the same SQL statement) and deletes the D1 row before the R2 objects; `deletePrefix` requires a trailing `/` and cannot loop forever.
- `sites` and `publish` routes share one router, so the session is looked up once per request.
- Sites worker: expired demo sites stop serving at once; HEAD uses `head()`.
- Editor: "Published X" follows a Restore.

### Done in Plan 3 (editor)
- `aria-current` on the navbar without a trailing slash.
- Use `String(k)` for path segments in error paths.
- Add a hostile `seo.description` test.
- `title.min(1)` on pages.
- Cross-disable Publish and Restore while either is running.
- Trim the local versions list to 10 after a publish.
- Restore error copy (a dedicated message instead of the generic one).
- Absolute-time tooltip on relative times.
- Preview and iframe rules from the final review:
  - the preview iframe uses `sandbox` without `allow-scripts`;
  - each section renders a single root element;
  - add `fields` metadata to `SectionDefinition` so the editor can build forms;
  - invalid sections render as placeholders in the preview;
  - split `renderSiteCss` so the preview can reuse it;
  - per-section style overrides go through CSS selectors, never `style=`.
- `HTTPException` mapping together with `bodyLimit`.

### From Plan 3

- **Verify the editor in Safari.** Only Chromium was tested (the container has no WebKit). Check inline editing (`contenteditable="plaintext-only"`), drag reordering, the keyboard shortcuts and the preview iframe, and log in with the cookie flow at the same time.
- **Image uploads (Plan 4)** replace the image URL field in the inspector.
- **Editor polish backlog (from the Plan 3 final review, none blocking):**
  - In Safari, check that blur-to-close on the add-page field keeps its error, and that inspector drafts refresh when undo changes the value under a focused field.
  - Keyboard focus is lost after a page delete. In the links list, focus doesn't follow a moved row. Two sections of the same type both get the label "Reorder Hero"; add their position.
  - An inline field emptied to "" collapses and can't be clicked in the preview. Give `[data-wf-field]:empty` a min-height in `PREVIEW_CSS`.
  - The save-status live region wraps its buttons and announces every save. Narrow it to a visually hidden text span.
  - When the editor unmounts, a 401 on its last save still triggers the auth redirect. Guard it with the disposed flag.
  - "Reset to defaults" shows raw zod messages. An empty link href gives no warning. A `too_large` status is cleared by the next keystroke.
  - Fold the three "demo ended / unauthorized" navigation copies (Dashboard, SiteRow, EditorPage) into one helper.
  - Test debt:
    - no test for `HTTPException` → `http_<status>`;
    - no test that Register clears the demo flag;
    - no test for a navLinks list over 8 entries;
    - `replaceSectionProps` needs a test that its input is unchanged;
    - Delete inside an input;
    - the wf-bg class across all section variants.
  - Check control border contrast against WCAG 1.4.11. `slugifyPage` drops letters with no NFKD decomposition (ß, ø, ł).
- **Smoke test is Chromium only and not in CI.** `pnpm --filter editor e2e` needs Playwright for Python and a browser; wire it into CI when a runner with browsers exists.
- **Not tested:** touch devices and screen readers (the editor is desktop-first; under 900 px it only shows a notice).

### Done in Plan 4 (media)
- Images have their own URL allow-list: `https:` and `/media/` only.
- Media lives at `sites/{siteId}/media/{id}-{width}.{ext}`, outside `deploys/`, with lowercase file names; gif, avif and woff2 content types and dotted directory names are handled.
- Fonts are self-hosted (Inter, Source Serif 4, JetBrains Mono), only the faces a theme uses are published.
- Image uploads replaced the image URL field in the inspector.
- Plan 3 polish backlog, done: `[data-wf-field]:empty` min-height in `PREVIEW_CSS`; numbered drag-handle labels ("Reorder Hero (1 of 2)"); save-status live region narrowed to a visually hidden text span; no auth redirect after unmount; `slugifyPage` folds ß, ø and ł; navbar links capped at 8. Test debt: `HTTPException` mapping, Register clearing the demo flag, `navLinks` over 8, `replaceSectionProps` immutability.
- Media polish, done: lightbox focuses Close, closes on outside clicks, clears the old image; carousel honours reduced motion; video titles are trimmed; one- and two-item card and testimonial grids leave no empty columns; the media library catches drops anywhere in the dialog; delete flushes autosave first; GIF uploads take exactly one file; demo detection uses the `demo-` slug.

### From Plan 4 (open)
- **Safari check of uploads.** Test the media library in Safari: canvas resizing, WebP encoding and the JPEG fallback (browsers that cannot encode WebP return PNG, which triggers the JPEG fallback), AVIF decoding, drag and drop, and the lightbox `<dialog>`. Only Chromium was tested.
- **Firefox downscale quality.** Canvas downscaling in Firefox can look softer for large reductions (for example 24 MP to 480 px). Look at real photos; step the resize down in halves if needed.
- **Atomic quotas.** The image quota check and the insert are separate statements, so parallel uploads can overshoot by a few. Make it one conditional INSERT (same family as the Plan 5 atomic rate limit).
- **Delete races.** Delete checks the saved document, so a picture added in an unsaved edit can be deleted (the editor flushes autosave first, but another tab or a publish in between is not covered). Images referenced only by older deploys can break on a rollback; the delete dialog says so.
- **Vimeo unlisted links.** Unlisted videos need the `?h=` hash, which the embed URL does not carry yet; those links do not play.
- **Embeds and consent.** YouTube and Vimeo load inside the visitor's browser on first view with no consent step. Revisit if a cookie banner is ever added.
- **Smoke test.** The upload flow runs against a mock API, so the real multipart limits and R2 are covered only by the API tests. A run against `wrangler dev` would close that gap.

### Plan 5 (forms and hardening)
- Forms are handled on the site's own origin in the sites worker (`POST /_webfy/forms`), not cross-origin to the API. The CSP's `form-action 'self'` and `connect-src` would block a cross-origin post.
- Use `If-None-Match: *` for conditional writes.
- Send the CSP on plain 404 pages too.
- Compute expired demo ids once per cleanup run.
- Add a test with a real (non-demo) user against `is_demo`.
- Deferral log level.
- Hashed session ids (see Plan 1).
- Atomic demo rate limit (see Plan 1).

### Domain
- Before buying, decide whether user sites live on a separate registrable domain (like `github.io` or `vercel.app`) so one user's site can never share cookies or reputation with the app. It costs a second domain.
- Restore vs prune race: make activate `UPDATE ... WHERE EXISTS (SELECT 1 FROM deploys WHERE id=? AND site_id=?)` and 404 on 0 changes; add unauthenticated 401 tests for publish/deploys routes.

