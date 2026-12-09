# Webfy — Plan 8: The Remaining Forme Style Packs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Port the 21 remaining Forme atlas styles that work as whole-site styles to Webfy style packs, as faithful to the atlas demos as Plan 7's pilots, shipped in three waves of seven (one pull request each).

**Architecture:** No new machinery. Each pack goes through the Plan 7 pipeline: fonts self-hosted in `packages/fonts`, tokens vendored by `import-forme` into `forme.generated.ts` (`STYLE_PACKS` is built from every vendored style), contrast fixed by `packTokens`, and one hand-written stylesheet per pack in `packages/renderer/src/packs/css/<id>.ts` targeting the `wf-*` classes. The only non-pack change is the editor's Style picker, which must stay usable with 28 packs.

**Tech Stack:** Existing stack (TypeScript, Zod, Vitest 4, React 19, Vite, Wrangler 4); fonts from `@fontsource` / `@fontsource-variable` 5.x (OFL); screenshots with Python Playwright `1.63.0`.

**Spec:** Plan 7 (`docs/superpowers/plans/2026-12-08-webfy-07-style-packs.md`, sections "Design decisions", "Global Constraints" and "Tasks 6–11 and 13") is the design; this plan only adds packs. rares's instruction: "continue with as many styles from the catalogue as possible", faithful to the atlas demos. `docs/superpowers/notes/carryover.md` → "From Plan 7 (open)" lists which styles are feasible.

## Scope

In scope (21, in three waves):

| Wave / PR | Pack id | Fonts (display / body) | Signature to reproduce (Forme `dna.tex`, `comps`, `st`; confirm in the demo) |
|---|---|---|---|
| A | `soft-neumorphism` | Urbanist 700 / 500 | Ground and elements one colour; relief only from the double light/dark shadow (`var(--shadow)`); pressed = inner shadow; 20px radius; mandatory 2px blue focus outline; dark labels. |
| A | `claymorphism` | Fredoka 600 / Nunito 500 | Puffy pastel blobs: 32px radius, the four-layer clay shadow (`var(--shadow)`); hover inflates 2%, active squashes to .94 with springy ease; cards on 2–3 columns. |
| A | `memphis-pop` | Bowlby One / Work Sans 500 | Pink ground with floating geometric shapes (zigzag, dots, squiggles as SVG data URIs); 3px navy borders; hard 8px yellow offset shadow; pill buttons; shapes rotate on hover; zigzag dividers. |
| A | `dopamine-playful` | Lilita One / Baloo 2 500 | Cream-yellow ground with coloured dots; 24px radius, 3px border, `0 6px 0` chunky shadow; buttons hop 3px on hover and lose the shadow when pressed; lesson-card look, wide progress-bar accents. |
| A | `comic-halftone` | Bangers / Comic Neue 700 | Halftone dot fills (6px radial-gradient); 4px ink borders and 6px hard shadow; panels in a comic grid; caption boxes; speech-bubble testimonials; speed lines; panel tilts 1° on hover. |
| A | `paper-collage` | Permanent Marker / Special Elite | Kraft paper with fibres (SVG noise); pieces rotated −6°…6° that straighten and lift on hover; translucent tape strips on cards and images; torn edges via `clip-path`; marker underline on headings. |
| A | `botanical-earth` | Young Serif / Work Sans | Sage fibrous paper; 14px radius; soft green shadow; leaf dividers (SVG); herbarium label tags; specimen cards; olive focus outline. |
| B | `synthwave-grid` | Orbitron 700 / Exo 2 | Purple night with a sun (striped gradient circle) on the horizon and a perspective neon grid floor; pink 2px neon borders with glow; cyan focus; scanlines; neon titles. |
| B | `neon-maximalism` | Monoton / Rajdhani 700 | Black ground; triple-layer text glow; lime 2px borders with neon shadow; marquee strips at −4°; flicker on hover (`steps(3)`), colour invert; grain and scanlines. |
| B | `dark-futuristic` | Chakra Petch 600 / JetBrains Mono | HUD: near-black with 3% scanlines and dotted grid; corners clipped with `clip-path`; corner-bracket frames; teal glow; status LEDs; stepped motion (`steps(6)`). |
| B | `noir-cinematic` | Bebas Neue / Courier Prime | Black with vignette and 6% film grain; letterbox bars; centred 21:9 frames; titles on the lower third; subtitle-style lines; scene index and timecode labels; slow 700ms fades; red focus. |
| B | `art-deco-luxe` | Cinzel 700 / Josefin Sans | Night-green ground; gold rules (double line), SVG fan ornaments in corners; framed cards with the double gold frame shadow; axial symmetry, centred 760px column; engraved uppercase buttons. |
| B | `blueprint-technical` | Barlow Condensed 600 / Share Tech Mono | Blueprint blue with an 8px + 64px graph grid; white hairline frames; dashed dimension lines; title-block cartouche (in the footer); callouts; yellow highlight on hover. |
| B | `pixel-art` | Press Start 2P / Pixelify Sans | 16px pixel grid; 4px white borders with hard 4px black shadow; `image-rendering:pixelated`; dialog-box panels; HUD bars; stepped colour invert (`steps(4)`); border sinks 4px on press. |
| C | `aurora-gradient` | Outfit 600 / Manrope | Light lilac ground with large blurred aurora gradients (accent, accent-2, x1) behind the hero; 4% noise; soft cards with 20px radius and violet soft shadow; gradient buttons that shift on hover; pill badges. |
| C | `grainy-gradient` | Instrument Serif / Instrument Sans | Warm radial gradients under a fixed SVG grain overlay (10–14%); 24px radius; serif quotes; pill buttons; marquee strip; centred 960px panels. |
| C | `organic-fluid` | Fraunces 600 / DM Sans | Aqua blobs with the asymmetric blob radius (`var(--radius)`); SVG wave dividers between sections; images clipped by blob shapes; slow 700ms morph on hover; ripple-style button. |
| C | `y2k-chrome` | Michroma / Exo 2 | Bubble background; metallic 180° gradients; pill (999px) gel buttons with white gloss on the top half; chrome title bars on cards; SVG sparkles; pressed gel = inset. |
| C | `retro-desktop` | Silkscreen / Courier Prime | Grey desktop with a faint pattern; windows with a blue title bar (`--color-accent` navy) and bevel borders (white top-left, dark bottom-right); 2px hard shadow; taskbar navbar; no motion (`steps(1)`). |
| C | `skeuo-hardware` | Big Shoulders Display 700 / DM Mono | Device panel: brushed metal (`repeating-linear-gradient`), screws in card corners, grooves; glowing LEDs; 12px radius; buttons sink 2px; orange focus. |
| C | `wabi-sabi-minimal` | Cormorant Garamond 500 / Karla | Warm paper with faint grain; 10–15% side margins, content on 5 of 12 columns; one imperfect ink line as divider (SVG); very slow 900ms opacity hovers; thick underline focus; no shadows. |

