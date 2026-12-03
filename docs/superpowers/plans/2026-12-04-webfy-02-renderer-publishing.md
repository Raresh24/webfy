# Webfy — Plan 2: Renderer + Publishing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Click "Publish" on a site in the dashboard → a fast static site goes live at `slug.<ROOT_DOMAIN>`, with deploy history and one-click rollback, demo sites included.

**Architecture:** A new pure-TypeScript package `@webfy/renderer` turns a `SiteDocument` into static files (HTML per page, one CSS file, one tiny JS file). It renders HTML strings rather than React, so the same output can be used both in the editor preview (an iframe, in Plan 3) and at publish time inside the Worker. The API renders, uploads the files to R2 under `sites/{siteId}/deploys/{deployId}/`, and records deploys in D1. A new Worker `apps/sites` serves `*.ROOT_DOMAIN` by looking up the site's active deploy in D1 and streaming from R2.

**Tech Stack:** Existing stack plus Cloudflare R2. Vitest 4.1 everywhere, with `@cloudflare/vitest-plugin` replacing the deprecated `@cloudflare/vitest-pool-workers`.

**Spec:** `docs/superpowers/specs/2026-12-03-platforma-site-builder-design.md`. Carry-over from Plan 1: `docs/superpowers/notes/plan-1-carryover.md`.

## Global Constraints

- All Plan 1 Global Constraints still hold (see `docs/superpowers/plans/2026-12-03-webfy-01-foundation.md`), with one change: the session cookie name becomes **`__Host-webfy_session`** (Task 1). Its attributes are unchanged: `HttpOnly; Secure; SameSite=Lax; Path=/`, no `Domain`.
- Published sites are **static**: HTML + one CSS file + at most one JS file (`site.js`, used for the mobile menu). No framework runtime, no third-party scripts, no external fonts in this plan.
- Every user-provided string that is rendered into HTML is escaped. URLs accepted in props are only `https:`, `http:`, `mailto:`, `tel:`, a root-relative `/path`, or `#anchor`. Anything else renders as `#`.
- R2 key layout: `sites/{siteId}/deploys/{deployId}/{path}`, where `path` is `index.html`, `{pageSlug}/index.html`, `404.html`, `assets/site.{hash8}.css` or `assets/site.{hash8}.js`.
- Page slug rule: `""` for the home page (exactly one), otherwise `^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$`. Slugs are unique within a site. The slug `assets` is reserved.
- The published-site URL is built from the env var `SITES_URL_TEMPLATE`, e.g. `http://{slug}.webfy.localhost:8788` in dev. Never hard-code it.
- Demo sites: `<meta name="robots" content="noindex">`, an `X-Robots-Tag: noindex` header, and a small fixed "Made with Webfy · demo" badge. Demo users can publish at most **10 times per rolling hour**.
- Deploy retention: keep the newest **10** deploys per site, plus the active one if it is older; delete older deploys' R2 objects and rows during publish.
- Published-site response headers: `Content-Security-Policy: default-src 'self'; img-src * data:; style-src 'self'; script-src 'self'; frame-src https://www.youtube-nocookie.com https://player.vimeo.com; base-uri 'none'; form-action 'self'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`. HTML gets `Cache-Control: public, max-age=0, must-revalidate`; `assets/*` gets `public, max-age=31536000, immutable`.
- Visual quality matters (this is a portfolio piece): the rendered sites must look professionally designed on desktop and on a 375 px phone. Implementers of renderer tasks load the `anthropic-skills:frontend-design` skill first.

## Review Focus

1. A malicious prop (`<script>`, `" onmouseover=`, `javascript:alert(1)` as a link) must render inert. *Test in Task 3.*
2. Two pages with the same slug, no home page, or the slug `assets` → publish is refused with a readable error instead of producing a broken site. *Test in Task 2 and Task 6.*
3. A visitor going to `/about`, `/about/`, `/ABOUT`, `/missing` or `/assets/../index.html` on a published site gets the right page, a redirect, or the site's 404, and never content from another site. *Test in Task 5.*
4. Deleting a site, or a demo expiring, makes its URL return 404 and removes its R2 objects. *Test in Task 6 and Task 7.*
5. Rollback to a deploy of another site, or one that was already pruned → 404, and nothing changes. *Test in Task 6.*

