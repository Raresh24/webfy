# Webfy Plan 10: Easy editor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A preview that can never go blank, with click to select, double click to write, drag to move, and per-element / per-section styles.

**Architecture:** The preview stays an iframe rendered by `@webfy/renderer`; the editor owns all interaction through listeners on the frame document plus an overlay in the parent page. Overrides are data on the section, turned into extra CSS by the renderer, so the preview and the published site match.

**Tech Stack:** TypeScript, React 19, Vite 7, Vitest, Zod, Playwright for Python, WebKitGTK + Selenium for the Safari-engine smoke test.

**Spec:** `docs/superpowers/specs/2026-12-23-easy-editor-design.md`

## Global Constraints

- All product text, code and docs in English. No new runtime dependencies.
- A document with no `look`, `elements` or `_style` publishes byte-identical files (the existing hash test must pass unchanged).
- Renderer input is untrusted: every value reaching HTML or CSS is validated against a list or regex; invalid values are dropped silently.
- No `style=` attributes in renderer HTML. No script in the preview: CSP `script-src 'none'` stays.
- The frame is another realm: never `instanceof` on its nodes.
- Free offsets apply only inside `@media (min-width:900px)`.
- One gesture = one undo step.
- Each task ends with `pnpm typecheck` and the tests of the packages it touched green, then a commit.

## Review Focus

- Double click on a link or button in the page: starts writing, never navigates (Task 3).
- A card moved, copied or removed from the inspector: its colours go with it (Task 2, 3).
- Undo during or right after a drag or while writing: consistent document, frame still alive (Task 3).
- Hostile style values (`color:"red;}body{display:none"`, a section id with quotes): ignored (Task 2).
- Paragraph text round trip: opening and closing the writer without typing leaves the source byte-identical (Task 3).

---

### Task 1: The preview can never go blank

**Files:**
- Modify: `packages/renderer/src/preview.ts`, `apps/editor/src/editor/canvas/PreviewFrame.tsx`, `apps/editor/src/App.tsx`, `apps/editor/src/main.tsx`
- Create: `apps/editor/src/components/ErrorBoundary.tsx`, `apps/editor/src/pages/NotFound.tsx`
- Test: `packages/renderer/test/preview.test.ts`, `apps/editor/test/PreviewFrame.test.tsx`, `apps/editor/test/ErrorBoundary.test.tsx`, `apps/editor/test/App.test.tsx`

**Interfaces — Produces:** `inertHtml(html: string): string` (exported from `preview.ts`, used by `renderPreviewParts`); `<ErrorBoundary resetKey?: unknown fallback={(reset: () => void) => ReactNode}>`.

- [ ] **Step 1: Failing renderer tests.** Render every section type and variant with default props in preview mode: no part matches `/\s(href|action|formaction|target)="/`; links keep the address as `data-wf-href="…"`; text content containing the literal ` href="x"` is unchanged (it is escaped as `&quot;`). `renderPreviewHtml` still contains the CSP meta.
- [ ] **Step 2: Implement `inertHtml`.** Rename those attributes to `data-wf-<name>`, only inside tags. Attribute values are always escaped, so ` name="[^"]*"` in renderer output is unambiguous. Add `:where(a:not([href])){text-decoration:underline;cursor:default}` to `PREVIEW_CSS`, so links without `href` keep the browser's default underline at zero specificity. Update tests that looked for `href` in preview output. Published output is untouched.
- [ ] **Step 3: Failing frame tests.** The iframe `sandbox` is exactly `allow-same-origin allow-scripts`. When `load` fires and the frame has no `main[data-wf-preview-main]`, or `contentDocument` is null, `srcdoc` is written again from the latest document (at most 3 times in a row without a good load), and later edits still patch it.
- [ ] **Step 4: Implement** the sandbox change (update the comment with the WebKit reason) and the self-repair in `onLoad`.
- [ ] **Step 5: Failing app tests.** A child that throws shows "Something went wrong" with a "Try again" button that re-renders the children; `resetKey` changing also resets it; an unknown address shows "Page not found" with a link to `/`.
- [ ] **Step 6: Implement.** Boundaries: around `<App/>` in `main.tsx` ("Reload" and "Back to your sites"), and in `EditorPage` separately around the canvas, each side panel body and the inspector (`resetKey` = the document plus the selection), so Undo in the top bar always stays usable. `<Route path="*">` renders `NotFound`.
- [ ] **Step 7: Run, commit** `fix: preview can no longer navigate away or go blank`.

