# Webfy on Phones Implementation Plan (Plan 13)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Every screen of the app works on a phone, the visual editor included: nothing cut off, nothing overlapping, and everything the mouse does there has a touch equivalent.

**Architecture:** The app pages need CSS only. The editor gets a second, "compact" layout below 900 px: the canvas fills the screen, a bottom bar opens the two side panels as bottom sheets, and the floating toolbars of the selection move into a dock at the thumb. The panels, the inspector and the canvas code stay the same components. Touch gestures are added next to the mouse code, chosen by `pointerType`, so they also work on a large tablet with the desktop layout.

**Tech Stack:** React 19, plain CSS with `tokens.css`, dnd-kit, Vitest + jsdom, Playwright (Python) for the browser test.

**Spec:** the request ("edit the app's interface so that it looks good on a phone too") and `docs/superpowers/notes/carryover.md`: "Not tested: touch devices", "dragging by touch" (Plan 10, open).

## What is broken today (375 x 667, measured)

- Dashboard: the site's buttons lie over its name and address. Below 560 px the row has one grid column, but the container query still puts the actions in column 2.
- Editor: `min-width: 760px`, so the page is twice as wide as the phone; the inspector and Publish are off screen.
- Editor: touch can select, but not write (needs a double click) and not drag.
- Every input has 13 or 14 px letters: iPhones zoom the page in when one gets the focus, and it stays zoomed.
- `[data-tooltip]:hover` tooltips stay on screen after a tap.

## Global Constraints

- The product (interface, code, docs) is in English. Colours, spacing and type come from `apps/editor/src/styles/tokens.css`.
- Compact layout: `(max-width: 899px)`, in CSS and in `useCompact`. From 900 px up, with a mouse, the app looks and behaves exactly as before.
- Works from 320 to 899 px wide, and at 844 x 390 (a phone on its side). No horizontal page scroll anywhere.
- In the compact layout tap targets are at least 40 x 40 px, except: a row of colour dots or palettes (at least 32 px).
- Letters in `input`, `select` and `textarea` are at least 16 px when `(max-width: 899px), (pointer: coarse)`.
- Published sites do not change by a byte: only `PREVIEW_CSS` may change in `packages/renderer`.
- No new dependency. Respect `prefers-reduced-motion`.
- Every control has an accessible name; toggles have `aria-pressed` or `aria-expanded`.

## Review Focus

- Scrolling the preview with a finger that starts on a card or a text: it scrolls, never drags, selects or writes.
- A second finger or a cancelled touch (`pointercancel`) during a hold or a drag: everything goes back, and later edits still reach the preview.
- Rotating the phone or resizing across 900 px with a sheet open, or while writing: no lost text, no panel that stays hidden on desktop.
- Save problems on a phone ("Changed elsewhere", "Fix 2 problems to save"): message and its button are readable and reachable at 320 px.
- Long site names, page titles and addresses: cut with an ellipsis, never pushing a button off screen.

---

### Task 1: App pages and shared touch rules

**Files:** `apps/editor/src/styles/app.css`, `pages/upload.css`, `pages/UploadPage.tsx`, `editor/panels/RowMenu.tsx`, `editor/SaveStatus.tsx`, `editor/PublishButton.tsx`, `editor/editor.css` (only the `.ed-back::after` rules); tests next to the existing ones.

- [x] Site row: below 560 px the actions sit under the text in the one column, as a 2-column grid of equal buttons with Edit (or Upload new version) last; a lone last button spans the row. Name, badge, address and "Published ..." are fully visible.
- [x] `@media (max-width: 899px)`: `.btn` 40 px high, `.btn--sm` 36, `.btn--block` 44, `.icon-btn` 40 x 40, `.input`/`.select` 44; `.versions summary`, `.back-link` and the kind picker's options at least 40 px high.
- [x] `@media (max-width: 899px), (pointer: coarse)`: `font-size: 16px` for `input, select, textarea`, with enough specificity to beat `.input.insp-input`, `.insp-affix__input`, `.add-page__input` and the rest.
- [x] `@media (hover: none)`: no `[data-tooltip]::after` at all (`display: none`). Remove the now conflicting `.ed-back::after { display: block }` for such screens.
- [x] `100vh` page heights (`body`, `.app`, `.auth`) get a `100dvh` line after them, so that a phone's address bar causes no scroll on the login page.
- [x] `.auth__top` and `.auth__main` use smaller padding below 560 px; the messages head wraps when the site name is long.
- [x] Upload page: with `(pointer: coarse)` the drop zone does not speak of dropping. Render both titles, "Drop a .zip here" and "Choose a .zip", and let CSS show one (`display: none` on the other).
- [x] The three popups that close on an outside `mousedown` listen to `pointerdown` instead: iOS sends no mouse events for a tap on plain ground. Failing tests first (a `pointerdown` on `document.body` closes each).
- [x] `pnpm --filter editor test`, `pnpm --filter editor typecheck`; screenshots of login, register, try, dashboard (settings open, versions open), messages, upload at 320, 375 and 844 x 390. Commit.