---

## File Structure

```
packages/schema/src/site.ts          # + page-slug rules (superRefine), createStarterSite
packages/renderer/
  src/index.ts                       # renderSite, validateForPublish, SECTION_TYPES
  src/escape.ts                      # html escaping + safeUrl
  src/theme.ts                       # palettes, font stacks, radius/spacing tokens → CSS variables
  src/css.ts                         # base stylesheet + per-section CSS
  src/sections/{navbar,hero,text,footer}.ts
  src/page.ts                        # page shell (head, body, demo badge)
  src/hash.ts                        # short content hash
  test/*.test.ts
apps/api/
  migrations/0002_deploys.sql
  src/publish/routes.ts              # publish, list deploys, activate (rollback)
  src/publish/storage.ts             # R2 upload/delete helpers
  src/sites/routes.ts                # + url in responses, delete removes R2, starter doc
  src/cron/cleanup.ts                # + deploys + R2 for expired demos
apps/sites/
  wrangler.toml, package.json, tsconfig.json, vitest.config.ts
  src/index.ts                       # host → slug → active deploy → R2 object
  test/*.test.ts
apps/editor/src/pages/Dashboard.tsx  # publish button, live link, versions + restore
```

---

### Task 1: Tooling and carry-over hygiene

**Files:** Modify every `package.json` (vitest ^4.1 everywhere; replace `@cloudflare/vitest-pool-workers` with `@cloudflare/vitest-plugin` ^1.10 in `apps/api`), `apps/api/vitest.config.ts`, `apps/api/src/auth/session.ts` (cookie name), `apps/api/src/index.ts` and `wrangler.toml` (`ENABLE_TEST_ROUTES`), the tests that assert the cookie name, and the cookie name mentioned in `docs/SETUP.md`.

**Interfaces:**
- Produces: `SESSION_COOKIE = "__Host-webfy_session"` exported from `session.ts`. `Env.ENABLE_TEST_ROUTES?: string`. The `/health/echo` route is only active when it equals `"1"`. It is set to `"1"` in the top-level `[vars]` and the test bindings, and absent in `[env.production]`.

- [ ] **Step 1:** Update the tests first: the cookie assertions expect `__Host-webfy_session=`; the echo route returns 404 when `ENABLE_TEST_ROUTES` is unset even with `ROOT_DOMAIN="webfy.localhost"`. Run them → FAIL.
- [ ] **Step 2:** Implement. Migrate the vitest config to `@cloudflare/vitest-plugin`, following that package's README for vitest 4. Bump schema and editor to vitest ^4.1 and fix any breaking config.
- [ ] **Step 3:** Root `pnpm test` → all green with no deprecation warning; `pnpm typecheck` clean.
- [ ] **Step 4:** Commit `chore: vitest 4 everywhere, __Host- cookie, ENABLE_TEST_ROUTES`.

### Task 2: Page-slug rules + starter document (schema)

**Files:** Modify `packages/schema/src/site.ts`, `src/index.ts`; Test `packages/schema/test/site.test.ts`

**Interfaces:**
- Produces:
  - `PAGE_SLUG_RE` (the Global Constraints regex) and `RESERVED_PAGE_SLUGS = ["assets"]`.
  - `SiteDocumentSchema` gains a `superRefine`. It reports an issue with path `["pages", i, "slug"]` and messages `"Only one home page is allowed"`, `"A home page is required"`, `"Duplicate page address"`, `"Invalid page address"` or `"Reserved page address"`.
  - `createStarterSite(name: string): SiteDocument` produces two pages: Home (`""`) and About (`"about"`). Home has `navbar`, `hero`, `text` and `footer` sections; About has `navbar`, `text` and `footer`. It uses section props compatible with Task 3's `defaultProps`, with the site name in the navbar brand and hero title and English placeholder copy. The theme is the same as `createEmptySite`.
