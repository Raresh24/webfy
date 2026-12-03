# Webfy — Plan 3: Visual Editor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** From the dashboard, open a site in a three-column visual editor (pages and sections / live preview / inspector) and build it: edit text inline or in the inspector, reorder sections by drag, add and delete sections and pages, change the global theme, switch the preview between desktop, tablet and phone, and never lose work, thanks to autosave and undo/redo. Then publish from the editor.

**Architecture:** The editor is a new route `/sites/:id/edit` in `apps/editor`. The site document lives in a pure, tested store: every change is a pure function `SiteDocument → SiteDocument` (`ops.ts`), recorded in a history with typing coalesced into one step (`history.ts`). An autosave hook PUTs the document with the existing optimistic-concurrency `baseUpdatedAt`. The preview is an `<iframe sandbox="allow-same-origin">` (scripts never run inside it), filled by `@webfy/renderer` in a new `preview` mode. The same section renderers publish the site, and preview mode only adds `data-wf-field` hooks. The editor attaches listeners to the iframe's document from the parent to select sections, block navigation and edit text inline (a spike confirmed this works in Chromium). Inspector forms are generated from new `fields` metadata on each `SectionDefinition`.

**Tech Stack:** Existing stack (React 19, react-router 7, Vite 7, Vitest 4, Testing Library) plus `@dnd-kit/core` + `@dnd-kit/sortable` (accessible drag) and `lucide-react` (icons). Playwright (Python package, Chromium preinstalled at `/opt/pw-browsers`) for the browser smoke test.

**Spec:** `docs/superpowers/specs/2026-12-03-platforma-site-builder-design.md` (sections 8 and 9 step 3). Carry-over: `docs/superpowers/notes/carryover.md` ("Plan 3 (editor)" and the Plan 3 line under "From Plan 1 → Still open" are mandatory).

## Global Constraints

- All Plan 1 and Plan 2 Global Constraints still hold. All UI copy is in **English**.
- Published output must not change because of preview mode: `renderSite` never emits `data-wf-field`, editor CSS or placeholders.
- The preview iframe is always `sandbox="allow-same-origin"` **without** `allow-scripts`, and the preview document carries `<meta http-equiv="Content-Security-Policy" content="script-src 'none'">`. The editor never sets `innerHTML` from anything except renderer output.
- Inline edits are plain text only: the value committed is the element's `textContent` (newlines kept only for `textarea`-kind fields). Rich formatting in `text.body` is edited only in the inspector.
- No inline `style=` attributes in rendered site HTML. Per-section style overrides are classes (`wf-bg-*`).
- Section style schema: `style.background ∈ {"default","surface","accent-soft"}`; anything else renders as `default`.
- Page title: trimmed, 1–60 characters. Page slugs follow the Plan 2 rules (`""` home exactly once, regex, `assets` reserved, unique).
- History: max **100** undo steps. Edits sharing a coalesce key within **1000 ms** of each other are one step.
- Autosave: debounce **1000 ms** after the last change; retry failed saves after 2 s, 5 s, 10 s, then every 30 s; never PUT a document that fails `SiteDocumentSchema`.
- API: `PUT /sites/:id` body limit **512 KiB** → `413 {"error":"document_too_large"}`.
- Preview device widths: desktop **1280**, tablet **768**, phone **375** CSS px, scaled down to fit the canvas, never up.
- Editor UI: system font stack (no web fonts), icons from `lucide-react` only, one accent colour, WCAG AA contrast, visible focus rings, every icon-only button has an `aria-label` and a tooltip. Desktop-first; under 900 px wide the editor shows a notice "The editor works best on a larger screen." but stays usable.
- Visual quality is a portfolio requirement: implementers of UI tasks (5, 6, 7, 8, 9) load `anthropic-skills:frontend-design` first and follow `apps/editor/src/styles/tokens.css` from Task 5.

## Review Focus

1. Typing and then closing the tab or going back to the dashboard within the debounce window → the edit is saved (flush on `visibilitychange: hidden` with `keepalive`, flush before route change, a `beforeunload` prompt while unsaved). *Test in Task 4.*
2. The same site open in two tabs → the second save gets 409 → a clear "changed elsewhere, reload" state; nothing is silently overwritten and autosave stops. *Test in Task 4.*
3. Pasting rich HTML or typing `<script>` into an inline field → stored as literal text, rendered escaped; no script runs in the preview or the published site. *Test in Task 6 (and the sandbox attribute in Task 6).*
4. Delete a page or a section, then undo → it comes back with the same id at the same position, and the selection is still valid. A burst of typing undoes in one step. *Test in Task 3.*
5. An invalid intermediate state (empty page title, a duplicate page address while typing, a section whose props fail validation) → never saved, the field shows its error, the preview shows a placeholder instead of going blank. *Test in Tasks 2, 4 and 7.*

