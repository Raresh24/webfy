"""Browser smoke test for Webfy on a phone.

Chromium as a phone (375 x 667, real touch events), with the mocked API and the sample site of editor_smoke.py:
every screen at five sizes, then the main authoring flow by touch. Exits non-zero on the first failed check.
It also writes docs/images/editor-phone.png for the README.

Run it with `pnpm --filter editor e2e:mobile` (builds first). See e2e/README.md.
"""
import copy
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))  # python3 -I leaves the script's own folder out
import editor_smoke as smoke  # noqa: E402
from editor_smoke import DIST, IMAGES, LIVE_URL, FakeApi, check, middle, paint_pngs, serve_dist, show, sync_playwright, undo_everything, wait_until  # noqa: E402
from mock_server import HERO_TITLE, SITE, section  # noqa: E402

SCREENSHOT = IMAGES / "editor-phone.png"
PHONE = (375, 667)
LONG = "The Extraordinarily Long Corner Cafe and Bakery Name"

# What is wrong with the layout of the page as it is now: controls that are too small for a finger, cut off or off
# the screen, and fields whose letters make an iPhone zoom in. A control may be larger to the finger than to the eye
# (`::before`); a link in running text is as high as its line.
LAYOUT_JS = """() => {
  const bad = [];
  const shown = (e) => { const r = e.getBoundingClientRect(); return e.checkVisibility({ visibilityProperty: true }) && r.width > 1 && r.height > 1; };
  const scrolls = (e) => { for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth) return true; return false; };
  for (const e of document.querySelectorAll("button, a, [role=switch], label:has(> input[type=color]), input, select, textarea")) {
    if (!shown(e)) continue;
    const name = `${e.tagName.toLowerCase()} "${(e.getAttribute("aria-label") || e.textContent || e.id || "").trim().slice(0, 30)}" .${e.className}`;
    const box = e.getBoundingClientRect();
    if (e.matches("input, select, textarea")) {
      if (!e.matches("[type=checkbox], [type=radio], [type=color], [type=range], [type=file]") && parseFloat(getComputedStyle(e).fontSize) < 16) bad.push(`letters under 16 px: ${name}`);
      continue;
    }
    if (!e.closest(".overlay") && !scrolls(e) && (box.left < -1 || box.right > innerWidth + 1)) bad.push(`off the screen: ${name}`);
    if (e.matches("a") && getComputedStyle(e).display === "inline") continue;
    if (e.matches("button") && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === "visible" && getComputedStyle(e, "::before").position !== "absolute") bad.push(`does not fit its words: ${name}`);
    let { width, height } = box;
    const more = getComputedStyle(e, "::before");
    if (more.content !== "none" && more.position === "absolute") { width = Math.max(width, parseFloat(more.width) || 0); height = Math.max(height, parseFloat(more.height) || 0); }
    const least = e.matches(".insp-dot, .insp-palette") ? 32 : 40;
    if (width < least - 0.5 || height < least - 0.5) bad.push(`${Math.round(width)} x ${Math.round(height)} px: ${name}`);
  }
  const root = document.documentElement;
  if (root.scrollWidth > innerWidth || root.scrollWidth > root.clientWidth) bad.push(`scrolls sideways: ${root.scrollWidth} px wide`);
  return bad;
}"""

# Pairs of the words and buttons in a site's row that lie over each other.
OVERLAP_JS = """() => {
  const boxes = [...document.querySelectorAll(".site__name-text, .site__url-text, .site__actions a, .site__actions button")]
    .filter((e) => e.checkVisibility()).map((e) => [e.textContent.trim().slice(0, 20), e.getBoundingClientRect()]);
  const bad = [];
  boxes.forEach(([a, r], i) => boxes.slice(i + 1).forEach(([b, s]) => {
    if (Math.min(r.right, s.right) - Math.max(r.left, s.left) > 1 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 1) bad.push(`${a} / ${b}`);
  }));
  return boxes.length > 3 ? bad : ["the row was not found"];
}"""


