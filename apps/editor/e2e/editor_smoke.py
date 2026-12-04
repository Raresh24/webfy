"""Browser smoke test for the Webfy editor.

Serves the built editor (apps/editor/dist), mocks every API call, and drives the
real UI in headless Chromium through the main authoring flow. Exits non-zero on
the first failed check. It also writes docs/images/editor.png for the README.

Run it with `pnpm --filter editor e2e` (builds first). See e2e/README.md.
"""
import copy
import functools
import http.server
import json
import os
import re
import sys
import threading
import time
from pathlib import Path

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sys.exit("Playwright for Python is missing. See apps/editor/e2e/README.md for the two install commands.")

EDITOR_DIR = Path(__file__).resolve().parent.parent
DIST = EDITOR_DIR / "dist"
SCREENSHOT = EDITOR_DIR.parent.parent / "docs" / "images" / "editor.png"
API = "http://api.test"  # the value of VITE_API_URL the e2e script builds with
LIVE_URL = "https://corner-cafe.webfy.site"


# ---------------------------------------------------------------- the site being edited
def section(id, type, variant, props):
    return {"id": id, "type": type, "variant": variant, "props": props}


def navbar(id):
    return section(id, "navbar", "simple", {"brand": "Corner Cafe", "links": "auto", "cta": {"label": "Book a table", "href": "/about/"}})


def footer(id):
    return section(id, "footer", "simple", {"text": "© Corner Cafe, 14 Mill Lane", "links": [{"label": "Home", "href": "/"}, {"label": "About", "href": "/about/"}]})


HERO_TITLE = "Coffee and cake on the corner"
SITE = {
    "version": 1,
    "name": "Corner Cafe",
    "theme": {"palette": "neutral", "fontPair": "inter", "radius": "md", "spacing": "normal"},
    "pages": [
        {"id": "p-home", "slug": "", "title": "Home", "seo": {"description": "Corner Cafe"}, "sections": [
            navbar("s-nav"),
            section("s-hero", "hero", "split", {
                "eyebrow": "Open daily from 7am",
                "title": HERO_TITLE,
                "subtitle": "Small-batch roasts, bakes from the oven next door and a window seat with your name on it.",
                "primary": {"label": "See the menu", "href": "/about/"},
            }),
            section("s-text", "text", "single", {
                "heading": "What we do",
                "body": "We roast our own beans every Monday and bake every morning.\n\nCome by for a **flat white** and a slice of whatever just came out of the oven.",
            }),
            footer("s-foot"),
        ]},
        {"id": "p-about", "slug": "about", "title": "About", "seo": {}, "sections": [
            navbar("s-nav2"),
            section("s-about", "text", "two-column", {"heading": "About us", "body": "Our story."}),
            footer("s-foot2"),
        ]},
    ],
}


# ---------------------------------------------------------------- static server with SPA fallback
class SpaHandler(http.server.SimpleHTTPRequestHandler):
    def send_head(self):
        path = self.translate_path(self.path.split("?")[0])
        if not os.path.exists(path) or (os.path.isdir(path) and not os.path.exists(os.path.join(path, "index.html"))):
            self.path = "/index.html"
        return super().send_head()

    def log_message(self, *args):
        pass


def serve_dist():
    handler = functools.partial(SpaHandler, directory=str(DIST))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)  # port 0: any free port
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_address[1]}"


# ---------------------------------------------------------------- mocked API
class FakeApi:
    """An in-memory site. PUT replaces the document; publish records the call."""

    def __init__(self, origin):
        self.origin = origin
        self.doc = copy.deepcopy(SITE)
        self.updated_at = int(time.time() * 1000)
        self.puts = 0
        self.publishes = 0

    def install(self, page):
        page.route(API + "/**", self.handle)

    def handle(self, route):
        req = route.request
        path = req.url[len(API):].split("?")[0]
        cors = {
            "Access-Control-Allow-Origin": self.origin,
            "Access-Control-Allow-Credentials": "true",
            "Access-Control-Allow-Headers": "Content-Type",
            "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE",
        }

        def reply(status, body=None):
            route.fulfill(status=status, headers={**cors, "Content-Type": "application/json"}, body=json.dumps(body))

        if req.method == "OPTIONS":
            return route.fulfill(status=204, headers=cors)
        summary = {"id": "s1", "slug": "corner-cafe", "name": self.doc["name"], "updatedAt": self.updated_at, "url": LIVE_URL, "publishedAt": None}
        if path == "/auth/me":
            return reply(200, {"user": {"id": "u1", "email": "owner@example.com", "isDemo": False}})
        if path == "/sites/s1" and req.method == "GET":
            return reply(200, {"site": {**summary, "document": self.doc}})
        if path == "/sites/s1" and req.method == "PUT":
            self.doc = json.loads(req.post_data or "{}")["document"]
            self.updated_at += 1000
            self.puts += 1
            return reply(200, {"updatedAt": self.updated_at})
        if path == "/sites/s1/publish" and req.method == "POST":
            self.publishes += 1
            deploy = {"id": "d1", "createdAt": int(time.time() * 1000), "fileCount": 4, "bytes": 2048, "active": True}
            return reply(200, {"deploy": deploy, "url": LIVE_URL})
        return reply(404, {"error": "not_found"})

    # helpers over the saved document
    def home_ids(self):
        return [s["id"] for s in self.doc["pages"][0]["sections"]]

    def hero(self):
        return next(s for s in self.doc["pages"][0]["sections"] if s["id"] == "s-hero")