### Task 2: Styles on one element or one section (renderer and ops)

**Files:**
- Create: `packages/renderer/src/elements.ts` (reading, CSS), `packages/renderer/src/looks.ts` (looks, CSS scoping), `packages/renderer/src/font-options.ts`
- Modify: `types.ts`, `sections/shared.ts`, all `sections/*.ts`, `sections/index.ts`, `site.ts`, `fonts.ts`, `theme.ts`, `index.ts`; `apps/editor/src/editor/ops.ts`
- Test: `packages/renderer/test/{elements,looks}.test.ts`, `apps/editor/test/ops.test.ts`

**Interfaces — Produces:**
```ts
// elements.ts
export interface ElementStyle { look?; color?; background?; font?; size?; bold?; italic?; align?; x?; y? } // as in the spec
export const COLOR_TOKENS: readonly ["text","muted","accent","bg","surface","accent-soft"];
export function readElementStyle(v: unknown): ElementStyle;               // drops everything invalid
export function elementStyles(section: Section): Map<string, ElementStyle>; // full path -> style ("items.2" for box, "items.2.title")
export function elementStyleAt(section: Section, path: string): ElementStyle;
export function elementCss(doc: SiteDocument): string;                    // "" when nothing is set
export type ElementKind = "text" | "button" | "image" | "item";
// looks.ts
export interface Look { id: string; name: string; kind: "palette" | "pack"; scheme: "light"|"dark"; colors: { bg; surface; text; muted; accent } }
export const LOOKS: readonly Look[];                                       // 5 palettes, then the packs
export function sectionLook(style: unknown): string | null;
export function scopeCss(css: string, where: string, body: string | null): string;
export function lookCss(doc: SiteDocument): string;
// font-options.ts
export interface FontOption { id: string; label: string; stack: string }
export const FONT_OPTIONS: readonly FontOption[];                          // unique families of FONT_PAIRS and packs, sorted by label
// fonts.ts
export function siteFontFaces(doc: SiteDocument): FontFace[];              // theme + looks + element fonts, no duplicates
// ops.ts
export function setElementStyle(doc, pageId, sectionId, path, patch: Partial<ElementStyle>): SiteDocument; // undefined removes a key; empty objects are cleaned up
export function clearElementStyle(doc, pageId, sectionId, path): SiteDocument;
export function setSectionLook(doc, pageId, sectionId, look: string | null): SiteDocument;
export function moveItem(doc, pageId, sectionId, listKey: string, from: number, to: number): SiteDocument;
```

**HTML hooks.** `fieldAttr(ctx, path)` keeps `data-wf-field` in preview and, in both modes, adds ` data-wf-el="<sectionId>:<path>"` when the element has a style, and ` data-wf-el-look="<id>"` when it has a look. New `itemAttr(ctx, path)` (preview `data-wf-item="items.2"`, same style hooks) on each card, testimonial, gallery and footer link container; `boxAttr(ctx, "image")` (preview `data-wf-box="image"`, same style hooks) on the media container of the split/centered hero and of text-image. The rich text body wrappers of `text` and `text-image` get `fieldAttr(ctx, "body")`. A section with a look gets `data-wf-look="<id>"` on its root.

**CSS rules.** Selector `[data-wf-el="id:path"]`, only for ids matching `/^[A-Za-z0-9_-]{1,64}$/`; declarations `!important`.
- colour token → `var(--color-<token>)`; hex as is.
- background: also `padding:.5em .75em;border-radius:var(--radius-control)` for text, `padding:1.25rem;border-radius:var(--radius)` for items, no padding for buttons; without `color`, `#17181A` or `#FFFFFF` by higher contrast against the resolved hex (resolve tokens through the element's look, else the section's look, else the theme).
- size `S`: `S<=20` → `Spx`; else `clamp(max(18, round(.55*S))px, (S/12.8)vw, Spx)`.
- offset: inside `@media (min-width:900px)`, `translate: X Y`, each `min(Npx, N/12.8 vw)` for positive and `max(...)` for negative; add `overflow-x:clip` on that section's root.

