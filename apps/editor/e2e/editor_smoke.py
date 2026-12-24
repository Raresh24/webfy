"""Browser smoke test for the Webfy editor.

Serves the built editor (apps/editor/dist), mocks every API call, and drives the
real UI in headless Chromium through the main authoring flow. Exits non-zero on
the first failed check. It also writes docs/images/editor.png, templates.png and messages.png for the README.

Run it with `pnpm --filter editor e2e` (builds first). See e2e/README.md.
"""
import base64
import copy
import email.parser
import email.policy
import functools
import hashlib
import http.server
import json
import os
import re
import sys
import threading
import tempfile
import time
import urllib.parse
import zipfile
from pathlib import Path

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sys.exit("Playwright for Python is missing. See apps/editor/e2e/README.md for the two install commands.")

sys.path.insert(0, str(Path(__file__).resolve().parent))  # python3 -I leaves the script's own folder out
from mock_server import HERO_TITLE, SITE, section  # noqa: E402

EDITOR_DIR = Path(__file__).resolve().parent.parent
DIST = EDITOR_DIR / "dist"
IMAGES = EDITOR_DIR.parent.parent / "docs" / "images"
SCREENSHOT = IMAGES / "editor.png"
# The document the real API stores for template "portfolio" (createSiteFromTemplate), generated once.
PORTFOLIO_DOC = json.loads((Path(__file__).resolve().parent / "portfolio_site.json").read_text())
# Two messages the Contact form on the site received.
SUBMISSIONS = [
    {"id": "m2", "page": "/", "name": "Mira Okafor", "email": "mira@example.com",
     "message": "Hi! We are opening a bakery in March and need a logo and a small website. Are you taking on new projects this spring?",
     "createdAt": int(time.time() * 1000) - 2 * 3600 * 1000},
    {"id": "m1", "page": "/contact/", "name": "Tomas Brandt", "email": "tomas@example.com",
     "message": "Loved the harbour series. Do you sell prints, and do you ship to Germany?",
     "createdAt": int(time.time() * 1000) - 26 * 3600 * 1000},
]
API = "http://api.test"  # the value of VITE_API_URL the e2e script builds with
LIVE_URL = "https://corner-cafe.webfy.site"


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
        self.media = []  # library items, newest first
        self.files = {}  # file name -> bytes, as the media host serves them
        self.created = []  # bodies of POST /sites
        self.new_doc = None  # the document of the site created from a template
        self.upload_site = None  # the upload site created from the dashboard (summary), until deleted
        self.upload_started = 0
        self.upload_files = {}  # path -> bytes PUT to the pending upload
        self.upload_finished = []  # bodies of POST .../finish
        self.deleted = []  # ids of sites DELETEd

    def install(self, page):
        page.route(API + "/**", self.handle)

    def handle(self, route):
        req = route.request
        path = req.url[len(API):].split("?")[0]
        cors = {
            "Access-Control-Allow-Origin": self.origin,
            "Access-Control-Allow-Credentials": "true",
            "Access-Control-Allow-Headers": "Content-Type",
            "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE",
        }

        def reply(status, body=None):
            route.fulfill(status=status, headers={**cors, "Content-Type": "application/json"}, body=json.dumps(body))

        if req.method == "OPTIONS":
            return route.fulfill(status=204, headers=cors)
        summary = {"id": "s1", "slug": "corner-cafe", "name": self.doc["name"], "updatedAt": self.updated_at, "url": LIVE_URL,
                   "publishedAt": int(time.time() * 1000) - 3 * 3600 * 1000, "messageCount": len(SUBMISSIONS), "kind": "builder"}
        new_summary = {"id": "s2", "slug": "studio-nine", "name": "Studio Nine", "updatedAt": self.updated_at, "url": "https://studio-nine.webfy.site",
                       "publishedAt": None, "messageCount": 0, "kind": "builder"}
        if path == "/auth/me":
            return reply(200, {"user": {"id": "u1", "email": "owner@example.com", "isDemo": False}})
        if path == "/sites" and req.method == "GET":
            return reply(200, {"sites": [summary] + ([self.upload_site] if self.upload_site else [])})
        if path == "/sites" and req.method == "POST":
            body = json.loads(req.post_data or "{}")
            self.created.append(body)
            if body.get("kind") == "upload":
                self.upload_site = {"id": "s3", "slug": body["slug"], "name": body["name"], "updatedAt": self.updated_at,
                                    "url": f"https://{body['slug']}.webfy.site", "publishedAt": None, "messageCount": 0, "kind": "upload"}
                return reply(201, {"site": self.upload_site})
            self.new_doc = {**copy.deepcopy(PORTFOLIO_DOC), "name": body["name"]}
            return reply(201, {"site": new_summary})
        if path == "/sites/s3" and req.method == "GET" and self.upload_site:
            return reply(200, {"site": {**self.upload_site, "document": None}})
        if path == "/sites/s3" and req.method == "DELETE" and self.upload_site:
            self.deleted.append("s3")
            self.upload_site = None
            return route.fulfill(status=204, headers=cors)
        if path == "/sites/s3/uploads" and req.method == "POST":
            self.upload_started += 1
            self.upload_files = {}
            return reply(201, {"upload": {"id": "u1"}})
        if path == "/sites/s3/uploads/u1/file" and req.method == "PUT":
            self.upload_files[urllib.parse.parse_qs(urllib.parse.urlparse(req.url).query)["path"][0]] = req.post_data_buffer
            return reply(200, {})
        if path == "/sites/s3/uploads/u1/finish" and req.method == "POST":
            self.upload_finished.append(json.loads(req.post_data or "{}"))
            self.upload_site = {**self.upload_site, "publishedAt": int(time.time() * 1000)}
            deploy = {"id": "d2", "createdAt": int(time.time() * 1000), "fileCount": len(self.upload_files),
                      "bytes": sum(len(b) for b in self.upload_files.values()), "active": True}
            return reply(200, {"deploy": deploy, "url": self.upload_site["url"]})
        if path == "/sites/s2" and req.method == "GET":
            return reply(200, {"site": {**new_summary, "document": self.new_doc}})
        if path == "/sites/s1/submissions" and req.method == "GET":
            return reply(200, {"submissions": SUBMISSIONS, "nextBefore": None})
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
        if path == "/sites/s1/media" and req.method == "GET":
            return reply(200, {"media": self.media})
        if path == "/sites/s1/media" and req.method == "POST":
            return reply(201, {"media": self.store_upload(req.headers["content-type"], req.post_data_buffer)})
        if path.startswith("/media/s1/") and req.method == "GET":
            name = path[len("/media/s1/"):]
            if name in self.files:
                ext = name.rsplit(".", 1)[1]
                ctype = {"webp": "image/webp", "jpg": "image/jpeg", "gif": "image/gif"}[ext]
                return route.fulfill(status=200, headers={"Content-Type": ctype, "Access-Control-Allow-Origin": "*"}, body=self.files[name])
        return reply(404, {"error": "not_found"})

    def store_upload(self, content_type, body):
        """Parses the multipart upload like the real API: fields width, height and files w{width}."""
        msg = email.parser.BytesParser(policy=email.policy.HTTP).parsebytes(
            b"Content-Type: " + content_type.encode() + b"\r\n\r\n" + body)
        fields, variants = {}, {}
        for part in msg.iter_parts():
            name = part.get_param("name", header="content-disposition")
            data = part.get_payload(decode=True)
            if re.fullmatch(r"w[0-9]+", name):
                variants[int(name[1:])] = (data, part.get_filename().rsplit(".", 1)[1])
            else:
                fields[name] = data.decode()
        widths = sorted(variants)
        largest, ext = variants[widths[-1]]
        media_id = hashlib.sha256(largest).hexdigest()[:24]
        for w in widths:
            self.files[f"{media_id}-{w}.{ext}"] = variants[w][0]
        item = {
            "id": media_id, "ext": ext, "width": int(fields["width"]), "height": int(fields["height"]), "widths": widths,
            "bytes": sum(len(d) for d, _ in variants.values()), "createdAt": int(time.time() * 1000),
            "src": f"/media/{media_id}-{widths[-1]}.{ext}",
        }
        self.media.insert(0, item)
        return item

    # helpers over the saved document
    def home_ids(self):
        return [s["id"] for s in self.doc["pages"][0]["sections"]]

    def hero(self):
        return next(s for s in self.doc["pages"][0]["sections"] if s["id"] == "s-hero")

    def section_of_type(self, type):
        return next((s for s in self.doc["pages"][0]["sections"] if s["type"] == type), None)