Out of scope, with the reason (record in carryover.md and the README):

| Style | Why it is not a pack |
|---|---|
| Bento grid | Needs a tile layout of mixed-size cells; Webfy sections are full-width bands (level 3, new section type). |
| Anti-design chaos | Its signature is broken layout and overlapping, rotated blocks across sections; CSS on `wf-*` cannot do it without making content unreadable; needs bespoke markup. |
| Isometric world | Needs isometric 3D scenes (SVG/JS illustrations), not a restyle. |
| Scrollytelling | Needs scroll-driven steps and sticky narrative scenes (JS, new section type). |
| Kinetic typography | Its point is animated, split text (per-letter spans and JS timelines). |
| Conversational UI, Command palette SaaS, Data-dense dashboard, RPG quest UI, Spatial UI, Immersive 3D, Spotlight cursor | Interface patterns (chat, palette, dashboard, game HUD, 3D/WebGL, pointer-following light) that need their own markup or JS; they are not looks for a marketing site. |

## Design decisions

1. **Three waves, three PRs.** Wave A = PR "Plan 8A", B = "Plan 8B", C = "Plan 8C", each from a fresh branch off `main` (`feat/style-packs-a`, `-b`, `-c`) and merged after CI and review before the next wave starts. Each wave is complete on its own: fonts, tokens and stylesheets of its seven packs. Order inside the picker = Plan 7's seven, then wave A, B, C in table order (`PILOT_IDS` order).
2. **Fonts without a latin-ext subset.** Some families have no `latin-ext` build in Fontsource (at least Permanent Marker and Bowlby One). Ship their latin subset only and list them in `LATIN_ONLY` in `packages/fonts/test/fonts.test.ts`; Romanian ș/ț/ă/î/â then fall back to the next font in the stack. Record each one in carryover.md. Any other family must have both subsets.
3. **The picker scales.** With 28 packs the Style grid gets a filter field ("Filter styles", matches name and description, case- and diacritic-insensitive) and a scrollable area (max-height 22rem) above the classic Palette/Fonts fields; the selected card is scrolled into view when the Theme tab opens. "Webfy classic" is always first and never filtered out.
4. **Contrast rulings are the same as Plan 7.** `packTokens` decides text inks; a stylesheet may use the raw ink (`--color-accent-fill`, `--color-accent-2`, `--color-x1`, `--color-x2`) only for fills, borders, shadows, glows and large decorative shapes, never for body text or links. When a signature element needs a raw ink as text (neon titles, gold rules with text), use it only at ≥ 24px bold-equivalent where 3:1 applies, check it, and record the deviation in carryover.md with the ratio.
5. **No new markup.** Ornaments (suns, fans, screws, tape, sparkles, waves, letterbox bars) come from pseudo-elements, backgrounds and `data:image/svg+xml` URIs. Interactive demo widgets (knobs, sliders, terminals, confetti) are not ported.