- Tests: duplicate slugs fail with the duplicate message; two `""` pages fail; no home page fails; `"Assets"`, `"-x"` and `"assets"` fail; a 40-char valid slug passes and 41 chars fail; `createStarterSite("Acme")` parses and its first hero title contains `"Acme"`. Fix the existing tests that build several pages so they use distinct slugs and ids.

- [ ] Steps: failing tests → run (FAIL) → implement → run (PASS) → commit `feat(schema): page address rules and starter site`.

### Task 3: Renderer core + four sections

**Files:** Create `packages/renderer/**` (see File Structure); Test `packages/renderer/test/{escape,sections,theme}.test.ts`

**Interfaces:**
- Produces (package `@webfy/renderer`, source-exported like `@webfy/schema`, vitest 4, jsdom not needed):
  - `escapeHtml(s: string): string` and `escapeAttr(s: string): string`.
  - `safeUrl(u: unknown): string`, which applies the URL allow-list from Global Constraints. It returns `"#"` for anything else.
  - `interface RenderContext { site: SiteDocument; page: Page; pages: Page[]; isDemo: boolean; hrefFor(pageSlug: string): string }`. `hrefFor("")` returns `"/"` and `hrefFor("about")` returns `"/about/"`.
  - `interface SectionDefinition<P> { type: string; label: string; variants: readonly string[]; defaultProps: P; propsSchema: z.ZodType<P>; render(props: P, variant: string, ctx: RenderContext): string; css: string }`.
  - `SECTION_TYPES: Record<"navbar"|"hero"|"text"|"footer", SectionDefinition<any-specific>>`. Props:
    - `navbar` (variants `simple`, `centered`): `{ brand: string; links: "auto" | { label: string; href: string }[]; cta?: { label: string; href: string } }`. `"auto"` links to every page by title. On mobile it has a menu button that toggles with `site.js` and works without JS through `<details>`.
    - `hero` (variants `split`, `centered`, `fullbleed`): `{ eyebrow?: string; title: string; subtitle?: string; primary?: { label; href }; secondary?: { label; href }; image?: { src: string; alt: string } }`.
    - `text` (variants `single`, `two-column`): `{ heading?: string; body: string }`. In `body`, a blank line starts a new paragraph, and `**bold**`, `*italic*` and `[label](url)` are the only inline formatting, rendered safely.
    - `footer` (variants `simple`, `columns`): `{ text: string; links: { label; href }[] }`.
  - `renderSection(section: Section, ctx: RenderContext): string`. It validates props with the definition's schema. An unknown type or invalid props → `RenderError(code: "unknown_section" | "invalid_props", sectionId, message)`.
  - `themeCss(theme: Theme): string` produces `:root{…}` CSS variables. Palettes: `neutral`, `ocean`, `forest`, `sunset`, `midnight` (dark). Font pairs: `inter` (system sans), `classic` (serif headings + sans body), `mono-accent`, all using system font stacks. Unknown palette or font pair → fall back to `neutral` / `inter`.
- Design: modern, generous whitespace, strong typographic hierarchy, accessible contrast (WCAG AA for text on its palette), `prefers-reduced-motion` respected. Load `anthropic-skills:frontend-design` first.