---

## File Structure

```
packages/schema/src/site.ts                 # page title rule
packages/renderer/src/
  types.ts                                  # + mode, FieldDef, description, fields
  fields.ts                                 # FieldDef type + helpers
  style.ts                                  # section background classes + CSS
  preview.ts                                # renderPreviewHtml, renderPreviewParts, renderSectionSafe, PREVIEW_CSS
  site.ts                                   # renderSiteCss split out
  sections/*.ts                             # fields, description, data-wf-field in preview mode
apps/api/src/{errors.ts,sites/routes.ts}    # bodyLimit + HTTPException mapping
apps/editor/src/
  styles/tokens.css, styles/app.css         # design system (replaces styles.css)
  lib/api.ts, lib/errors.ts, lib/demo.ts    # getSite, saveSite, demo-ended flag
  components/SiteRow.tsx, pages/Dashboard.tsx, pages/{Login,Register,TryDemo}.tsx  # restyle + carry-over
  editor/ops.ts                             # pure document operations
  editor/history.ts                         # undo/redo with coalescing
  editor/useEditor.ts                       # store hook: doc + history + selection
  editor/useAutosave.ts
  editor/EditorPage.tsx                     # route component: load, layout, shortcuts
  editor/TopBar.tsx, editor/DeviceToggle.tsx, editor/SaveStatus.tsx, editor/PublishButton.tsx
  editor/canvas/PreviewFrame.tsx            # iframe, scaling, incremental patching, selection, inline edit
  editor/panels/PagesPanel.tsx, SectionsPanel.tsx, AddSectionDialog.tsx
  editor/inspector/Inspector.tsx, SectionForm.tsx, ThemeForm.tsx, PageForm.tsx, fields/*.tsx
apps/editor/e2e/editor_smoke.py             # Playwright smoke with a mocked API
```

---

### Task 1: Renderer metadata, section styles and carry-over fixes

**Files:** Modify `packages/schema/src/site.ts`, `packages/renderer/src/{types.ts,site.ts,index.ts,sections/*.ts}`; Create `packages/renderer/src/{fields.ts,style.ts}`; Test `packages/schema/test/site.test.ts`, `packages/renderer/test/{sections,site,fields}.test.ts`

**Interfaces:**
- Schema: `PageSchema.title` becomes `z.string().trim().min(1).max(60)`.
- `fields.ts`:
  ```ts
  type FieldDef =
    | { key: string; label: string; kind: "text"; optional?: boolean; maxLength?: number; placeholder?: string }
    | { key: string; label: string; kind: "textarea"; optional?: boolean; maxLength?: number }
    | { key: string; label: string; kind: "richtext"; maxLength: number }   // text.body; help text explains **bold**, *italic*, [label](url)
    | { key: string; label: string; kind: "link"; optional?: boolean }      // { label, href }
    | { key: string; label: string; kind: "links"; max: number }           // { label, href }[]
    | { key: string; label: string; kind: "navLinks"; max: number }        // "auto" | { label, href }[]
    | { key: string; label: string; kind: "image"; optional: true };       // { src, alt }; URL input until Plan 4
  ```
- `SectionDefinition<P>` gains `description: string` (one sentence for the add-section picker) and `fields: readonly FieldDef[]`. Every prop key of each section is covered by exactly one field: navbar `brand, links(navLinks,max 8), cta(link,optional)`; hero `eyebrow(text,optional), title(text), subtitle(textarea,optional), primary(link,optional), secondary(link,optional), image(image)`; text `heading(text,optional), body(richtext,10000)`; footer `text(textarea), links(links,max 8)`.
- `style.ts`: `SECTION_BACKGROUNDS = ["default","surface","accent-soft"] as const`, `type SectionBackground`, `sectionBackground(style: unknown): SectionBackground`, `STYLE_CSS` (`.wf-bg-surface{background:var(--color-surface)}`, `.wf-bg-accent-soft{background:var(--color-accent-soft)}`). `renderSection` adds class `wf-bg-{x}` to the root for non-default backgrounds (by extending the root tag, like `data-wf-section`), and `renderSiteCss` includes `STYLE_CSS` only when a section uses one.
- `RenderContext` gains `mode: "publish" | "preview"` (`makeRenderContext` takes `opts.mode`, default `"publish"`). Helper in `sections/shared.ts`: `fieldAttr(ctx, path: string): string` returns ` data-wf-field="path"` in preview mode, `""` in publish mode. Applied to the element that directly holds each plain-text value: navbar `brand`, `cta.label`; hero `eyebrow`, `title`, `subtitle`, `primary.label`, `secondary.label`; text `heading`; footer `text`, `links.{i}.label`. Not applied to navbar `"auto"` links or `text.body`.
- `renderSiteCss(doc: SiteDocument, opts: { isDemo: boolean }): string`, extracted from `renderSite` (same output), exported.
- Carry-over: `isCurrent` treats `/about` and `/about/` as the same page; error paths use `i.path.map(String).join(".")` in both `validateForPublish` and `renderWith`.