### Task 2: Compact editor layout

**Files:** create `editor/useCompact.ts`, `editor/BottomBar.tsx`, `editor/SheetHead.tsx`, `editor/compact.css`; modify `editor/EditorPage.tsx`, `editor/TopBar.tsx`, `editor/DeviceToggle.tsx` (only if needed), `editor/editor.css`, `editor/canvas/PreviewFrame.tsx`, `editor/inspector/Inspector.tsx`; tests `test/useCompact.test.tsx`, `test/BottomBar.test.tsx`, `test/EditorPage.test.tsx`.

**Produces:**
- `useCompact(): boolean`: `useSyncExternalStore` over `matchMedia("(max-width: 899px)")`; false where `matchMedia` is missing (jsdom).
- `type Sheet = "structure" | "settings"`; `EditorBody` holds `sheet: Sheet | null` and `tall: boolean`.
- `BottomBar({ sheet, tab, onOpen, device, onDevice })`: `nav` "Editor" with the buttons **Sections** (structure sheet), **Edit** (settings sheet, Selection tab), **Theme** (settings sheet, Theme tab), each icon over label with `aria-expanded`, then `DeviceToggle`. A second tap on the open one closes it.
- `SheetHead({ title, tall, onTall, onClose })`: title, "Make taller"/"Make shorter" (`aria-pressed`), "Close".
- `Inspector` gets optional controlled `tab?: Tab; onTab?: (t: Tab) => void` (uncontrolled as today when omitted) and exports `Tab`.
- `PreviewFrame` gets `compact?: boolean`: no frame bar (its height counts as 0).

Layout, top to bottom, as a grid of `100dvh`: top bar, canvas (`minmax(0, 1fr)`), dock slot (Task 3), sheet (55% of the height, `tall`: 100% minus top bar and bottom bar; canvas shrinks and stays visible above the 55% sheet), bottom bar. On its side (`max-height: 480px`) the open sheet sits to the right of the canvas instead, 50% wide, and the "taller" button is hidden.

- [x] Failing tests (matchMedia stubbed to compact): both panels have `hidden` at first; Sections, Edit and Theme open the right panel and tab; the same button, Close and Escape close it and the focus goes back to the bar button; the preview starts on Phone when `innerWidth < 600`, on Tablet otherwise; `openAddSection` from the canvas shows the dialog with every sheet closed; going from compact to wide un-hides both panels; not compact: no bottom bar, no `hidden`, Desktop preview.
- [x] Top bar, compact: Back (icon, name "All sites"), site name over the save status, Undo, Redo, Publish. No mark, no device toggle. `.save--error` states leave the small slot and show as a full-width strip under the bar, with their button; the popovers are fixed, 8 px from both sides, under the bar.
- [x] Remove "The editor works best on a larger screen." and the old 899 px rules in `editor.css` and `inspector.css`.
- [x] Panels in a sheet: rows 44 px, reorder handle 40 px wide, row menu trigger and items 40 px, "Add" buttons 44; inspector: fields, affixes, item bars, segmented buttons, steppers and switches at least 40 px, colour dots 36. The add-section list has one column below 600 px, dialogs use the whole width with 12 px margins and at most `100dvh - 24px`; the media library too.
- [x] Sheets use `overscroll-behavior: contain`; a sheet that opens slides up 160 ms unless motion is reduced (no `transform` left on it afterwards).
- [x] Selecting a section with a sheet open scrolls it into the smaller canvas.
- [x] Tests, typecheck, screenshots at 320, 375, 768 and 844 x 390 of: closed, each sheet, tall, add section, media library, published popover. Commit.

### Task 3: Touch in the canvas

**Files:** create `editor/canvas/SectionToolbar.tsx` (taken out of `SelectionOverlay`), `editor/canvas/TouchDock.tsx`, `editor/useKeyboardInset.ts`; modify `canvas/PreviewFrame.tsx`, `canvas/useCanvasDrag.ts`, `canvas/SelectionOverlay.tsx`, `canvas/ElementToolbar.tsx`, `canvas/CanvasHint.tsx`, `canvas/canvas.css`, `editor/EditorPage.tsx`, `editor/compact.css`, `packages/renderer/src/preview.ts` (`PREVIEW_CSS`); tests `test/PreviewFrame.test.tsx`, `test/TouchDock.test.tsx`, `test/canvasHarness.tsx` (a `touch` variant of the pointer helpers), `test/CanvasHint.test.tsx`.

