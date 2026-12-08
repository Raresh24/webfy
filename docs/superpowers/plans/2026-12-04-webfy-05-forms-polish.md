# Webfy — Plan 5: Forms, Templates, SEO and Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Published sites get a working contact form whose messages show up in the dashboard, new sites start from one of five templates, every published site ships real SEO (canonical, Open Graph, favicon, sitemap, robots), site settings cover name, address and favicon, and the server-side carry-over hardening (hashed sessions, atomic limits, race fixes) is done; the README becomes a portfolio page.

**Architecture:** The contact form is a new section type rendered as a plain HTML `<form method="post" action="/_webfy/forms">`; the sites worker accepts that POST on the site's own origin (CSP `form-action 'self'`), validates it, rate-limits it with one conditional INSERT, and stores it in a new D1 table `form_submissions`; a small optional script turns the post into a `fetch` with an inline status message, and without JS the worker answers `303` to a published, themed `/_webfy/sent/` page. The API gains read/delete routes for submissions and the editor gets a Messages page per site. Templates are plain functions in `@webfy/renderer` (they need the section definitions) that return a `SiteDocument`; `POST /sites` takes a `template` id. SEO data (site URL, favicon, social image) flows into `renderSite` through options and two optional schema fields, so a document without them renders exactly as before.

**Tech Stack:** Existing stack only (Hono, D1, R2, Zod 4, React 19, react-router 7, lucide-react, Vitest 4, `@cloudflare/vitest-plugin`). Web Crypto (`crypto.subtle.digest("SHA-256")`) for session and rate-limit hashes. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-03-platforma-site-builder-design.md` (sections 2 "Șabloane de pornire" and "Formulare de contact", 7 "Formulare", 8 "Dashboard", 9 step 5). Carry-over: `docs/superpowers/notes/carryover.md` — every line under "Plan 5 (forms and hardening)" is mandatory; from "From Plan 4 (open)" this plan does atomic quotas, the delete race and Vimeo unlisted links; from "Domain" it does the restore-vs-prune race and the 401 tests.

## Global Constraints

- All Plan 1–4 Global Constraints still hold. All product copy (UI, defaults, templates, README, code) is in **English**.
- **Forms (decision, replaces spec §7 "api/forms/{siteId}"):** the endpoint is `POST /_webfy/forms` on the published site's own host, served by `apps/sites`. Request body `application/x-www-form-urlencoded` only, at most **16 KiB** (`413`). Fields: `name` (trimmed, 1–100), `email` (trimmed, 3–254, `^[^\s@]+@[^\s@]+\.[^\s@]+$`), `message` (trimmed, 1–5000), `page` (`^/(?:[a-z0-9-]+/)?$`), honeypot `company_website` (must be empty).
- Form origin check: an `Origin` header that is present and not equal to the request URL's origin → `403 forbidden_origin`. A missing `Origin` is allowed.
- Honeypot filled → respond exactly like a success, store nothing.
- Form rate limit: at most **5** submissions per **10 minutes** per `(visitor IP, site)`, keyed by the first 32 hex chars of `SHA-256("{ip}|{siteId}")` (raw IPs are never stored for forms) → `429 too_many_messages`. Inbox cap: **1000** stored submissions per real site, **20** per demo site → `503 inbox_full`. Both checks are single conditional `INSERT … SELECT … WHERE (SELECT COUNT(*) …) < N` statements, never a separate read.
- Demo sites (decision, refines spec §11 "formularele din site-urile demo nu trimit nimic real"): submissions are stored so a visitor can see the feature work, under the 20 cap, and are deleted with the demo after 24 h. Nothing is ever sent anywhere (Webfy sends no email at all).
- Form responses: with `Accept` containing `application/json` → JSON `{ ok: true }` (200) or `{ error: code }`; otherwise success → `303` to `/_webfy/sent/`, errors → a small HTML page with the copy below and a "Go back" link (`javascript:` free: `href` = the validated `page`, else `/`). Every response from the sites worker, including plain-text 404/405/400 and the "not published" page, carries the site CSP, `X-Content-Type-Options: nosniff` and `Referrer-Policy`.
- Visitor-facing form copy (exact): `invalid_form` "Please fill in your name, a valid email address and a message." · `too_many_messages` "You've sent several messages in a short time. Please try again in a few minutes." · `inbox_full` "This site can't take more messages right now. Please try again later." · `forbidden_origin` / anything else "Your message couldn't be sent. Please try again." · network failure (JS) "Couldn't send your message. Check your connection and try again." · sent page heading "Thanks, your message was sent." with link "Back to the site".
- Sessions: the `sessions.id` column stores the lowercase hex SHA-256 of the cookie value; the cookie value itself is unchanged (43-char base64url of 32 random bytes). Migration `0004` deletes all existing sessions (everyone signs in again; documented in SETUP).
- Templates (spec §2: 3–5): ids `blank`, `starter`, `portfolio`, `business`, `landing`. Every template's output passes `validateForPublish`, has a home page, uses only existing section types (plus `form`), and no uploaded images (sections without an image show their placeholder art). Default for `POST /sites` without `template`: `starter`.
- SEO: `renderSite` gets `siteUrl` (absolute, no trailing slash). Every page gets `<link rel="canonical">`, `og:type=website`, `og:site_name`, `og:title`, `og:url`, `og:description` (when the page has one), `og:image` + `twitter:card=summary_large_image` when the page has a social image else `twitter:card=summary`. Every deploy gets `robots.txt` and `sitemap.xml`; demo sites: `robots.txt` is `User-agent: *\nDisallow: /` and no sitemap line.
- New optional schema fields (no `version` bump; absent = old behaviour): `SiteDocument.favicon?: string` (a `/media/` src only) and `Page.seo.image?: string` (a `/media/` or `https://` src). Unsafe values are ignored at render time, never fatal.
- Site address change (real users only): `PATCH /sites/:id/slug`; the old address stops working at once; the UI confirms with the copy "Your site will move to {new}. The old address stops working right away." Demo users → `403 demo_limit`.
- The editor UI keeps the Plan 3/4 rules (system font stack, lucide icons, WCAG AA, labelled icon buttons). UI tasks (6, 8, 10) load `anthropic-skills:frontend-design` first and follow `apps/editor/src/styles/tokens.css`.
- The publish hash test keeps holding for a document with no form, favicon or social image: the only additions to existing pages' HTML are the canonical and Open Graph tags, which the hash fixture is updated for once, in Task 7, with the reason in the commit message.