- [ ] **Step 1: Failing tests**
  - schema: a page title `"   "` fails; a 61-char title fails; `" About "` parses to `"About"`.
  - fields: for each section type, the set of `fields[].key` equals the set of keys of `propsSchema`'s shape; `description` is non-empty.
  - sections: every type × variant with `defaultProps` renders exactly one root element (parse with a regex on the top-level tag: the output starts with `<tag` and ends with `</tag>`, and `renderSection` output has exactly one `data-wf-section`); publish-mode output of the starter site contains no `data-wf-field`; preview-mode hero contains `data-wf-field="title"` and `data-wf-field="primary.label"`; footer preview contains `data-wf-field="links.1.label"`; a navbar link `{label:"About",href:"/about"}` rendered on the `about` page has `aria-current="page"`; `style:{background:"surface"}` adds class `wf-bg-surface`, `style:{background:"red"}` and `style:{background:"x\" onload=\""}` add no `wf-bg-` class and no quote.
  - site: `renderSiteCss(doc,{isDemo:false})` equals the body of the css file from `renderSite`; a page `seo.description` of `"\"><script>alert(1)</script>"` renders inert (no `<script>alert`); the starter site's css hash is unchanged by this task (record it before Step 3 and assert it).
- [ ] **Step 2:** Run `pnpm --filter @webfy/renderer --filter @webfy/schema test` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the root `pnpm test` and `pnpm typecheck` → PASS (the api and sites tests must stay green).
- [ ] **Step 5:** Commit `feat(renderer): field metadata, preview hooks and section backgrounds`.

### Task 2: Preview rendering

**Files:** Create `packages/renderer/src/preview.ts`; Modify `src/index.ts`; Test `packages/renderer/test/preview.test.ts`

**Interfaces:**
- Consumes: Task 1 (`mode`, `renderSiteCss`, `fieldAttr`).
- Produces:
  - `renderSectionSafe(section: Section, ctx: RenderContext): string`. Like `renderSection`, but a `RenderError` becomes `<section class="wf-section wf-invalid" data-wf-section="{id}" data-wf-invalid="{code}"><div class="wf-container"><p>{message}</p></div></section>`, where the message is "This section has invalid settings. Select it to fix them." for `invalid_props`, and `Unknown section "{type}"` for `unknown_section`.
  - `interface PreviewParts { css: string; sections: { id: string; html: string }[] }`
  - `renderPreviewParts(doc: SiteDocument, pageId: string): PreviewParts`. CSS = `renderSiteCss` over **all** section types (so adding a section never needs a CSS swap) + `PREVIEW_CSS`. Sections are rendered in `preview` mode with `renderSectionSafe`. The page is chosen by id (an unknown id → first page). It accepts a document that fails `SiteDocumentSchema` page rules (duplicate slugs) and still renders.
  - `renderPreviewHtml(doc: SiteDocument, pageId: string): string`: a full document with `<meta http-equiv="Content-Security-Policy" content="script-src 'none'">`, the viewport meta, `<style data-wf-preview-css>{css}</style>`, `<main data-wf-preview-main>{sections}</main>`. No `<script>`, no link to `site.js`.
  - `PREVIEW_CSS`: hover outline `[data-wf-section]:hover`, selected `[data-wf-selected]` (2px accent-blue `#4F6BFF` outline, inset), `[data-wf-field]` editable cursor, `[contenteditable]` focus outline, `.wf-invalid` striped placeholder, `html{scroll-behavior:auto}`, and `.wf-navbar` set to `position:relative` so sticky chrome doesn't cover the selection.
- Tests: the starter Home page renders 4 parts with the ids of its sections; a hero with `props:{}` renders the invalid placeholder and the other sections still render; an unknown type renders its placeholder; the full HTML contains the CSP meta and no `<script`; a document with two `""` pages still renders; the css contains every `SECTION_TYPES[t].css` string; a hero title `"<img src=x onerror=alert(1)>"` stays escaped in preview mode.

