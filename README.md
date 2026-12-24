# Webfy

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/brand/webfy-logo-white.svg">
  <img src="docs/images/brand/webfy-logo.svg" alt="Webfy logo" width="320">
</picture>

Webfy is a website builder. You build multi-page sites in a visual, section-based editor, then publish them with one click to your own subdomain. Published sites are plain static HTML and CSS served from the edge, with a contact form that sends messages to your dashboard. It runs on Cloudflare Workers, D1 and R2, and the whole thing is a TypeScript monorepo.

It is a portfolio project: built end to end (editor, API, publishing pipeline, hosting) by one person with an AI assistant, with tests at every layer.

![Webfy editor](docs/images/editor.png)

| Start from a template | Read your messages |
| --- | --- |
| ![New site panel with the template picker](docs/images/templates.png) | ![Messages page with two contact form messages](docs/images/messages.png) |

<img src="docs/images/editor-phone.png" alt="The editor on a phone, with the title of the page selected" width="280">

## Features

- **Editor.** Live preview at desktop, tablet and phone widths. Click to select, double-click a text to write in it, drag to move it: texts, buttons and pictures move freely inside their section with guide lines, cards and gallery pictures swap places, and sections reorder by a handle. Phones and tablets keep the tidy natural order. The inspector has links, variants, backgrounds and the site's colours, fonts and corners. One gesture is one undo step, and autosave detects conflicts. The preview is the same HTML the published site uses, in a sandboxed iframe where no script runs and no click can navigate away.
- **Mixed styles.** One text, button, card or whole section can look different from the rest of the page: its own colours, font, size and alignment, or the complete look of another palette or style pack. "Same as page" takes it back.
- **Sections.** Navigation bar, hero, text, text with image, cards, testimonials, gallery, video, contact form, call to action and footer, each with a few variants. The starting point for look and feel is a site-wide theme (five palettes, three font pairs, corner radius, spacing).
- **Media.** Upload JPEG, PNG, WebP, AVIF or GIF. The browser resizes each image into several widths, the API stores them in R2 under a content-addressed name, and published pages use `srcset`. Galleries have a lightbox, and without JavaScript each picture is still a link to the full-size file. YouTube and Vimeo (including unlisted links) embed without cookies until played.
- **Forms.** The contact form section posts to `/_webfy/forms` on the site's own origin. Messages land in a per-site inbox in the dashboard. A honeypot field and a rate limit (5 per 10 minutes per IP and site) fend off spam; the inbox is capped at 1000 messages (20 on demo sites). With JavaScript the form shows its status inline; without it the browser gets a 303 to a themed "message sent" page.
- **Templates.** Blank, Starter, Portfolio, Business and Landing page, chosen when you create a site. Creating a site opens the editor on it.
- **On a phone.** Every screen works from 320 px up. Below 900 px the editor shows the page on the whole screen: a bar at the bottom opens the sections, settings and theme as sheets, and the controls of the selected element sit in a row above it. Tap to select, tap again to write, hold a card to drag it. Moving a text or picture freely needs the Desktop preview.
- **Upload a site.** Besides building in the editor, a signed-in (invited) user can host a static site made elsewhere: choose "Upload a site" when creating it, then drop a `.zip` or pick a folder with an `index.html` at the top. The browser checks every file, strips a single wrapping folder, skips hidden and system files (`.git`, `__MACOSX`, `.DS_Store`) and uploads the rest. Limits: 2,000 files, 50 MB per version, 25 MB per file, 10 upload sites per user; HTML, CSS, JavaScript, images, fonts, audio (MP3, M4A, AAC, OGG, Opus, WAV, FLAC, WebM), video, PDF and WebAssembly are allowed. Audio and video are served with HTTP range requests, so players can seek and Safari can play them. Uploaded versions get the same history and rollback as built sites (the last 5 are kept), and an optional single-page-app mode sends unknown addresses to `index.html`. Server-side functions and proxies (Vercel/Netlify functions, `_redirects`, `_headers`) are not supported. Signed-in users delete a site from its Settings by typing its address; demo users delete theirs from a button on its row and confirm with the button alone (demo addresses are generated). Uploaded sites run any JavaScript, including service workers, on `*.webfy.page`; the open risks this brings (a reused address served by the previous owner's cached worker, abuse such as phishing) are listed in carryover.
- **SEO.** Canonical URL, Open Graph and Twitter tags, a favicon (uploaded, or a generated monogram SVG), `robots.txt` and `sitemap.xml`. Per-page descriptions and social images. The site address can be changed later.
- **Publishing and rollback.** Publish writes an immutable deploy to R2 and flips one pointer. Every earlier version stays listed and can be restored. Pruning never touches the live deploy.
- **Demo mode.** Visitors can try the editor without an account. A demo is one site with tighter limits and is deleted after 24 hours, behind a bot check and a rate limit.

## Style packs

Besides the five palettes, a site can use one of forty style packs that restyle every section: colours, fonts, corners, borders and motion. The design tokens are vendored from the [Forme](https://github.com/Raresh24/forme-atlas) style atlas (pinned to one commit), each pack has its own stylesheet in the renderer, and text contrast is checked and fixed in code. Pick one in the editor's Theme tab (the picker has a filter field); "Webfy classic" keeps the palettes. Existing sites stay unchanged until their owner picks a pack and publishes.

| | |
| --- | --- |
| ![Neo-Brutalism style pack](docs/images/styles/neo-brutalism.png)<br>**Neo-Brutalism**: from Forme's Neo-Brutalism style. | ![Swiss Grid style pack](docs/images/styles/swiss-grid.png)<br>**Swiss Grid**: from Forme's Swiss Grid style. |
| ![Liquid Glass style pack](docs/images/styles/liquid-glass.png)<br>**Liquid Glass**: from Forme's Liquid Glass style. | ![Terminal / TUI style pack](docs/images/styles/terminal-tui.png)<br>**Terminal / TUI**: from Forme's Terminal / TUI style. |
| ![Accessible Calm style pack](docs/images/styles/accessible-calm.png)<br>**Accessible Calm**: from Forme's Accessible Calm style. | ![Risograph Duotone style pack](docs/images/styles/risograph-duotone.png)<br>**Risograph Duotone**: from Forme's Risograph Duotone style. |
| ![Editorial Magazine style pack](docs/images/styles/editorial-magazine.png)<br>**Editorial Magazine**: from Forme's Editorial Magazine style. | ![Soft Neumorphism style pack](docs/images/styles/soft-neumorphism.png)<br>**Soft Neumorphism**: from Forme's Soft Neumorphism style. |
| ![Claymorphism style pack](docs/images/styles/claymorphism.png)<br>**Claymorphism**: from Forme's Claymorphism style. | ![Memphis Pop style pack](docs/images/styles/memphis-pop.png)<br>**Memphis Pop**: from Forme's Memphis Pop style. |
| ![Dopamine Playful style pack](docs/images/styles/dopamine-playful.png)<br>**Dopamine Playful**: from Forme's Dopamine Playful style. | ![Comic Halftone style pack](docs/images/styles/comic-halftone.png)<br>**Comic Halftone**: from Forme's Comic Halftone style. |
| ![Paper Collage style pack](docs/images/styles/paper-collage.png)<br>**Paper Collage**: from Forme's Paper Collage style. | ![Botanical Earth style pack](docs/images/styles/botanical-earth.png)<br>**Botanical Earth**: from Forme's Botanical Earth style. |
| ![Synthwave Grid style pack](docs/images/styles/synthwave-grid.png)<br>**Synthwave Grid**: from Forme's Synthwave Grid style. | ![Neon Maximalism style pack](docs/images/styles/neon-maximalism.png)<br>**Neon Maximalism**: from Forme's Neon Maximalism style. |
| ![Dark Futuristic style pack](docs/images/styles/dark-futuristic.png)<br>**Dark Futuristic**: from Forme's Dark Futuristic style. | ![Noir Cinematic style pack](docs/images/styles/noir-cinematic.png)<br>**Noir Cinematic**: from Forme's Noir Cinematic style. |
| ![Art Deco Luxe style pack](docs/images/styles/art-deco-luxe.png)<br>**Art Deco Luxe**: from Forme's Art Deco Luxe style. | ![Blueprint Technical style pack](docs/images/styles/blueprint-technical.png)<br>**Blueprint Technical**: from Forme's Blueprint Technical style. |
| ![Pixel Art style pack](docs/images/styles/pixel-art.png)<br>**Pixel Art**: from Forme's Pixel Art style. | ![Aurora Gradient style pack](docs/images/styles/aurora-gradient.png)<br>**Aurora Gradient**: from Forme's Aurora Gradient style. |
| ![Grainy Gradient style pack](docs/images/styles/grainy-gradient.png)<br>**Grainy Gradient**: from Forme's Grainy Gradient style. | ![Organic Fluid style pack](docs/images/styles/organic-fluid.png)<br>**Organic Fluid**: from Forme's Organic Fluid style. |
| ![Y2K Chrome style pack](docs/images/styles/y2k-chrome.png)<br>**Y2K Chrome**: from Forme's Y2K Chrome style. | ![Retro Desktop style pack](docs/images/styles/retro-desktop.png)<br>**Retro Desktop**: from Forme's Retro Desktop style. |
| ![Skeuomorphic Hardware style pack](docs/images/styles/skeuo-hardware.png)<br>**Skeuomorphic Hardware**: from Forme's Skeuomorphic Hardware style. | ![Wabi-Sabi Minimal style pack](docs/images/styles/wabi-sabi-minimal.png)<br>**Wabi-Sabi Minimal**: from Forme's Wabi-Sabi Minimal style. |
| ![Bento Grid style pack](docs/images/styles/bento-grid.png)<br>**Bento Grid**: from Forme's Bento Grid style. | ![Anti-Design Chaos style pack](docs/images/styles/anti-design-chaos.png)<br>**Anti-Design Chaos**: from Forme's Anti-Design Chaos style. |
| ![Isometric World style pack](docs/images/styles/isometric-world.png)<br>**Isometric World**: from Forme's Isometric World style. | ![Scrollytelling style pack](docs/images/styles/scrollytelling.png)<br>**Scrollytelling**: from Forme's Scrollytelling style. |
| ![Kinetic Typography style pack](docs/images/styles/kinetic-typography.png)<br>**Kinetic Typography**: from Forme's Kinetic Typography style. | ![Conversational UI style pack](docs/images/styles/conversational-ui.png)<br>**Conversational UI**: from Forme's Conversational UI style. |
| ![Command-Palette SaaS style pack](docs/images/styles/command-palette-saas.png)<br>**Command-Palette SaaS**: from Forme's Command-Palette SaaS style. | ![Data-Dense Dashboard style pack](docs/images/styles/data-dense-dashboard.png)<br>**Data-Dense Dashboard**: from Forme's Data-Dense Dashboard style. |
| ![RPG Quest UI style pack](docs/images/styles/rpg-quest-ui.png)<br>**RPG Quest UI**: from Forme's RPG Quest UI style. | ![Spatial UI style pack](docs/images/styles/spatial-ui.png)<br>**Spatial UI**: from Forme's Spatial UI style. |
| ![Immersive 3D style pack](docs/images/styles/immersive-3d.png)<br>**Immersive 3D**: from Forme's Immersive 3D style. | ![Spotlight Cursor style pack](docs/images/styles/spotlight-cursor.png)<br>**Spotlight Cursor**: from Forme's Spotlight Cursor style. |

That is every style of the atlas. A pack brings a style's look, layout and motion; the interactive demos of the atlas (a chat bot, a ⌘K search, an inventory) are not part of it. What differs from each demo is listed in [carryover](docs/superpowers/notes/carryover.md).

## Architecture

```mermaid
flowchart LR
  Owner([Site owner]) --> Editor["Editor<br/>React, Cloudflare Worker"]
  Editor -- "JSON + cookie session" --> API["API worker<br/>Hono"]
  API --> D1[("D1<br/>users, sites, deploys,<br/>media, messages")]
  API --> R2[("R2<br/>deploys and media")]
  Visitor([Visitor]) --> Sites["Sites worker<br/>serves *.root-domain"]
  Sites --> R2
  Sites -- "form posts, slug lookup" --> D1
  Renderer["Renderer package<br/>sections to static HTML"] -.-> Editor
  Renderer -.-> API
```

The renderer and the schema are shared packages. The editor uses the renderer for its preview; the API uses the same renderer to build a deploy. Visitors only talk to the sites worker, which serves files from R2 and handles form posts itself.

## Design decisions

- **One renderer for preview and publish.** `packages/renderer` turns a validated site document into HTML. The editor preview and the published output come from the same code, so what you see is what ships. The editor adds only data attributes for selection and inline editing.
- **Static output, no runtime framework.** Published pages are HTML and CSS, with a few lines of progressive JavaScript only where a section needs it (lightbox, carousel, form status). Fonts are self-hosted and only the faces a theme uses are included. Every response from the sites worker carries a Content-Security-Policy.
- **Forms on the site's own origin.** A cross-origin post to the API would collide with the CSP's `form-action 'self'`, and would make the page depend on a second host. The sites worker handles `POST /_webfy/forms` itself and writes to D1.
- **Content-addressed media.** Media files are named from a hash of their bytes and live outside the deploy folders, so deploys stay small, rollbacks never break images, and files can be cached forever. Uploads are conditional writes (`If-None-Match: *`).
- **Hashed sessions and atomic limits.** Only a SHA-256 of the session id is stored. The demo rate limit, the media quota and media deletion are single guarded SQL statements, so parallel requests cannot overshoot a limit or race a delete. Passwords use PBKDF2.

## Tech stack

TypeScript, pnpm workspaces. React 19, Vite and react-router 7 for the editor. Hono, Cloudflare Workers, D1 and R2 for the API and the sites worker. Zod for the document schema. Vitest (with the Workers pool for the two workers) and Testing Library for tests; a Playwright script drives the built editor in Chromium, and a Selenium script drives it in WebKitGTK, which has Safari's engine.

| Package | What it is |
| --- | --- |
| `packages/schema` | Zod schema for the site document, slug and name rules |
| `packages/renderer` | Sections, themes and templates; document to static HTML and CSS |
| `packages/fonts` | Self-hosted font files, which the API reads from an assets binding at publish time |
| `apps/api` | Auth, sites, publishing, media, messages (Worker, D1, R2) |
| `apps/sites` | Serves published sites, handles contact form posts (Worker) |
| `apps/editor` | The editor and dashboard (React) |

## Tests

`pnpm test` runs 1878 tests, all passing: schema 88, fonts 7, renderer 903, sites worker 72, editor 588, API 180, tools 40. `pnpm typecheck` is clean. The browser smoke test (`pnpm --filter editor e2e`, 87 checks) creates a site from a template, edits, tries style packs, reorders, undoes, uploads images, adds a contact form, publishes, opens the Messages page, drags and styles single elements, and clicks every element of every section layout, against a mocked API; it also produces the screenshots above. `pnpm --filter editor e2e:webkit` (20 checks) clicks, writes, drags and undoes in Safari's engine on Linux. `pnpm --filter editor e2e:mobile` (139 checks) measures every screen at five phone and tablet sizes and goes through the editor with real touch events in an emulated phone. None of them is part of `pnpm test` because they need a browser. See [apps/editor/e2e/README.md](apps/editor/e2e/README.md).

## Deployment

Production is deployed with GitHub Actions, only from `main` and only when you press a button. **Deploy to production** runs the tests, checks the configuration, applies the D1 migrations first, then deploys the API, the sites worker and the editor (a Worker with static assets), and ends with a smoke test against the live addresses. **Bootstrap production** (run once) creates the D1 database, the R2 bucket and the DNS records, and **Republish all sites** rebuilds every published site after a renderer change. The app (`app.` and `api.`) and the published sites live on two separate domains. Setup is in [docs/SETUP.md](docs/SETUP.md), Part 2.

## Run it

`pnpm install`, copy `apps/api/.dev.vars.example` to `apps/api/.dev.vars` and `apps/editor/.env.example` to `apps/editor/.env`, apply the local migrations, then `pnpm dev`. The step-by-step guide, including deploying to Cloudflare and upgrading from an earlier version, is [docs/SETUP.md](docs/SETUP.md).

## Status

Production runs on Cloudflare and is deployed through GitHub Actions. <!-- live URLs: added after the first deploy --> See [docs/superpowers/notes/carryover.md](docs/superpowers/notes/carryover.md) for open items. The design spec is [docs/superpowers/specs/2026-12-03-platforma-site-builder-design.md](docs/superpowers/specs/2026-12-03-platforma-site-builder-design.md).
