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
- Moved to "From Plan 6 (open)": login CPU time at the first production deploy (Workers Logs). The cookie flow in Safari was checked after the first production deploy (Plan 6).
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

- **Verify the editor in Safari.** Mostly done: login was checked in Safari after Plan 6; the preview iframe, inline editing, dragging and undo now have a test in Safari's engine (`e2e:webkit`, Plan 10). What is left is under "From Plan 10 (open)".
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
  - Control border contrast against WCAG 1.4.11: done in Plan 10 for fields (`--border-control`, 3.1:1). `slugifyPage` drops letters with no NFKD decomposition (ß, ø, ł).
- **Smoke tests are not in CI.** `pnpm --filter editor e2e` (Chromium), `e2e:webkit` (WebKitGTK, since Plan 10) and `e2e:mobile` (Chromium as a phone, since Plan 13) need Python packages and a browser; wire it into CI when a runner with browsers exists.
- **Not tested:** screen readers. Touch: done in Plan 13 (the notice under 900 px is gone, the editor has a phone layout); real devices are under "From Plan 13 (open)".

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
- **Safari check is partly done:** login works, and inline editing and drag are tested in Safari's engine (Plan 10); uploads and the contact form are still unchecked. It is possible against production.
- **Public Suffix List.** Consider adding `SITES_DOMAIN` to the Public Suffix List once there are outside users, so browsers isolate sites from each other.
- **The smoke test does not log in.** There is no test account in production, so login and publishing are not covered after a deploy.
- **Republish skips old sites.** Sites published before migration `0005` have no stored snapshot and are skipped until they are published once more.

### Done in Plan 7 (style packs from the Forme atlas)
- Seven style packs (Neo-Brutalism, Swiss Grid, Liquid Glass, Terminal / TUI, Accessible Calm, Risograph Duotone, Editorial Magazine), each with a stylesheet, its own fonts and a contrast-checked token set. Tokens are vendored from the Forme atlas at a pinned commit.
- `tools`: `import-forme` (regenerates `forme.generated.ts`), `showcase` (a site with every section and variant, once per pack) and `tools/showcase/shoot.py` (screenshots and Forme-vs-Webfy comparisons).
- The editor's Theme tab has a Style picker (Webfy classic plus the seven packs); the editorial pack switches heroes and text sections to the `editorial` variant.
- The smoke test picks Neo-Brutalism and Editorial Magazine and checks the preview. README has a Style packs gallery; SETUP explains how to update and add packs.

### From Plan 7 (open)
- **33 more Forme styles.** Taken up in Plan 8: all 21 packs of Plan 8 are done in three waves (28 packs now; see "Done in Plan 8A", "8B" and "8C"). The styles left out, with reasons, are under "From Plan 8 (open)".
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

### Done in Plan 8A (seven more Forme style packs)
- Seven packs: Soft Neumorphism, Claymorphism, Memphis Pop, Dopamine Playful, Comic Halftone, Paper Collage, Botanical Earth (14 in total). Each has a stylesheet, fonts and a contrast-checked token set; the 12 new font families are self-hosted.
- The Style picker has a filter field ("Filter styles"; name and description, case- and diacritic-insensitive) and a scrollable list; "Webfy classic" always stays first.
- `--only <id>` for the showcase and `shoot.py` renders and shoots a single pack.
- Romanian letters (ĂăȘșȚț) are covered in every family by stand-in faces (see "From Plan 8 (open)"); `packages/fonts/test` fails when a family lacks them.
- Accent-soft band ruling: each new pack sets `.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text)}` instead of changing `packTokens`, so the Plan 7 packs render as before.
- Permanent Marker and Special Elite are Apache-2.0 (licence files `APACHE-<slug>.txt`); the other new families are SIL OFL.