# ---------------------------------------------------------------- generated test images
# Painted in the browser's canvas (no image files in the repo): soft landscapes, so the README
# screenshot reads like a real gallery. Returns a PNG data URL.
PAINT_JS = """([w, h, sky, sun, hills]) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, h);
  sky.forEach((col, i) => grad.addColorStop(i / (sky.length - 1), col));
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  g.fillStyle = sun; g.beginPath(); g.arc(w * 0.68, h * 0.42, h * 0.13, 0, Math.PI * 2); g.fill();
  hills.forEach((col, i) => {
    const base = h * (0.55 + i * 0.13), amp = h * (0.06 - i * 0.012), f = 1.6 + i * 0.9, ph = i * 1.7;
    g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) g.lineTo(x, base - amp * Math.sin((x / w) * Math.PI * f + ph) - amp * 0.4 * Math.sin((x / w) * Math.PI * f * 3.1));
    g.lineTo(w, h); g.closePath(); g.fill();
  });
  return c.toDataURL("image/png");
}"""
PICTURES = [
    ("morning-light.png", ["#f9d7b5", "#f4a98a", "#e07a6b"], "#fff3d6", ["#b65a5f", "#7d3f55", "#40253f"]),
    ("harbour-dusk.png", ["#2b3a67", "#6b5b95", "#f2a07b"], "#ffd29d", ["#3e4a7a", "#28305a", "#151a36"]),
    ("orchard-noon.png", ["#bfe3f2", "#e3f1e6", "#f6efd9"], "#fffaf0", ["#9cc49a", "#5f9466", "#2f5d45"]),
]