- [ ] **Step 1: Failing tests**
  - escape: `escapeHtml('<script>"&\'')` contains no `<script`; `safeUrl("javascript:alert(1)") === "#"`; `safeUrl(" JAVASCRIPT:x")`, `safeUrl("data:text/html,x")` and `safeUrl("//evil.com")` → `"#"`; `https://a.b`, `/about/`, `#top` and `mailto:a@b.c` pass through (escaped).
  - sections: each section with `defaultProps` and each variant renders non-empty HTML; a hero with title `"<img src=x onerror=alert(1)>"` renders no `<img src=x`; a link `{href:"javascript:x"}` renders `href="#"`; text body `"Hi **you** [x](javascript:y)"` renders `<strong>you</strong>` and `href="#"`; navbar `"auto"` lists both pages of the starter site with `href="/"` and `href="/about/"`; an unknown type throws `RenderError` with `code:"unknown_section"`.
  - theme: `themeCss` for each palette includes `--color-bg` and `--color-text`; an unknown palette equals the `neutral` output.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS, typecheck clean.
- [ ] **Step 5:** Commit `feat(renderer): sections, theme and safe HTML`.

### Task 4: renderSite + publish validation

**Files:** Create `packages/renderer/src/{page.ts,hash.ts,site.ts}`, update `src/index.ts`; Test `packages/renderer/test/site.test.ts`

**Interfaces:**
- Consumes: Task 2 schema, Task 3 sections.
- Produces:
  - `interface RenderedFile { path: string; contentType: string; body: string }`
  - `renderSite(doc: SiteDocument, opts: { isDemo: boolean }): RenderedFile[]` produces:
    - `index.html` and `{slug}/index.html` per page;
    - `404.html`, a simple page using the theme, with a link home;
    - `assets/site.{hash8}.css` (theme + base + only the CSS of the section types used);
    - `assets/site.{hash8}.js`, included only if a navbar exists.
    `hash8` is the first 8 hex characters of SHA-256 of the body. Use a small synchronous pure-JS SHA-256 so it works in Workers, browsers and Node.
  - Each HTML page has: `<!doctype html>`, `lang="en"`, the viewport meta, `<title>{page.title} · {site.name}</title>` (home page: just the site name), a meta description from `page.seo.description` when present, links to the CSS and JS files with root-relative paths, and the demo `noindex` meta plus badge when `isDemo`.
  - `validateForPublish(doc: unknown): { ok: true; doc: SiteDocument } | { ok: false; errors: { path: string; message: string }[] }`. It combines the `SiteDocumentSchema` parse and the props check of every section, so every problem is reported, not just the first.
- Tests: `createStarterSite` renders exactly `index.html`, `about/index.html`, `404.html`, one css and one js; the css file name matches `/^assets\/site\.[0-9a-f]{8}\.css$/` and is stable for the same input; `isDemo:true` adds `noindex` and the badge to every page, `false` adds neither; validateForPublish on a doc with duplicate slugs AND an invalid hero (title missing) returns both errors; the about page's `<title>` is `About · Acme`.

- [ ] Steps: failing tests → FAIL → implement → PASS → commit `feat(renderer): render a whole site to static files`.

### Task 5: Sites worker (serving)

**Files:** Create `apps/sites/{package.json,tsconfig.json,wrangler.toml,vitest.config.ts,src/index.ts}`; Test `apps/sites/test/serve.test.ts`. Modify `apps/api/migrations/0002_deploys.sql` (created here, because both workers apply the same `apps/api/migrations`; point `migrations_dir` at `../api/migrations`).

**Interfaces:**
- Migration `0002_deploys.sql`:
  - `deploys(id TEXT PK, site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE, created_at INTEGER NOT NULL, file_count INTEGER NOT NULL, bytes INTEGER NOT NULL)` with an index on `(site_id, created_at)`;
  - `ALTER TABLE sites ADD COLUMN active_deploy_id TEXT NULL`;
  - `publish_log(user_id TEXT NOT NULL, at INTEGER NOT NULL)` with an index on `(user_id, at)`.