### Done in Plan 8B (seven dark and neon style packs)
- Seven packs: Synthwave Grid, Neon Maximalism, Dark Futuristic, Noir Cinematic, Art Deco Luxe, Blueprint Technical, Pixel Art (21 in total). 12 new font families are self-hosted (SIL OFL); the bundle grew by about 612 KiB (3856 KiB upload, 2067 KiB gzip; main is 3245 KiB).
- Four more stand-in faces (see "From Plan 8 (open)"); Orbitron and Share Tech Mono joined `LATIN_ONLY`.
- Each pack keeps the accent-soft band ruling and has a `PACK_CHECKS` entry in `packs-css.test.ts`.
- Base-CSS lessons from the reviews: the boxed-card item padding and the negative image margins go together (overriding one breaks text-only or image cards; a pack must also reset the base image `width`), and `.wf-hero--fullbleed.wf-hero--with-image .wf-btn` (0,3,0) beats a pack's `:focus-visible`/`:active` button colours, so the pack needs matching rules at higher specificity. Both bit several packs (Dark Futuristic, Noir, Pixel Art); the final review fixed the boxed cards in Dark Futuristic and Noir.

### Done in Plan 8C (seven more style packs)
- Seven packs: Aurora Gradient, Grainy Gradient, Organic Fluid, Y2K Chrome, Retro Desktop, Skeuomorphic Hardware, Wabi-Sabi Minimal (28 in total). Each has a stylesheet, fonts and a contrast-checked token set.
- 11 new font families are self-hosted (SIL OFL): Outfit, Manrope, Instrument Sans, Fraunces, Big Shoulders Display, Cormorant Garamond, Karla, Instrument Serif, Michroma, Silkscreen, DM Mono (Exo 2, DM Sans and Courier Prime were already present). All have `latin-ext`, so `LATIN_ONLY` is unchanged. At the end of wave C (HEAD) the API worker bundle is 4674.80 KiB upload, 2586.82 KiB gzip (main: 3856.31 / 2066.95), which is 84.2% of Cloudflare's free-plan 3 MiB compressed limit: about 485 KiB left, roughly one more wave of the same size.
- One more stand-in face: Silkscreen (see "From Plan 8 (open)"). Each pack keeps the accent-soft band ruling and has a `PACK_CHECKS` entry in `packs-css.test.ts`.
- Lessons from the reviews: a fullbleed hero with an image must keep the base scrim and its dark ground (the pack must not weaken it: Aurora and Grainy did, and the final review measured their titles at 2.4:1 and 2.1:1 over a white image until the overrides were removed); a fixed full-page layer (aurora, grain) lowers every muted or accent label scrolling under it, so keep it faint (Aurora .26, Grainy grain .06 and behind the content) and pull muted and link colours toward the ink; an editorial hero or CTA heading needs its own line-height rule, because the base rules (.98, 1.08) beat a plain `.wf-hero__title` or `.wf-cta__heading` override; grain and overlay layers lower contrast, so measure on rendered pixels, not on token values; small accent or brand text on a gradient plate needs its own check, as the plate varies under the text.

### From Plan 8 (open)
- **Latin-only families.** Bowlby One, Comic Neue and Permanent Marker have no `latin-ext` build in Fontsource; they are listed in `LATIN_ONLY` (`packages/fonts/test/fonts.test.ts`). Lilita One, Fredoka and Special Elite have a latin-ext build that lacks some Romanian letters (Special Elite only ș ț). Stand-in faces under the same family name fill the gaps (published only for sites that use the pack):
  - Bowlby One: Archivo Black; Special Elite (ș ț only): Courier Prime; Fredoka: Nunito (variable); Lilita One: Baloo 2 800; Comic Neue: Comic Relief; Permanent Marker: Caveat Brush.
  - The stand-ins look close, not identical (for example Caveat Brush against Permanent Marker caps in mixed-case titles). The latin-ext stand-in files are the full Fontsource subsets, 12-31 KB each.