def paint_pngs(page):
    """Three generated 1200 x 800 PNGs as Playwright file payloads."""
    files = []
    for name, sky, sun, hills in PICTURES:
        data_url = page.evaluate(PAINT_JS, [1200, 800, sky, sun, hills])
        files.append({"name": name, "mimeType": "image/png", "buffer": base64.b64decode(data_url.split(",", 1)[1])})
    return files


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
            # Chromium logs this for every script the preview's CSP refuses to run. Only check 1 may provoke it.
            refused = "violates the following Content Security Policy directive 'script-src 'none''"
            refused_scripts, probing = [], [False]

            def on_console(m):
                if m.type == "error":
                    (refused_scripts if probing[0] and refused in m.text else console_errors).append(m.text)

            page.on("console", on_console)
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

            # 0. the dashboard: choose the Portfolio template for a new site
            page.goto(f"{base}/")
            aside = page.locator("aside.new-site")
            aside.wait_for()
            page.get_by_role("heading", name="Corner Cafe").wait_for()
            check("0. the dashboard lists the site with its message count", page.get_by_role("link", name="Messages, 2").is_visible())
            row_clipped = page.evaluate("""() => [...document.querySelectorAll('.site__name-text, .site__url, .site__address')]
                .filter(e => e.scrollWidth > e.clientWidth).map(e => e.className)""")
            check("0. the site row's name and address are not cut off at 1440 px", row_clipped == [], str(row_clipped))
            aside.get_by_label("Name", exact=True).fill("Studio Nine")
            aside.get_by_label("Address", exact=True).fill("studio-nine")
            check("0. the picker offers five templates", aside.locator(".template-card").count() == 5, str(aside.locator(".template-card").count()))
            aside.locator(".template-card", has_text="Portfolio").click()
            check("0. Portfolio is selected", aside.get_by_role("radio", name=re.compile(r"^Portfolio")).is_checked())
            fits = aside.evaluate("el => el.scrollWidth <= el.clientWidth && document.documentElement.scrollWidth <= document.documentElement.clientWidth")
            check("0. the picker fits the New site panel without horizontal scroll", fits)
            create_btn = aside.get_by_role("button", name="Create site")
            create_btn.scroll_into_view_if_needed()
            page.wait_for_timeout(300)
            create_box = create_btn.bounding_box()
            check("0. the Create button is reachable in the viewport", create_box is not None and create_box["y"] + create_box["height"] <= 900, str(create_box))
            page.mouse.move(720, 4)
            page.screenshot(path=str(IMAGES / "templates.tmp.png"))
            create_btn.click()
            page.wait_for_url(re.compile(r"/sites/s2/edit$"))
            check("0. the site is created from the template", fake.created == [{"name": "Studio Nine", "slug": "studio-nine", "template": "portfolio"}], str(fake.created))
            preview.wait_for()
            frame.locator('[data-wf-section] .wf-hero__title').first.wait_for()
            check("0. creating opens the editor on the Portfolio document", page.get_by_role("heading", name="Studio Nine").is_visible())
            page.get_by_role("button", name="Contact /contact").click()
            frame.locator("form[data-wf-form]").first.wait_for()
            check("0. the template's contact page shows its form in the preview", frame.locator("form[data-wf-form]").count() == 1)

            # 1. open the editor
            page.goto(f"{base}/sites/s1/edit")
            preview.wait_for()
            frame.locator('[data-wf-section="s-hero"]').wait_for()
            check("1. the editor opens with the site", page.get_by_role("heading", name="Corner Cafe").is_visible())
            check("1. the preview's sandbox", preview.get_attribute("sandbox") == "allow-same-origin allow-scripts")
            probing[0] = True
            ran = preview.element_handle().content_frame().evaluate("""() => new Promise(done => {
                const script = document.createElement('script');
                script.textContent = 'window.wfRan = "script"';
                const img = document.createElement('img');
                img.setAttribute('onerror', 'window.wfRan = "onerror"');
                img.addEventListener('error', () => setTimeout(() => {
                    script.remove(); img.remove(); done(window.wfRan || null);
                }, 50));
                img.src = 'data:image/png;base64,AAAA';
                document.body.append(script, img);
            })""")
            check("1. no script or onerror runs in the preview", ran is None, str(ran))
            check("1. the browser says that it refused both", wait_until(page, lambda: len(refused_scripts) == 2), str(refused_scripts))
            probing[0] = False
            hint = page.get_by_role("note", name="How the page works")
            check("1. a first visit gets the hint", hint.is_visible())

            # 2. select the hero, edit its title inline
            hero = frame.locator('[data-wf-section="s-hero"]')
            box = hero.bounding_box()
            page.mouse.click(box["x"] + 12, box["y"] + 12)  # the padding, not a text field
            page.wait_for_function("document.querySelector('iframe[title=\"Site preview\"]').contentDocument.querySelector('[data-wf-selected]')")
            check("2. clicking the hero selects it", hero.get_attribute("data-wf-selected") is not None)
            title = frame.locator('[data-wf-section="s-hero"] [data-wf-field="title"]')
            title.click()
            check("2. one click on the title selects it", page.get_by_role("heading", name="Title", exact=True).is_visible() and frame.locator("[contenteditable]").count() == 0)
            title.dblclick()
            check("2. a double click writes", title.get_attribute("contenteditable") is not None)
            check("2. the hint is gone once someone writes", hint.count() == 0)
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

            # 7b. style packs: pick one, check its fonts and shadow in the preview, go back to classic
            inner = lambda: preview.element_handle().content_frame()
            page.get_by_role("button", name=re.compile(r"^Home\b")).click()  # the Contact page has no hero
            frame.locator('[data-wf-section="s-hero"]').wait_for()
            inspector.get_by_role("tab", name="Theme").click()
            inspector.get_by_role("group", name="Style").wait_for()
            title_style = "() => { const t = document.querySelector('.wf-hero__title'); const s = getComputedStyle(t); return [s.fontFamily, s.boxShadow]; }"
            classic_font = inner().evaluate(title_style)[0]
            styles = inspector.get_by_role("group", name="Style")
            check("7b. the Style picker starts on Webfy classic", styles.get_by_role("button", name="Webfy classic").get_attribute("aria-pressed") == "true")
            styles.get_by_role("button", name="Neo-Brutalism").click()
            check("7b. the pack is saved", wait_until(page, lambda: fake.doc["theme"].get("pack") == "neo-brutalism"), str(fake.doc["theme"]))
            check("7b. Neo-Brutalism sets the hero title font", wait_until(page, lambda: inner().evaluate(title_style)[0].startswith('"Space Grotesk Variable"')),
                  inner().evaluate(title_style)[0])
            # The title itself has no shadow in this pack; its offset shadow is on the hero's buttons.
            btn_shadow = "() => getComputedStyle(document.querySelector('.wf-hero .wf-btn')).boxShadow"
            check("7b. Neo-Brutalism gives the hero button a hard shadow", inner().evaluate(btn_shadow) != "none", inner().evaluate(btn_shadow))
            styles.get_by_role("button", name="Webfy classic").click()
            check("7b. Webfy classic brings the earlier font back", wait_until(page, lambda: inner().evaluate(title_style)[0] == classic_font),
                  f"{inner().evaluate(title_style)[0]} vs {classic_font}")
            check("7b. the earlier palette is kept", wait_until(page, lambda: fake.doc["theme"]["palette"] == "midnight" and not fake.doc["theme"].get("pack")), str(fake.doc["theme"]))
            styles.get_by_role("button", name="Editorial Magazine").click()
            check("7b. Editorial Magazine gives the hero its editorial class",
                  wait_until(page, lambda: inner().evaluate("() => document.querySelector('.wf-hero--editorial') !== null")))
            styles.get_by_role("button", name="Webfy classic").click()
            check("7b. back on classic, the hero keeps the editorial variant", wait_until(page, lambda: not fake.doc["theme"].get("pack") and fake.hero()["variant"] == "editorial"),
                  str(fake.hero()["variant"]))
            # Two undos return to classic with the original hero, so the rest of the flow (and the README screenshot) is unchanged.
            page.get_by_role("button", name="Undo").click()
            page.get_by_role("button", name="Undo").click()
            check("7b. undo restores the classic hero", wait_until(page, lambda: not fake.doc["theme"].get("pack") and fake.hero()["variant"] == "split"),
                  f'{fake.doc["theme"]} {fake.hero()["variant"]}')
            check("7b. the editorial class is gone", wait_until(page, lambda: inner().evaluate("() => document.querySelector('.wf-hero--editorial') === null")))

            # 8. switch to phone
            page.get_by_role("button", name="Phone", exact=True).click()
            page.wait_for_function("document.querySelector('iframe[title=\"Site preview\"]').contentWindow.innerWidth === 375")
            check("8. the phone preview is 375px wide", page.get_by_role("button", name="Phone", exact=True).get_attribute("aria-pressed") == "true")

            # 9. publish
            page.get_by_role("button", name="Publish", exact=True).click()
            page.get_by_text("Your site is live").wait_for()
            link = page.get_by_role("link", name=re.compile(r"corner-cafe\.webfy\.site"))
            check("9. the live URL is shown", link.get_attribute("href") == LIVE_URL and link.get_attribute("target") == "_blank")
            check("9. publishing happened once", fake.publishes == 1, str(fake.publishes))
            check("9. everything was saved before publishing", fake.doc["theme"]["palette"] == "midnight" and len(fake.doc["pages"]) == 3)

            # Back to the home page on desktop; tidy the demo edits so the screenshot shows a finished-looking site.
            page.keyboard.press("Escape")
            page.get_by_role("button", name=re.compile(r"^Home\b")).click()
            page.get_by_role("button", name="Desktop", exact=True).click()
            frame.locator('[data-wf-section="s-hero"]').wait_for()
            page.locator(f'.srows > li[data-section-id="{new_id}"] .srow__main').focus()
            page.keyboard.press("Delete")
            wait_until(page, lambda: new_id not in fake.home_ids())
            page.get_by_role("button", name=re.compile(r"^Hero\b")).click()
            inspector.get_by_role("textbox", name="Title", exact=True).fill(HERO_TITLE)
            wait_until(page, lambda: fake.hero()["props"]["title"] == HERO_TITLE)

            # 10. add a Gallery after the hero and fill it with uploaded images
            page.get_by_role("button", name="Add section").click()
            page.get_by_role("dialog", name="Add a section").get_by_role("button", name="Gallery").first.click()
            check("10. the gallery is saved", wait_until(page, lambda: fake.section_of_type("gallery") is not None))
            gallery_id = fake.section_of_type("gallery")["id"]
            check("10. it sits right after the hero", fake.home_ids().index(gallery_id) == fake.home_ids().index("s-hero") + 1, str(fake.home_ids()))
            inspector.get_by_role("textbox", name="Heading", exact=True).fill("Fresh from the oven")
            inspector.get_by_role("textbox", name="Intro", exact=True).fill("Mornings, evenings and the orchard down the lane.")
            inspector.get_by_role("button", name=re.compile(r"^Add images")).click()
            library = page.get_by_role("dialog", name="Media library")
            library.wait_for()
            library.get_by_label("Upload images").set_input_files(paint_pngs(page))
            add = library.get_by_role("button", name="Add 3 images")
            add.wait_for(timeout=15000)
            check("10. three images are uploaded", len(fake.media) == 3, str(len(fake.media)))
            check("10. each upload is a set of resized variants", all(m["width"] == 1200 and m["widths"][-1] == 1200 and len(m["widths"]) > 1 for m in fake.media),
                  json.dumps(fake.media))
            add.click()
            images = lambda: (fake.section_of_type("gallery") or {}).get("props", {}).get("images", [])
            check("10. the gallery's images are saved", wait_until(page, lambda: len(images()) == 3), str(images()))
            check("10. they point at /media/ files", all(re.fullmatch(r"/media/[a-f0-9]{24}-1200\.(webp|jpg)", i["src"]) for i in images()), str(images()))
            preview_img = frame.locator(f'[data-wf-section="{gallery_id}"] img').first
            preview_img.wait_for()
            src = preview_img.get_attribute("src") or ""
            check("10. the preview shows the uploaded image", "/media/" in src, src)
            page.wait_for_function(
                f"""[...document.querySelector('iframe[title="Site preview"]').contentDocument
                    .querySelectorAll('[data-wf-section="{gallery_id}"] img')].every(i => i.complete && i.naturalWidth > 0)""")
            thumbs = inspector.locator(".img-row__thumb img")
            check("10. the inspector shows a thumbnail per image", thumbs.count() == 3, str(thumbs.count()))
            page.wait_for_function("[...document.querySelectorAll('.img-row__thumb img')].every(i => i.complete && i.naturalWidth > 0)")
            check("10. the thumbnail loads from the media host", "/media/s1/" in (thumbs.first.get_attribute("src") or ""))

            # Alt text and captions, then the same library from the hero's single-image field.
            words = [("Green hills under a pale noon sun", "The orchard at noon"),
                     ("Violet hills at dusk below a low sun", "Harbour at dusk"),
                     ("Rose-coloured hills in the morning light", "Morning light")]
            for i, (alt, caption) in enumerate(words):
                row = inspector.locator(".img-row").nth(i)
                row.get_by_label("Alt text").fill(alt)
                row.get_by_label("Caption").fill(caption)
            check("10. alt text and captions are saved", wait_until(page, lambda: [i.get("caption") for i in images()] == [c for _, c in words]),
                  str(images()))
            page.get_by_role("button", name=re.compile(r"^Hero\b")).click()
            inspector.get_by_role("button", name="Choose image").click()
            library.wait_for()
            library.get_by_role("button", name=re.compile(r"^Image 2,")).click()
            library.get_by_role("button", name="Use image").click()
            hero_image = lambda: fake.hero()["props"].get("image") or {}
            check("10. the hero image is picked from the library", wait_until(page, lambda: hero_image().get("src", "").startswith("/media/")),
                  str(hero_image()))
            inspector.get_by_label("Alt text").fill("Violet hills at dusk below a low sun")
            frame.locator('[data-wf-section="s-hero"] img').wait_for()
            page.get_by_role("button", name=re.compile(r"^Gallery\b")).click()
            frame.locator(f'[data-wf-section="{gallery_id}"][data-wf-selected]').wait_for()
            page.wait_for_function(
                """[...document.querySelector('iframe[title="Site preview"]').contentDocument.images].every(i => i.complete && i.naturalWidth > 0)""")

            check("10. everything is saved", wait_until(page, lambda: hero_image().get("alt", "").startswith("Violet")), str(hero_image()))
            page.get_by_text("Saved", exact=True).wait_for()

            # 11. add a Contact form after the gallery; the preview shows it
            page.get_by_role("button", name=re.compile(r"^Gallery\b")).click()
            frame.locator(f'[data-wf-section="{gallery_id}"][data-wf-selected]').wait_for()
            page.get_by_role("button", name="Add section").click()
            page.get_by_role("dialog", name="Add a section").get_by_role("button", name="Contact form").first.click()
            check("11. the contact form is saved", wait_until(page, lambda: fake.section_of_type("form") is not None))
            form_id = fake.section_of_type("form")["id"]
            check("11. it sits right after the gallery", fake.home_ids().index(form_id) == fake.home_ids().index(gallery_id) + 1, str(fake.home_ids()))
            form_in_preview = frame.locator(f'[data-wf-section="{form_id}"] form[data-wf-form]')
            form_in_preview.wait_for()
            check("11. the preview shows the form with name, email and message fields",
                  all(form_in_preview.locator(f'[name="{n}"]').count() == 1 for n in ("name", "email", "message")))
            page.get_by_role("button", name=re.compile(r"^Gallery\b")).click()
            frame.locator(f'[data-wf-section="{gallery_id}"][data-wf-selected]').wait_for()
            page.get_by_text("Saved", exact=True).wait_for()

            # The README screenshot: desktop, gallery selected, scrolled to show the hero's headline above it.
            preview.element_handle().content_frame().evaluate(
                "() => scrollTo(0, document.querySelector('[data-wf-section=\"s-hero\"] .wf-hero__eyebrow').getBoundingClientRect().top + scrollY - 16)")
            page.mouse.move(720, 4)
            page.wait_for_timeout(400)
            image = page.screenshot()

            # 12. the Messages page: open it from the dashboard
            page.goto(f"{base}/")
            page.get_by_role("link", name="Messages, 2").click()
            page.wait_for_url(re.compile(r"/sites/s1/messages$"))
            page.get_by_role("heading", name="Messages").wait_for()
            page.get_by_text("Mira Okafor").wait_for()
            check("12. both messages are listed", page.locator("li.message").count() == 2, str(page.locator("li.message").count()))
            check("12. each message says where it was sent from",
                  page.get_by_text("From home page").count() == 1 and page.get_by_text("From /contact/").count() == 1)
            check("12. the sender's email is a mailto link",
                  page.get_by_role("link", name="mira@example.com").get_attribute("href") == "mailto:mira%40example.com")
            page.mouse.move(720, 4)
            page.wait_for_timeout(300)
            messages_image = page.screenshot()

            # 13. an uploaded site: create it from the dashboard, upload a .zip, then delete it from Settings
            page.goto(f"{base}/")
            aside.wait_for()
            page.get_by_role("heading", name="Corner Cafe").wait_for()
            aside.get_by_label("Name", exact=True).fill("Atlas")
            aside.get_by_label("Address", exact=True).fill("atlas")
            aside.get_by_role("radio", name="Upload a site").check()
            check("13. the upload choice hides the template picker", aside.get_by_role("radio", name=re.compile(r"^Portfolio")).count() == 0)
            aside.get_by_role("button", name="Create and upload").click()
            page.wait_for_url(re.compile(r"/sites/s3/upload$"))
            check("13. creating an upload site sends kind upload", fake.created[-1] == {"name": "Atlas", "slug": "atlas", "kind": "upload"}, str(fake.created[-1]))
            page.get_by_role("heading", name="Upload a version").wait_for()
            with tempfile.TemporaryDirectory() as tmp:
                zip_path = Path(tmp) / "atlas.zip"
                with zipfile.ZipFile(zip_path, "w") as z:
                    z.writestr("index.html", '<!doctype html><title>Atlas</title><link rel="stylesheet" href="style.css"><h1>Atlas</h1>')
                    z.writestr("style.css", "h1 { color: #123; }")
                page.get_by_label("Choose .zip").set_input_files(str(zip_path))
                page.get_by_text("2 files").wait_for()
                check("13. the summary counts the zip's files", page.get_by_label("Upload summary").is_visible())
                page.get_by_role("button", name="Upload and publish").click()
                live = page.get_by_role("link", name="https://atlas.webfy.site")
                live.wait_for()
            check("13. Live at the site's address", live.get_attribute("href") == "https://atlas.webfy.site" and page.get_by_text("Live at").is_visible())
            check("13. both files reached the API", sorted(fake.upload_files) == ["index.html", "style.css"], str(sorted(fake.upload_files)))
            check("13. the upload was finished once (a lone root index.html preselects single-page app)", fake.upload_finished == [{"spa": True}], str(fake.upload_finished))
            page.get_by_role("link", name="Back to sites").click()
            atlas = page.locator("ul.sites > li", has_text="Atlas")
            atlas.wait_for()
            check("13. the dashboard lists the upload site as Live", atlas.get_by_text("Live", exact=True).is_visible())
            check("13. an upload site offers Upload new version, not Edit",
                  atlas.get_by_role("link", name="Upload new version").is_visible() and atlas.get_by_role("link", name="Edit", exact=True).count() == 0)
            atlas.get_by_role("button", name="Settings").click()
            atlas.get_by_role("button", name="Delete site").click()
            delete_dialog = page.get_by_role("dialog")
            delete_dialog.wait_for()
            confirm_btn = delete_dialog.get_by_role("button", name="Delete site")
            check("13. Delete site stays disabled until the slug is typed", confirm_btn.is_disabled())
            delete_dialog.get_by_label("Type atlas to confirm").fill("atlas")
            check("13. typing the slug enables Delete site", confirm_btn.is_enabled())
            confirm_btn.click()
            check("13. the API got the DELETE", wait_until(page, lambda: fake.deleted == ["s3"]), str(fake.deleted))
            check("13. the row is gone", wait_until(page, lambda: page.locator("ul.sites > li", has_text="Atlas").count() == 0))
            check("13. the other site is still listed", page.locator("ul.sites > li", has_text="Corner Cafe").count() == 1)

            arrange_by_hand(page, base, fake, preview, frame, inspector)
            click_everything(page, base, fake, preview, frame)

            check("no console errors", not console_errors, "; ".join(console_errors))
            # Only a fully passing run may replace the committed image.
            IMAGES.mkdir(parents=True, exist_ok=True)
            SCREENSHOT.write_bytes(image)
            (IMAGES / "messages.png").write_bytes(messages_image)
            (IMAGES / "templates.tmp.png").replace(IMAGES / "templates.png")
        finally:
            browser.close()