# ---------------------------------------------------------------- tiny test harness
checks = 0


def check(name, ok, detail=""):
    global checks
    checks += 1
    print(("PASS  " if ok else "FAIL  ") + name + (f"   ({detail})" if detail and not ok else ""))
    if not ok:
        raise AssertionError(f"{name}: {detail}")


def wait_until(page, predicate, timeout_ms=6000):
    """Poll a Python predicate (state changed by the mocked API) until true."""
    waited = 0
    while not predicate():
        if waited >= timeout_ms:
            return False
        page.wait_for_timeout(50)
        waited += 50
    return True


# ---------------------------------------------------------------- the flow
def run(base, fake):
    console_errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            page = browser.new_context(viewport={"width": 1440, "height": 900}).new_page()
            # Chromium logs this for every script the sandboxed preview refuses to run, which is the point of the sandbox.
            expected = "Blocked script execution in 'about:srcdoc'"
            page.on("console", lambda m: m.type == "error" and expected not in m.text and console_errors.append(m.text))
            page.on("pageerror", lambda e: console_errors.append(str(e)))
            fake.install(page)

            preview = page.locator("iframe[title='Site preview']")
            frame = page.frame_locator("iframe[title='Site preview']")
            sections_panel = page.locator(".srows > li")

            def preview_ids():
                inner = preview.element_handle().content_frame()
                return inner.evaluate("() => [...document.querySelectorAll('main [data-wf-section]')].map(e => e.dataset.wfSection)")

            def preview_follows(expected):
                return wait_until(page, lambda: preview_ids() == expected)

            # 1. open the editor
            page.goto(f"{base}/sites/s1/edit")
            preview.wait_for()
            frame.locator('[data-wf-section="s-hero"]').wait_for()
            check("1. the editor opens with the site", page.get_by_role("heading", name="Corner Cafe").is_visible())
            check("1. the preview is sandboxed without scripts", preview.get_attribute("sandbox") == "allow-same-origin")

            # 2. select the hero, edit its title inline
            hero = frame.locator('[data-wf-section="s-hero"]')
            box = hero.bounding_box()
            page.mouse.click(box["x"] + 12, box["y"] + 12)  # the padding, not a text field
            page.wait_for_function("document.querySelector('iframe[title=\"Site preview\"]').contentDocument.querySelector('[data-wf-selected]')")
            check("2. clicking the hero selects it", hero.get_attribute("data-wf-selected") is not None)
            title = frame.locator('[data-wf-section="s-hero"] [data-wf-field="title"]')
            title.click()
            page.keyboard.press("ControlOrMeta+End")
            page.keyboard.type(" now")
            page.keyboard.press("Enter")
            check("2. the inline edit is saved by a PUT", wait_until(page, lambda: fake.hero()["props"]["title"] == HERO_TITLE + " now"),
                  fake.hero()["props"]["title"])

            # 3. add a Text section (it lands after the selected hero)
            before = fake.home_ids()
            page.get_by_role("button", name="Add section").click()
            dialog = page.get_by_role("dialog", name="Add a section")
            dialog.wait_for()
            dialog.get_by_role("button", name="Text").first.click()
            check("3. the new section is saved", wait_until(page, lambda: len(fake.home_ids()) == len(before) + 1), str(fake.home_ids()))
            new_id = next(i for i in fake.home_ids() if i not in before)
            check("3. it sits right after the hero", fake.home_ids().index(new_id) == fake.home_ids().index("s-hero") + 1, str(fake.home_ids()))
            added_order = fake.home_ids()

            # 4. drag it above the hero
            row = page.locator(f'.srows > li[data-section-id="{new_id}"]')
            handle = row.get_by_role("button", name="Reorder Text")
            target = page.locator('.srows > li[data-section-id="s-hero"]').bounding_box()
            hb = handle.bounding_box()
            x, y = hb["x"] + hb["width"] / 2, hb["y"] + hb["height"] / 2
            page.mouse.move(x, y)
            page.mouse.down()
            end_y = target["y"] + 4
            for k in range(1, 13):
                page.mouse.move(x, y + (end_y - y) * k / 12)
                page.wait_for_timeout(16)
            page.mouse.up()
            above_hero = lambda ids: ids.index(new_id) < ids.index("s-hero")
            check("4. the drag moves the section above the hero", wait_until(page, lambda: above_hero(fake.home_ids())), str(fake.home_ids()))
            dragged_order = fake.home_ids()
            check("4. the preview follows the new order", preview_follows(dragged_order), str(preview_ids()))

            # 5. undo, then redo
            page.get_by_role("button", name="Undo").click()
            check("5. undo puts the section back after the hero", wait_until(page, lambda: fake.home_ids() == added_order), str(fake.home_ids()))
            check("5. the preview follows the undo", preview_follows(added_order), str(preview_ids()))
            page.get_by_role("button", name="Redo").click()
            check("5. redo moves it above the hero again", wait_until(page, lambda: fake.home_ids() == dragged_order), str(fake.home_ids()))

            # 6. add the page "Contact"; it shows in the preview's navbar
            page.get_by_role("button", name="Add page").click()
            page.get_by_role("textbox", name="Page title").fill("Contact")
            page.keyboard.press("Enter")
            contact = page.get_by_role("button", name="Contact /contact")
            contact.wait_for()
            check("6. the Contact page is open", contact.get_attribute("aria-current") == "page")
            frame.locator("main [data-wf-section]").first.wait_for()
            links = frame.locator(".wf-navbar__links").first
            check("6. Contact is in the preview's navbar", "Contact" in (links.text_content() or ""), links.text_content())
            check("6. the page is saved", wait_until(page, lambda: [pg["title"] for pg in fake.doc["pages"]] == ["Home", "About", "Contact"]))

            # 7. switch the palette to midnight
            inspector = page.locator("aside[aria-label='Inspector']")
            inspector.get_by_role("tab", name="Theme").click()
            inspector.get_by_role("button", name="Midnight").click()
            check("7. the palette is saved", wait_until(page, lambda: fake.doc["theme"]["palette"] == "midnight"), str(fake.doc["theme"]))
            body_bg = preview.element_handle().content_frame().evaluate("getComputedStyle(document.body).backgroundColor")
            check("7. the preview turns dark", body_bg == "rgb(15, 21, 39)", body_bg)

            # 8. switch to phone
            page.get_by_role("button", name="Phone").click()
            page.wait_for_function("document.querySelector('iframe[title=\"Site preview\"]').contentWindow.innerWidth === 375")
            check("8. the phone preview is 375px wide", page.get_by_role("button", name="Phone").get_attribute("aria-pressed") == "true")

            # 9. publish
            page.get_by_role("button", name="Publish", exact=True).click()
            page.get_by_text("Your site is live").wait_for()
            link = page.get_by_role("link", name=re.compile(r"corner-cafe\.webfy\.site"))
            check("9. the live URL is shown", link.get_attribute("href") == LIVE_URL and link.get_attribute("target") == "_blank")
            check("9. publishing happened once", fake.publishes == 1, str(fake.publishes))
            check("9. everything was saved before publishing", fake.doc["theme"]["palette"] == "midnight" and len(fake.doc["pages"]) == 3)

            # The README screenshot: desktop, home page, hero selected.
            page.keyboard.press("Escape")
            page.get_by_role("button", name=re.compile(r"^Home\b")).click()
            page.get_by_role("button", name="Desktop").click()
            frame.locator('[data-wf-section="s-hero"]').wait_for()
            hero = frame.locator('[data-wf-section="s-hero"]')
            box = hero.bounding_box()
            page.mouse.click(box["x"] + 12, box["y"] + 12)
            page.wait_for_function("document.querySelector('iframe[title=\"Site preview\"]').contentDocument.querySelector('[data-wf-selected]')")
            # Tidy the demo edits so the image shows a finished-looking site.
            page.locator(f'.srows > li[data-section-id="{new_id}"] .srow__main').focus()
            page.keyboard.press("Delete")
            wait_until(page, lambda: new_id not in fake.home_ids())
            page.get_by_role("button", name=re.compile(r"^Hero\b")).click()
            inspector.get_by_role("textbox", name="Title", exact=True).fill(HERO_TITLE)
            wait_until(page, lambda: fake.hero()["props"]["title"] == HERO_TITLE)
            page.mouse.move(720, 4)
            page.wait_for_timeout(300)
            image = page.screenshot()

            check("no console errors", not console_errors, "; ".join(console_errors))
            # Only a fully passing run may replace the committed image.
            SCREENSHOT.parent.mkdir(parents=True, exist_ok=True)
            SCREENSHOT.write_bytes(image)
        finally:
            browser.close()


def main():
    if not (DIST / "index.html").exists():
        sys.exit(f"{DIST} is missing. Build first: pnpm --filter editor e2e")
    server, base = serve_dist()
    fake = FakeApi(base)
    try:
        run(base, fake)
    except AssertionError as err:
        print(f"\nSmoke test FAILED: {err}")
        sys.exit(1)
    finally:
        server.shutdown()
    print(f"\nSmoke test passed ({checks} checks). Screenshot: {SCREENSHOT}")


if __name__ == "__main__":
    main()