# There is no on-screen keyboard in this browser: `phoneKeyboard(px)` reports one the way a phone does.
KEYBOARD_JS = """(() => {
  const seen = Object.assign(new EventTarget(), { px: 0, offsetTop: 0, scale: 1 });
  Object.defineProperty(seen, "height", { get: () => document.documentElement.clientHeight - seen.px });
  Object.defineProperty(window, "visualViewport", { value: seen });
  window.phoneKeyboard = (px) => { seen.px = px; seen.dispatchEvent(new Event("resize")); };
})()"""


class Finger:
    """Touches as the browser gets them from a screen, so that scrolling, holding and tapping are its own work."""

    def __init__(self, page):
        self.page = page
        self.cdp = page.context.new_cdp_session(page)

    def send(self, type, *points):
        self.cdp.send("Input.dispatchTouchEvent", {"type": type, "touchPoints": [{"x": x, "y": y, "id": i} for i, (x, y) in enumerate(points)]})

    def tap(self, x, y):
        self.send("touchStart", (x, y))
        self.page.wait_for_timeout(40)
        self.send("touchEnd")
        self.page.wait_for_timeout(350)

    def move(self, x, y, dx, dy, hold=10, lift=True):
        """Put the finger down, wait `hold` ms, and move it."""
        self.send("touchStart", (x, y))
        self.page.wait_for_timeout(hold)
        for k in range(1, 17):
            self.send("touchMove", (x + dx * k / 16, y + dy * k / 16))
            self.page.wait_for_timeout(16)
        if lift:
            self.lift()

    def lift(self):
        self.send("touchEnd")
        self.page.wait_for_timeout(400)


def site():
    """The sample site with three cards after the hero."""
    doc = copy.deepcopy(SITE)
    cards = [{"title": t, "text": f"{t}, made every morning."} for t in ("Coffee", "Cake", "Bread")]
    doc["pages"][0]["sections"].insert(2, section("s-cards", "cards", "grid", {"heading": "From the counter", "items": cards}))
    return doc


def open_page(browser, base, errors, size, doc=None, hint=False):
    width, height = size
    context = browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=2, is_mobile=True, has_touch=True)
    if not hint:
        context.add_init_script("localStorage.setItem('webfy:canvas-hint', '1')")
    page = context.new_page()
    page.on("console", lambda m: m.type == "error" and errors.append(m.text))
    page.on("pageerror", lambda e: errors.append(str(e)))
    fake = FakeApi(base)
    fake.doc = doc or site()
    fake.install(page)
    return page, fake


def open_editor(page, base):
    page.goto(f"{base}/sites/s1/edit")
    frame = page.frame_locator("iframe[title='Site preview']")
    frame.locator('[data-wf-section="s-hero"]').wait_for()
    page.wait_for_timeout(300)
    return frame


def scroll_y(frame):
    return frame.locator("html").evaluate("() => window.scrollY")