## Global Constraints

- All Plan 1–7 Global Constraints hold. Product copy, code, comments and docs are in **English**; replies to rares are in Romanian.
- Pack CSS uses colours **only** through `var(--color-…)` (and `color-mix()` of them), except `rgba(255,255,255,a)` and `rgba(0,0,0,a)` with `a < 1`. No hex, `rgb()`, `hsl()` or named colours. `url()` only with `data:image/svg+xml`. No `@import`, `@font-face`, `expression`, `javascript:`. Enforced by `packages/renderer/test/packs-css.test.ts`. (SVG data URIs therefore carry no colour of their own: use them as a `mask` over a layer whose `background` is a `var(--color-…)`, as `risograph-duotone.ts` does for its grain, or draw with `white`/`black`-free `fill-opacity` shapes used as masks.)
- Every pack styles every section type and variant (navbar incl. mobile menu, hero split/centered/fullbleed with and without image/editorial, text single/two-column/editorial, text-image, gallery grid/masonry/carousel and the lightbox `<dialog>`, cards boxed/grid/numbered, testimonials, cta, video, form simple/split incl. status, footer simple/columns) plus the 404 and form-sent pages.
- AA in every pack: `--color-text`, `--color-muted`, `--color-accent` ≥ 4.5:1 on `--color-bg` and `--color-surface`; on-colours ≥ 4.5:1 on their fills (already tested for every id in `STYLE_PACK_IDS` by `packs.test.ts`). Text over images and textures stays legible (scrim or solid plate).
- Animations stop under `prefers-reduced-motion` (global rule in `BASE_CSS`; do not override it).
- No horizontal scroll at 375px with the showcase's long Romanian title and 26-letter word.
- Fidelity is judged against forme-atlas `d3e406b0b15ca046575e22ba4938cf1bb7e35cfc`: `assets/img/<id>/cover.webp`, `components.webp`, `m-top.webp` and the demo HTML.
- Sites without a pack and the seven Plan 7 packs render byte-for-byte as before (existing hash tests; do not edit the Plan 7 stylesheets).
- Python for screenshots runs as `python3 -I` from a venv with `playwright==1.63.0` and `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`.

## Review Focus

1. **Romanian diacritics in a latin-only or display font (Bowlby One, Permanent Marker, Monoton, Press Start 2P)** → ș/ț render in a fallback that still fits the line; the long showcase title does not overflow at 375px. *Covered by the showcase 375px shots in each pack task; the `LATIN_ONLY` test pins which families lack latin-ext.*
2. **Same-colour styles (soft-neumorphism, claymorphism) with a form, a gallery lightbox and a CTA** → inputs, buttons and the dialog stay distinguishable without the shadow (focus ring visible, input border ≥ 3:1 against the ground per WCAG 1.4.11). *Test in Task A2: the neumorphism CSS gives `.wf-form` inputs a border or inset using `var(--color-muted)` and `:focus-visible` an `outline` of ≥ 2px.*
3. **Dark neon packs over a fullbleed hero image** → title glow does not reduce legibility; the scrim stays. *Covered by the fullbleed shots in each wave-B task.*
4. **Picking a pack after scrolling and filtering the picker, then undo** → the selection, `aria-pressed` and undo behave as in Plan 7; clearing the filter shows all 29 cards. *Test in Task A1.*
5. **API bundle size with ~30 more font families** → the API Worker still uploads (64 MiB uncompressed limit on every plan since 2026-09-04) and its startup is unaffected. *Measured in each wave's fonts task (dry run, report size).*

