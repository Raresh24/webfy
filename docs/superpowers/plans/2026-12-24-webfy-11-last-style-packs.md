# Webfy — Plan 11: The Last Twelve Forme Styles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Port the 12 Forme styles that Plan 8 left out, so that Webfy offers all 40, and remove the bundle limit that would have stopped their fonts.

**Architecture:** Each style is a normal style pack (tokens vendored by `import-forme`, one stylesheet in `packages/renderer/src/packs/css/<id>.ts`). Two additions carry what CSS alone could not do: a small pointer script (`POINTER_JS`) that only writes CSS variables, published only for the four packs that need it, and CSS scroll timelines behind `@supports`. Font bytes leave the API bundle: the API worker reads them from a Workers static-assets binding.

**Tech Stack:** Existing stack (TypeScript, Vitest 4, Wrangler 4, `@fontsource` 5.x fonts, Python Playwright 1.63.0 for screenshots).

**Spec:** The request (rares, 2026-12-24): "if styles are left, implement them now". Design rules: Plans 7 and 8 ("Design decisions", "Global Constraints") and `docs/superpowers/notes/carryover.md`. The look to match is `demos/<id>.html` in forme-atlas, commit `d3e406b`.

## Design decisions

1. **All twelve, as looks.** Plan 8 called these "interface patterns". Their palette, type, surfaces, layout and motion do work on a marketing page. The working widgets (chat bot, inventory, ⌘K search, sortable table, block builder) are not ported: a Webfy site has nothing to put in them.
2. **No new section types or markup.** A new section type must be styled in all 40 packs. Bento tiles come from grid spans on the existing lists, chat bubbles from cards and testimonials, isometric blocks from gradients, `clip-path` and SVG data URIs.
3. **Pointer motion.** `StylePack.pointer: boolean`, true for `kinetic-typography`, `spatial-ui`, `immersive-3d`, `spotlight-cursor`. For a fine pointer without reduced motion the script sets, on `:root`, `--wf-px`/`--wf-py` (px in the viewport) and, on the hovered `.wf-cards__item, .wf-testimonials__item, .wf-gallery__item, .wf-btn, .wf-hero`, `--wf-mx`/`--wf-my` (percent inside the element) and `--wf-tx`/`--wf-ty` (−1…1 from its centre). Stylesheets always give fallbacks: `var(--wf-mx,50%)`, `var(--wf-tx,0)`. The editor preview runs no script, so the fallback is what people see there.
4. **Scroll motion** is CSS only: `animation-timeline` inside both `@supports (animation-timeline:view())` and `@media (prefers-reduced-motion:no-preference)`. Browsers without it, and the preview, show the finished state.
5. **Font bytes** come from `env.FONTS` (assets binding over `packages/fonts/files`, `run_worker_first = true` so that nothing is served publicly from the API domain). `renderSite` keeps its synchronous `fontBytes`: the API loads the faces of the document first. `data.generated.ts` goes away; `@webfy/fonts/data` reads the files with `node:fs` for tests and tools.

## Global Constraints