**Looks.** `lookCss` emits the look's variables (from `themeCss` logic, split out so one function returns the entries for a theme) on `[data-wf-look="id"]` / `[data-wf-el-look="id"]`, plus `background:var(--color-bg);color:var(--color-text);font-family:var(--font-body)` (text elements also `padding:.5em .75em;border-radius:var(--radius);border:var(--border,0);box-shadow:var(--shadow,none)`; buttons get only the variables). For a pack look also the pack's stylesheet through `scopeCss`: `:where(…)` appended to each selector's last compound, before any pseudo-element, so specificity does not change:
  - section look: `:where([data-wf-look="id"],[data-wf-look="id"] *):where(:not([data-wf-el-look],[data-wf-el-look] *))`
  - element look: `:where([data-wf-el-look="id"],[data-wf-el-look="id"] *)`
  - the page's own pack, only when the document uses any look: `:where(:not([data-wf-look],[data-wf-look] *,[data-wf-el-look],[data-wf-el-look] *))`
  In a look sheet a plain `body` selector becomes the look root (`body` argument); `html`, `:root` and `body` with a pseudo-element or descendant are dropped. `@media`/`@supports` are recursed into, `@keyframes`/`@font-face` pass through once. Cache results per pack and mode.
- Element styles come after look CSS. A look on a text inside an item is ignored.

**Ops.** Path `items.2` → `props.items[2]._style.box`; `items.2.title` → `props.items[2]._style.title`; `links.0.label` → `props.links[0]._style.label`; else `style.elements[path]`. `setSectionVariant` and the editorial switch in `setPack` also remove `x`/`y` from all elements of that section.

- [ ] **Step 1: Failing tests, reading:** valid values survive; `{color:"red;}body{display:none",font:"Nope",size:9999,align:"x",x:"1",look:"zzz"}` reads as `{}`; `x` on `items.0` is ignored.
- [ ] **Step 2: Failing tests, CSS:** exact strings for `size:48` (`clamp(26px, 3.75vw, 48px)`), `x:-64` (`max(-64px, -5vw)`), auto text colour on `#111111` and on `#FFE600`; an id with a quote gives no CSS; publish HTML of a styled hero has `data-wf-el` on the title only and no `data-wf-field`.
- [ ] **Step 3: Failing tests, looks:** `scopeCss` on `.a,.b::before{x:y}`, `@media(...){.a:hover{}}`, `a:not(.x,.y) > b{}`; for all 28 packs the scoped sheet has balanced braces and as many style rules as the source minus the dropped ones; page fonts plus look fonts are published once each; two looks in one page keep both variable sets.
- [ ] **Step 4: Failing tests, ops:** round trip set/clear returns a document deep-equal to the start; styles follow items through `moveItem`; variant switch drops only offsets.
- [ ] **Step 5: Implement** until green; the publish hash test passes unchanged; every section still validates.
- [ ] **Step 6: Commit** `feat: styles and looks on single elements and sections`.

### Task 3: Select, write and drag on the canvas

**Files:**
- Create in `apps/editor/src/editor/canvas/`: `geometry.ts` (pure), `richText.ts` (pure DOM → source), `frameDom.ts` (helpers moved out of `PreviewFrame.tsx`), `SelectionOverlay.tsx`, `useCanvasDrag.ts`, `canvas.css`
- Modify: `PreviewFrame.tsx`, `EditorPage.tsx`, `packages/renderer/src/preview.ts` (`PREVIEW_CSS`)
- Test: `apps/editor/test/{geometry.test.ts,richText.test.ts,PreviewFrame.test.tsx,EditorPage.test.tsx}`

