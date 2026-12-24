# Editor smoke tests

Three browser tests drive the real, built editor. They are not part of `pnpm test` because they need a browser.

- `pnpm --filter editor e2e`: the whole authoring flow in headless Chromium (Playwright).
- `pnpm --filter editor e2e:webkit`: the canvas in WebKitGTK, which has Safari's engine (Selenium, Linux only). See "Safari's engine" below.
- `pnpm --filter editor e2e:mobile`: every screen and the editor on a phone, by touch, in headless Chromium (Playwright). See "On a phone" below.

## Run it

One-time setup, from `apps/editor` (Python 3 is already on macOS and most Linux systems). A virtual environment is needed because the script runs with `python3 -I`, which ignores per-user installs, and Homebrew Python refuses global ones:

```sh
python3 -m venv .venv && . .venv/bin/activate && pip install playwright && python -m playwright install chromium
```

Then activate the venv in each new terminal: `. .venv/bin/activate` from `apps/editor`, or `. apps/editor/.venv/bin/activate` from the repo root. With it active, from the repo root or `apps/editor`:

```sh
pnpm --filter editor e2e
```

The script builds the editor with `VITE_API_URL=http://api.test` and a dummy Turnstile key, serves `apps/editor/dist` on a free local port, runs the test, and exits non-zero if anything fails. It takes about a minute.

## What it covers

0. Open the dashboard, choose the Portfolio template for a new site (the mock API returns the template's document, stored in `portfolio_site.json`), check that the picker fits the New site panel, and land in the editor on the new site.
1. Open the editor on a site.
2. Select the hero; one click on its title selects it, a double click writes in it; the autosave PUT arrives and the first-visit hint is gone.
3. Add a Text section.
4. Drag it above the hero.
5. Undo, then redo.
6. Add the page "Contact" and see it in the preview's navbar.
7. Switch the palette to Midnight.
8. Switch the preview to phone (375 px).
9. Publish and see the live URL.
10. Add a Gallery section, upload three generated 1200 x 800 PNGs through the media library (the mock API stores the resized variants and serves them under `/media/`), check that the preview shows an `<img>` from `/media/` and that the inspector shows thumbnails, fill alt text and captions, and pick a library image for the hero.
11. Add a Contact form section and see its form (name, email, message) in the preview.
12. Open the dashboard, follow "Messages, 2" and check that both mocked messages are listed.
13. Create an upload site from the dashboard ("Upload a site" → Create and upload), pick a `.zip` built in the script (`index.html`, `style.css`) on the upload page, upload it and see `Live at`; back on the dashboard, open the site's Settings, delete it by typing its slug and check that the row is gone and the API received the DELETE.
14. Arrange by hand: drag the title, reload and find it where it was dropped; swap two cards; reorder sections by the handle on the page; give one text its own colour, background and font and one section another look; undo everything back to the start.
15. Click every element of every section layout twice (`every_section.json`, one page per layout). The preview must survive every click, and the document must not change.

It also checks that no script or `onerror` runs inside the preview (its CSP is `script-src 'none'`) and that the page logs no other console errors.

## It mocks the API

Every request to `http://api.test` (sites, templates, messages, publishing and the media library, including multipart uploads and the `/media/` files) is answered inside the browser by an in-memory site (`FakeApi` in `editor_smoke.py`; the sample site is in `mock_server.py`). No API, database or network is needed, and nothing real is published.

## Screenshot

A passing run rewrites `docs/images/editor.png` (desktop, gallery selected), `templates.png` (dashboard with the template picker) and `messages.png` (all 1440 x 900), which the root README shows. `portfolio_site.json` is `createSiteFromTemplate("portfolio", ...)` serialised once; regenerate it if the Portfolio template changes. `every_section.json` holds every section type and variant with its default props; add new ones to it. Commit the new image when the editor's look changes.

## Safari's engine

WebKit once ran none of the canvas's event listeners, so clicks followed links and left the preview blank. Chromium never showed it. `webkit_smoke.py` runs the same canvas in WebKitGTK: click buttons and links in the page (the preview stays), select, double-click and type, write a paragraph with bold words, drag the title, swap cards, reorder sections, and undo it all.

It runs on Linux only. On Debian or Ubuntu:

```sh
sudo apt install webkit2gtk-driver xvfb
. apps/editor/.venv/bin/activate && pip install selenium
pnpm --filter editor e2e:webkit
```

Without Selenium, the driver or a display (`xvfb-run` provides one) it prints `SKIPPED: ...` with the reason and exits with 0. Selenium cannot answer requests inside the browser, so `mock_server.py` serves the built editor and the mock API from one free local port, with `X-Frame-Options: DENY` like production. When run as root, as in most containers, the script turns WebKit's process sandbox off, because it cannot start there; only the local page is opened.

## On a phone

`mobile_smoke.py` needs the same setup as `e2e` and uses its mock API and sample site. Chromium runs as a phone (375 x 667), and touches are sent as the browser gets them from a screen, so scrolling, holding and tapping are its own work.

1. Every page, and the editor with each sheet, dialog and dock, at 320 x 568, 375 x 667, 768 x 1024, 844 x 390 and 932 x 430: nothing scrolls sideways or is off the screen, buttons are at least 40 px (colour dots and palettes 32; what counts is the area that reacts, and links in running text are left out), and letters in fields are at least 16 px. A large phone on its side gets the compact editor, a tablet of 1180 x 820 the desktop one.
2. The hint of the first visit speaks of tapping.
3. Tap the title to select it, tap again and write; then write in a paragraph over a keyboard (reported, not shown): the dock stands on it and the caret stays above the dock.
4. A swipe that starts on a card only scrolls.
5. Hold a card and swap it with the next; a second finger puts it back.
6. Reorder in the Sections sheet by touch, and add a section.
7. Change the palette.
8. Publish and see the address.
9. Undo everything back to the start.

A passing run rewrites `docs/images/editor-phone.png`.

## Not covered

Safari on macOS, real phones and tablets, Firefox and typing with an input method (IME); see `docs/superpowers/notes/carryover.md`.