# ---------------------------------------------------------------- every screen, at every size
def every_screen(browser, base, errors):
    for size in [(320, 568), PHONE, (768, 1024), (844, 390), (932, 430)]:
        at = f"{size[0]} x {size[1]}"
        page, fake = open_page(browser, base, errors, size, {**site(), "name": LONG})
        fake.upload_site = {"id": "s3", "slug": "atlas-of-everything", "name": "Atlas", "updatedAt": fake.updated_at, "messageCount": 0,
                            "url": "https://atlas-of-everything.webfy.site", "publishedAt": None, "kind": "upload"}

        def fine(what):
            page.wait_for_timeout(250)
            bad = page.evaluate(LAYOUT_JS)
            check(f"1. {at}: {what}", bad == [], "; ".join(bad))

        for path, ready in [("/login", "form"), ("/register", "form"), ("/try", "h1"), ("/", "ul.sites > li"), ("/sites/s1/messages", "li.message"),
                            ("/sites/s3/upload", ".upload"), ("/nowhere", "main")]:
            page.goto(base + path)
            page.locator(ready).first.wait_for()
            fine(path)
            if path == "/":
                bad = page.evaluate(OVERLAP_JS)
                check(f"1. {at}: nothing in a site's row lies over something else", bad == [], "; ".join(bad))
                page.locator("ul.sites > li").first.get_by_role("button", name="Settings").tap()
                fine("/ with a site's settings")

        frame = open_editor(page, base)
        dock = page.locator(".dock")
        bar = page.get_by_role("navigation", name="Editor")
        inspector = page.locator("aside[aria-label='Inspector']")
        finger = Finger(page)
        check(f"1. {at}: the compact editor", bar.is_visible() and not inspector.is_visible())
        fine("the editor")
        show(frame, "s-hero", 0)
        for what, target in [("a text", '[data-wf-field="title"]'), ("a picture", "[data-wf-box]")]:
            box = frame.locator(f'[data-wf-section="s-hero"] {target}').first
            if not box.count():
                continue
            box.evaluate("e => e.scrollIntoView({ block: 'center', behavior: 'instant' })")
            finger.tap(*middle(box))
            dock.wait_for()
            fine(f"the dock of {what}")
        dock.get_by_role("button", name="Select Hero section").tap()
        fine("the dock of a section")
        dock.get_by_role("button", name="Edit settings").tap()
        fine("the settings of a section")
        bar.get_by_role("button", name="Theme").tap()
        fine("the theme")
        inspector.get_by_role("tab", name="Site").tap()
        fine("the settings of the site")
        bar.get_by_role("button", name="Sections").tap()
        fine("the pages and sections")
        page.get_by_role("button", name="Add section").tap()
        fine("the section picker")
        page.get_by_role("dialog").get_by_role("button", name="Gallery").first.tap()
        bar.get_by_role("button", name="Edit").tap()
        inspector.get_by_role("button", name=re.compile(r"^Add images")).tap()
        library = page.get_by_role("dialog", name="Media library")
        library.get_by_label("Upload images").set_input_files(paint_pngs(page)[:1])
        library.get_by_role("button", name="Add 1 image").wait_for()
        fine("the media library")
        page.context.close()

    page, _ = open_page(browser, base, errors, (915, 412))
    open_editor(page, base)
    check("1. 915 x 412: the compact editor", page.locator(".ed-bottombar").is_visible())
    page.context.close()
    page, _ = open_page(browser, base, errors, (1180, 820))
    open_editor(page, base)
    check("1. 1180 x 820, a tablet: the desktop editor", page.locator(".ed-bottombar").count() == 0 and page.locator("aside:visible").count() == 2)
    page.context.close()