- Sites worker `Env = { DB: D1Database; SITES: R2Bucket; ROOT_DOMAIN: string }`, package `sites`, dev port **8788**, worker name `webfy-sites-dev`, production `[env.production]` `webfy-sites` (route `*.ROOT_DOMAIN/*` documented, not configured until the domain exists).
- Behaviour of `fetch(request)`:
  - Hostname lowercased, port removed. It must end with `.` + `ROOT_DOMAIN`, with exactly one label in front. Otherwise → 404 plain text `Not found`. Reserved slugs (Plan 1 list) → 404.
  - `SELECT id, active_deploy_id FROM sites WHERE slug = ?`. No row, or no active deploy → 404 HTML page "This site hasn't been published yet." (`Cache-Control: no-store`).
  - Only `GET` and `HEAD` are allowed; anything else → 405.
  - Path mapping, after `decodeURIComponent` (a decode error → 400):
    - `/` → `index.html`;
    - `/x/` → `x/index.html`;
    - `/x` (no dot in the last segment) → 301 to `/x/`;
    - `/assets/...` → that file;
    - an uppercase path → 301 to its lowercase form;
    - any `..` segment → 400.
  - Fetch `sites/{siteId}/deploys/{deployId}/{path}` from R2. If it's missing → serve the deploy's `404.html` with status 404.
  - Headers from Global Constraints. Demo sites (owner `is_demo = 1`, found by joining users in the same query) add `X-Robots-Tag: noindex`. `HEAD` returns the headers without a body. Use `etag` from R2 and support `If-None-Match` → 304.
- Tests use the vitest plugin with bindings `DB` and `SITES` (R2) and seed data directly (SQL + `env.SITES.put`). Cases:
  - `/`, `/about/`, `/about` → 301, `/About/` → 301 to `/about/`, `/assets/site.x.css` gets the immutable cache header, `/missing/` → 404 with the deploy's 404 body;
  - `/%2e%2e/x` and `/a/../b` → 400;
  - a host for another site never serves this site's files;
  - `www.webfy.localhost` → 404; an unknown slug → 404; a site without an active deploy → "hasn't been published";
  - POST → 405;
  - a demo owner → `X-Robots-Tag`;
  - `If-None-Match` with the etag → 304.

- [ ] Steps: failing tests → FAIL → implement → PASS (run `pnpm --filter sites test` and the api tests, since the migration is shared) → commit `feat(sites): serve published sites from R2`.

### Task 6: Publish API, deploy history, rollback, site deletion

**Files:** Create `apps/api/src/publish/{routes.ts,storage.ts}`; Modify `apps/api/src/sites/routes.ts`, `src/index.ts`, `src/env.ts`, `wrangler.toml` (R2 binding `SITES`, bucket `webfy-sites`, var `SITES_URL_TEMPLATE`, also in `[env.production]`), `vitest.config.ts`; Test `apps/api/test/publish.test.ts`, update `test/sites.test.ts`

