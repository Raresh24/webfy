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
- Domain: done in Plan 6 (see "Done in Plan 6"); app and sites use separate domains.
- Moved to "From Plan 6 (open)": login CPU time at the first production deploy (Workers Logs). Still unchecked: the cookie flow in Safari (only Chrome was tested).
- Done in Plan 3: Hono `HTTPException` is mapped in the error handler; the site document is capped at 512 KiB (`document_too_large`); an expired demo user on the dashboard's first load is sent to `/try`.
- Done in Plan 5: session ids are stored as a SHA-256, the demo rate limit is atomic (see "Done in Plan 5").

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
- **Delete and unsaved edits.** Delete checks the saved document, so a picture added in an unsaved edit can be deleted (the editor flushes autosave first, but another tab or a publish in between is not covered). Images referenced only by older deploys can break on a rollback; the delete dialog says so. (The delete race itself is fixed in Plan 5.)
- **Embeds and consent.** YouTube and Vimeo load inside the visitor's browser on first view with no consent step. Revisit if a cookie banner is ever added.
- **Smoke test.** The upload flow runs against a mock API, so the real multipart limits and R2 are covered only by the API tests. A run against `wrangler dev` would close that gap.

### Done in Plan 5 (forms and hardening)
- Hardening:
  - Session ids are stored as a SHA-256 (migration `0004` deletes all old sessions, so everyone signs in again once).
  - The demo-start rate limit is atomic.
  - The media quota is one conditional INSERT, so parallel uploads cannot overshoot.
  - Media delete is one guarded DELETE (row before objects), so it cannot race an insert or a reference.
  - Activate is `UPDATE ... WHERE EXISTS` and 404s on 0 changes; unauthenticated 401 tests cover the publish and deploy routes.
  - R2 writes use `If-None-Match: *`.
  - Cleanup computes the expired demo ids once, also removes submissions and the form rate-limit log, and logs deferrals at warn level.
  - A test with a real (non-demo) user against `is_demo`.
- Forms: contact form section (simple and split) posts to `/_webfy/forms` on the site's own origin in the sites worker (not cross-origin to the API, which the CSP's `form-action 'self'` and `connect-src` would block). Honeypot; 5 per 10 minutes per IP and site, keyed by a hash; inbox capped at 1000 (20 for demo). Progressive JS with an inline status; without JS a 303 to a themed `/_webfy/sent/` page.
- The CSP is sent on every sites-worker response, plain 404 pages included.
- Templates: Blank, Starter, Portfolio, Business, Landing page; picker in the New site panel, and creating a site opens the editor. The site address can be changed (`PATCH /sites/:id/slug`, dashboard Settings).
- Messages: submissions API and a Messages page in the dashboard (with a count per site).
- SEO: canonical, Open Graph and Twitter tags, favicon (uploaded or a generated monogram SVG), `robots.txt`, `sitemap.xml`; inspector Site tab (name, favicon) and a social image per page.
- Unlisted Vimeo links play (the `?h=` hash is carried into the embed).
- The smoke test covers templates, the contact form and the Messages page, and produces the README screenshots.

### From Plan 5 (open)
- **No email notification for new messages.** By design for now: messages are only in the dashboard. Add a notification (email or a daily digest) if people miss messages.
- **New site aside on short viewports.** The template picker makes the aside about 690 px tall. It fits at 900 px (checked in the smoke test), but on a laptop with a shorter window the Create button needs scrolling. Check at about 700 px and consider a more compact picker (descriptions hidden) if it bothers.
- **Smoke test gaps.** It does not submit a form on a published site; that path (sites worker, D1, rate limit, 303 page) is covered only by the sites worker tests. Part of "smoke against `wrangler dev`" above.
- **Bulk delete for messages.** A spam wave can fill the 1000-message inbox; messages can only be deleted one at a time.
- **The old address can be claimed right after a move**, and there is no redirect from the old address to the new one.
- **Existing sites need a re-publish** to get the SEO tags, `robots.txt` and `sitemap.xml`; nothing does that automatically.

### Done in Plan 6 (production)
- CI on every pull request (typecheck and tests).
- `tools/`: a production config checker (`check-prod`) that runs before every deploy, and a post-deploy smoke test (`smoke`).
- The sites apex and `www` answer `308` to the app.
- `POST /admin/republish` with migration `0005` (the published snapshot is stored in `deploys.document`), and the **Republish all sites** workflow.
- The editor is a Worker with static assets (no Cloudflare Pages).
- Production config for the API, sites worker and editor (routes, `observability`, no `ENABLE_TEST_ROUTES`).
- Workflows: **Bootstrap production (run once)**, **Deploy to production** (migrations before the API, secrets through a file that is deleted), **Republish all sites**.
- The app and the sites live on separate domains (`APP_DOMAIN` and `SITES_DOMAIN`), so an abusive demo page cannot get the app's domain blocked. This closed the old "Domain" question.