---

## File Structure (per wave)

```
packages/fonts/files/                 + woff2 subsets and OFL-<slug>.txt of the wave's new families
packages/fonts/scripts/generate.mjs   FACES + header versions
packages/fonts/test/fonts.test.ts     family list, LATIN_ONLY
tools/src/import-forme.ts             PILOT_IDS + the wave's ids
packages/renderer/src/packs/forme.generated.ts   regenerated
packages/renderer/src/packs/css/<id>.ts          one per pack (new)
packages/renderer/src/packs/index.ts             PACK_CSS entries
packages/renderer/test/packs-css.test.ts         PACKS_DONE + PACK_CHECKS
docs/images/styles/<id>.png           showcase top crop
README.md, docs/SETUP.md, docs/superpowers/notes/carryover.md
apps/editor/src/editor/inspector/ThemeForm.tsx, inspector.css (wave A only)
```

---

## Wave A (branch `feat/style-packs-a`, PR "Plan 8A")

### Task A0: Fonts and tokens for wave A

**Files:** `packages/fonts/files/*`, `packages/fonts/scripts/generate.mjs`, `packages/fonts/src/*.generated.ts`, `packages/fonts/test/fonts.test.ts`, `tools/src/import-forme.ts`, `packages/renderer/src/packs/forme.generated.ts`, `packages/renderer/src/packs/css/<id>.ts` (7 files exporting `export const CSS = ""`), `packages/renderer/src/packs/index.ts`

**Interfaces:**
- Produces: font families named by Plan 7's rule (variable → `"<Name> Variable"`, static → `"<Name>"`); `FORME_STYLES` with the wave's ids; `STYLE_PACKS` entries for them (empty CSS until each pack task).

