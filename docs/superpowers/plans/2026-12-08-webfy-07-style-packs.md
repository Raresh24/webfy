# Webfy — Plan 7: Style Packs from Forme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A site can pick one of 7 **style packs** ported from the Forme web design atlas (`github.com/Raresh24/forme-atlas`), and its published pages and editor preview look as close as possible to that style's Forme demo, while sites without a pack render exactly as before.

**Architecture:** A pack has three levels. (1) **Tokens**: palette, fonts, radius, border, shadow and motion, copied mechanically from Forme's `data/styles/<id>.js` by a script into a generated file in `packages/renderer`, then turned into the existing CSS variables plus a few new ones, with WCAG AA fixes computed in code. (2) **A hand-written stylesheet per pack** that targets Webfy's stable `wf-*` classes and is rewritten from the Forme demo's CSS (the demo CSS targets its own markup, so it is a recipe, not a source). (3) **Layout variants**, only for Editorial Magazine: new `editorial` variants of Hero and Text that work with every theme. Everything is vendored and committed: publishing renders inside the API Worker at runtime, so nothing is fetched from Forme at build or deploy.

**Tech Stack:** Existing stack (TypeScript, Zod, Vitest 4, React 19, Vite, Wrangler 4). Fonts from `@fontsource` / `@fontsource-variable` 5.x (OFL). Screenshots with Python Playwright `1.63.0` (pinned, see `apps/editor/e2e/README.md`).

**Spec:** There is no separate design doc. The design is this plan's "Design decisions" section, built from rares's proposal "Webfy × Forme – stilurile ca theme packs" (3 levels, 5–8 pilot styles) and the analysis of both repos on 2026-12-08. rares's instruction for this plan: the packs must look **as similar as possible to the atlas demos**.

## Pilot packs