### Verified after the first production deploy (2026-12-08)
- Bootstrap and Deploy runs succeed with the token permission list in SETUP.md, Part 2.
- Invite, register, login (session persists), publish and the published site on the sites domain work in production. Login runs on the Workers Free plan without error 1102, tested in Safari.

### From Plan 6 (open)
- **Editor CSP is not set.** The editor sends `x-frame-options: DENY` but no Content-Security-Policy.
- **Safari check is partly done:** login works; inline editing, drag, uploads and the contact form are still unchecked. It is now possible against production.
- **Public Suffix List.** Consider adding `SITES_DOMAIN` to the Public Suffix List once there are outside users, so browsers isolate sites from each other.
- **The smoke test does not log in.** There is no test account in production, so login and publishing are not covered after a deploy.
- **Republish skips old sites.** Sites published before migration `0005` have no stored snapshot and are skipped until they are published once more.

### Done in Plan 7 (style packs from the Forme atlas)
- Seven style packs (Neo-Brutalism, Swiss Grid, Liquid Glass, Terminal / TUI, Accessible Calm, Risograph Duotone, Editorial Magazine), each with a stylesheet, its own fonts and a contrast-checked token set. Tokens are vendored from the Forme atlas at a pinned commit.
- `tools`: `import-forme` (regenerates `forme.generated.ts`), `showcase` (a site with every section and variant, once per pack) and `tools/showcase/shoot.py` (screenshots and Forme-vs-Webfy comparisons).
- The editor's Theme tab has a Style picker (Webfy classic plus the seven packs); the editorial pack switches heroes and text sections to the `editorial` variant.
- The smoke test picks Neo-Brutalism and Editorial Magazine and checks the preview. README has a Style packs gallery; SETUP explains how to update and add packs.

### From Plan 7 (open)
- **33 more Forme styles.** About 19-21 of them are feasible with levels 1-2 (tokens and CSS). Bento, Anti-design, Isometric, Scrollytelling and Kinetic need level 3 (new markup or scripts). Conversational UI, Command palette, Data dashboard, RPG quest, Spatial, Immersive 3D and Spotlight cursor are interface patterns, not site styles.
- **Every new section type must be styled in every pack.** A section added later looks unstyled in a pack until its rules are written; the showcase shows this.
- **Pack fidelity is checked by eye.** There is no pixel test and no CI check for the pack screenshots; review `compare-<id>.png` after a change.
- **Safari check** of `backdrop-filter` (Liquid Glass) and `mix-blend-mode` (Risograph Duotone) is not done.
- **Italics are synthesised.** Pack font faces are upright only, so italics (editorial pull quotes and captions, Liquid Glass) are oblique faces made by the browser. True italics need the font pipeline (`packages/fonts/scripts/generate.mjs`).
- **Page language.** Published pages are `<html lang="en">`, so `hyphens:auto` (editorial columns) hyphenates with English rules. The page language should follow the site language.
- **Contrast fixes change some inks used for text.** Risograph's pink title becomes magenta-violet (#A53C9A); Neo-Brutalism and Swiss Grid accents are slightly darker for links. Fills keep the raw Forme inks.
- **Forme's interactive demo widgets (JS) are not ported**, by design. Some decorative details need markup hooks that sections do not have, for example a highlighted word in a headline.
- **Swiss Grid and Accessible Calm ignore some variants on purpose.** Swiss Grid renders "centered" variants flush-left, and Accessible Calm holds everything to one 680 px column, as those styles' rules say.
- **`color-mix()` has no fallback.** Safari before 16.2 drops the declarations that use it, in Liquid Glass, Terminal / TUI, Accessible Calm and Editorial Magazine.
- **Liquid Glass over the brightest orbs.** Text over the brightest orbs can drop to about 3:1, and the orb drift may cost frame rate on low-end phones.
- **Editorial layout only for existing sections.** A Hero or Text added after choosing Editorial Magazine gets the default variant, not `editorial`.
- **Existing sites change only when their owner picks a pack and publishes.** After a pack stylesheet changes, run **Republish all sites**.