## Review Focus

1. A spam bot fills every field including the honeypot, a visitor double-clicks Send, and a sixth message arrives within 10 minutes from the same IP → the bot gets a fake success with nothing stored, the double-click stores at most two rows (button disabled while sending), the sixth gets `too_many_messages` and the copy above. *Test in Task 2 (worker) and Task 3 (`FORM_JS` disables the button).*
2. Hostile form input: `<script>` in the name, a 5001-char message, `email=a@b`, `page=//evil.com/` or `page=javascript:alert(1)`, a `multipart/form-data` or JSON body, a cross-site `Origin`, a POST to a deleted or expired-demo site → stored text is rendered escaped in the editor, the others are rejected with the matching code and no row, the error page's "Go back" link is `/`. *Test in Task 2 and Task 6.*
3. Ten parallel uploads by a demo user at 15 images, and ten parallel demo starts from one IP → exactly 20 images and exactly 3 demo users exist afterwards. *Test in Task 1 with `Promise.all`.*
4. A site renamed from `cafe` to `corner-cafe` while it is published, and then a second site claiming `cafe` → the published files keep serving at the new host, the old host shows "not published", the canonical and sitemap URLs use the new address after the next publish, a reserved or taken slug is refused with the existing slug errors. *Test in Task 8 (API) and Task 4 (sites worker).*
5. Unsafe SEO values: a favicon `javascript:alert(1)`, a social image `http://x/y.png`, a description with `"><script>`, a site name with `&` → no `<link rel="icon">` / `og:image` for the unsafe ones, everything else escaped, publish still succeeds. *Test in Task 7.*

---

## File Structure

```
apps/api/migrations/0004_forms_sessions.sql      # DELETE sessions, form_submissions, form_log
apps/api/src/auth/{session.ts,routes.ts}          # hashed session ids, atomic demo limit
apps/api/src/media/routes.ts                      # atomic quota insert, race-free delete
apps/api/src/publish/{routes.ts,storage.ts}       # activate WHERE EXISTS, If-None-Match puts, siteUrl to renderSite
apps/api/src/cron/cleanup.ts                      # ids once, submissions + form_log, warn level
apps/api/src/forms/routes.ts                      # NEW: GET/DELETE submissions (mounted in sites router)
apps/api/src/sites/routes.ts                      # template on create, PATCH slug, submission count in summary
apps/sites/src/{index.ts,forms.ts,headers.ts}     # NEW forms.ts + headers.ts; POST /_webfy/forms; CSP everywhere
packages/schema/src/site.ts                       # favicon, seo.image
packages/renderer/src/sections/form.ts, css/form.ts
packages/renderer/src/{js.ts,page.ts,site.ts,seo.ts,video.ts}   # FORM_JS, sent page, head tags, robots/sitemap, Vimeo hash
packages/renderer/src/templates/{index,blank,starter,portfolio,business,landing}.ts
apps/editor/src/pages/{Dashboard.tsx,Messages.tsx}               # template picker, messages page
apps/editor/src/components/{SiteRow.tsx,TemplatePicker.tsx,SiteSettings.tsx}
apps/editor/src/editor/inspector/{Inspector.tsx,PageForm.tsx,SiteForm.tsx}
apps/editor/src/editor/panels/sectionMeta.tsx, src/lib/{api.ts,errors.ts}, src/App.tsx
apps/editor/e2e/editor_smoke.py, README.md, docs/SETUP.md, docs/superpowers/notes/carryover.md, docs/images/*
```

---

### Task 1: Server hardening carry-over