- Product text, code, comments and docs in English.
- Existing packs and sites publish the same bytes as before (`identical.test.ts` and existing hashes unchanged).
- Pack CSS: no colour literals except `rgba(255,255,255,a)` / `rgba(0,0,0,a)`; theme variables and `color-mix()` otherwise. No external URLs; only `url("data:image/svg+xml…")`. 404 rules are scoped `main.wf-404`.
- Raw inks (`--color-accent-fill`, `--color-accent-2`, `--color-x1`, `--color-x2`) are for fills, borders, shadows and ornaments. As text only at 24px+ bold with 3:1 or more. Text on a raw fill uses its `--color-on-*` pair. Body text is 4.5:1 on the rendered pixels.
- `.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text)}` in every pack, with a `background` that `packs.test.ts` can resolve.
- A fullbleed hero with an image keeps the base scrim: do not weaken `.wf-hero--fullbleed .wf-hero__media::after`; its text, buttons, focus rings use `--color-on-scrim`.
- Hero titles `line-height` ≥ 1.1 (Romanian Ș Ț commas), also `.wf-hero--editorial .wf-hero__title` and `.wf-cta .wf-cta__heading`.
- `.wf-form__status:empty{display:none}`.
- Visible `:focus-visible` ring of 2px or more on every control, also when the control is clipped or rotated.
- No content hidden without hover, script, or scroll. No horizontal page scroll at 375px. Tilts on text ≤ 3°, none on inputs.
- Ornament layers: `pointer-events:none`; behind the text or faint enough to keep its contrast.
- Every variant of every section is styled: navbar 2, hero 4, text 3, text-image 2, gallery 3, cards 3, testimonials 2, CTA 3, video 2, form 2, footer 2, 404, form-sent page, lightbox.
- Item padding contract (`looks.ts`): grid cards, boxed cards, numbered cards and grid testimonials are boxes with their own padding in every new pack except `scrollytelling`, whose grid cards, numbered cards (number in the corner, base `padding-left`) and testimonials are flat.

## Review Focus

1. A list with 1, 2, 4, 5 or 12 items in Bento Grid leaves no hole and no one-word column.
2. Long Romanian titles and words (375px) in the very wide or heavy faces (Anton, Syne, Bricolage) do not overflow.
3. A pack used as a look on one section or one card (`lookCss`) stays readable on another page background.
4. Touch and keyboard users, and the script-free preview, see everything in Spotlight Cursor and Kinetic Typography.
5. Publishing fails cleanly (500 `publish_failed`, nothing activated) when a font asset is missing.

---

### Task 1: Foundation (fonts, delivery, tokens, pointer script)

**Files:**
- Modify: `packages/fonts/{scripts/generate.mjs,src/data.ts,test/fonts.test.ts}`, `packages/fonts/files/*`; delete `packages/fonts/src/data.generated.ts`
- Modify: `apps/api/{wrangler.toml,src/env.ts,src/publish/routes.ts,vitest.config.ts,test/publish.test.ts}`
- Modify: `tools/src/import-forme.ts`, `packages/renderer/src/packs/{index.ts,forme.generated.ts}`, `packages/renderer/src/{js.ts,site.ts,looks.ts}`
- Create: `packages/renderer/src/packs/css/<id>.ts` (12 stubs), `packages/renderer/test/pointer-js.test.ts`
- Test: `packages/renderer/test/{packs.test.ts,packs-css.test.ts}`

**Interfaces:**
- Produces: `StylePack.pointer: boolean`; `usesPointer(doc: SiteDocument): boolean` in `looks.ts`; `POINTER_JS: string`; `siteJs({menu,gallery,form,pointer})`; `loadFonts(env: Env, doc: SiteDocument): Promise<(file: string) => Uint8Array>` in `apps/api/src/publish/fonts.ts`; the 12 pack ids in `PILOT_IDS` order: `bento-grid`, `anti-design-chaos`, `isometric-world`, `scrollytelling`, `kinetic-typography`, `conversational-ui`, `command-palette-saas`, `data-dense-dashboard`, `rpg-quest-ui`, `spatial-ui`, `immersive-3d`, `spotlight-cursor`.

- [ ] Fonts: add Plus Jakarta Sans, Rubik, Newsreader, Public Sans, Bricolage Grotesque, Onest, Inter Tight, IBM Plex Sans, Lexend, Syne, Familjen Grotesk (variable), Anton 400, MedievalSharp 400, Alegreya Sans 400/700, each with its licence and Romanian coverage (stand-in where a letter is missing).
- [ ] API: test that a published site's font objects equal the files, and that a missing asset gives 500 `publish_failed` with the old deploy still active; then the binding and `loadFonts`.
- [ ] `wrangler deploy --dry-run --env production`: record the bundle size.
- [ ] Tokens, stubs, `PACK_CHECKS` for the 12 (they fail until Tasks 2–5), item padding lists.
- [ ] `POINTER_JS` with tests: sets the variables, does nothing for touch or reduced motion, is absent from sites without such a pack or look.