**Interfaces — Consumes** Task 2's ops. **Produces:**
```ts
// geometry.ts — all rects in frame CSS px
export type Rect = { left: number; top: number; width: number; height: number };
export function clampDelta(el: Rect, bounds: Rect, dx: number, dy: number): { dx: number; dy: number };
export function snapDelta(el: Rect, home: Rect, section: Rect, others: Rect[], dx, dy, tolerance): { dx; dy; guides: { x: number[]; y: number[] } };
export function toDesignPx(framePx: number, frameWidth: number): number;   // frameWidth >= 1280 ? n : n * 1280 / frameWidth, rounded
export function nearestIndex(point: { x: number; y: number }, rects: Rect[]): number;
export function dropIndex(y: number, rects: Rect[]): number;               // 0..n, by midpoints
// richText.ts
export function serializeRichText(root: Node): string;                     // p/div → blank line, br → \n, strong/b, em/i, a[data-wf-href]
// PreviewFrame props, added
selectedElement: string | null;                                            // path; owned by EditorPage, null when the section changes
onSelectElement(path: string | null): void;
onMoveElement(sectionId: string, path: string, x: number, y: number): void;
onMoveItem(sectionId: string, listKey: string, from: number, to: number): void;
onMoveSection(from: number, to: number): void;
onNotice(message: string): void;
```

Rules the code must follow:
- An element is the closest `[data-wf-field],[data-wf-box],[data-wf-item]` under the pointer. A field inside an item: first click selects the field, dragging it drags the item. Paths starting with an item index reorder; the others move freely.
- `pointerdown` (primary button) outside the element being written in calls `preventDefault`, ends any writing, focuses the frame window and captures the pointer. A drag begins at 4 screen px. Live movement uses `el.style.translate` through the CSSOM and is removed on drop, before the document change is applied. `pointercancel`, Escape or losing the frame cancels.
- `patch()` must not replace a section while it is dragged; catch up after.
- Rich text is written with `contenteditable="true"`; paste inserts plain text; `beforeinput` allows only text input, deletion, paragraphs, line breaks, bold, italic and history. If nothing was typed, the source is not touched. Limit 10,000 characters: over it, `onNotice("This text is at its 10,000 character limit.")` and the change is undone.
- An optional text that ends empty disappears from the page; notice "Empty text removed. Undo to bring it back."
- The overlay lives in the parent, `pointer-events:none` except its controls, positioned in a `requestAnimationFrame` loop that runs only while something is selected and writes styles only when they changed. It draws the element outline, snap guides, the section drop line, and a section bar with: drag handle, name, move up, move down, duplicate, delete.
- The canvas shows a "+" on the lower edge of the hovered or selected section that opens the Add section dialog and inserts after it.

- [ ] **Step 1: Failing tests** for `geometry.ts` (clamp on all four sides, an element larger than its section does not move, snap to home/centre/sibling with the right guides, `toDesignPx(100, 1280)===100`, `dropIndex` before/between/after) and `richText.ts` (every default `body` of the section library survives render → serialize byte-identical; nested bold + link; `<div>` paragraphs from Chrome; trailing `<br>`; nbsp → space).
- [ ] **Step 2: Implement both files.**
- [ ] **Step 3: Failing component tests:** click selects section and element with no `contenteditable`; `dblclick` on title, button, card text and paragraph text starts writing; Enter starts, Escape restores; pointer drag of 60 px calls `onMoveElement` once and of 3 px never; drag on Tablet calls `onNotice` and not `onMoveElement`; dragging card 0 over card 2 calls `onMoveItem(…,"items",0,2)`; Escape mid-drag calls nothing; arrow keys nudge.
- [ ] **Step 4: Implement;** move existing "click again to edit" tests to double click.
- [ ] **Step 5: Wire `EditorPage`** (`apply` with a coalesce key for arrow keys; no key for drags); add an EditorPage test: drag, undo, document deep-equal to the start.
- [ ] **Step 6: Commit** `feat: double click to write, drag to move`.

### Task 4: Style controls

**Files:**
- Create in `apps/editor/src/editor/inspector/`: `ElementForm.tsx`, `ColorField.tsx`, `FontField.tsx`, `LookField.tsx`; `apps/editor/src/editor/canvas/ElementToolbar.tsx`
- Modify: `Inspector.tsx`, `SectionForm.tsx`, `inspector.css`, `canvas.css`, `EditorPage.tsx`
- Test: `apps/editor/test/{ElementForm,LookField,ElementToolbar}.test.tsx`