**Files:**
- Create: `apps/api/migrations/0004_forms_sessions.sql`
- Modify: `apps/api/src/auth/session.ts`, `apps/api/src/auth/routes.ts`, `apps/api/src/media/routes.ts`, `apps/api/src/publish/routes.ts`, `apps/api/src/publish/storage.ts`, `apps/api/src/cron/cleanup.ts`
- Test: `apps/api/test/{login,demo,media,publish,storage}.test.ts`

**Interfaces:**
- Migration `0004_forms_sessions.sql` (the sites worker's tests apply the same folder):
  ```sql
  DELETE FROM sessions; -- ids are now stored hashed; everyone signs in again
  CREATE TABLE form_submissions (
    id TEXT PRIMARY KEY,
    site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
    page TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, message TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX idx_form_submissions_site_created ON form_submissions (site_id, created_at);
  CREATE TABLE form_log (key TEXT NOT NULL, at INTEGER NOT NULL);
  CREATE INDEX idx_form_log_key_at ON form_log (key, at);
  ```
- `session.ts`: `export async function hashSessionId(raw: string): Promise<string>` (lowercase hex SHA-256 of the UTF-8 string). `createSession` stores the hash and returns the raw id in the cookie; `requireUser` and logout look up by hash.
- Demo start (`auth.post("/demo")`): the `demo_starts` insert becomes `INSERT INTO demo_starts (ip, at) SELECT ?, ? WHERE (SELECT COUNT(*) FROM demo_starts WHERE ip = ? AND at > ?) < 3`; `changes === 0` → `429 too_many_demos`; only then insert the user (captcha still first).
- Media upload: the quota check and the row insert are one statement: `INSERT INTO media (…) SELECT … WHERE NOT EXISTS (same site_id,id) AND (SELECT COUNT(*) FROM media WHERE <demo: site_id IN owner's sites | real: site_id = ?>) < ?`. `changes === 0` → if the row now exists return it `200`, else delete the just-written objects and `403 media_limit`. The early pre-check stays as a fast path.
- Media delete: one statement `DELETE FROM media WHERE site_id = ? AND id = ? AND NOT EXISTS (SELECT 1 FROM sites WHERE id = ? AND instr(document, ?) > 0)` with `'/media/' || id || '-'`; `changes === 0` → `409 media_in_use` if the row still exists, else `404`; R2 objects are deleted **after** the row (orphaned objects are harmless; a row without objects is not).
- Activate: `UPDATE sites SET active_deploy_id = ? WHERE id = ? AND owner_id = ? AND EXISTS (SELECT 1 FROM deploys WHERE id = ? AND site_id = ?)`; `changes === 0` → `404 not_found`.
- `putDeployFiles` and media puts pass `onlyIf: new Headers({ "If-None-Match": "*" })`; a `null` result from `put` means the key already exists: for media that is fine (content-addressed, same bytes); for deploy files it throws `Error("deploy key exists")`.
- Cleanup: query expired demo ids **once** (`SELECT id FROM users WHERE is_demo = 1 AND expires_at < ?`), derive their sites from one `SELECT id, owner_id FROM sites WHERE owner_id IN (…)` per chunk; the deferral message uses `console.warn`; delete batch also removes `form_submissions` of those sites and `form_log` rows older than 10 minutes. Every user-scoped statement keeps the `is_demo = 1 AND expires_at < ?` guard.

- [ ] **Step 1: Write failing tests**
  - `login.test.ts`: after login, the `sessions` row id equals `hashSessionId(cookieValue)` and is not the cookie value; `/auth/me` works with the cookie; logout deletes the row.
  - `demo.test.ts` (Review Focus 3): 10 parallel `/auth/demo` calls from one IP (Turnstile mocked ok) → exactly 3 × 201, 7 × 429, `SELECT COUNT(*) FROM users WHERE is_demo = 1` = 3. Cleanup: a real user (`is_demo = 0`) whose `expires_at` is in the past keeps their user, site, media and submissions; an expired demo user's `form_submissions` are deleted; with 201 expired demo sites the deferral goes to `console.warn` (spy) not `console.error`.
  - `media.test.ts` (Review Focus 3): a demo user with 15 rows, 10 parallel uploads of distinct images → exactly 20 rows and no R2 object without a row; delete when the document is saved with the image between the check and the delete is impossible to stage directly, so assert the single-statement form: save a document using the image, `DELETE` → 409, row and objects remain; unused → 204, row gone, objects gone.
  - `publish.test.ts`: activate a deploy id of another site → 404 and `active_deploy_id` unchanged; unauthenticated `POST /sites/:id/publish`, `GET /sites/:id/deploys`, `POST /sites/:id/deploys/:d/activate` → 401.
  - `storage.test.ts`: `putDeployFiles` into an existing key throws; media re-upload of identical bytes still 200.
- [ ] **Step 2: Run** `pnpm --filter api test` — new tests FAIL.
- [ ] **Step 3: Implement** the migration and the changes above.
- [ ] **Step 4: Run** `pnpm --filter api test && pnpm --filter api typecheck && pnpm --filter sites test` — PASS.
- [ ] **Step 5: Commit** `feat(api): hashed sessions, atomic demo and media limits, race-free delete and activate`

---

### Task 2: Contact form endpoint in the sites worker

**Files:**
- Create: `apps/sites/src/forms.ts`, `apps/sites/src/headers.ts`
- Modify: `apps/sites/src/index.ts`
- Test: `apps/sites/test/forms.test.ts`, `apps/sites/test/serve.test.ts`

**Interfaces:**
- Consumes: tables from Task 1.
- Produces:
  - `headers.ts`: `export const CSP` (moved from index.ts, unchanged string) and `securityHeaders(extra?: Record<string,string>): Headers` (CSP, nosniff, Referrer-Policy). Every response in `index.ts` (plain 400/404/405, "not published", deploy files, form responses) is built with it.
  - `forms.ts`: `export type FormError = "invalid_form" | "too_many_messages" | "inbox_full" | "forbidden_origin" | "payload_too_large" | "unsupported_media_type"`; `export const FORM_MESSAGES: Record<FormError, string>` (copy from Global Constraints; the last two use the generic sentence); `export async function handleForm(request: Request, env: Env, site: { id: string; isDemo: boolean }, now: number): Promise<Response>`.
- Routing in `index.ts`: after the site lookup, `POST` (only) to exactly `/_webfy/forms` → `handleForm`; any other non-GET/HEAD stays `405` with `Allow: GET, HEAD`. A site with no active deploy → the form returns `404` (nothing is accepted for an unpublished or expired site).
- Order inside `handleForm`: Origin → Content-Type (`application/x-www-form-urlencoded`, else `415`) → size (`Content-Length` > 16384 or read body > 16384 → `413`) → parse → honeypot (fake success) → validate (`400 invalid_form`) → rate-limit insert into `form_log` (`429`) → capped insert into `form_submissions` (`503 inbox_full`) → success. Ids: `crypto.randomUUID()`. IP from `CF-Connecting-IP`, `"unknown"` when absent.

- [ ] **Step 1: Write failing tests** in `forms.test.ts` (seed a real site with an active deploy and a demo site, as `serve.test.ts` does):
  - a valid urlencoded post with `Accept: text/html` → 303, `Location: /_webfy/sent/`, one row with trimmed values; with `Accept: application/json` → 200 `{ ok: true }`;
  - Review Focus 1: honeypot filled → same 303, zero rows; six posts from `CF-Connecting-IP: 1.2.3.4` → 5 stored, the sixth 429 with the copy in the HTML body; a different IP still succeeds; `form_log` holds no raw IP;
  - Review Focus 2: `<script>alert(1)</script>` as name is stored verbatim (escaping is the reader's job) and the HTML error/success bodies never echo input; 5001-char message, `email=a@b`, `page=//evil.com/`, `page=javascript:alert(1)` → 400 `invalid_form`, and the error page's back link is `href="/"`; multipart and JSON bodies → 415; a 17 KiB body → 413; `Origin: https://evil.test` → 403; the request URL's own origin → accepted; unpublished site, expired demo, reserved slug → 404 and no row;
  - inbox cap: demo site with 20 rows → 503 `inbox_full`; real site with 1000 rows → 503.
  - `serve.test.ts`: plain 404 for an unknown host, 405 for `PUT /`, 400 for `/%00`, and the "not published" page each carry the CSP header; `POST /` is still 405.
- [ ] **Step 2: Run** `pnpm --filter sites test` — FAIL.
- [ ] **Step 3: Implement** `headers.ts`, `forms.ts` and the routing. Error HTML is a minimal escaped document (`<!doctype html>`, `lang="en"`, `<h1>` with the copy, `<a href>` back link), no inline styles or scripts.
- [ ] **Step 4: Run** `pnpm --filter sites test && pnpm --filter sites typecheck` — PASS.
- [ ] **Step 5: Commit** `feat(sites): contact form endpoint with honeypot, rate limit and inbox cap; CSP on every response`

---

### Task 3: Contact form section, its script and the sent page

**Files:**
- Create: `packages/renderer/src/sections/form.ts`, `packages/renderer/src/css/form.ts`
- Modify: `packages/renderer/src/sections/index.ts`, `packages/renderer/src/js.ts`, `packages/renderer/src/page.ts`, `packages/renderer/src/site.ts`, `packages/renderer/src/index.ts`
- Test: `packages/renderer/test/form.test.ts`, `packages/renderer/test/site.test.ts`

**Interfaces:**
- Produces: `SECTION_TYPES.form` (label "Contact form", description "A contact form whose messages arrive in your dashboard.") → variants `["simple", "split"]` → props `{ heading: string; intro?: string; submitLabel: string /* 1–40 */; successMessage: string /* 1–200 */ }`, defaults `heading: "Get in touch"`, `intro: "Send us a message and we'll reply as soon as we can."`, `submitLabel: "Send message"`, `successMessage: "Thanks! Your message was sent."`. `fields` cover every key (`text`/`textarea`); inline `fieldAttr` on heading, intro and the submit label.
- Markup (publish mode): `<form class="wf-form__form" method="post" action="/_webfy/forms" data-wf-form data-wf-success="{escaped successMessage}">` with labelled inputs `name` (`autocomplete="name"`, required, maxlength 100), `email` (`type="email"`, `autocomplete="email"`, required, maxlength 254), `message` (`<textarea>`, required, maxlength 5000), hidden `page` = `ctx.hrefFor(ctx.page.slug)`, honeypot `<div class="wf-hp" aria-hidden="true"><label>Leave this empty<input name="company_website" tabindex="-1" autocomplete="off"></label></div>` (`.wf-hp` hides it off-screen in CSS), submit `<button type="submit">`, and an empty `<p class="wf-form__status" role="status" data-wf-form-status></p>`. Input ids are derived from the section id so two forms on a page never clash.
- `FORM_JS` in `js.ts` (`siteJs({ menu, gallery, form })`): on submit of `form[data-wf-form]`, `preventDefault`, disable the button, `fetch(form.action, { method: "POST", body: new URLSearchParams(new FormData(form)), headers: { Accept: "application/json" } })`; ok → status text = `data-wf-success`, `form.reset()`; error → status text from a code→copy map matching Global Constraints; network error → the network copy; always re-enable the button. Uses `textContent` only.
- `renderFormSentHtml(doc, { isDemo, assets }): string` in `page.ts` (same shell as the 404 page, heading and link copy from Global Constraints, link `href="/"`). `renderSite` adds `_webfy/sent/index.html` and the form script only when some page has a `form` section.

- [ ] **Step 1: Write failing tests** in `form.test.ts`: default props validate and render a form posting to `/_webfy/forms` with the three named inputs, the hidden `page` (`/` on home, `/contact/` on a `contact` page), the honeypot inside `.wf-hp`, and no `style=` attribute; hostile `successMessage` (`"><script>`) is escaped in `data-wf-success`; two forms on one page have distinct input ids; preview mode adds `data-wf-field` on heading/intro/submit label and publish mode adds none; `FORM_JS` (run in the existing jsdom harness of `gallery-js.test.ts`) disables the button during a pending fetch (Review Focus 1), shows the success copy and resets on `{ok:true}`, shows the `too_many_messages` copy on a 429 JSON error and the network copy on a rejected fetch. `site.test.ts`: a site with a form publishes `_webfy/sent/index.html` and a JS file containing the form script; a site without one publishes neither.
- [ ] **Step 2: Run** `pnpm --filter @webfy/renderer test` — FAIL.
- [ ] **Step 3: Implement.** CSS follows the other section modules (`wf-` classes, theme variables, focus-visible rings, inputs ≥ 44 px tall, the `split` variant stacks under 768 px).
- [ ] **Step 4: Run** `pnpm --filter @webfy/renderer test && pnpm typecheck` — PASS (add the `form` icon to `apps/editor/src/editor/panels/sectionMeta.tsx` if the editor's exhaustive map needs it; lucide `Mail`).
- [ ] **Step 5: Commit** `feat(renderer): contact form section with progressive submit script and sent page`

---

### Task 4: Templates and site address change (API)

**Files:**
- Create: `packages/renderer/src/templates/{index,blank,starter,portfolio,business,landing}.ts`
- Modify: `packages/renderer/src/index.ts`, `apps/api/src/sites/routes.ts`
- Test: `packages/renderer/test/templates.test.ts`, `apps/api/test/sites.test.ts`, `apps/sites/test/serve.test.ts`

**Interfaces:**
- Produces (`@webfy/renderer`):
  - `export const TEMPLATE_IDS = ["blank", "starter", "portfolio", "business", "landing"] as const; export type TemplateId`.
  - `export interface TemplateInfo { id: TemplateId; name: string; description: string; theme: Theme }` and `export const TEMPLATES: readonly TemplateInfo[]` in that order. Names/descriptions: Blank "An empty home page with a navigation bar and footer." · Starter "Two simple pages to get going." · Portfolio "Show your work with a gallery, a short bio and a contact form." · Business "Services, reviews and a contact form for a local business." · Landing page "Launch a product with features, testimonials and a clear call to action."
  - `export function createSiteFromTemplate(id: TemplateId, name: string): SiteDocument` — fresh UUIDs for every page and section on each call; `{name}` appears in navbar brand, footer and home title. `starter` reproduces today's `createStarterSite` content. Themes: portfolio `midnight` + `classic`, business `forest` + `classic`, landing `ocean` + `inter`, blank/starter `neutral` + `inter`. Portfolio, business and landing each include a `contact` page (or home section) with a `form` section; each non-blank template uses at least five distinct section types and believable English copy.
- API:
  - `POST /sites` body gains `template?: TemplateId` (zod enum; unknown → `400 invalid_request`), default `starter`.
  - `PATCH /sites/:id/slug` body `{ slug: string }` → demo `403 demo_limit`; `validateSlug` failure `400 invalid_slug {reason}`; taken `409 slug_taken`; else `200 { site: SiteSummary }` with the new `url`. Same slug → 200 no-op.
  - `SiteSummary` gains `messageCount: number` (`SELECT COUNT(*)` of `form_submissions` per site in the list and get queries).

- [ ] **Step 1: Write failing tests**
  - `templates.test.ts`: for every id, `validateForPublish(createSiteFromTemplate(id, "Acme & Co"))` is ok, `renderSite` succeeds, two calls give disjoint section ids, the name appears in the home page HTML escaped (`Acme &amp; Co`); `TEMPLATES` ids equal `TEMPLATE_IDS`; non-blank templates have ≥ 5 distinct section types; portfolio/business/landing contain a `form` section.
  - `sites.test.ts`: create with `template: "portfolio"` → document theme palette `midnight`; `template: "nope"` → 400; no template → starter pages `["", "about"]`. Review Focus 4: rename `cafe` → `corner-cafe` → 200, list shows the new url; renaming another site to `corner-cafe` → 409; to `api` → 400 `invalid_slug`; demo user → 403; other user's site → 404; `messageCount` counts seeded submissions.
  - `serve.test.ts`: after updating the slug in D1, the new host serves the active deploy and the old host returns the "not published" page.
- [ ] **Step 2: Run** `pnpm --filter @webfy/renderer test && pnpm --filter api test && pnpm --filter sites test` — FAIL.
- [ ] **Step 3: Implement.** The API imports templates from `@webfy/renderer` (already a dependency).
- [ ] **Step 4: Run** the same three suites and `pnpm typecheck` — PASS.
- [ ] **Step 5: Commit** `feat: five starter templates, template on site create, site address change`

---

### Task 5: Submissions API

**Files:**
- Create: `apps/api/src/forms/routes.ts`
- Modify: `apps/api/src/sites/routes.ts` (mount; delete site removes submissions)
- Test: `apps/api/test/forms.test.ts`, `apps/api/test/sites.test.ts`

**Interfaces:**
- Produces: `Submission = { id: string; page: string; name: string; email: string; message: string; createdAt: number }`.
  - `GET /sites/:id/submissions?before={createdAt}&limit={1–100, default 50}` → `{ submissions: Submission[]; nextBefore: number | null }`, newest first (`ORDER BY created_at DESC, id DESC`), `nextBefore` = last item's `createdAt` when a full page came back.
  - `DELETE /sites/:id/submissions/:submissionId` → 204; unknown or other site's → 404.
  - Mounted in the `sites` router (one session lookup). Site delete adds `DELETE FROM form_submissions WHERE site_id = ?` to its batch.

- [ ] **Step 1: Write failing tests:** owner lists 3 seeded rows newest first; `limit=2` gives 2 and a `nextBefore` that fetches the third; another user → 404; unauthenticated → 401; delete → 204 then gone; deleting the site removes its rows; `limit=0` / `limit=101` / `before=abc` → 400.
- [ ] **Step 2: Run** `pnpm --filter api test` — FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `pnpm --filter api test && pnpm --filter api typecheck` — PASS.
- [ ] **Step 5: Commit** `feat(api): list and delete contact form submissions`

---

### Task 6: Messages page in the dashboard

**Files:**
- Create: `apps/editor/src/pages/Messages.tsx`
- Modify: `apps/editor/src/App.tsx`, `apps/editor/src/lib/api.ts`, `apps/editor/src/lib/errors.ts`, `apps/editor/src/components/SiteRow.tsx`, `apps/editor/src/styles/app.css`
- Test: `apps/editor/test/Messages.test.tsx`, `apps/editor/test/Dashboard.test.tsx`

**Interfaces:**
- Consumes: Task 5 routes; `SiteSummary.messageCount` (Task 4).
- Produces: `api.listSubmissions(siteId, before?: number)`, `api.deleteSubmission(siteId, id)`, `type Submission`; route `/sites/:id/messages`.
- Page: title "Messages" with the site name, back link "All sites"; each message shows name, a `mailto:` email link (`encodeURIComponent` of the address), page path, `RelativeTime`, the message with preserved line breaks (`white-space: pre-wrap`, React text only — never `dangerouslySetInnerHTML`), and a labelled delete button ("Delete message from {name}") with a confirm step in place; "Load more" when `nextBefore` is set. Empty state: "No messages yet" / "Add a Contact form section to a page and publish it. Messages people send will appear here." 401 → the existing unauthorized helper. `SiteRow` gains a "Messages" link with the count (`aria-label` "Messages, {n}").

- [ ] **Step 1: Write failing tests:** renders mocked messages with `<script>` in the name as text (Review Focus 2: no script element in the DOM); `mailto:` href is encoded; delete asks to confirm, calls the API, removes the row and moves focus to the next row or the heading; "Load more" appends; empty state copy; 401 navigates to login; `SiteRow` shows the count link.
- [ ] **Step 2: Run** `pnpm --filter editor test` — FAIL.
- [ ] **Step 3: Implement** (load `anthropic-skills:frontend-design` first).
- [ ] **Step 4: Run** `pnpm --filter editor test && pnpm --filter editor typecheck` — PASS.
- [ ] **Step 5: Commit** `feat(editor): messages page for contact form submissions`

---

### Task 7: SEO in published sites

**Files:**
- Create: `packages/renderer/src/seo.ts`
- Modify: `packages/schema/src/site.ts`, `packages/renderer/src/{page.ts,site.ts,index.ts}`, `apps/api/src/publish/routes.ts`
- Test: `packages/renderer/test/seo.test.ts`, `packages/renderer/test/site.test.ts`, `packages/schema/test/site.test.ts`, `apps/api/test/publish.test.ts`

**Interfaces:**
- Schema: `SiteDocumentSchema` gains `favicon: z.string().max(200).optional()`; `PageSchema.seo` gains `image: z.string().max(2048).optional()`.
- `seo.ts`: `headTags(site, page, opts: { siteUrl: string; isDemo: boolean }): string` (canonical + Open Graph + Twitter per Global Constraints; absolute URLs = `siteUrl + pageHref(slug)`, media images `siteUrl + src`, `https:` images as-is; images go through `safeImageSrc`); `faviconTag(site): string` (`<link rel="icon" href="/media/…">` with the matching `type` when `site.favicon` matches `MEDIA_SRC_RE`, else a generated SVG monogram `assets/favicon.{hash8}.svg` — first letter of the site name, uppercased, white on the palette accent, `rx` from the theme radius); `robotsTxt(siteUrl, isDemo): string`; `sitemapXml(site, siteUrl): string` (one `<url><loc>` per page, XML-escaped).
- `renderSite(doc, { isDemo, fontBytes, siteUrl })` — `siteUrl` is **required**; adds `robots.txt`, `sitemap.xml` (not for demo) and the favicon SVG when used. The sites worker already maps `txt`; add `xml: application/xml; charset=utf-8` to its `TYPES` in this task.
- Publish route passes `siteUrl: siteUrl(c.env, site.slug)`.

- [ ] **Step 1: Write failing tests:**
  - `seo.test.ts`: home page canonical `https://cafe.example.com/`, about page `https://cafe.example.com/about/`; `og:description` present only with a description; media social image → absolute `og:image` + `summary_large_image`; Review Focus 5: favicon `javascript:alert(1)` → monogram SVG link, social image `http://x/y.png` → no `og:image`, description `"><script>` escaped, site name `A & B` → `A &amp; B` in `og:site_name`; monogram SVG for "cafe" contains `>C<`; `robotsTxt(url, true)` = `User-agent: *\nDisallow: /\n`; real robots has `Sitemap: {url}/sitemap.xml`; sitemap lists every page once.
  - `site.test.ts`: file list includes `robots.txt` and `sitemap.xml` (demo: robots only); update the Plan 3 publish hash fixture for the new head tags (commit message says why).
  - `schema site.test.ts`: old documents without the new fields still parse; `favicon` of 201 chars fails.
  - `publish.test.ts`: published `index.html` contains the canonical URL built from `SITES_URL_TEMPLATE`.
- [ ] **Step 2: Run** `pnpm --filter @webfy/schema test && pnpm --filter @webfy/renderer test && pnpm --filter api test` — FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the same suites, `pnpm --filter sites test` and `pnpm typecheck` — PASS (the editor preview calls `renderPageHtml`/preview helpers, not `renderSite`; if any editor call breaks, pass the site URL it already has).
- [ ] **Step 5: Commit** `feat(renderer): canonical, Open Graph, favicon, robots.txt and sitemap.xml`

---

### Task 8: Site settings and SEO fields in the editor

**Files:**
- Create: `apps/editor/src/editor/inspector/SiteForm.tsx`, `apps/editor/src/components/SiteSettings.tsx`
- Modify: `apps/editor/src/editor/inspector/{Inspector.tsx,PageForm.tsx}`, `apps/editor/src/components/SiteRow.tsx`, `apps/editor/src/lib/{api.ts,errors.ts}`
- Test: `apps/editor/test/SiteForm.test.tsx`, `apps/editor/test/PageForm.test.tsx`, `apps/editor/test/SiteSettings.test.tsx`

**Interfaces:**
- Consumes: Task 7 schema fields; `PATCH /sites/:id/slug` (Task 4); the existing `ImageField` + media library.
- Inspector tabs become `Selection | Site | Theme` (`SiteForm` between them, same tab keyboard behaviour). `SiteForm`: "Site name" (text, 1–80, commits on blur/Enter like the page address field), "Favicon" (image picker limited to uploaded media; preview shows the monogram fallback text "Uses the first letter of your site name" when empty). `PageForm` gains "Social image" (image picker; help text "Shown when this page is shared. 1200 × 630 works best.").
- `SiteSettings` (dashboard, opened from a "Settings" button in `SiteRow`, real users only): "Site address" field with the current slug, Save → confirm with the Global Constraints copy → `api.changeSlug(siteId, slug)`; errors `slug_taken` / `invalid_slug` use the existing messages; on success the row's URL updates.

- [ ] **Step 1: Write failing tests:** the Site tab is reachable with arrow keys; renaming updates `doc.name` through `apply` (one undo step); an empty name shows "Enter a name." and is not applied; choosing a favicon sets `doc.favicon` to the media `src`, clearing removes the key; PageForm social image sets `seo.image`; SiteSettings confirms before calling the API, shows "That address is taken." on 409, and is not rendered for demo users.
- [ ] **Step 2: Run** `pnpm --filter editor test` — FAIL.
- [ ] **Step 3: Implement** (load `anthropic-skills:frontend-design` first).
- [ ] **Step 4: Run** `pnpm --filter editor test && pnpm --filter editor typecheck` — PASS.
- [ ] **Step 5: Commit** `feat(editor): site settings, favicon, social images and site address change`

---

### Task 9: Vimeo unlisted links

**Files:**
- Modify: `packages/renderer/src/video.ts`
- Test: `packages/renderer/test/video.test.ts`

**Interfaces:**
- `parseVideoUrl` accepts `vimeo.com/{id}/{hash}` and `player.vimeo.com/video/{id}?h={hash}` (and `vimeo.com/{id}?h={hash}`), `hash` matching `^[a-f0-9]{6,20}$`; embed URL becomes `https://player.vimeo.com/video/{id}?h={hash}&dnt=1`. A hash that does not match → the link is invalid (same message as today). Public links are unchanged.

- [ ] **Step 1: Write failing tests:** the three unlisted forms give the embed with `h=`; `vimeo.com/123/ZZZ` and `?h=<script>` → `null`; `vimeo.com/123456789` unchanged.
- [ ] **Step 2: Run** `pnpm --filter @webfy/renderer test` — FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `pnpm --filter @webfy/renderer test` — PASS.
- [ ] **Step 5: Commit** `feat(renderer): play unlisted Vimeo links`

---

### Task 10: Template picker on the dashboard

**Files:**
- Create: `apps/editor/src/components/TemplatePicker.tsx`
- Modify: `apps/editor/src/pages/Dashboard.tsx`, `apps/editor/src/lib/api.ts`, `apps/editor/src/styles/app.css`
- Test: `apps/editor/test/Dashboard.test.tsx`

**Interfaces:**
- Consumes: `TEMPLATES`, `TemplateId`, `themeCss`/`PALETTES` for swatches (`@webfy/renderer`).
- `api.createSite(name, slug?, template?)`. The "New site" panel gets a radio group "Start from" with one card per template (name, description, three colour swatches from its palette and a heading sample in its font pair); default `starter`; arrow keys move the selection (native radios). After creating, navigate straight to `/sites/{id}/edit`.

- [ ] **Step 1: Write failing tests:** five radios labelled with the template names, `starter` checked; choosing Portfolio and submitting sends `template: "portfolio"`; after success the app is on the editor route.
- [ ] **Step 2: Run** `pnpm --filter editor test` — FAIL.
- [ ] **Step 3: Implement** (load `anthropic-skills:frontend-design` first; the panel must still fit the 320 px aside without horizontal scroll).
- [ ] **Step 4: Run** `pnpm --filter editor test && pnpm --filter editor typecheck` — PASS.
- [ ] **Step 5: Commit** `feat(editor): choose a template when creating a site`

---

### Task 11: Smoke test, portfolio README and docs

**Files:**
- Modify: `apps/editor/e2e/editor_smoke.py`, `apps/editor/e2e/README.md`, `README.md`, `docs/SETUP.md`, `docs/superpowers/notes/carryover.md`
- Create: `docs/images/templates.png`, `docs/images/messages.png` (updated `docs/images/editor.png`)

- [ ] **Step 1: Extend the smoke test:** create a site from the Portfolio template through the dashboard (mock API returns the template document), add a Contact form section in the editor and see it in the preview, open the Messages page with two mocked messages; capture `templates.png` (dashboard with picker), `messages.png` and a fresh `editor.png` at 1440 × 900.
- [ ] **Step 2: Run** `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers pnpm --filter editor e2e` — PASS (see `apps/editor/e2e/README.md`).
- [ ] **Step 3: Rewrite `README.md` as a portfolio page:** one-paragraph pitch, the three screenshots, a feature list (editor, sections, media, forms, templates, SEO, publishing and rollback, demo mode), an architecture diagram (mermaid: editor → API worker → D1/R2; visitor → sites worker), "Design decisions" (one renderer for preview and publish; static output with no runtime framework; forms on the site's own origin; content-addressed media; hashed sessions and atomic limits), tech stack, test counts from the final run, and links to SETUP and the spec. English, no marketing fluff.
- [ ] **Step 4: SETUP.md** gains "Upgrading from Plan 4": apply migration `0004` (`pnpm --filter api exec wrangler d1 migrations apply webfy --remote --env production`), deploy API, sites and editor, and note that everyone has to sign in again. **carryover.md:** move the done items under "Done in Plan 5", keep the open ones (Safari, Firefox downscale, embeds consent, smoke against `wrangler dev`, domain) and add anything new found while building.
- [ ] **Step 5: Run** `pnpm test && pnpm typecheck` — PASS; commit `docs: portfolio README, Plan 5 setup and carry-over; smoke test covers templates, forms and messages`.