### Tasks 2–5: Pack stylesheets

Each task writes three stylesheets, only in its own `packages/renderer/src/packs/css/<id>.ts` files.

For each pack:
- [ ] Read the demo and `data/styles/<id>.js`; read one finished pack of a similar kind and `packages/renderer/src/css.ts`, `src/css/*.ts`, `src/sections/*.ts`.
- [ ] Write the stylesheet with a header comment (what it takes from the demo, what it leaves out).
- [ ] `pnpm --filter @webfy/renderer exec vitest run -t "<id>"` passes, then the whole renderer suite except packs of other tasks.
- [ ] Showcase and `shoot.py --only <id>`; look at every shot (desktop, mobile, about, 404, sent, compare) and fix what looks wrong.
- [ ] Commit.

| Task | Pack | Signature to reproduce |
|---|---|---|
| 2 | `bento-grid` | Tiles of mixed size: cards, testimonials and gallery items on a dense 6-column grid with 14px gaps; first tile large and filled with the accent, one accent-2 tile, one ink tile; 24px radius, soft double shadow, 3px hover lift; the split hero is itself a large accent tile beside its picture tile. |
| 2 | `command-palette-saas` | Thin lines, `kbd` chips as numbers and eyebrows, window chrome (three dots) on boxed cards, video and media; centred hero; gradient words avoided, gradient hairline instead; blurred sticky bar; 140ms motion. |
| 2 | `data-dense-dashboard` | 13–14px type, KPI strip cards, panel headers with a rule, zebra rows for lists, tabular figures, hairline borders, sparkline ornaments (SVG), 56px-rail feel in the text layout; compact spacing of its own. |
| 3 | `anti-design-chaos` | Anton headlines at huge size, tilted; thick black rules; offset columns; yellow, magenta and blue blocks; hard shadows; marquee strip; `steps()` colour flips on hover. |
| 3 | `kinetic-typography` | Full-width uppercase Bricolage headlines; the weight axis moves (`font-variation-settings`/`font-weight`) on load, on scroll and with the pointer; marquee strips; lime fills on hover; pill buttons. |
| 3 | `scrollytelling` | Dark serif story: chapter labels, a scroll progress line, steps that light up as they enter, sticky media beside text on wide screens, ground tint that shifts per section. |
| 4 | `conversational-ui` | Cards and testimonials as chat bubbles, alternating sender side and tail corner; reply-chip links and buttons; typing dots; chat-window form with a composer; online dot in the bar. |
| 4 | `rpg-quest-ui` | Parchment-on-wood panels with a double gold frame, rivets, stat bars (HP/XP) as ornaments, quest-log cards, inventory-slot gallery, dialogue-box testimonials, keys that press down. |
| 4 | `isometric-world` | Isometric cubes and tiles (SVG data URIs with three face tones) as hero scene and card icons; long 30° shadows; blocks rise 8px on hover. |
| 5 | `spatial-ui` | Translucent windows on a violet–pink sky at different depths; pill tab bar; window title bars; pointer glow and lift; `backdrop-filter` only inside `@supports`. |
| 5 | `immersive-3d` | A real CSS 3D cube in the split hero from the four art shapes; cards tilt to the pointer with raised layers; contact shadows; chunky buttons with a lower edge. |
| 5 | `spotlight-cursor` | Near-black page with a warm light that follows the pointer (fixed at top centre without one); cards whose border and fill light up around it; the title brightens under the light but is always readable. |

### Task 6: Docs, screenshots and wrap-up

- [ ] README (40 styles, gallery picks), `docs/SETUP.md` (fonts binding, `pointer`), carryover ("Done in Plan 11", "From Plan 11 (open)"; close the out-of-scope list of Plan 8).
- [ ] Full test suite, typecheck, `e2e`, `e2e:webkit`; `wrangler deploy --dry-run` for the API.
- [ ] Final whole-branch review with contrast measured on rendered pixels, one fix wave, PR, merge.