Families for wave A (prefer `@fontsource-variable` when it exists, else `@fontsource` static at the weights the style uses, plus 700 for a body font when Forme's demo bolds body text): Urbanist, Fredoka, Nunito, Bowlby One, Work Sans, Lilita One, Baloo 2, Bangers, Comic Neue, Permanent Marker, Special Elite, Young Serif.

- [ ] **Step 1: Failing tests.** In `fonts.test.ts` add the 12 families to "includes the pilot families", add `const LATIN_ONLY = new Set([...])` and change "has latin and latin-ext for every family and weight" so families in `LATIN_ONLY` must have exactly the latin subset. In `packs.test.ts` nothing changes: its AA loop already covers every `STYLE_PACK_IDS` entry. Run `pnpm --filter @webfy/fonts test` → FAIL.
- [ ] **Step 2: Fetch files** with `npm pack <pkg>@5` in a temp folder, copy `files/<slug>-latin[-ext]-{wght|<w>}-normal.woff2` under Plan 7's names, copy `LICENSE` to `files/OFL-<slug>.txt`, take unicode ranges and weight ranges from the package CSS, record versions in the `generate.mjs` header. Fill `LATIN_ONLY` with exactly the families whose package has no `latin-ext` file.
- [ ] **Step 3:** `pnpm --filter @webfy/fonts generate && pnpm --filter @webfy/fonts test` → PASS; existing face hashes unchanged.
- [ ] **Step 4: Tokens.** Append the 7 wave-A ids to `PILOT_IDS` (table order), clone forme-atlas to `/tmp/forme-atlas` if missing, run `pnpm --filter @webfy/tools import-forme -- --forme /tmp/forme-atlas` → 14 lines. Create the 7 empty CSS files and register them in `PACK_CSS`.
- [ ] **Step 5:** `pnpm test && pnpm typecheck` → PASS (the AA loop now checks 14 packs; if a pack fails AA, fix it in `packTokens` only if the rule is general, otherwise stop and report).
- [ ] **Step 6: Bundle size.** `pnpm --filter api exec wrangler deploy --dry-run --outdir /tmp/api-dry --env production`; report "Total Upload" and gzip. Stop and report if it fails or exceeds 30 MiB uncompressed.
- [ ] **Step 7: Commit** `feat(packs): fonts and tokens for wave A` and push.

### Task A1: Style picker for 28 packs

**Files:** `apps/editor/src/editor/inspector/ThemeForm.tsx`, `apps/editor/src/editor/inspector/inspector.css`, the ThemeForm test file, `apps/editor/e2e/editor_smoke.py` (only if a selector breaks)

**Interfaces:** Consumes `STYLE_PACKS`, `STYLE_PACK_IDS`. Produces no API.

- [ ] **Step 1: Failing tests** (follow the existing ThemeForm tests): `it("renders Webfy classic and one card per pack")` expects `STYLE_PACK_IDS.length + 1` cards (replace any hard-coded 8); `it("filters styles by name")` typing "neu" into the textbox labelled "Filter styles" leaves "Webfy classic" and "Soft Neumorphism" only; `it("filters ignoring case and diacritics")` typing "NEÚ" gives the same; `it("shows a message when nothing matches")` "zzz" shows "No style matches “zzz”." and still "Webfy classic"; `it("keeps the selection after filtering")` with `pack: "swiss-grid"` and filter "glass", clicking "Liquid Glass" calls `apply` once and clearing the filter shows Swiss Grid not pressed only after the apply result is rendered.
- [ ] **Step 2:** `pnpm --filter editor test` → FAIL.
- [ ] **Step 3: Implement** the filter input (`type="search"`, visible label "Filter styles"), the scroll container (`max-height:22rem; overflow:auto`, `role="group"` with `aria-label="Styles"`), and `scrollIntoView({ block: "nearest" })` of the pressed card on mount. Name matching: `normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()` on name + description.
- [ ] **Step 4:** `pnpm --filter editor test && pnpm typecheck` → PASS; run the smoke test (`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers pnpm --filter editor e2e`) → all checks pass; restore `docs/images/*.png` if changed.
- [ ] **Step 5: Commit** `feat(editor): filterable style picker` and push.

### Tasks A2–A8: One stylesheet per pack

A2 `soft-neumorphism`, A3 `claymorphism`, A4 `memphis-pop`, A5 `dopamine-playful`, A6 `comic-halftone`, A7 `paper-collage`, A8 `botanical-earth`.

Each follows Plan 7's "Tasks 6–11 and 13" steps exactly (study the demo and images → failing test → stylesheet → showcase + `shoot.py` → fidelity iteration on `compare-<id>.png`, `<id>-desktop.png`, `<id>-mobile.png`, `<id>-about-desktop.png`, `<id>-404.png`, `<id>-sent.png` → `docs/images/styles/<id>.png` via `--crop-top` → `pnpm test && pnpm typecheck` → commit `feat(packs): <id> style pack` → push). The report lists ported rules and remaining differences with reasons.

Pack-specific assertions to add to `PACK_CHECKS`:
- `soft-neumorphism`: contains `var(--shadow)`; contains `inset` (pressed state); `.wf-btn` has a `:active` rule; a `:focus-visible` rule with `outline:2px` or wider; `.wf-form` inputs get `border` or `box-shadow` mentioning `var(--color-muted)`.
- `claymorphism`: contains `var(--shadow)`; a `:active` rule with `scale(.94)` or `scale(0.94)`.
- `memphis-pop`: contains `url("data:image/svg+xml` at least twice (shapes, zigzag); contains `rotate(`.
- `dopamine-playful`: a `.wf-btn` `:hover` rule with `translateY(-3px)`; a `:active` rule with `box-shadow:none`.
- `comic-halftone`: contains `radial-gradient` (halftone); contains `rotate(`.
- `paper-collage`: contains `clip-path` (torn edges); contains `rotate(`; contains `feTurbulence`.
- `botanical-earth`: contains `url("data:image/svg+xml` (leaf divider); contains `var(--shadow)`.

### Task A9: Docs for wave A

- [ ] README "Style packs" gallery gets the 7 images (same table shape). SETUP "Updating style packs" mentions `LATIN_ONLY` and the picker filter. carryover.md: "Done in Plan 8A" and new items under "From Plan 8 (open)": latin-only families, every deviation the pack reports recorded (one line each), the out-of-scope table above (once, in wave A). `pnpm test && pnpm typecheck` → PASS. Commit `docs: wave A style packs` and push.

### Wave A finish
- [ ] Final whole-branch review by a fresh agent (opus) that opens every `compare-<id>.png` of the wave; fix rounds as needed.
- [ ] PR "Plan 8A: seven more Forme style packs" (attribution lines first), assign Raresh24, wait for CI, merge (squash), then dispatch **Deploy to production** and check the run succeeds.

## Wave B (branch `feat/style-packs-b` off the new `main`, PR "Plan 8B")

### Task B0: Fonts and tokens for wave B
Same as A0 for `synthwave-grid`, `neon-maximalism`, `dark-futuristic`, `noir-cinematic`, `art-deco-luxe`, `blueprint-technical`, `pixel-art`. New families: Orbitron, Exo 2, Monoton, Rajdhani (700), Chakra Petch, Bebas Neue, Cinzel, Josefin Sans, Barlow Condensed, Share Tech Mono, Press Start 2P, Pixelify Sans (JetBrains Mono and Courier Prime exist). Tokens: 21 lines.

### Tasks B1–B7: One stylesheet per pack
B1 `synthwave-grid`, B2 `neon-maximalism`, B3 `dark-futuristic`, B4 `noir-cinematic`, B5 `art-deco-luxe`, B6 `blueprint-technical`, B7 `pixel-art`; same steps as A2–A8. `PACK_CHECKS`:
- `synthwave-grid`: contains `perspective(` or `perspective:` (grid floor); contains `text-shadow`.
- `neon-maximalism`: contains `text-shadow` with at least three comma-separated layers in one declaration; contains `steps(`; contains `rotate(-4deg)`.
- `dark-futuristic`: contains `clip-path:polygon(`; contains `steps(`.
- `noir-cinematic`: contains `feTurbulence` (grain); contains `radial-gradient` (vignette).
- `art-deco-luxe`: contains `url("data:image/svg+xml` (fan ornament); contains `double`.
- `blueprint-technical`: contains `linear-gradient` grid at `8px` and `64px`; contains `dashed`.
- `pixel-art`: contains `image-rendering:pixelated`; contains `steps(`; every `border-radius` value is `0`.

### Task B8: Docs for wave B, then the wave finish
Same as A9 and "Wave A finish".

## Wave C (branch `feat/style-packs-c` off the new `main`, PR "Plan 8C")

### Task C0: Fonts and tokens for wave C
Same as A0 for `aurora-gradient`, `grainy-gradient`, `organic-fluid`, `y2k-chrome`, `retro-desktop`, `skeuo-hardware`, `wabi-sabi-minimal`. New families: Outfit, Manrope, Instrument Serif, Instrument Sans, Fraunces, Michroma, Silkscreen, Big Shoulders Display, DM Mono, Cormorant Garamond, Karla (Exo 2, DM Sans, Courier Prime exist). Tokens: 28 lines.

### Tasks C1–C7: One stylesheet per pack
C1 `aurora-gradient`, C2 `grainy-gradient`, C3 `organic-fluid`, C4 `y2k-chrome`, C5 `retro-desktop`, C6 `skeuo-hardware`, C7 `wabi-sabi-minimal`; same steps. `PACK_CHECKS`:
- `aurora-gradient`: contains `filter:blur(` or `blur(` on a decorative layer; contains `var(--color-x1)`.
- `grainy-gradient`: contains `feTurbulence`; contains `radial-gradient`.
- `organic-fluid`: contains `var(--radius)`; contains `url("data:image/svg+xml` (wave divider).
- `y2k-chrome`: contains `linear-gradient(180deg`; contains `inset`.
- `retro-desktop`: contains `outset` or `inset` borders; contains `steps(1`; every `border-radius` value is `0`.
- `skeuo-hardware`: contains `repeating-linear-gradient`; a `:active` rule with `translateY(2px)`.
- `wabi-sabi-minimal`: contains `900ms` or `var(--dur)`; contains `url("data:image/svg+xml` (ink line); no `box-shadow` other than `none`.

### Task C8: Docs for wave C, then the wave finish
Same as A9 and "Wave A finish", plus: update the Plan 7 carryover line "33 more Forme styles" to say they are done or out of scope, and update `Webfy - context proiect.md` with Plan 8's outcome.

---

## Execution notes

- Tasks within a wave run in order; push after every task (usage limits can stop a subagent mid-task; a fresh implementer finishes from the partial tree).
- The reviewer of each pack task opens the same screenshots and the Forme `cover.webp` and judges fidelity, not only the tests.
- If usage limits stop the plan between waves, the merged waves stand on their own; the next thread resumes at the next wave from this file.