- **Deviations from the Forme demos** (the demo wins over the scope table unless noted; interactive widgets, confetti and JS are never ported):
  - Soft Neumorphism: hairline 1px outlines on buttons and inputs for non-shadow distinguishability (not in the demo); the inset dark shade is a `color-mix` approximation of the demo hex; thermostat dial, toggles and rings not ported.
  - Claymorphism: primary button text is the dark on-accent ink, not white; hero is left-aligned in the split variant (demo is centred); blob shapes follow Webfy's placement; flip cards, slider and confetti not ported.
  - Memphis Pop: hero title is white on the purple plate (5.5:1, the demo's navy is 3.1:1) and is one plate (the demo has two tilted word plates, which need markup); buttons and nav links are square like the demo, other pills stay round; shape generator not ported.
  - Dopamine Playful: no 3px borders or ink shadow on cards and buttons (the demo has none; borders only on inputs and focus rings); per-letter hero title (JS) and the quiz are not ported.
  - Comic Halftone: section headings use ink on teal, not the demo's white with stroke (white on teal is about 2:1); focus is an ink outline with a yellow ring; halftone is kept off white body panels; BOOM/POW text, sfx and shout/think bubbles not ported.
  - Paper Collage: shadows on torn (`clip-path`) pieces are `drop-shadow` filters on the parent list, so a torn button outside the hero or CTA wrappers has none; clipped controls drop the clip on focus to show the ring; fibre texture is stronger streaks than the demo's dot grain; the hero uses the showcase art; drag board, shuffle, stickers and notebook tabs not ported.
  - Botanical Earth: the hero plant is approximated with shape tiles and the paper is subtle SVG noise, not a photo; the animated plant and sliders are not ported.
- **Wave B stand-ins and latin-only families.** Orbitron and Share Tech Mono have no `latin-ext` build (added to `LATIN_ONLY`), so letters beyond Romanian (for example ž, ł) use the system font. Stand-ins: Orbitron: Exo 2; Share Tech Mono: JetBrains Mono; Rajdhani Ț ț: Chakra Petch 600 declared at 700 (Rajdhani is only at 700); Press Start 2P Ș ș: Pixelify Sans. They reuse existing font files (no new bytes). Press Start 2P uppercase Ș renders small, with a descender.
- **Wave C stand-in.** Silkscreen has no Romanian letters in any weight; the stand-in is Pixelify Sans 400 (latin-ext, range U+0102-0103, U+015E-015F, U+0162-0163, U+0218-021B; an existing file, no new bytes). Silkscreen is all caps while Pixelify letters are mixed case, so ă ș ț look slightly different.
- **Wave B deviations from the Forme demos** (the demo wins unless noted; JS and interactive widgets are never ported):
  - Synthwave Grid: night toggle, track list, equalizer and sliders not ported; the title follows the hero variant (the demo centres it); the sun is dimmed (.5, .3 on mobile) and the title has a dark outline so it stays legible; the grid floor is faded; no `backdrop-filter` on the navbar.
  - Neon Maximalism: sign builder not ported; the marquee text is decorative copy of our own (the demo's text is not in the markup); the hero is content-sized, not 88vh; the split hero title wraps to many lines.
  - Dark Futuristic: radar, console, telemetry and clock not ported; the two-tone title is one colour; the scan bar leaves a faint band at the hero edges.
  - Noir Cinematic: timeline scrubber and trailer toggle not ported; the hero is capped at 86vh instead of 100vh; scene labels only on ordinary sections.
  - Art Deco Luxe: multi-step reservation widget not ported; split hero has the fans pushed out with padding; the hero with an image uses a translucent plate for the gold text.
  - Blueprint Technical: the demo's SVG drawing (circle, dimensions) and the measuring board are not ported; hero titles wrap more with long Romanian titles.
  - Pixel Art: canvas game, hearts and typewriter dialog not ported; the editorial hero title is smaller (Press Start 2P is very wide).
- **Raw ink as text (Design decision 4), wave B.** Synthwave Grid uses raw cyan (12:1 on #1A0B3B) for section titles, labels and links, raw pink (5.4:1) at the end of the hero title gradient, and yellow numerals, all display-size or glowing. Neon Maximalism uses raw lime 17:1, cyan 12:1 and magenta 5.7:1 on the page background at 24 px and up (button labels 17px bold, all at least 4.5:1); inside the accent-soft band they fall back to the text colour or lime. Pixel Art uses `--color-accent-2` (cyan) as a text colour for the nav hover and current link, card links and footer links (contrast is fine, accepted); the other five packs use only `--color-accent`.
- **Wave B parked minors.**
  - Neon Maximalism: the magenta button label over the magenta hero blob was measured on the page background, not on the blob; the animated `blur(30px)` blob may cost paint time on low-end phones.
  - Art Deco Luxe: the editorial hero title is off-axis (narrow block, centred text, full-width rules); the sent-page heading starts very close to the top.
  - Blueprint Technical: the dimension line under a left-aligned split CTA heading sits off-centre.
  - Noir Cinematic: hero and heading line-height raised to 1.1 in the final review so the Ț/Ș comma no longer reaches the next line (same for Blueprint 1.12 and Dark Futuristic 1.15); gallery captions sit below the frames (the demo overlays them).
- **Wave C deviations from the Forme demos** (the demo wins unless noted; JS and interactive widgets are never ported):
  - Aurora Gradient: the demo's gradient-coloured headline word is absent (no markup); the aurora is a fixed, blurred, animated layer (paint cost on low-end phones).
  - Grainy Gradient: the demo's full-bleed gradient cover behind the nav exists only in hero, CTA and boxed-card panels (the navbar is a separate section on cream); the panels carry a dark veil so white text stays AA, so the gradients are a bit darker than the demo; the generator and colour pickers are not ported; the grain overlay is fixed at 6% behind the content (z-index -1, so buttons and links keep their token contrast), not 12% above it.
  - Organic Fluid: the sculpt-the-blob sliders and the sliding nav drift are not ported; the hero blob is smaller and offset; the button is teal with dark ink, not the demo's pale blue with white text; wide boxes use a fixed-px blob radius; text-only boxed cards are tall (about 280 px); wave dividers attach to section types; the CTA banner's light text is about 4.6:1.
  - Y2K Chrome: draggable windows, the hue slider, confetti and the cursor trail are not ported; bubbles are static; the chrome headline fill is darker than the demo's near-white silver (contrast); cards have a title bar without title text; chrome text uses `-webkit-text-fill-color: transparent` (forced-colours mode not verified); a fullbleed hero keeps the base scrim.
  - Retro Desktop: desktop icons, the Start button and the taskbar window list are JS and not ported; one window per section instead of the demo's single window; the desktop ground is the demo's teal (the scope table said grey); window title bars show English file names as CSS content (INDEX.HTM, ERROR.TXT on 404 and sent pages), also on Romanian sites; focus rings on buttons are dotted and inside (Win95 style); title-bar text is 5.46:1 on the lightest gradient stop.
  - Skeuomorphic Hardware: draggable knobs, faders, the VU meter, the power toggle and Web Audio are not ported; the `:active` sink is 2 px (demo 3 px); the hero title line-height is 1.1 (demo .92), also on the about-page editorial hero and the CTA heading (1.1, set with a rule that beats the base .98 and 1.08); the two-column LCD hero panel is not reproduced; muted text on the metal units is at the AA floor (4.50:1), so a lighter surface would fail.
  - Wabi-Sabi Minimal: the season switcher, season palettes, changing stone and brand glyph are not ported; numerals are 1, 2, 3, not kanji; the demo's nav has no current-page style (Webfy underlines it); the split hero title is capped at 5rem; transitions use `--dur` (900 ms), not the demo's 1.2 s; the grain overlay is at 5% above the content; the submit button focus shows both the base outline and the pack's underline.
- **Raw ink as text (Design decision 4), wave C.** Skeuomorphic Hardware's LCD readout uses the raw green `--color-accent-2` as text on near-black (10.3:1, normal size, passes). Aurora Gradient's gradient-clipped drop cap and quote mark have no contrast test. Grainy Gradient's large panel text was measured at 3.1-3.9:1 worst case with grain (reviewer: title 3.35, CTA heading 4.2). After the final-review fix the grain sits behind the content at 6%: primary buttons are at their token contrast, and on rendered pixels (2nd percentile) links, card links and gallery captions are at least 4.5:1 at 1280 and 375; over a pure white image the fullbleed title measures 5.3:1 at the 2nd percentile and the subtitle 7.0:1. Y2K Chrome's hero title measures 3.9-4.0 at the median, 3.46 at the minimum (large text, needs 3:1). Wabi-Sabi Minimal's muted text on the darkest grain pixel is about 4.4-4.7:1, marginal.
- **Wave C parked minors.**
  - The gallery carousel's first-item focus ring is clipped by the scroller (a base CSS issue); only Skeuomorphic Hardware fixes it, with padding, and that was not re-shot.
  - The lightbox's first Tab lands on the body (base behaviour).
  - Y2K Chrome and the other wave C packs are untested on Safari for `backdrop-filter` and `mask`.
- **Comic Halftone raw-red title (Design decision 4).** The hero title and the 404 `h1` use the raw red (`--color-accent-fill`) as text, with a 2px ink stroke and an ink offset shadow, at 48-80 px display size only: 3.17:1 on the yellow panel and 4.08:1 on cream (large text needs 3:1). Do not reuse that red for smaller text.
- **Carousel focus ring.** The gallery carousel's focus ring can be clipped by its `overflow-x`; check all packs.
- **Out of scope:** the twelve styles left out here became packs in Plan 11.

### Done in Plan 9 (uploaded sites and site deletion)
- **Site kind.** A site is `builder` or `upload`. Only real (invited) accounts can create upload sites (10 per user); demo users get `403 demo_limit` on every upload route and never see the choice.
- **Uploads API.** `POST /sites/:id/uploads` (start; discards older pending uploads of the site), `PUT /sites/:id/uploads/:uploadId/file?path=` (raw body streamed into R2 under `sites/{siteId}/deploys/{uploadId}/{path}`, quota counters bumped atomically in D1), `POST .../finish` (turns the upload into a normal `deploys` row and activates it), `DELETE .../:uploadId` (discard). Limits live in `packages/schema/src/upload.ts` and are shared with the editor: 2000 files, 50 MB per version, 10 MB per file (25 MB since Plan 12), 200-character paths, 12 segments, 5 kept deploys (builder sites keep 10), pending uploads expire after 2 hours. The server stores the Content-Type from the extension allow-list, never the client's.
- **Serving.** The sites worker serves upload sites case-sensitively, with pretty URLs and an optional single-page-app fallback, under the looser upload CSP (inline and external scripts, `connect-src https: wss:`, `frame-ancestors 'none'`). Builder sites keep their CSP and HTML unchanged.
- **Delete UI.** Site settings has `Delete site` with a dialog where the user types the slug (demo users confirm with the button alone). The API already covered deletes since Plan 1; it now also removes upload data.
- **Upload UI.** Dashboard "Site type" choice, then `/sites/:id/upload`: `Choose .zip`, `Choose folder` or drop a zip; zips are unpacked in the browser (`fflate`) with the single top folder stripped, junk skipped and listed, oversized entries refused before inflating; `Upload and publish` with progress and Cancel, then `Live at {url}`. Upload sites show `Upload new version` instead of Edit/Publish/Messages.
- **Smoke test.** Step 13 covers create, upload, `Live at`, Settings, delete by slug (71 checks in total). The test had drifted before this task (the template count and the `Desktop` button name no longer matched the UI) and was fixed.
- **API bundle at the end of Plan 9:** 4685.69 KiB upload, 2589.45 KiB gzip (Plan 8C: 4674.80 / 2586.82), which is 84.3% of the 3072 KiB free-plan limit (about 483 KiB left).

### From Plan 9 (open)
- **fantasy-pulse-fpl needs a proxy.** Its `/fpl-api/*` calls are a Netlify rewrite to the Fantasy Premier League API (no CORS headers), which static hosting cannot do; on Webfy the shell loads but the data does not. Options: a narrow allow-listed proxy for that one upstream, or the app fetching a static snapshot. A general proxy is an open-proxy risk and stays out of scope.
- **forme-atlas `/api/*`.** Its AI functions (`/api/ai-status`, `/api/suggest`) are Vercel functions and do not run; the atlas has to degrade on its own.
- **Arbitrary JavaScript on `*.webfy.page`.** Uploaded sites run any script on the shared parent domain, so the Public Suffix List item (isolated cookies and storage per site) is more pressing before outside users are invited.
- **`_redirects` and `_headers` are ignored** (and are not in the extension allow-list, so they are skipped).
- **Orphan R2 objects.** A file PUT racing a site delete, a new upload or a cancel can leave an unreachable R2 object (a site delete cleans them up, since it removes everything under `sites/{siteId}/`; otherwise only a manual cleanup does).
- **Republish skips upload sites** by design: their deploys have no `document`.
- **SPA fallback and trailing slashes.** The single-page-app fallback does not apply to trailing-slash deep links (`/team/42/`).
- **Counter race.** A PUT that reserved its slot before finish ran can still write its file into the just-activated deploy (only the owner's own client can do this), and the deploy's `file_count`/`bytes` can then be off by one file.
- **Deleting a site.** Real accounts delete from the site's Settings by typing its address; demo users delete from a button on the site's row and confirm with the button alone (demo slugs are generated), with focus starting on Cancel.
- **Service workers on reused slugs.** Uploaded sites may register service workers (the upload CSP has `worker-src 'self' blob:`). After a site delete or a slug change, a reused slug can still be served by the previous owner's worker and caches in returning visitors' browsers. Mitigations to consider: send `Clear-Site-Data: "storage"` for a period after a slug changes hands; answer 404 to `Service-Worker: script` requests on builder sites; or a cooldown before a freed slug can be reused.
- **Abuse and reputation.** Any invited user can host any page (e.g. phishing) on `*.webfy.page`, which can get the whole domain flagged by Safe Browsing. Needs a report/takedown path and care with whom invites go to.
- **R2 footprint.** Up to ~3 GB per invited user (10 upload sites × 6 versions — 5 kept plus one pending — × 50 MB) against the 10 GB R2 free tier.
- **`onlyIf: If-None-Match: *` on R2 put** (duplicate paths in one upload) was verified only in Miniflare, not against production R2.

### Done in Plan 10 (easy editor)
- **No more blank preview.** The frame now has `allow-scripts` (WebKit runs no listener in a frame without it) with the CSP `script-src 'none'`, preview HTML has no `href`, `action`, `formaction` or `target`, a lost frame document rebuilds itself, and there are error boundaries and a catch-all route.
- **Canvas gestures.** Click selects, double click writes (also paragraphs, with bold, italic and links), drag moves: free offsets inside the section from 900 px up, swapping for cards, testimonials, pictures and footer links, a handle for sections. Arrow keys nudge. One gesture is one undo step.
- **Styles on one element or section.** `section.style.look`, `section.style.elements` and `item._style`: colour, background, font, size, bold, italic, alignment, or a whole palette or pack. No migration; a site without them publishes the same bytes as before.
- **Editor look.** A colour per section type (list, canvas bar, inspector, Add section), a browser bar with the page's address on the preview, a tinted canvas, tabs on one line, the section bar at the right so that it does not lie over headings, and a one-time hint (`localStorage` key `webfy:canvas-hint`).
- **Browser tests.** `e2e` also drags, styles, undoes everything and clicks every element of every section layout; `e2e:webkit` runs the canvas in Safari's engine.

### From Plan 10 (open)
- **Real Safari on macOS is not tested.** `e2e:webkit` runs WebKitGTK: the same engine, another platform layer (trackpad, native colour picker, clipboard). Check these once against production, together with uploads.
- **Typing with an input method (IME) is not tested** in the in-place writer, for example Japanese or dead keys that compose.
- **A literal `*` or `[ ]` typed as text acts as formatting.** The paragraph format has no escape, so `2*3*4` turns partly italic and `[a](b)` becomes a link (stars with spaces around them and brackets alone are safe).
- **Each look ships its pack's whole stylesheet**, about 50 KB before compression, even for one card. Several looks on one site add up, fonts included: a test site with a different look on nearly every section published 118 files, 4 MB.
- **Art Deco Luxe drops a background and a margin.** `packages/renderer/src/packs/css/art-deco-luxe.ts:34` (`RL()`) ends without a `;`, and line 149 puts `margin-bottom:0` right after it, so both the ornament's lines and that margin are lost under section headings. The fix changes published bytes, so it needs a **Republish all sites** run.
- **Liquid Glass as a look has no background orbs.** They belong to the page body, so a single section or card in that look shows the glass without them.
- **A moved text leaves its place empty** and can cover its neighbours. By design; phones and tablets get the natural order.
- **The element toolbar can cover a neighbour** of the selected element, never the element itself.
- **Not in scope:** moving a text to another section, new loose text boxes, resizing boxes. Dragging by touch: done in Plan 13.

### Done in Plan 11 (the last twelve Forme styles)
- **Twelve packs, 40 in total: the whole atlas.** Bento Grid, Anti-Design Chaos, Isometric World, Scrollytelling, Kinetic Typography, Conversational UI, Command-Palette SaaS, Data-Dense Dashboard, RPG Quest UI, Spatial UI, Immersive 3D, Spotlight Cursor. No new section types: tiles are grid spans on the existing lists, bubbles are cards, cubes are gradients. Plan 8 had ruled them out because their widgets need markup.
- **Fonts left the API bundle.** They are files behind the `FONTS` assets binding (`run_worker_first = true`, so the API's own address never serves them; `check-prod` fails without it). The bundle went from 2596 KiB to 315 KiB gzip (limit: 3072), so new fonts no longer eat into it. 14 new families, 65 in total.
- **Pointer motion.** Four packs (`pointer: true`) follow the mouse: a small script publishes `--wf-px`, `--wf-mx`, `--wf-tx` and their twins; it does nothing for touch or reduced motion. The variables inherit, so `POINTER_CSS` resets them on every tracked element.
- **Scroll motion** is CSS only (`animation-timeline` behind `@supports` and `prefers-reduced-motion`). The strips of Anti-Design and Kinetic slide with the scroll: endless motion would need a pause button (WCAG 2.2.2), and a test forbids `infinite` in the new packs.
- **A look on one text or button was often invisible, in old packs too.** The look's pack still coloured it for the banner, hero or footer around it, although it has its own background (white on white in about 20 packs). `dropGroundInk` in `looks.ts` removes those colours. Sites that use such looks get the fix at their next publish.

### From Plan 11 (open)
- **Contrast of element looks in older packs.** A sweep of all 40 packs (every text and button of hero, CTA and footer with its own look) still measures: Claymorphism muted text 4.2 to 4.5:1, Y2K Chrome primary button 3.8 to 4.0:1, and display titles with an outline or a stacked shadow in Comic Halftone, Dopamine, Memphis, Paper Collage and Terminal, where the measurement may be wrong (it removes strokes and shadows): look at these by eye.
- **Hover contrast in older packs.** The primary button on a fullbleed hero without a picture is close to unreadable on hover in Aurora Gradient and Y2K Chrome, also as the plain page pack: `css.ts:99` replaces the pack's gradient. As element looks, Memphis (3.9:1), Soft Neumorphism and Claymorphism (4.0) and Accessible Calm (4.3) are just under AA on hover. A fix changes published bytes of old packs.
- **Not ported from the demos:** chat bot, command palette, sortable table and filters, drag inventory, city builder, cube controls, word field and scrambler, light hunt.
- **Deviations:** Anti-Design and Kinetic strips show signs, not the demo's words (owners could not translate them); black text on magenta (Anti-Design) and dark text on coral and blue keys (Isometric) for AA; the RPG MP bar is gold (no blue in the palette); Command-Palette and Scrollytelling split heroes keep two columns; Spotlight titles rest at 62% ink so that they read without a mouse; Immersive 3D titles are smaller than the demo because Syne is very wide and Romanian words are long.
- **Safari ignores `background-attachment:fixed` on iPhones:** the Spatial sky and the Spotlight light are then sized to the page, still readable.
- **Scroll motion needs `animation-timeline`.** Browsers without it show the finished state.
- **An element look on a fullbleed or banner primary button keeps the pack's inverted button,** which can be a pale pill without an edge on a pale page (Bento).

### Done in Plan 12 (audio in uploaded sites)
- **Formats.** `m4a`, `aac`, `flac`, `oga`, `opus` and `weba` joined `mp3`, `ogg` and `wav` on the upload allow-list. The per-file limit went from 10 MB to 25 MB; the 50 MB per version did not change.
- **Range requests on upload sites.** `apps/sites/src/range.ts`: one range gives 206, one past the end 416, anything else (several ranges, malformed) the whole file. A request with `Range` costs one extra R2 read (`head`, then `get`). Builder sites have no Range support; they serve no audio or video files.
- **File names.** Letters of any script, single emoji and common punctuation (`'`, `&`, `!`, brackets, dashes, curly quotes) are allowed. Paths are stored in NFC, the editor converts them, and the sites worker converts the requested address, so links written on macOS in decomposed form work. Zip names without the UTF-8 flag (macOS) are read as UTF-8 (fflate's `filenameDecoder`).

### From Plan 12 (open)
- **Names in old Windows code pages** (a zip without the UTF-8 flag whose names are not UTF-8) are still skipped, and listed as such.
- **Names still skipped (and listed):** emoji with a skin tone, flags and joined emoji, words with zero-width joiners (Persian, Hindi), and symbols such as `♪`, `★`, `€` and `「」`.
- **Not allowed:** AIFF, WMA, AMR and MIDI, which browsers do not play (Safari alone plays AIFF).
- **Very long addresses give 500.** R2 keys end at 1,024 bytes; a requested path beyond that makes the sites worker throw instead of answering 404 (older than Plan 12, found in its review).
- **Real Safari is not tested.** All nine formats were uploaded through the UI, then played and seeked in Chromium and WebKitGTK, whose media layer (GStreamer) is not the one in Safari. Raw `.aac` files play in WebKitGTK but cannot seek (they carry no duration); `.m4a` has no such limit.
- **No audio block in the editor.** Audio works on uploaded sites only; a site built in the editor cannot hold an audio file.

### Done in Plan 13 (Webfy on phones)
- **App pages** fit from 320 px up: the buttons of a site's row no longer lie over its name, controls are at least 40 px high, letters in fields are 16 px (an iPhone zooms in below that), and tooltips do not stay after a tap.
- **Compact editor.** Up to 899 px wide, and on a big phone on its side (`(max-height: 480px) and (max-width: 1000px) and (pointer: coarse)`). The same query is in `useCompact.ts`, `compact.css` and `app.css`: change all three together. The panels are sheets over a bottom bar and stay mounted; the old "use a larger screen" notice is gone.
- **Touch in the canvas**, in both layouts, chosen by `pointerType`: tap selects, a second tap writes, holding for 400 ms picks up what the mouse would drag. More travel, a second finger or a cancelled touch puts everything back. Page changes that arrive in the middle of a tap wait for its click.
- **Dock.** In the compact layout the controls of the selection are a row above the bottom bar, and on top of the keyboard while writing. The preview gets extra room at its end while the keyboard is open, so that the last text of a page can be scrolled above it.
- **Browser test.** `e2e:mobile` measures every screen at five sizes and drives the editor with touch events; it writes `docs/images/editor-phone.png`.

### From Plan 13 (open)
- **No real iPhone or Android was used.** Everything ran in Chromium's phone emulation, with a keyboard that is only reported, not shown. Check on devices: that the keyboard opens on the second tap, the dock above a real keyboard, a hold against a scroll in Safari, and the short vibration at pick-up (Android only).
- **Fields in a sheet and the keyboard** were not checked on a device either: the sheet does not move for it, the browser has to scroll the field into sight.
- **The bars do not use the area around the notch and the home indicator.** `viewport-fit=cover` was tried and taken out, so the browser keeps the page clear of them.
- **Free moves only in the Desktop preview.** On a phone, holding a text says "Switch to Desktop to move this freely"; the size buttons say the same when the size is not known.
- **Narrow phones scroll the dock sideways** to reach the last controls of a text (at 320 px Italic and Text colour).
- **A pen works like a mouse:** it writes with a double tap.
- **A tablet with the desktop layout** keeps the small controls of the desktop, for example the kind picker (29 and 46 px).
- **Presses in the preview do not reach the editor's page.** `PreviewFrame` repeats each one as a `pointerdown` on the iframe element; a new menu or popup must close on that event (not on `mousedown` or `click`).
- **Deleting from the dock with a keyboard** drops the focus to the page body, and deleting from the tall Sections sheet shows no notice (the canvas with it is covered). Undo works in both.
- **`e2e:webkit` has no touch:** Safari's engine was tested with a mouse only.