**Interfaces:**
- Consumes: `renderSite`, `validateForPublish` (Task 4); `createStarterSite` (Task 2); `requireUser`.
- Produces (all behind `requireUser`, owner-only, with another user's site → 404):
  - `siteUrl(env, slug): string` replaces `{slug}` in `SITES_URL_TEMPLATE`. `SiteSummary` gains `url: string` and `publishedAt: number | null` (the active deploy's created_at).
  - `POST /sites` now creates its document with `createStarterSite(name)`.
  - `POST /sites/:id/publish` (empty body):
    1. validate the stored document → 422 `{"error":"invalid_site","errors":[…]}` if it fails;
    2. demo users with 10 or more `publish_log` rows in the last hour → 429 `too_many_publishes`;
    3. render, then upload every file to R2 with its `contentType` (all in parallel);
    4. insert the deploys row, set `sites.active_deploy_id`, and insert into `publish_log`, all in one batch;
    5. prune per the retention rule;
    6. respond 201 `{ deploy: { id, createdAt, fileCount, bytes, active: true }, url }`.
    If an upload fails, delete what was uploaded for that deploy and respond 500 `publish_failed`; the previous active deploy keeps working.
  - `GET /sites/:id/deploys` → `{ deploys: [{ id, createdAt, fileCount, bytes, active }] }`, newest first.
  - `POST /sites/:id/deploys/:deployId/activate` → 200 `{ deploy }`. A deploy that isn't this site's → 404.
  - `DELETE /sites/:id` now also deletes every R2 object under `sites/{id}/`.
  - `storage.ts`: `putDeployFiles(bucket, siteId, deployId, files)`, `deletePrefix(bucket, prefix)` (paginated `list` + `delete` in batches of up to 1000 keys).
- Tests (R2 via the plugin binding):
  - publishing the starter site → 201, the R2 keys exist under the deploy prefix, `sites.active_deploy_id` is set, and `url` is `http://{slug}.webfy.localhost:8788`;
  - a second publish makes the first inactive, and the list shows 2 entries newest first;
  - activating the first deploy works;
  - activating a random id or another site's deploy → 404 with nothing changed;
  - a document made invalid by SQL (duplicate page slugs) → 422 with both errors;
  - 12 publishes keep 10 deploys plus none older, and the R2 objects of pruned deploys are gone;
  - the 11th demo publish within an hour → 429;
  - deleting a site removes its R2 objects;
  - another user → 404 on publish, deploys and activate.

- [ ] Steps: failing tests → FAIL → implement → PASS → commit `feat(api): publish to R2, deploy history and rollback`.

### Task 7: Demo cleanup covers deploys and R2

**Files:** Modify `apps/api/src/cron/cleanup.ts`; Test update `apps/api/test/demo.test.ts`

**Interfaces:**
- `cleanupExpiredDemos(env, now)` keeps its return type. Before the SQL batch, it lists the expired demo users' site ids, calls `deletePrefix(env.SITES, "sites/{siteId}/")` for each, and deletes `deploys` and `publish_log` rows for them in the batch (children first). It also deletes `publish_log` rows older than 1 hour.
- Test: an expired demo user with a published site → after cleanup, there are no R2 objects under its prefix and no deploys rows; a real user's published site is untouched.

- [ ] Steps: failing test → FAIL → implement → PASS → commit `feat(api): demo cleanup removes published files`.

### Task 8: Dashboard publishing UI + local dev wiring

**Files:** Modify `apps/editor/src/lib/api.ts`, `src/pages/Dashboard.tsx`, `src/styles.css`, root `package.json` (`dev` also starts the sites worker); `apps/api` and `apps/sites` `dev` scripts use a shared `--persist-to ../../.wrangler/state` so they see the same local D1 and R2; `docs/SETUP.md` (Part 1: open `http://{slug}.webfy.localhost:8788` in Chrome; Part 2: create the R2 bucket, deploy the sites worker); Test `apps/editor/test/Dashboard.test.tsx`

**Interfaces:**
- `api.publish(siteId)`, `api.listDeploys(siteId)`, `api.activateDeploy(siteId, deployId)`. Error copy:
  - `too_many_publishes` → "You've published a lot in the last hour. Try again a bit later.";
  - `invalid_site` → "This site has problems that block publishing." followed by the error list;
  - `publish_failed` → "Publishing failed. Your live site wasn't changed. Please try again."
- Each site row shows the name, the URL (a link, opening in a new tab, shown only when `publishedAt` is set), "Published {relative time}" or "Not published yet", and a **Publish** button with a busy state. A "Versions" disclosure lists deploys with their time; non-active ones have **Restore**.
- Tests: clicking Publish calls `api.publish` and then shows the live link; `too_many_publishes` shows its message; Restore calls `activateDeploy` with the right ids.
- Manual check (Chromium via Playwright, if available): create a site → Publish → open the URL → the starter site renders with the navbar and hero; `/about/` works; Restore of the first version works. If browsers can't be run, check with curl against `wrangler dev` (`curl -H "Host: {slug}.webfy.localhost" localhost:8788/`).

- [ ] Steps: failing tests → FAIL → implement → PASS → manual check → commit `feat(editor): publish, live link and version restore`.