| Pack id | Forme demo | Fonts (display / body) | Signature to reproduce (from the demo and the style's blueprint) |
|---|---|---|---|
| `neo-brutalism` | `demos/neo-brutalism.html` | Space Grotesk 700 / Space Mono 400 | Cream paper with a faint dot grid; 3px black borders; hard 6px offset shadows that shorten on hover and go flat on press; uppercase heavy headings, tight tracking; one flat fill per card cycling accent / accent-2 / x1; a highlighted, slightly rotated eyebrow "sticker"; pill nav links with offset shadow. No gradients, blur or large radii. |
| `swiss-grid` | `demos/swiss-grid.html` | Archivo 800 / Inter 400 | Visible 12-column hairline grid; everything flush-left; huge tight headings; section numbers (01, 02…) via CSS counters; 1px rules between blocks; one red accent only; no shadows, no rounding; images grayscale. |
| `liquid-glass` | `demos/liquid-glass.html` | Sora 600 / DM Sans 400 | Deep navy page with 3–4 large blurred colour orbs fixed behind content (accent, accent-2, x1, x2); panels and cards as glass: `rgba(255,255,255,.10)` fill, `backdrop-filter: blur(24px) saturate(160%)`, 1px translucent border, inner top highlight; 28px radius; navbar as a floating glass pill; soft long easing. |
| `terminal-tui` | `demos/terminal-tui.html` | VT323 / IBM Plex Mono | Black-green phosphor screen; 4% scanlines over the page; text glow; headings prefixed with `> ` and a blinking block cursor after the hero title; buttons as `[ LABEL ]`; panes framed with 1px green borders and a title strip; no radius, no shadows, no fades (`steps(1)`); images shown monochrome green. |
| `accessible-calm` | `demos/accessible-calm.html` | Atkinson Hyperlegible 700 / 400 | Warm calm paper; 18px base text, 1.7 line height; 2px visible borders; 12px radius; every control at least 48px tall; links always underlined; 3px high-contrast focus ring with offset; no decorative motion. |
| `risograph-duotone` | `demos/risograph-duotone.html` | Archivo Black / Courier Prime | Off-white paper with SVG grain (`feTurbulence`, data URI); two inks (pink and blue) with `mix-blend-mode: multiply`; 2–3px misregistration offset on big titles and blocks; photos turned duotone (grayscale + multiply over an ink); hard 3px pink shadows; registration-mark corners on the hero. |
| `editorial-magazine` | `demos/editorial-magazine.html` | Playfair Display 800 / Source Serif 4 | Masthead with a double rule; huge serif display titles; small-caps section labels in the red accent; text in two columns with a column rule and a drop cap; pull-quote styling for testimonials; captions under images; thin rules everywhere; no shadows, no rounding. Uses the new `editorial` Hero and Text variants. |

Fonts already in Webfy: Inter, Source Serif 4. New families (11): Space Grotesk, Space Mono, Archivo, Sora, DM Sans, VT323, IBM Plex Mono, Atkinson Hyperlegible, Archivo Black, Courier Prime, Playfair Display.

## Design decisions

1. **Schema.** `ThemeSchema` gains `pack: z.string().max(40).optional()`. An unknown pack id is ignored at render time (same rule as unknown palettes). While a pack is set it owns colours, fonts and corners; `palette`, `fontPair` and `radius` stay in the document untouched, so choosing "Webfy classic" again restores the earlier look. `spacing` still applies.
2. **Nothing changes for sites without a pack.** Their `site.css`, HTML and font files are byte-for-byte what they were (the existing starter-CSS-hash test is the guard).
3. **Pack CSS lives in Webfy** (`packages/renderer/src/packs/css/<id>.ts`), not in Forme, because it targets `wf-*` classes. Forme stays the source of tokens only.
4. **Sync is a vendoring script**, not a fetch: `pnpm --filter @webfy/tools import-forme -- --forme <path-to-forme-atlas>` writes `packages/renderer/src/packs/forme.generated.ts` with the Forme commit it came from. Re-running it on a newer Forme commit shows up as a reviewable diff.
5. **Contrast is fixed in code, not by hand.** 14 of Forme's 40 accents fail AA as link text. The renderer derives an AA-safe `--color-accent` and keeps the raw ink as `--color-accent-fill` for fills where Forme uses it.
6. **No JavaScript per pack.** Effects are CSS only (the editor preview runs without scripts, and published sites only load `site.js`). Forme's interactive exercises (sticker board, draggable lens, terminal commands) are not ported. Animations stop under `prefers-reduced-motion` (already global in `BASE_CSS`).
7. **Editorial layout.** Choosing the Editorial Magazine pack in the editor also switches every Hero to `editorial` and every Text to `editorial`, in one undo step. Other packs never change variants.

## Global Constraints

- All Plan 1–6 Global Constraints still hold. Product copy, code, comments and docs are in **English**.
- Pack CSS uses colours **only** through variables (`var(--color-…)`), except `rgba(255,255,255,a)` and `rgba(0,0,0,a)` with `a < 1` (glass, scanlines, shade). No hex, `rgb()`, `hsl()` or named colours. Enforced by a test.
- Pack CSS may use `url()` only with `data:image/svg+xml` (published sites send `img-src 'self' https: data:` and `style-src 'self'`). No `@import`, no `@font-face`, no `expression`, no `javascript:`.
- Every pack must style every section type and every variant (navbar, hero, text, text-image, gallery, cards, testimonials, cta, video, form, footer) so none falls back to a look that clashes with the pack.
- AA: in every pack, `--color-text`, `--color-muted` and `--color-accent` reach 4.5:1 on `--color-bg` and on `--color-surface`; `--color-on-accent` on `--color-accent` and `--color-on-accent-fill` on `--color-accent-fill` reach 4.5:1.
- Fonts are self-hosted OFL faces, latin + latin-ext subsets (Romanian diacritics), only the faces the site's theme uses are published.
- Fidelity is judged against the Forme demo at the pinned commit (`forme-atlas` `d3e406b0b15ca046575e22ba4938cf1bb7e35cfc` unless the import records a newer one): its `assets/img/<id>/cover.webp`, `components.webp` and `m-top.webp`, and the demo itself opened in a browser.
- Python for screenshots runs as `python3 -I` from a venv with `playwright==1.63.0` and `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`.

## Review Focus

1. **A user picks a dark pack (Liquid Glass, Terminal TUI) on a site with a fullbleed hero image, a form and a gallery lightbox** → text over images stays legible (scrim), form inputs and the lightbox are readable and focus rings visible on dark. *Covered by the showcase screenshots in each pack task and the AA test in Task 3.*
2. **A pack is selected, then "Webfy classic" again, then undo/redo** → palette, fonts and radius come back exactly as before; heroes switched to `editorial` by the Editorial pack go back on undo but not on "Webfy classic". *Test in Task 12.*
3. **A document with `pack: "does-not-exist"` or a pack id with odd characters is published** → it renders as a site without a pack, publishes the classic fonts, and validation does not fail. *Test in Task 3.*
4. **Glass and blur in browsers without `backdrop-filter`** → panels still readable: every glass rule sits behind `@supports (backdrop-filter: blur(1px))` with an opaque `--color-surface` fallback. *Test (CSS string assertion) in Task 8.*
5. **Long words, Romanian diacritics and very long titles in uppercase display fonts (VT323, Archivo Black, Space Grotesk)** → no horizontal scroll at 375px, diacritics render in the pack font (latin-ext subset published). *Covered by the showcase document (Task 4 puts a long diacritic title in it) and the 375px screenshots.*

---

## File Structure

```
packages/fonts/
  files/                         + 11 families (woff2 + OFL-<slug>.txt)
  scripts/generate.mjs           FACES list extended; static weights supported
  src/index.ts                   FontFamily widened to string
packages/schema/src/site.ts      ThemeSchema.pack
packages/renderer/src/
  packs/forme.generated.ts       generated: raw Forme tokens for the 7 pilots
  packs/color.ts                 hex parsing, contrast, mixing (pure)
  packs/tokens.ts                FormeStyle -> PackTokens (AA fixes) -> CSS variables
  packs/css/<id>.ts              level-2 stylesheet per pack (7 files)
  packs/index.ts                 STYLE_PACKS registry, packOf(theme)
  theme.ts                       themeCss uses the pack when set
  fonts.ts                       fontFacesFor(theme)
  site.ts                        renderSiteCss appends the pack CSS
  sections/hero.ts, text.ts      new `editorial` variants (level 3)
  css.ts                         editorial variant CSS (theme-neutral)
tools/
  src/import-forme.ts            pure mapping Forme style -> FormeStyle record
  src/import-forme-cli.ts        reads forme-atlas, writes forme.generated.ts
  src/showcase-doc.ts            a site document using every section and variant
  src/render-showcase-cli.ts     renders the showcase once per pack into a folder
  showcase/shoot.py              screenshots of the showcase and the Forme covers
apps/editor/src/editor/
  inspector/ThemeForm.tsx        Style picker
  ops.ts                         setPack(doc, pack)
docs/images/styles/<id>.png      showcase screenshots (README gallery)
```

---

### Task 1: Self-hosted fonts for the pilot packs

**Files:**
- Modify: `packages/fonts/scripts/generate.mjs`, `packages/fonts/src/index.ts`
- Create: `packages/fonts/files/<slug>-latin[-ext][-<weight>].woff2` and `packages/fonts/files/OFL-<slug>.txt` for the 11 new families
- Regenerate: `packages/fonts/src/faces.generated.ts`, `packages/fonts/src/data.generated.ts`
- Test: `packages/fonts/test/fonts.test.ts`

**Interfaces:**
- Produces: `FONT_FACES` with new entries; `FontFamily` becomes `string`. Family naming rule: a variable font is `"<Name> Variable"` with weight range from its `wght.css` (e.g. `"Space Grotesk Variable"`, `"300 700"`); a static font is `"<Name>"` with one entry per weight and subset (e.g. `"Space Mono"`, `"400"`). Later tasks reference faces by these family names.

Families and builds (take files from npm, version `5.x`, latest patch): variable `@fontsource-variable/{space-grotesk,archivo,sora,dm-sans,playfair-display}` (`files/<slug>-{latin,latin-ext}-wght-normal.woff2`); static `@fontsource/{space-mono@400,700; vt323@400; ibm-plex-mono@400,700; atkinson-hyperlegible@400,700; archivo-black@400; courier-prime@400,700}` (`files/<slug>-{latin,latin-ext}-<w>-normal.woff2`). Copy each package's `LICENSE` to `files/OFL-<slug>.txt`. Unicode ranges: copy from each package's CSS (as the script header already says for the existing three).

- [ ] **Step 1: Fetch the files** into `packages/fonts/files/` with `npm pack <pkg>@5` in a temp folder and `tar -xzf`; rename to `<slug>-latin.woff2` / `<slug>-latin-ext.woff2` (variable) or `<slug>-latin-<w>.woff2` / `<slug>-latin-ext-<w>.woff2` (static). Record the exact package versions in the script header.
- [ ] **Step 2: Write failing tests** in `fonts.test.ts`: `it("has latin and latin-ext for every family and weight")` (group faces by family+weight, expect exactly the two subsets); `it("ships a licence file for every family")` (for each family slug, `files/OFL-<slug>.txt` exists and contains "SIL Open Font License"); `it("includes the pilot families")` (the 13 family names Inter Variable, Source Serif 4 Variable, JetBrains Mono Variable, Space Grotesk Variable, Space Mono, Archivo Variable, Sora Variable, DM Sans Variable, VT323, IBM Plex Mono, Atkinson Hyperlegible, Archivo Black, Courier Prime, Playfair Display Variable are all present). Existing hash tests stay.
- [ ] **Step 3: Run** `pnpm --filter @webfy/fonts test` → FAIL.
- [ ] **Step 4: Extend `FACES` in `generate.mjs`**, widen `FontFamily` to `string`, run `pnpm --filter @webfy/fonts generate`.
- [ ] **Step 5: Run** `pnpm --filter @webfy/fonts test && pnpm typecheck` → PASS. The existing three faces keep their hashes (no change to `inter-*`, `source-serif-4-*`, `jetbrains-mono-*`).
- [ ] **Step 6: Measure the API bundle**: `pnpm --filter api exec wrangler deploy --dry-run --outdir /tmp/api-dry --env production` and report the "Total Upload" and gzip size in the task report. Expected: it builds; size well under the 64 MiB limit (Cloudflare changelog 2026-09-04). If it is over 10 MiB gzip, stop and report.
- [ ] **Step 7: Commit** `feat(fonts): self-host the fonts of the pilot style packs`.

### Task 2: Import Forme tokens

**Files:**
- Create: `tools/src/import-forme.ts`, `tools/src/import-forme-cli.ts`, `packages/renderer/src/packs/forme.generated.ts`
- Modify: `tools/package.json` (script `"import-forme": "tsx src/import-forme-cli.ts"`)
- Test: `tools/test/import-forme.test.ts`

**Interfaces:**
- Produces (in `forme.generated.ts`, also the type used by Task 3):
  ```ts
  export interface FormeStyle {
    id: string; name: string; description: string;            // English (`name[1]`, `desc[1]`)
    pal: [string, string, string, string, string, string];      // bg, surface, text, accent, accent-2, muted
    extra: string[];                                            // Forme `x`
    font: { display: string; displayWeight: number; body: string; bodyWeight: number; displayFallback: "sans" | "serif" | "mono" | "display"; bodyFallback: "sans" | "serif" | "mono" | "display" };
    dna: { radius: string; border: string; shadow: string; dur: string; ease: string; base: number; ratio: number };
  }
  export const FORME_COMMIT: string;
  export const FORME_STYLES: Readonly<Record<string, FormeStyle>>;
  ```
- `import-forme.ts` exports `PILOT_IDS` (the 7 ids, in the table order) and `toFormeStyle(raw: unknown): FormeStyle` (throws `Error` naming the id and field on anything missing or malformed: palette not 6 hex colours, weights not numbers, `sc` not `[number, number]`).

- [ ] **Step 1: Write failing tests**: `toFormeStyle` on a fixture copied from `neo-brutalism.js` returns `pal[0] === "#FFF4E0"`, `font.display === "Space Grotesk"`, `dna.shadow === "6px 6px 0 #111111"`, `dna.base === 17`, `dna.ratio === 1.333`; a palette of 5 colours throws with a message containing `neo-brutalism` and `pal`; a missing `dna.sh` throws containing `dna.sh`.
- [ ] **Step 2: Run** `pnpm --filter @webfy/tools test` → FAIL.
- [ ] **Step 3: Implement** both files. The CLI takes `--forme <dir>`, imports `<dir>/data/styles/<id>.js` for each pilot (dynamic `import()` of a `file://` URL; these files are plain ES modules), reads the commit with `git -C <dir> rev-parse HEAD`, writes the generated file with a `// Generated by tools/src/import-forme-cli.ts from forme-atlas <commit>. Do not edit.` header, and prints one line per style.
- [ ] **Step 4: Run it** against a fresh clone: `git clone --depth 1 https://github.com/Raresh24/forme-atlas /tmp/forme-atlas && pnpm --filter @webfy/tools import-forme -- --forme /tmp/forme-atlas`. Expected: 7 lines, file written. Then `pnpm --filter @webfy/tools test && pnpm typecheck` → PASS.
- [ ] **Step 5: Commit** `feat(tools): vendor Forme style tokens for the pilot packs`.

### Task 3: Pack tokens, schema and renderer wiring

**Files:**
- Modify: `packages/schema/src/site.ts` (`pack`), `packages/renderer/src/theme.ts`, `packages/renderer/src/fonts.ts`, `packages/renderer/src/site.ts`, `packages/renderer/src/index.ts`
- Create: `packages/renderer/src/packs/color.ts`, `packages/renderer/src/packs/tokens.ts`, `packages/renderer/src/packs/index.ts`, `packages/renderer/src/packs/css/<id>.ts` (7 files, each exporting `export const CSS = ""` for now)
- Test: `packages/renderer/test/packs.test.ts`, plus `site.test.ts`, `theme.test.ts`, `fonts.test.ts`

**Interfaces:**
- Consumes: `FORME_STYLES` (Task 2), the font family names (Task 1).
- Produces:
  ```ts
  // packs/color.ts
  export function contrast(a: string, b: string): number;          // WCAG ratio, hex #RGB/#RRGGBB
  export function mix(a: string, b: string, weightA: number): string; // sRGB mix, returns #RRGGBB
  export function ensureContrast(fg: string, bgs: string[], toward: string, min = 4.5): string; // steps of 5% toward `toward` until >= min on every bg
  // packs/tokens.ts
  export interface PackTokens { scheme: "light" | "dark"; vars: Record<string, string> }
  export function packTokens(s: FormeStyle): PackTokens;
  // packs/index.ts
  export interface StylePack { id: string; name: string; description: string; tokens: PackTokens; fonts: { heading: string; body: string }; css: string; editorial: boolean }
  export const STYLE_PACKS: Readonly<Record<string, StylePack>>;   // the 7 pilots, table order
  export const STYLE_PACK_IDS: readonly string[];
  export function packOf(theme: Theme): StylePack | null;           // null for missing/unknown
  // fonts.ts (signature change, update every caller)
  export function fontFacesFor(theme: Theme): FontFace[];
  export function fontFaceCss(theme: Theme, urlFor: (face: FontFace) => string): string;
  ```
- `packTokens` variables (all existing 19 names keep their meaning, plus the new ones):
  - `--color-bg` pal0, `--color-surface` pal1, `--color-text` pal2; `scheme` dark when luminance(pal0) < 0.2.
  - `--color-muted` = `ensureContrast(pal5, [bg, surface], text)`; `--color-accent` = `ensureContrast(pal3, [bg, surface], text)`.
  - `--color-on-accent` = whichever of `bg`, `text`, `#000000`, `#FFFFFF` (in that order of preference) first reaches 4.5 on `--color-accent`; `--color-accent-fill` = pal3, `--color-on-accent-fill` = same rule on pal3; `--color-accent-2` = pal4, `--color-on-accent-2` = same rule on pal4; `--color-x1` = extra[0] ?? pal4, `--color-x2` = extra[1] ?? pal3.
  - `--color-accent-soft` = `mix(pal3, bg, 0.2)`, `--color-border` = the first `#hex` in `dna.border`, else `mix(text, bg, 0.18)`; `--color-scrim` `rgba(0,0,0,.58)` (light) / `rgba(0,0,0,.62)` (dark), `--color-on-scrim` `#FFFFFF`.
  - `--font-heading` / `--font-body`: `"<Family as in Task 1>", <Forme fallback stack for displayFallback/bodyFallback>`; `--heading-weight` displayWeight; `--heading-tracking` `-0.01em`; `--heading-scale` `1`; new `--body-weight` bodyWeight.
  - `--radius` and `--radius-control` = `dna.radius`; new `--border` = `dna.border` (`none` → `0 solid transparent`), `--shadow` = `dna.shadow`, `--dur`, `--ease`, `--font-size-base` = `base/16` rem, `--type-ratio` = ratio.
- `themeCss(theme)`: when `packOf(theme)` is set, emit `:root{color-scheme:<scheme>;…}` from the pack vars plus `--space-section`/`--space-gap` from `theme.spacing`; otherwise the current output unchanged. `renderSiteCss`: append `pack.css` after the section CSS (before `NOT_FOUND_CSS`) when a pack is set.

- [ ] **Step 1: Write failing tests** in `packs.test.ts`:
  - `contrast("#000000", "#FFFFFF")` ≈ 21; `contrast("#777777", "#FFFFFF")` ≈ 4.48 (2 decimals).
  - for every id in `STYLE_PACK_IDS`: text, muted, accent ≥ 4.5 on bg and surface; on-accent/accent, on-accent-fill/accent-fill, on-accent-2/accent-2 ≥ 4.5.
  - `risograph-duotone` (raw accent 2.7:1) gets `--color-accent` different from `#FF48B0` and keeps `--color-accent-fill: #FF48B0`.
  - `packOf({ ...theme, pack: "does-not-exist" })` is `null`; `packOf({ ...theme, pack: "__proto__" })` is `null`.
  - `themeCss` with `pack: "terminal-tui"` contains `color-scheme:dark` and `--font-heading:"VT323"`; with `spacing: "compact"` it contains the compact `--space-section`.
  - `fontFacesFor` with `pack: "neo-brutalism"` returns only Space Grotesk Variable and Space Mono faces; with `pack: "editorial-magazine"` Playfair Display Variable + Source Serif 4 Variable; with an unknown pack the `fontPair` faces.
  - `renderSite` for the starter template with `pack: "swiss-grid"` emits `assets/fonts/archivo-latin.<hash>.woff2` and no Inter-only extras beyond what Swiss uses (Inter Variable is its body font).
  - In `site.test.ts` the existing "keeps the starter site css hash unchanged" test must still pass unmodified; add `it("an unknown pack renders like no pack")` comparing `renderSiteCss` outputs.
  - Schema: a document with `pack` 41 characters long fails `SiteDocumentSchema`; one without `pack` passes.
- [ ] **Step 2: Run** `pnpm --filter @webfy/renderer test` → FAIL.
- [ ] **Step 3: Implement** the files and signature changes; update callers (`site.ts`, `preview.ts`, the editor if it calls `fontFaceCss`/`fontFacesFor` — `grep -rn "fontFacesFor\|fontFaceCss" apps packages`). Export `STYLE_PACKS`, `STYLE_PACK_IDS`, `packOf`, `type StylePack` from the package index.
- [ ] **Step 4: Run** `pnpm test && pnpm typecheck` → PASS (all workspaces; the API and editor compile against the new signatures).
- [ ] **Step 5: Commit** `feat(renderer): style pack tokens with contrast fixes`.

### Task 4: Showcase renderer and screenshot script

**Files:**
- Create: `tools/src/showcase-doc.ts`, `tools/src/render-showcase-cli.ts`, `tools/showcase/shoot.py`, `tools/showcase/README.md`
- Modify: `tools/package.json` (script `"showcase": "tsx src/render-showcase-cli.ts"`), `.gitignore` (`tools/showcase/out/`)
- Test: `tools/test/showcase-doc.test.ts`

**Interfaces:**
- Produces: `showcaseDoc(pack: string | null): SiteDocument` — one home page containing, in order: navbar (`simple`), hero `split`, text `single`, cards `boxed`, text-image (first variant), hero `centered`, cards `grid`, testimonials, gallery `grid`, cards `numbered`, cta, hero `fullbleed` with an image, text `two-column`, form `split`, video, footer `columns`; a second page `about` with navbar `centered`, hero `fullbleed` without image, text `editorial`, hero `editorial`, footer `simple` (the editorial variants arrive in Task 5; add them to the doc in Task 5). Titles include one long Romanian line: `Învățăm șțiință și artă: o școală pentru toți curioșii` and one 26-letter word `Internaționalizareaaaaaaaa`. Images use `/media/<id>-960.jpg`, where the ids must match `MEDIA_SRC_RE` (24 lowercase hex), so use `aaaaaaaaaaaaaaaaaaaaaa01`, `aaaaaaaaaaaaaaaaaaaaaa02`, `aaaaaaaaaaaaaaaaaaaaaa03` with `widths: [960]`.
- `pnpm --filter @webfy/tools showcase -- --out tools/showcase/out` writes `out/<pack|classic>/` for `classic` plus every `STYLE_PACK_IDS` entry, using `renderSite` with the real `fontBytes`, and writes the three media files (generated by `shoot.py`, see below).
- `python3 -I tools/showcase/shoot.py --out tools/showcase/out --forme /tmp/forme-atlas` (1) creates `media/aaaaaaaaaaaaaaaaaaaaaa0{1,2,3}-960.jpg` in every site folder if missing, by screenshotting a 960×640 element painted with CSS gradients and shapes (three different compositions: a landscape, a portrait-ish figure, an object), (2) serves each `out/<id>/` folder at the root of its own `http.server` on a free port (pages use root-absolute `/assets/` and `/media/` URLs, so a shared server with subfolders breaks them), (3) captures every site at 1280×800 full page and 375×812 full page into `out/shots/<id>-desktop.png` / `-mobile.png`, plus `out/shots/<id>-about-desktop.png`, (4) writes `out/shots/compare-<id>.png`: the Forme `cover.webp` (left) next to the Webfy desktop top 1280×800 (right), made by screenshotting a local HTML page that places both images side by side (no Pillow). It prints the paths.

- [ ] **Step 1: Write failing test**: `showcaseDoc("neo-brutalism")` passes `validateForPublish`; contains every section type in `SECTION_TYPES`; for every type, every variant in `def.variants` appears at least once across both pages (the editorial variants are checked once Task 5 adds them); `theme.pack === "neo-brutalism"`; `showcaseDoc(null)` has no `pack`.
- [ ] **Step 2: Run** `pnpm --filter @webfy/tools test` → FAIL; implement; → PASS.
- [ ] **Step 3: Run** the CLI and `shoot.py`; open two screenshots with the Read tool to confirm they render (classic desktop, classic mobile). Expected: classic looks like today's Webfy.
- [ ] **Step 4: Commit** `feat(tools): showcase site and screenshots for style packs`.

### Task 5: Editorial variants of Hero and Text (level 3)

**Files:**
- Modify: `packages/renderer/src/sections/hero.ts`, `packages/renderer/src/sections/text.ts`, `packages/renderer/src/css.ts` (`HERO_CSS`, `TEXT_CSS`), `tools/src/showcase-doc.ts`
- Test: `packages/renderer/test/sections.test.ts`, `tools/test/showcase-doc.test.ts`

**Interfaces:**
- Produces: hero variant `"editorial"` appended to `hero.variants`, text variant `"editorial"` appended to `text.variants`. Markup (classes later tasks style):
  - Hero editorial: `<section class="wf-section wf-hero wf-hero--editorial…"><div class="wf-container wf-hero__inner"><div class="wf-hero__masthead">` eyebrow `<p class="wf-eyebrow wf-hero__eyebrow">` + `<h1 class="wf-hero__title">` `</div><div class="wf-hero__deck">` subtitle + actions `</div>` then, if an image, `<figure class="wf-hero__figure">` image + `<figcaption class="wf-hero__caption">` (the image `alt`) `</figure>` `</div></section>`.
  - Text editorial: same as `single` plus root class; the body gets `wf-text__body--editorial`.
- Theme-neutral CSS (works with every palette and pack, uses only existing variables): hero editorial — double rule above the masthead (`border-top: 3px double var(--color-text)`), title up to `clamp(3rem, 1.6rem + 6vw, 7rem)`, deck in two columns from 900px with a 1px `var(--color-border)` column rule, figure full container width with 16/9 crop; text editorial — body in two CSS columns from 900px (`column-gap: var(--space-gap)`, `column-rule: 1px solid var(--color-border)`), drop cap on the first paragraph (`::first-letter`, 3.4em, `float:left`, heading font, accent colour).

- [ ] **Step 1: Write failing tests**: hero editorial renders `wf-hero--editorial`, `wf-hero__masthead`, `wf-hero__deck`, and `<figcaption class="wf-hero__caption">` with the escaped alt only when an image is set; text editorial has `wf-text__body--editorial`; in preview mode both keep the same `data-wf-field` hooks as the other variants (`title`, `subtitle`, `eyebrow`, `heading`). The existing "every variant renders one root element" loops cover the rest automatically.
- [ ] **Step 2: Run** `pnpm --filter @webfy/renderer test` → FAIL; implement; → PASS. Add the editorial sections to `showcaseDoc` page `about` and re-enable the editorial check in the showcase test; `pnpm test` → PASS.
- [ ] **Step 3: Check the starter CSS hash test.** The starter template uses Hero and Text, so `HERO_CSS`/`TEXT_CSS` changes move its hash. Append the editorial rules to `HERO_CSS`/`TEXT_CSS` only as **separate exports** (`HERO_EDITORIAL_CSS`, `TEXT_EDITORIAL_CSS`) that `renderSiteCss` adds only when a section in the document uses an `editorial` variant (or `allSections` is set, for the preview). The hash test must pass unmodified.
- [ ] **Step 4: Commit** `feat(renderer): editorial hero and text variants`.

### Tasks 6–11 and 13: One pack stylesheet each

Each of these tasks has the same shape. **Task 6: neo-brutalism. Task 7: swiss-grid. Task 8: liquid-glass. Task 9: terminal-tui. Task 10: accessible-calm. Task 11: risograph-duotone. Task 13: editorial-magazine** (after the editor task, so the reviewer can also check the variant switch).

**Files:**
- Modify: `packages/renderer/src/packs/css/<id>.ts` (the `CSS` string)
- Create: `docs/images/styles/<id>.png` (the 1280×800 desktop top from the showcase)
- Test: `packages/renderer/test/packs-css.test.ts` (created in Task 6, extended by each later task with its id)

**Interfaces:**
- Consumes: the variables from Task 3, the classes in `packages/renderer/src/css.ts` and `css/*.ts` (read them; every class there is fair game), the showcase tools from Task 4.
- Produces: nothing other tasks rely on.

- [ ] **Step 1: Study the source.** Open the Forme demo `demos/<id>.html` (its `<style>` and markup) and `data/styles/<id>.js` (`bp`, `dna`, `avoid`) in the pinned forme-atlas clone, and look at `assets/img/<id>/cover.webp`, `components.webp`, `m-top.webp` with the Read tool. List in the task report which demo rules you are porting to which `wf-*` selectors.
- [ ] **Step 2: Write the failing test** (Task 6 creates the file with a `describe.each(PACKS_DONE)` where `PACKS_DONE` is a local array each task appends its id to): the pack CSS is non-empty; contains no colour literal outside the allowed rgba form (regex: `/#[0-9a-f]{3,8}\b|\brgba?\((?!\s*(255\s*,\s*255\s*,\s*255|0\s*,\s*0\s*,\s*0)\s*,\s*(0?\.\d+)\s*\))|\bhsla?\(/i`), no `@import`, no `@font-face`, no `url(` other than `url("data:image/svg+xml`; mentions `.wf-navbar`, `.wf-hero`, `.wf-text`, `.wf-text-image`, `.wf-gallery`, `.wf-cards`, `.wf-testimonials`, `.wf-cta`, `.wf-video`, `.wf-form`, `.wf-footer` and `.wf-btn`; braces are balanced. Task-specific assertions:
  - neo-brutalism: contains `var(--shadow)` and a `:active` rule on `.wf-btn`.
  - swiss-grid: contains `counter-increment` and `repeating-linear-gradient`.
  - liquid-glass: every `backdrop-filter` occurrence is inside `@supports (backdrop-filter` (assert by splitting on `@supports`); contains `var(--color-x1)`.
  - terminal-tui: contains `steps(` and no `border-radius` value other than `0`.
  - accessible-calm: contains `min-height:3rem` (48px) for `.wf-btn` and `text-decoration:underline` for prose links.
  - risograph-duotone: contains `mix-blend-mode:multiply` and `feTurbulence`.
  - editorial-magazine: contains `.wf-hero--editorial` and `::first-letter`.
- [ ] **Step 3: Run** `pnpm --filter @webfy/renderer test -- packs-css` → FAIL.
- [ ] **Step 4: Write the stylesheet.** Reproduce the "Signature" column of the Pilot packs table, the demo's typography (sizes, case, tracking, line height), its button, card, nav and footer treatments, its backgrounds and textures, and its hover/press motion with `var(--dur)`/`var(--ease)`. Style every section and variant, including the form (inputs, labels, status), the gallery lightbox `<dialog>`, the mobile menu panel and the fullbleed hero with and without an image. Keep text over images legible.
- [ ] **Step 5: Run** the test → PASS, then `pnpm --filter @webfy/tools showcase -- --out tools/showcase/out && python3 -I tools/showcase/shoot.py --out tools/showcase/out --forme /tmp/forme-atlas`.
- [ ] **Step 6: Fidelity check.** Read `compare-<id>.png`, `<id>-desktop.png`, `<id>-mobile.png` and `<id>-about-desktop.png`. Iterate on the CSS until: someone who knows the Forme demo would name the style at first glance; colours, fonts, borders, shadows, radius and texture match the demo; nothing overflows at 375px; text over images, form fields and buttons are legible. Write in the report what still differs and why (for example "the demo's draggable sticker board is interactive JS, not ported").
- [ ] **Step 7: Copy** `tools/showcase/out/shots/<id>-desktop.png`, cropped to the top 1280×800, to `docs/images/styles/<id>.png` (Pillow is not required: `shoot.py --crop-top` writes the crop).
- [ ] **Step 8: Run** `pnpm test && pnpm typecheck` → PASS. **Commit** `feat(packs): <id> style pack`.

The reviewer of each of these tasks must open the same screenshots and the Forme `cover.webp` and judge fidelity, not only the tests.

### Task 12: Style picker in the editor

**Files:**
- Modify: `apps/editor/src/editor/inspector/ThemeForm.tsx`, `apps/editor/src/editor/inspector/inspector.css`, `apps/editor/src/editor/ops.ts`
- Test: `apps/editor/src/editor/ops.test.ts` (or the existing ops test file), `apps/editor/src/editor/inspector/ThemeForm.test.tsx` (follow the existing inspector test pattern)

**Interfaces:**
- Consumes: `STYLE_PACKS`, `STYLE_PACK_IDS`, `packOf` (Task 3).
- Produces: `setPack(doc: SiteDocument, pack: string | null): SiteDocument` in `ops.ts`. `null` removes `theme.pack` (key absent, not `undefined`). For a pack with `editorial: true` it also sets `variant: "editorial"` on every `hero` and `text` section on every page. Returns the same object when nothing changes.

UI: a "Style" field at the top of the "Look" block: a grid of cards, first "Webfy classic" (description "Your own palette, fonts and corners"), then the 7 packs. Each card: a miniature in the pack's colours (bg, a text bar in `--color-text`, a muted bar, an accent button using `--color-accent-fill`, a surface band) and the pack name set in its display font (`fontFamily` from `pack.fonts.heading`; the editor already has the woff2 files through `apps/editor/src/lib/fonts.ts` — load the needed `@font-face` rules the same way the preview does, or fall back to the name in the default font if that is not already available in the editor document). `aria-pressed` on the selected card. While a pack is set, Palette, Fonts and Corners are replaced by one line: "Colours, fonts and corners come from the {name} style. Choose Webfy classic to customise them." Spacing stays. Under the Editorial card's selection, a line: "Headers and text blocks switched to the editorial layout."

- [ ] **Step 1: Write failing tests**: `setPack(doc, "swiss-grid")` sets `theme.pack` and leaves `palette`, `fontPair`, `radius` unchanged; `setPack(doc, null)` removes the key (`"pack" in doc.theme === false`); `setPack(doc, "editorial-magazine")` changes every hero and text variant to `editorial` and leaves other sections alone; `setPack(doc, doc.theme.pack)` returns `doc` itself; ThemeForm renders 8 cards, clicking "Swiss Grid" calls `apply` once and the card becomes `aria-pressed="true"`; with a pack set the Palette group is absent and the explanatory line is present.
- [ ] **Step 2: Run** `pnpm --filter editor test` → FAIL; implement; → PASS.
- [ ] **Step 3: Undo check** (Review Focus 2): a test through the editor's history (follow the existing undo tests): pick Editorial, undo → heroes back to their old variants and `pack` absent; pick Editorial, then Webfy classic → heroes stay `editorial`.
- [ ] **Step 4: Run** `pnpm test && pnpm typecheck` → PASS. **Commit** `feat(editor): style pack picker`.

### Task 14: Smoke test, docs and README gallery

**Files:**
- Modify: `apps/editor/e2e/editor_smoke.py`, `README.md`, `docs/SETUP.md` (a short "Updating style packs from Forme" section), `docs/superpowers/notes/carryover.md`
- Create: `docs/images/styles/README.md` is not needed; the README links the images directly.

- [ ] **Step 1: Smoke test**: in the editor, open the theme inspector, pick "Neo-Brutalism", check the preview iframe's computed `font-family` of `.wf-hero__title` starts with `"Space Grotesk Variable"` and its `box-shadow` is not `none`; pick "Webfy classic" and check the title font is back to the earlier family; pick "Editorial Magazine" and check a hero in the preview has class `wf-hero--editorial`. Run `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers pnpm --filter editor e2e` → all checks pass. Restore `docs/images/*.png` if the run changed them, unless the change is intended.
- [ ] **Step 2: README**: a "Style packs" section with the 7 images from `docs/images/styles/` in a 2-column table, one line each saying which Forme style it comes from, and one sentence on how packs work (tokens vendored from Forme, a stylesheet per pack, contrast fixed in code).
- [ ] **Step 3: SETUP.md**: how to update: clone forme-atlas, run `import-forme`, run the showcase and `shoot.py`, review the diff and screenshots, open a PR. How to add a pack: add the id to `PILOT_IDS`, fonts in Task 1's way, a stylesheet, its id in the CSS test.
- [ ] **Step 4: carryover.md**: "Done in Plan 7" (what shipped) and "From Plan 7 (open)": the other 33 Forme styles (about 19–21 more feasible with levels 1–2; Bento, Anti-design, Isometric, Scrollytelling, Kinetic need level 3; Conversational UI, Command palette, Data dashboard, RPG quest, Spatial, Immersive 3D, Spotlight cursor are interface patterns, not site styles); every new section type must be styled in every pack; the pack fidelity check is manual (screenshots), not a pixel test; Safari check of `backdrop-filter` and `mix-blend-mode`.
- [ ] **Step 5: Run** `pnpm test && pnpm typecheck` → PASS. **Commit** `docs: style packs in the README, setup and carry-over`.

---

## Execution notes

- Order: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14. Push the branch `feat/theme-packs` after every task.
- The forme-atlas clone lives at `/tmp/forme-atlas` (re-clone if missing; same commit as `FORME_COMMIT`).
- Final review: one agent that has not seen the work reviews the whole branch, including the 7 compare screenshots, then a PR to `main`. Merging does not deploy; production changes only when the **Deploy to production** workflow is run, and existing sites only change when they choose a pack and publish.