- [ ] Steps: failing tests → FAIL → implement → PASS → commit `feat(renderer): preview rendering with safe placeholders`.

### Task 3: Document operations and history

**Files:** Create `apps/editor/src/editor/{ops.ts,history.ts}`; Modify `apps/editor/package.json` (add `@webfy/renderer: workspace:*`); Test `apps/editor/test/{ops,history}.test.ts`

**Interfaces:**
- Consumes: `SECTION_TYPES`, `type SectionType` (renderer); `SiteDocument`, `Page`, `Section`, `Theme`, `PAGE_SLUG_RE`, `RESERVED_PAGE_SLUGS` (schema).
- `ops.ts`: pure, never mutates its input, every result keeps untouched pages and sections referentially equal:
  - `addSection(doc, pageId, type: SectionType, index?: number): { doc; sectionId }`: `variant = variants[0]`, props a deep clone of `defaultProps`, new `crypto.randomUUID()`. Default index: just before a trailing `footer` if there is one, else the end.
  - `removeSection(doc, pageId, sectionId)`, `duplicateSection(doc, pageId, sectionId): { doc; sectionId }` (inserted right after), `moveSection(doc, pageId, fromIndex, toIndex)`.
  - `updateSectionProp(doc, pageId, sectionId, path: string, value: unknown)`: `path` is dot-separated with numeric array indexes (`"primary.label"`, `"links.1.href"`). Setting `undefined` deletes the key.
  - `setSectionVariant(doc, pageId, sectionId, variant)`, `setSectionBackground(doc, pageId, sectionId, bg: SectionBackground)`.
  - `slugifyPage(title: string, taken: ReadonlySet<string>): string`: lowercase, ASCII-fold (`ă→a`, etc. via `normalize("NFKD")`), non-alphanumerics → `-`, trimmed to 40, empty → `"page"`, reserved or taken → suffix `-2`, `-3`…
  - `addPage(doc, title): { doc; pageId }`: slug from `slugifyPage`. Sections: copies of the home page's first `navbar` and last `footer` (new ids) if present, plus a `text` section with the page title as heading.
  - `updatePage(doc, pageId, patch: { title?: string; slug?: string; description?: string })`: description `""` removes `seo.description`.
  - `pageSlugError(doc, pageId, slug): string | null`: the schema's messages (`"Invalid page address"`, `"Reserved page address"`, `"Duplicate page address"`); the home page only accepts `""`.
  - `removePage(doc, pageId)`: throws `Error("cannot_remove_home")` for the home page and leaves a navbar `"auto"` alone.
  - `updateTheme(doc, patch: Partial<Theme>)`, `renameSite(doc, name: string)`.
- `history.ts`:
  ```ts
  interface History<T> { past: T[]; present: T; future: T[]; lastKey: string | null; lastAt: number }
  createHistory<T>(present: T): History<T>
  commit<T>(h: History<T>, next: T, opts?: { key?: string; now?: number }): History<T>   // no-op if next === present
  undo<T>(h): History<T>; redo<T>(h): History<T>; canUndo(h): boolean; canRedo(h): boolean
  ```
  Coalescing and limits per Global Constraints; `undo`/`redo` reset `lastKey` so the next edit starts a new step.

- [ ] **Step 1: Failing tests**
  - ops: `addSection(starter, home, "hero")` inserts before the footer, with a fresh id and props deep-equal to (but not the same object as) `defaultProps`; `moveSection(…,0,2)` order; `updateSectionProp(…,"links.1.label","X")` changes only that label and the input doc is unchanged (`structuredClone` before/after compare); `duplicateSection` gives a new id and is placed right after the original; `slugifyPage("Our Café & Bar", new Set())` = `"our-cafe-bar"`, `slugifyPage("About", new Set(["about"]))` = `"about-2"`, `slugifyPage("Assets", new Set())` = `"assets-2"`, `slugifyPage("!!!", new Set())` = `"page"`; `addPage(starter,"Contact")` → slug `contact`, has navbar + text + footer, and passes `SiteDocumentSchema`; `pageSlugError` returns each message; `removePage` on home throws; every op's output on the starter site passes `SiteDocumentSchema`.
  - history: 3 commits with key `"a"` at t=0, 500, 900 → one undo step; a commit at t=2000 with key `"a"` → a new step; 150 distinct commits → `past.length === 100`; commit after undo clears `future`; deleting a section then `undo` returns the exact previous document (`toBe` the old present).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** `pnpm --filter editor test` PASS, typecheck clean.
- [ ] **Step 5:** Commit `feat(editor): pure document operations and undo history`.

### Task 4: API document cap, API client and autosave