**Gestures** (when `pointerType === "touch"`, any layout):
- A tap selects, as now. A tap on the text that is already selected starts writing there, inside the click handler (iOS opens the keyboard only from a user gesture). A tap on another element while writing ends the writing and selects.
- Holding a finger still for 400 ms (at most 8 screen px of travel) picks up what the mouse would drag: an item, or an element in the desktop preview. Then the drag is the existing one, with its edge scrolling. `navigator.vibrate?.(10)` at pick-up. In the phone and tablet preview an element that only moves freely gives the existing notice.
- More travel before 400 ms, `pointercancel` or a second finger: nothing is picked up, and pending patches are applied.
- While a touch drag runs, a non-passive `touchmove` listener prevents scrolling; the `touchend` that ends it is prevented, so no click follows. `contextmenu` in the frame is prevented for touch.
- `pointerover` from touch sets no hover outline and no hovered "+".
- `PREVIEW_CSS`: `-webkit-touch-callout: none; -webkit-user-select: none; user-select: none; touch-action: manipulation` on `html`, and `user-select: text` on `[contenteditable]` and what is in it.

**Interfaces:**
- `createCanvasDrag`: `pressFrame(e, target)` holds when `e.pointerType === "touch"`.
- `CanvasApi` gets `done: () => void` (ends writing, keeps the text).
- `SectionToolbar({ section, index, count, handle?, onMove, onDuplicate, onDelete, extra? })`, used by the overlay (with the handle, as today) and the dock (without).
- `TouchDock`: shown in the compact layout when something is selected and no sheet is open. Section selected: tile and name, Move up, Move down, Duplicate, Delete, Edit settings (opens the settings sheet). Element selected: a button "Select <Section> section" with the tile, then `ElementToolbar`, then Edit settings; while writing, "Done" replaces Write. The row scrolls sideways when it does not fit; buttons are 40 px.
- `PreviewFrame compact`: `SelectionOverlay` draws outlines, guides, drop line and "+" (44 px hit area) but no section bar and no floating controls.
- `useKeyboardInset(active: boolean): number`: px at the bottom of the layout viewport that the on-screen keyboard covers, from `visualViewport` (`resize`, `scroll`); 0 below 120 px or without `visualViewport`. While writing in the compact layout the dock is moved up by it, so that Bold, Italic and Done stay above the keyboard.
- Font size steps: in the phone and tablet preview the size is not known; there the two buttons, in the dock, say "Switch to Desktop to change the size" (`onNotice`) instead of being dead.
- `CanvasHint`: for `(pointer: coarse)`: "Tap to select.", "Tap again to write.", "Hold a card to move it."

- [x] Failing tests: tap, tap again writes; tap on another element selects only; hold 400 ms then move swaps two cards; move at once does nothing and a following `doc` change is patched in; `pointercancel` mid-drag restores; the mouse tests stay as they are and pass. Dock: contents for section, text, image and item; Edit settings opens the sheet; Text colour opens the sheet; Done ends writing. `useKeyboardInset` with a fake `visualViewport`.
- [x] Implement. Tests, typecheck, `pnpm --filter @webfy/renderer test`. Commit.

### Task 4: Browser test on a phone, docs

**Files:** create `apps/editor/e2e/mobile_smoke.py`; modify `apps/editor/package.json` (`e2e:mobile`), `apps/editor/e2e/README.md`, `README.md`, `docs/superpowers/notes/carryover.md`.

- [x] Chromium with `is_mobile`, `has_touch`, 375 x 667 (real touches through CDP `Input.dispatchTouchEvent` for hold and scroll), and a layout pass at 320, 768 and 844 x 390. Checks: no horizontal scroll on any route; no overlap in the site row; every visible button in the compact editor is at least 40 px (dots and palettes 32); tap to select; tap again and type, autosaved; hold and drag swaps two cards; a swipe scrolls and changes nothing; reorder in the Sections sheet by touch; add a section; change the palette; publish and see the address; undo; no console errors.
- [x] README: the phone layout in the feature list, one phone screenshot (`docs/images/editor-phone.png`, written by the test) and test counts. Carryover: "Done in Plan 13", "From Plan 13 (open)" (real iPhone not tested, and what else is left), and close the touch items of Plans 3 and 10.
- [x] Run `pnpm test`, `pnpm typecheck`, `e2e`, `e2e:webkit`, `e2e:mobile` once each. Commit.