# ---------------------------------------------------------------- the flow
def by_touch(browser, base, errors):
    page, fake = open_page(browser, base, errors, PHONE, hint=True)
    page.context.add_init_script(KEYBOARD_JS)
    finger = Finger(page)
    frame = open_editor(page, base)
    dock = page.locator(".dock")
    bar = page.get_by_role("navigation", name="Editor")
    writing = frame.locator("[contenteditable]")
    busy = frame.locator("[data-wf-drag]")
    start = copy.deepcopy(fake.doc)

    # 2. the first visit
    hint = page.get_by_role("note", name="How the page works")
    check("2. the hint speaks of tapping and holding", "Tap to select" in hint.inner_text() and "Hold a card" in hint.inner_text(), hint.inner_text())
    hint.get_by_role("button", name="Got it").tap()
    check("2. the preview is the phone's", page.evaluate("document.querySelector('iframe').contentWindow.innerWidth") == 375)

    # 3. tap to select, tap again to write
    title = frame.locator('[data-wf-section="s-hero"] [data-wf-field="title"]')
    show(frame, "s-hero", 0)
    finger.tap(*middle(title))
    check("3. a tap selects the title and does not write", dock.get_by_role("button", name="Write").is_visible() and writing.count() == 0)
    page.screenshot(path=str(SCREENSHOT.with_suffix(".tmp.png")))
    finger.tap(*middle(title))
    check("3. a second tap writes in it", title.get_attribute("contenteditable") is not None)
    page.keyboard.press("ControlOrMeta+End")
    page.keyboard.type(" now")
    check("3. what was typed is saved", wait_until(page, lambda: fake.hero()["props"]["title"] == HERO_TITLE + " now"), fake.hero()["props"]["title"])
    dock.get_by_role("button", name="Done").tap()
    check("3. Done ends the writing", writing.count() == 0 and dock.get_by_role("button", name="Write").is_visible())

    # 3b. over the keyboard: the dock on top of it, and the caret above the dock however long the text gets
    body = frame.locator('[data-wf-section="s-text"] [data-wf-field="body"]')
    show(frame, "s-text", 0)
    finger.tap(*middle(body))
    finger.tap(*middle(body))
    check("3b. a paragraph is written in", body.get_attribute("contenteditable") is not None)
    page.keyboard.press("ControlOrMeta+End")
    page.evaluate("phoneKeyboard(300)")
    page.wait_for_timeout(200)
    row = page.locator(".dock__row").bounding_box()
    check("3b. the dock stands on the keyboard", abs(row["y"] + row["height"] - (PHONE[1] - 300)) < 1, str(row))
    for line in range(8):
        page.keyboard.press("Enter")
        page.keyboard.type("Another line")
        page.wait_for_timeout(50)
        caret = middle(body.locator("p").last)[1]
        check(f"3b. line {line + 1} is written above the dock", 48 < caret < row["y"], f"{caret} with the dock at {row['y']}")
    dock.get_by_role("button", name="Done").tap()
    page.evaluate("phoneKeyboard(0)")
    page.wait_for_timeout(200)
    row = page.locator(".dock__row").bounding_box()
    check("3b. without a keyboard the dock is back over the bottom bar", row["y"] + row["height"] <= bar.bounding_box()["y"] + 1, str(row))
    check("3b. the lines are saved", wait_until(page, lambda: json.dumps(fake.section_of_type("text")).count("Another line") == 8))

    # 4. a swipe that starts on a card only scrolls
    names = lambda: [i["title"] for i in fake.section_of_type("cards")["props"]["items"]]
    card = lambda i: frame.locator(f'[data-wf-section="s-cards"] [data-wf-item="items.{i}"]')
    show(frame, "s-cards")
    before, doc, puts = scroll_y(frame), copy.deepcopy(fake.doc), fake.puts
    finger.move(*middle(card(1)), 0, -120)
    check("4. a swipe that starts on a card scrolls the page", scroll_y(frame) > before + 60, f"{before} to {scroll_y(frame)}")
    page.wait_for_timeout(1200)  # longer than autosave waits
    check("4. and drags, writes and changes nothing", busy.count() == 0 and writing.count() == 0 and fake.doc == doc and fake.puts == puts)
    check("4. the paragraph is still selected", dock.get_by_role("button", name="Write").is_visible())

    # 5. hold and drag a card
    show(frame, "s-cards", 20)
    (x, y), (_, y2) = middle(card(0)), middle(card(1))
    finger.move(x, y, 0, y2 - y, hold=500, lift=False)
    check("5. a card that is held follows the finger", busy.count() == 1)
    finger.lift()
    check("5. and swaps with the next one", wait_until(page, lambda: names() == ["Cake", "Coffee", "Bread"]), str(names()))
    check("5. it stays selected, and nothing is written in", dock.get_by_role("button", name="Select Cards section").is_visible() and writing.count() == 0)
    x, y = middle(card(0))
    finger.move(x, y, 20, 20, hold=500, lift=False)
    finger.send("touchStart", (x + 20, y + 20), (x + 20, y + 90))
    page.wait_for_timeout(100)
    check("5. a second finger lets go of a held card", busy.count() == 0)
    finger.lift()
    check("5. which is back in its place", names() == ["Cake", "Coffee", "Bread"], str(names()))

    # 6. the Sections sheet: reorder by the handle, add a section
    bar.get_by_role("button", name="Sections").tap()
    page.wait_for_timeout(300)
    page.get_by_role("button", name="Make taller").tap()
    row = lambda id: page.locator(f'.srows > li[data-section-id="{id}"]')
    x, y = middle(row("s-text").get_by_role("button", name="Reorder Text"))
    finger.move(x, y, 0, row("s-cards").bounding_box()["y"] - y + 4, hold=300)
    moved = ["s-nav", "s-hero", "s-text", "s-cards", "s-foot"]
    check("6. dragging a row by its handle reorders the sections", wait_until(page, lambda: fake.home_ids() == moved), str(fake.home_ids()))
    page.get_by_role("button", name="Add section").tap()
    page.get_by_role("dialog", name="Add a section").get_by_role("button", name="Testimonials").first.tap()
    check("6. a section is added", wait_until(page, lambda: len(fake.home_ids()) == 6), str(fake.home_ids()))
    order = lambda: frame.locator("main [data-wf-section]").evaluate_all("all => all.map(e => e.dataset.wfSection)")
    check("6. the preview follows", wait_until(page, lambda: order() == fake.home_ids()), str(order()))

    # 7. the palette
    bar.get_by_role("button", name="Theme").tap()
    page.locator("aside[aria-label='Inspector']").get_by_role("button", name="Midnight").tap()
    check("7. the palette is saved", wait_until(page, lambda: fake.doc["theme"]["palette"] == "midnight"), str(fake.doc["theme"]))
    check("7. the page above the sheet turns dark", frame.locator("body").evaluate("e => getComputedStyle(e).backgroundColor") == "rgb(15, 21, 39)")
    page.get_by_role("button", name="Close", exact=True).tap()

    # 8. publish
    page.get_by_role("button", name="Publish", exact=True).tap()
    page.get_by_text("Your site is live").wait_for()
    link = page.get_by_role("link", name=re.compile(r"corner-cafe\.webfy\.site"))
    box = link.bounding_box()
    check("8. the live address is shown, on the screen", link.get_attribute("href") == LIVE_URL and box["x"] >= 0 and box["x"] + box["width"] <= PHONE[0], str(box))
    check("8. publishing happened once", fake.publishes == 1, str(fake.publishes))
    frame_box = page.get_by_title("Site preview").bounding_box()
    finger.tap(frame_box["x"] + 40, frame_box["y"] + frame_box["height"] - 60)
    check("8. a tap on the page closes the popup", page.get_by_text("Your site is live").count() == 0)

    # 9. undo
    steps = undo_everything(page)
    check(f"9. undo ({steps} steps) goes back to the start", wait_until(page, lambda: fake.doc == start), json.dumps(fake.doc)[:400])
    check("9. and the preview too", title.text_content() == HERO_TITLE and order() == [s["id"] for s in start["pages"][0]["sections"]], str(order()))
    page.context.close()


def main():
    if not (DIST / "index.html").exists():
        sys.exit(f"{DIST} is missing. Build first: pnpm --filter editor e2e:mobile")
    server, base = serve_dist()
    errors = []
    shot = SCREENSHOT.with_suffix(".tmp.png")
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            try:
                every_screen(browser, base, errors)
                by_touch(browser, base, errors)
                check("no console errors", not errors, "; ".join(errors))
            finally:
                browser.close()
        shot.replace(SCREENSHOT)
    except AssertionError as err:
        print(f"\nPhone smoke test FAILED: {err}")
        sys.exit(1)
    finally:
        shot.unlink(missing_ok=True)
        server.shutdown()
    print(f"\nPhone smoke test passed ({smoke.checks} checks). Screenshot in {SCREENSHOT}")


if __name__ == "__main__":
    main()