**Files:** Modify `apps/api/src/{errors.ts,sites/routes.ts}`, `apps/editor/src/lib/{api.ts,errors.ts}`; Create `apps/editor/src/lib/demo.ts`, `apps/editor/src/editor/useAutosave.ts`; Test `apps/api/test/sites.test.ts`, `apps/editor/test/{api,useAutosave}.test.ts(x)`

**Interfaces:**
- API: `PUT /sites/:id` uses `hono/body-limit` with `maxSize: 512 * 1024`, whose `onError` throws `HttpError(413, "document_too_large")`. `onError` also maps any Hono `HTTPException` to `c.json({ error: "http_" + status }, status)` instead of 500.
- Editor API: `getSite(id) → Promise<{ site: SiteSummary & { document: SiteDocument } }>`, `saveSite(id, document, baseUpdatedAt, opts?: { keepalive?: boolean }) → Promise<{ updatedAt: number }>` (`request` gains an optional `keepalive`). Error copy: `document_too_large` → "This site is too big to save. Remove some content and try again.", `conflict` → "This site was changed in another tab or on another device."
- `lib/demo.ts`: `markDemoSession()`, `clearDemoSession()`, `wasDemoSession(): boolean` (localStorage key `webfy:demo`, all wrapped in try/catch).
- `useAutosave({ siteId, doc, baseUpdatedAt, onUnauthorized }): { status: SaveStatus; issues: { path: string; message: string }[]; flush(opts?: { keepalive?: boolean }): Promise<boolean> }` with `type SaveStatus = "saved" | "pending" | "saving" | "retrying" | "invalid" | "conflict" | "too_large"`.
  - A `doc` change (by reference) → `pending`, debounced save. If `SiteDocumentSchema.safeParse` fails → `invalid` with `issues` (paths with `String` segments), no request.
  - One request in flight at a time. Edits during a save queue exactly one follow-up save. `baseUpdatedAt` advances from each response.
  - Network or 5xx → `retrying` with the Global Constraints backoff. 409 → `conflict`, and autosave stops for good. 413 → `too_large` (retried on the next edit). 401 → `onUnauthorized()`.
  - `flush()` resolves `true` when everything is saved. It is called on `visibilitychange` → hidden (with `keepalive: true`) and by the editor before leaving. While the status isn't `saved`, a `beforeunload` listener calls `preventDefault()`.
- `flush` is the contract Task 9's publish uses.

- [ ] **Step 1: Failing tests**
  - api: a PUT with a ~600 KiB body → 413 `document_too_large`; a normal PUT still 200.
  - editor (`vi.useFakeTimers`, `api` mocked): three doc changes within 900 ms → one `saveSite` call after 1000 ms with the latest doc and `baseUpdatedAt`, then status `saved`; the second save uses the `updatedAt` from the first response; an invalid doc (page title `""`) → status `invalid`, no call; a 409 → `conflict` and later changes don't call `saveSite`; a rejected fetch → `retrying`, then a call after 2000 ms; `visibilitychange` to hidden with a pending change → an immediate `saveSite` with `{ keepalive: true }`; a change while a save is in flight → exactly one more call after it resolves.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** root `pnpm test` PASS. **Step 5:** Commit `feat: autosave with conflict detection and a document size cap`.

### Task 5: Design system, dashboard polish and carry-over

**Files:** Create `apps/editor/src/styles/{tokens.css,app.css}` (delete `src/styles.css`, update `main.tsx`); Modify `src/pages/{Dashboard,Login,Register,TryDemo}.tsx`, `src/components/SiteRow.tsx`, `src/lib/time.ts`, `src/App.tsx` (route `/sites/:id/edit` → a minimal `editor/EditorPage.tsx` stub showing "Loading editor…", replaced in Task 6); add deps `lucide-react`; Test `apps/editor/test/{Dashboard,TryDemo}.test.tsx`, `time.test.ts`