**Interfaces — Consumes:** Task 2 ops and lists, Task 3 `selectedElement`. **Produces:** `<ElementForm doc section pageId path measuredSize apply onClose>`, `<LookField value onChange label>`.

- `ElementForm` sits at the top of the Selection tab when an element is selected, titled with the field's label ("Title", "Card 2", "Card 2: Title", "Image"), with a "Back to section" button. Controls by kind: text/button — Look (not inside items), Text colour, Background, Font, Size (− value +, steps 2 up to 24, 4 up to 64, 8 above), Bold, Italic, Align (not buttons); item — Look, Background, Text colour; image — only Position. All kinds: "Reset position" when `x`/`y` is set and "Reset style" when anything is set.
- `ColorField`: theme colour swatches with names as tooltips and accessible labels, a custom colour input, and "Same as page". Dragging inside the browser's colour picker is one undo step (coalesce key).
- `FontField`: a list with each name in its own font; the faces are loaded in the parent only when the list opens.
- `LookField`: "Same as page", palettes, packs, with the miniature page used in `ThemeForm` (extract it to `LookThumb.tsx` and reuse it there) and a search box. `SectionForm` gets it under the variant as "Section look".
- If text and background chosen by the user have contrast below 4.5:1, show "This text may be hard to read." (3:1 from 24 px).
- `ElementToolbar` floats above the selected element (below when there is no room): Write (pencil), −, +, Bold, Italic, colour dot (focuses Text colour in the inspector), Reset position. Hidden while dragging; while writing paragraph text it applies Bold and Italic to the selected words.

- [ ] **Step 1: Failing tests:** each control writes the expected op; "Same as page" removes the key; the low-contrast hint; picking a look on a card; the toolbar buttons and their accessible names.
- [ ] **Step 2: Implement.** **Step 3: Commit** `feat: style controls for elements and section looks`.

### Task 5: Editor look, browser tests, docs

**Files:**
- Modify: `editor.css`, `panels.css`, `inspector.css`, `canvas.css`, `tokens.css`, `sectionMeta.tsx`, `EditorPage.tsx`; `apps/editor/e2e/{editor_smoke.py,README.md}`, `README.md`, `docs/superpowers/notes/carryover.md`
- Create: `apps/editor/src/editor/canvas/CanvasHint.tsx`, `apps/editor/e2e/webkit_smoke.py`, `apps/editor/e2e/mock_server.py`
- Test: `apps/editor/test/CanvasHint.test.tsx`

- [ ] **Step 1: Look**, exactly the list under "Editor look" in the spec. Load the `frontend-design:frontend-design` skill first. All text at least 4.5:1, controls 3:1, visible focus everywhere, no layout shift on selection. The hint is dismissed with "Got it" or by the first drag or write, stored in `localStorage` (guarded with try/catch).
- [ ] **Step 2: Chromium smoke test:** update the writing steps to double click; add: drag a title and check the saved document and its position after reload; swap two cards; reorder sections from the canvas; change one text's colour, background and font and one section's look; click every element of every section type twice and check that the preview is still there; undo everything back to the start.
- [ ] **Step 3: WebKit smoke test** (`webkit_smoke.py`: `webkit2gtk-driver`, Selenium, `xvfb-run`; a local HTTP server for the mock API since Selenium cannot intercept requests; send `X-Frame-Options: DENY` like production): click a button in the page, preview alive; select; double click and type; paragraph text; drag a title; swap cards; reorder sections; undo. Skips with a clear message when the driver is missing. Script `e2e:webkit` in `package.json`; steps in the README.
- [ ] **Step 4: Published result:** render a site with offsets, element styles and three looks through `renderSite`; screenshots at 1440, 1000, 768 and 375 px; no horizontal scrolling, offsets only from 900 px up.
- [ ] **Step 5: Docs:** README feature list and `editor.png`; `carryover.md`: "Done in Plan 10", close the Safari items that now have a test, list what stays open.
- [ ] **Step 6: Commit** `feat: livelier editor, Safari-engine smoke test, docs`.