CARDS = section("s-cards", "cards", "grid", {
    "heading": "What we serve",
    "items": [{"title": t, "text": "Fresh every day, until it is gone."} for t in ("Coffee", "Cake", "Bread")],
})


def show(frame, section_id, below_top=60):
    """Scroll a section into view, at once (the page itself may scroll smoothly)."""
    frame.locator(f'main [data-wf-section="{section_id}"]').evaluate(
        "(el, gap) => el.ownerDocument.defaultView.scrollBy({ top: el.getBoundingClientRect().top - gap, behavior: 'instant' })", below_top)


def drag(page, x, y, dx, dy):
    page.mouse.move(x, y)
    page.mouse.down()
    for k in range(1, 11):
        page.mouse.move(x + dx * k / 10, y + dy * k / 10)
        page.wait_for_timeout(16)
    page.mouse.up()


def middle(locator):
    box = locator.bounding_box()
    return box["x"] + box["width"] / 2, box["y"] + box["height"] / 2


def undo_everything(page):
    undo = page.get_by_role("button", name="Undo", exact=True)
    steps = 0
    while undo.is_enabled():
        undo.click()
        steps += 1
    return steps


def arrange_by_hand(page, base, fake, preview, frame, inspector):
    """14. Move things with the mouse, give them their own styles, and undo it all."""
    doc = copy.deepcopy(SITE)
    doc["pages"][0]["sections"].insert(3, copy.deepcopy(CARDS))  # after the text
    fake.doc = doc
    saved = lambda id: next(s for s in fake.doc["pages"][0]["sections"] if s["id"] == id)
    title = frame.locator('[data-wf-section="s-hero"] [data-wf-field="title"]')

    def open_editor():
        page.goto(f"{base}/sites/s1/edit")
        title.wait_for()
        page.wait_for_timeout(300)  # fonts

    open_editor()
    box = title.bounding_box()
    scale = preview.bounding_box()["width"] / 1280
    drag(page, box["x"] + 60, box["y"] + 20, 70, 37)
    offset = lambda: (saved("s-hero").get("style") or {}).get("elements", {}).get("title", {})
    check("14. dragging the title saves how far it moved",
          wait_until(page, lambda: abs(offset().get("x", 0) * scale - 70) < 8 and abs(offset().get("y", 0) * scale - 37) < 8), str(offset()))
    open_editor()
    moved = title.bounding_box()
    check("14. after a reload the title is where it was dropped",
          abs(moved["x"] - box["x"] - offset()["x"] * scale) < 2 and abs(moved["y"] - box["y"] - offset()["y"] * scale) < 2, f"{box} {moved} {offset()}")
    start = copy.deepcopy(fake.doc)

    show(frame, "s-cards")
    item = lambda path: frame.locator(f'[data-wf-section="s-cards"] [data-wf-item="{path}"]')
    x, y = middle(item("items.0"))
    drag(page, x, y, middle(item("items.1"))[0] - x, 10)
    names = lambda: [i["title"] for i in saved("s-cards")["props"]["items"]]
    check("14. dragging a card swaps its place", wait_until(page, lambda: names() == ["Cake", "Coffee", "Bread"]), str(names()))

    cards = frame.locator('[data-wf-section="s-cards"]').bounding_box()
    page.mouse.click(cards["x"] + 12, cards["y"] + 12)
    x, y = middle(page.get_by_role("button", name="Drag to reorder Cards"))
    text = frame.locator('[data-wf-section="s-text"]').bounding_box()
    drag(page, x, y, 0, text["y"] + text["height"] * 0.25 - y)
    check("14. dragging the handle on the page reorders the sections",
          wait_until(page, lambda: fake.home_ids() == ["s-nav", "s-hero", "s-cards", "s-text", "s-foot"]), str(fake.home_ids()))

    show(frame, "s-hero")
    title.click()
    pick = lambda group, name: inspector.get_by_role("group", name=group, exact=True).get_by_role("button", name=name, exact=True).click()
    pick("Text colour", "Accent")
    pick("Background", "Soft accent")
    inspector.get_by_role("button", name=re.compile("^Font:")).click()
    pick("Font", "Playfair Display")
    style = lambda: {k: v for k, v in offset().items() if k not in ("x", "y")}
    check("14. one text gets its own colour, background and font",
          wait_until(page, lambda: style().get("color") == "accent" and style().get("background") == "accent-soft" and "font" in style()), str(style()))
    look = title.evaluate("el => { const s = getComputedStyle(el); return [s.color, s.backgroundColor, s.fontFamily] }")
    check("14. and the page shows them", look[0] != look[1] and "Playfair" in look[2], str(look))

    show(frame, "s-cards")
    cards = frame.locator('[data-wf-section="s-cards"]').bounding_box()
    page.mouse.click(cards["x"] + 12, cards["y"] + 12)
    inspector.get_by_role("button", name=re.compile("^Section look:")).click()
    pick("Section look", "Ocean")
    check("14. one section gets another look", wait_until(page, lambda: (saved("s-cards").get("style") or {}).get("look") == "ocean"), str(saved("s-cards").get("style")))

    steps = undo_everything(page)
    check(f"14. undo ({steps} steps) goes back to the start", wait_until(page, lambda: fake.doc == start), json.dumps(fake.doc)[:400])


PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="  # a 1 x 1 PNG

# Everything a click can land on; every element of a section that is on the page.
TARGETS = "main [data-wf-section], main [data-wf-field], main [data-wf-item], main [data-wf-box], main a, main button, main summary, main input, main textarea, main img, main iframe"
POINT_JS = """(el) => {
  const win = el.ownerDocument.defaultView, frame = win.frameElement;
  let r = el.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return null;
  win.scrollBy({ top: r.top + r.height / 2 - win.innerHeight / 2, behavior: "instant" });
  r = el.getBoundingClientRect();
  const x = r.left + Math.min(r.width / 2, 40), y = r.top + Math.min(r.height / 2, 200);
  const hit = el.ownerDocument.elementFromPoint(x, y);
  if (!hit || !(el.contains(hit) || hit.contains(el))) return null; // off the side, or under something else
  const box = frame.getBoundingClientRect(), k = box.width / frame.offsetWidth;
  return [box.left + x * k, box.top + y * k];
}"""


def click_everything(page, base, fake, preview, frame):
    """15. Click every element of every section type and layout twice: the preview must survive, and nothing may change."""
    sections = json.loads((Path(__file__).resolve().parent / "every_section.json").read_text())
    pictures = [{"src": m["src"], "alt": "A picture", "caption": f"Picture {i + 1}"} for i, m in enumerate(fake.media)]
    for s in sections:
        if s["type"] == "gallery":
            s["props"]["images"] = pictures
    # The preview of a video shows YouTube's still picture: answered here, so the test needs no network.
    page.route("https://i.ytimg.com/**", lambda route: route.fulfill(status=200, content_type="image/png", body=base64.b64decode(PIXEL)))
    clicked, puts = 0, fake.puts
    # A page per section: short pages, and a failure says where.
    doc = {**copy.deepcopy(SITE), "pages": [
        {"id": s["id"], "slug": "" if i == 0 else s["id"], "title": s["id"], "seo": {}, "sections": [s]} for i, s in enumerate(sections)]}
    fake.doc = copy.deepcopy(doc)
    page.goto(f"{base}/sites/s1/edit")
    for i, s in enumerate(sections):
        page.locator(".prow__main").nth(i).click()
        frame.locator(f'main [data-wf-section="{s["id"]}"]').wait_for()
        count = frame.locator(TARGETS).count()
        for n in range(count):
            target = frame.locator(TARGETS).nth(n)
            if target.count() == 0:
                continue  # a menu that a click closed
            page.keyboard.press("Escape")  # out of the text, then deselect: the bar of a selection is in the way
            page.keyboard.press("Escape")
            page.keyboard.press("Escape")
            handle = target.element_handle()
            point = handle.evaluate(POINT_JS)
            if point is None:
                continue
            page.mouse.dblclick(*point)
            clicked += 1
            if preview.count() != 1 or frame.locator(f'main > [data-wf-section="{s["id"]}"]').count() != 1:
                check(f"15. the preview survives element {n} of {s['id']}", False)
        page.keyboard.press("Escape")
    check(f"15. the preview survives two clicks on each of {clicked} elements in {len(sections)} layouts", clicked > 250, str(clicked))
    check("15. clicking alone changes nothing", fake.doc == doc and fake.puts == puts, f"{fake.puts - puts} saves")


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
    print(f"\nSmoke test passed ({checks} checks). Screenshots in {IMAGES}")


if __name__ == "__main__":
    main()