**Interfaces:**
- `tokens.css`: CSS variables for the app UI only (never used by published sites): neutral grey scale, one accent, danger/success, radius (6/10 px), shadows (2 levels), spacing (4 px grid), font sizes (12/13/14/16/20/28), `--font-ui` system stack, `--font-mono`. `app.css`: base, buttons (`.btn`, `.btn--primary`, `.btn--ghost`, `.btn--danger`, `.icon-btn`), inputs, cards, badges, tooltips (`[data-tooltip]` CSS-only), auth screens, dashboard. Focus rings use `:focus-visible`.
- `formatAbsolute(ms: number): string` in `time.ts` (`Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" })`). Every relative time is rendered as `<time dateTime={iso} title={formatAbsolute(ms)}>`.
- Dashboard: each site card has **Edit** (a link to `/sites/{id}/edit`, primary), Publish, the live link and Versions. Carry-over: Publish and Restore are disabled while either runs (on that site); after a publish the loaded versions list is trimmed to 10; a failed Restore shows "Couldn't restore that version. Your live site wasn't changed."; on the first load, a 401 when `wasDemoSession()` → `navigate("/try", { state: { message: "Your demo has ended." } })` and `clearDemoSession()`. `TryDemo` calls `markDemoSession()` after a successful start; Login and logout call `clearDemoSession()`.
- Visual direction (portfolio): calm, precise, product-grade (think Linear/Vercel dashboards), light theme, generous whitespace, a small Webfy wordmark in the header. Load `anthropic-skills:frontend-design`.

- [ ] **Step 1: Failing tests:** the Edit link has `href="/sites/s1/edit"`; while Publish is pending, Restore buttons are disabled, and vice versa; Restore failure shows the dedicated copy; 13 versions loaded, then a publish → 10 list items; a first-load 401 with the demo flag → the TryDemo route with "Your demo has ended."; a relative time has a `title` with the absolute time.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS + typecheck + `pnpm --filter editor build` succeeds. Screenshot the dashboard and login at 1280×800 with Playwright (Chromium, mocked API via `page.route`) and look at them before committing.
- [ ] **Step 5:** Commit `feat(editor): design system and dashboard polish`.

### Task 6: Editor shell and live preview canvas

**Files:** Create `apps/editor/src/editor/{useEditor.ts,EditorPage.tsx,TopBar.tsx,DeviceToggle.tsx,SaveStatus.tsx}`, `editor/canvas/PreviewFrame.tsx`, `editor/editor.css`; Modify `src/App.tsx`; Test `apps/editor/test/{useEditor,EditorPage,PreviewFrame}.test.tsx`

**Interfaces:**
- Consumes: Tasks 2, 3, 4, 5.
- `useEditor(initial: SiteDocument)` → `{ doc; selection: { pageId: string; sectionId: string | null }; select(sel); apply(fn: (d: SiteDocument) => SiteDocument, opts?: { key?: string }); undo(); redo(); canUndo; canRedo }`. After every change, undo or redo, the selection is repaired: a missing page → home page, a missing section → `null`.
- `EditorPage` (route `/sites/:id/edit`): loads `getSite` (404 → "This site doesn't exist or isn't yours." with a link back; 401 → like the dashboard). Grid layout: top bar 56 px; left 264 px; canvas flexible; right 320 px. Columns 1 and 3 are slots that Tasks 7 and 8 fill (render `PagesPanel`/`SectionsPanel`/`Inspector` placeholders until then). Keyboard: `⌘/Ctrl+Z` undo, `⌘/Ctrl+Shift+Z` and `Ctrl+Y` redo, ignored while focus is in an input, textarea or contenteditable. The back link flushes autosave before navigating.
- `TopBar`: back arrow ("All sites"), the site name, undo and redo icon buttons, `DeviceToggle` (`"desktop" | "tablet" | "phone"`, a segmented control with `aria-pressed`), `SaveStatus` (Saved ✓ / Saving… / Unsaved changes / Couldn't save — retrying / Fix N problems to save (clickable, lists issues) / Changed elsewhere — Reload / Too big to save), and a slot for Task 9's Publish button.
- `PreviewFrame({ doc, pageId, device, selectedSectionId, onSelect(sectionId|null), onInlineEdit(sectionId, path, value) })`:
  - The iframe has `sandbox="allow-same-origin"` and `title="Site preview"`. On mount, and when `pageId` changes, it sets `srcdoc = renderPreviewHtml`. Otherwise it patches in place via `contentDocument`: replace `style[data-wf-preview-css]` text when the css changed; reconcile `main[data-wf-preview-main]` children by `data-wf-section` (insert, remove, reorder, replace `outerHTML` only for sections whose html changed). This keeps the scroll position.
  - Scaling: the iframe is sized at the device width × (canvas height ÷ scale) and scaled by `min(1, canvasWidth / deviceWidth)` with `transform: scale()`, measured with `ResizeObserver`; the device frame gets a subtle shadow; tablet and phone are centred.
  - Selection: the selected section gets `data-wf-selected`, and it scrolls into view when selected from outside the canvas. A click anywhere is `preventDefault`ed (no link navigation, no form submit; `summary` toggles are allowed). A click on a section selects it; a click outside sections clears the selection.
  - Inline editing: a click on a `[data-wf-field]` inside the **already selected** section makes it `contentEditable="plaintext-only"` and focuses it. Each `input` event calls `onInlineEdit(sectionId, path, el.textContent)`, which the page applies with key `inline:{sectionId}:{path}`. Enter (for non-textarea fields) or Escape or blur ends editing. While a field is being edited, its section is not re-patched.
  - Empty page: an overlay outside the iframe says "This page is empty" with an "Add a section" button (calling an `onAddSection` prop that Task 7 wires).
- Visual: the canvas is a soft grey stage; the panels are white with hairline borders; the top bar has the Webfy mark. Load `anthropic-skills:frontend-design`.

- [ ] **Step 1: Failing tests (jsdom):** `useEditor` repairs the selection after removing the selected section and after undoing an `addPage` while that page was selected; `EditorPage` shows the site name and the "doesn't exist" copy for a 404; ⌘Z calls undo but not while an input is focused; `PreviewFrame` renders an iframe whose `sandbox` attribute is exactly `allow-same-origin` and whose `srcdoc` contains the first section id.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS, typecheck, build.
- [ ] **Step 5: Browser check (Chromium via Playwright, mocked API):** Open `/sites/s1/edit` and do each of the following, checking the result:
  - click the hero → it is selected;
  - click its title, type ` now`, then press Enter → the title changed and the document was saved (mocked PUT body);
  - click a navbar link → the iframe URL stays `about:srcdoc`;
  - type `<b>x</b>` into the title → it is shown literally;
  - switch to phone → the frame is 375 CSS px wide;
  - ⌘Z → the title reverts.
  Take screenshots at 1440×900 of desktop and phone modes and look at them. Keep the script for Task 9.
- [ ] **Step 6:** Commit `feat(editor): editor shell and live preview`.

### Task 7: Pages and sections panels

**Files:** Create `apps/editor/src/editor/panels/{PagesPanel,SectionsPanel,AddSectionDialog}.tsx`; Modify `EditorPage.tsx`; add deps `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`; Test `apps/editor/test/{PagesPanel,SectionsPanel}.test.tsx`

**Interfaces:**
- `PagesPanel({ doc, selection, apply, select })`: a list of pages (home first, with a house icon), the current one highlighted; click selects it (and shows it in the canvas); "+ Add page" asks for a title in an inline input and calls `addPage`, then selects the new page; each page row has a menu: **Page settings** (opens `PageForm` in the inspector by selecting the page with `sectionId: null`), **Delete** (not for home; `window.confirm`-free: an inline "Delete page? Undo is available." confirmation).
- `SectionsPanel({ doc, selection, apply, select })`: sections of the current page as rows (icon by type, label, variant name). The rows are sortable with dnd-kit (pointer **and** keyboard sensors; the drag handle has `aria-label="Reorder {label}"`; an announcement on drop). Each row's menu has Move up, Move down, Duplicate and Delete. `Delete`/`Backspace` with a row focused deletes it. "+ Add section" opens `AddSectionDialog`.
- `AddSectionDialog({ onPick(type), onClose })`: an accessible modal (focus trap, Escape closes) listing every `SECTION_TYPES` entry with its label, `description` and variant count. Picking inserts after the selected section (or per `addSection`'s default), selects the new section, and closes. Also opened from the canvas empty-state button.
- All edits go through `apply` with no coalesce key (each is one undo step).

- [ ] **Step 1: Failing tests:** add page "Contact" → a new row, selected; the home page has no Delete; delete a page → it is gone, and the selection moves to home; Move down on the first section reorders it (assert via the `apply` result); Duplicate adds a row right after; the Add section dialog lists the four types, and picking Text inserts it after the selected section and selects it; Escape closes the dialog; keyboard drag: focus the handle, then Space, ArrowDown, Space reorders (dnd-kit's keyboard sensor; if jsdom layout makes this flaky, assert it in the Task 9 browser smoke instead and note it).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS + typecheck.
- [ ] **Step 5:** Browser check: mouse drag of the 3rd section to the top in Chromium reorders it in the preview; screenshot the panel.
- [ ] **Step 6:** Commit `feat(editor): pages and sections panels with drag reordering`.

### Task 8: Inspector (section, page and theme)

**Files:** Create `apps/editor/src/editor/inspector/{Inspector,SectionForm,PageForm,ThemeForm}.tsx`, `inspector/fields/{TextField,TextareaField,RichTextField,LinkField,LinksField,NavLinksField,ImageField}.tsx`; Modify `EditorPage.tsx`; Test `apps/editor/test/{SectionForm,PageForm,ThemeForm}.test.tsx`

**Interfaces:**
- `Inspector`: two tabs, **Selection** and **Theme**. Selection shows `SectionForm` when a section is selected, otherwise `PageForm` for the current page.
- `SectionForm({ section, pageId, apply })`: the title is the section label, then a **Variant** segmented control (`setSectionVariant`), **Background** swatches (`setSectionBackground`), then one control per `FieldDef` in order, each writing with `updateSectionProp` and key `field:{sectionId}:{path}`.
  - `text`/`textarea` show a character counter when `maxLength` is set;
  - `richtext` is a textarea with a one-line formatting hint;
  - `link` is a label + URL pair, with a "Show button" switch when optional (off → `undefined`). URLs that `safeUrl` would turn into `#` show "Links must start with https://, /, #, mailto: or tel:";
  - `links` and `navLinks` are a list editor (add, remove, reorder up/down, max), and `navLinks` has an "Automatic (all pages)" switch;
  - `image` is a URL + alt text, with a note "Image uploads arrive in a later update.".
  A section whose props fail `propsSchema` shows the validation messages at the top, with a "Reset to defaults" button.
- `PageForm({ doc, pageId, apply })`: Title (required, 60 max), Address (prefix `/`, disabled with "Home page" for home; it shows `pageSlugError` inline and only applies valid values: the input keeps local state while invalid), SEO description (160 max, counter).
- `ThemeForm({ doc, apply })`: Site name; Palette (5 swatch cards built from `PALETTES`, showing bg/surface/accent/text, with an `aria-pressed` card); Fonts (3 cards, each showing "Aa" in that pair's heading stack); Corners (`none/sm/md/lg`); Spacing (`compact/normal/relaxed`). Each change is one undo step.

- [ ] **Step 1: Failing tests:** typing in the hero Title updates `props.title` in the `apply`d doc, and 5 keystrokes share one coalesce key; turning off "Show button" for `secondary` removes the key; `javascript:x` as a URL shows the warning; navLinks "Automatic" on → `"auto"`, off → the current pages as an explicit list; the page Address `"About Us"` shows "Invalid page address" and does not apply; a duplicate address shows "Duplicate page address"; picking the `midnight` palette applies `theme.palette = "midnight"`; a section with invalid props shows "Reset to defaults", and clicking it restores `defaultProps`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS + typecheck.
- [ ] **Step 5:** Browser check: change the palette, the fonts and a hero variant → the preview updates without losing its scroll position; screenshot the inspector with each tab.
- [ ] **Step 6:** Commit `feat(editor): inspector for sections, pages and theme`.

### Task 9: Publish from the editor, browser smoke test and docs

**Files:** Create `apps/editor/src/editor/PublishButton.tsx`, `apps/editor/e2e/editor_smoke.py`, `apps/editor/e2e/README.md`; Modify `TopBar.tsx`, `apps/editor/package.json` (script `e2e`: `vite build && python3 -I e2e/editor_smoke.py`), `README.md` (an editor section with a screenshot path `docs/images/editor.png`), `docs/superpowers/notes/carryover.md` (mark the Plan 3 items done; add a "From Plan 3" section for anything deferred, including "Verify the editor in Safari"); Create `docs/images/editor.png`; Test `apps/editor/test/PublishButton.test.tsx`

**Interfaces:**
- `PublishButton({ siteId, flush, status, onPublished })`: click → `await flush()`. If it returns `false` (invalid, conflict or too large) → a popover explains why, and nothing is published. Otherwise `api.publish` → a popover "Your site is live" with the URL (opens in a new tab) and "Published just now". Busy label "Publishing…". Errors use `errorMessage` (including the `invalid_site` issue list).
- `editor_smoke.py`: it serves `dist/` with a Python static server with an SPA fallback, mocks every API call with `page.route` (an in-memory site document; PUT updates it and returns `updatedAt`), and runs in headless Chromium. Steps, asserting each:
  1. open the editor;
  2. select the hero, edit its title inline and wait for the PUT;
  3. add a Text section;
  4. drag it above the hero;
  5. undo, then redo;
  6. add the page "Contact" and see it in the navbar of the preview;
  7. switch the palette to `midnight`;
  8. switch to phone;
  9. Publish → the URL is shown.
  At the end it saves `docs/images/editor.png` (1440×900, desktop, hero selected). It exits non-zero on any failure.

- [ ] **Step 1: Failing tests:** Publish calls `flush` before `api.publish`; `flush → false` means no publish and the reason is shown; success shows the URL link with `target="_blank"`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** root `pnpm test`, `pnpm typecheck`, `pnpm --filter editor e2e` → all PASS.
- [ ] **Step 5:** Commit `feat(editor): publish from the editor, browser smoke test, docs`.
