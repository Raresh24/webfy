"""Smoke test of the editor canvas in WebKitGTK, which has the engine of Safari.

The bug that blanked the preview showed only there: WebKit ran no event listener in the preview, so a click on a
link or button left the page. This test clicks, writes, drags and undoes with real mouse and keyboard input.

Run it with `pnpm --filter editor e2e:webkit` (builds first). Without the driver it says so and is skipped.
See e2e/README.md.
"""
import copy
import glob
import os
import shutil
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))  # python3 -I leaves the script's own folder out
from mock_server import DIST, HERO_TITLE, SITE, MockServer, section  # noqa: E402


def skip(what):
    print(f"SKIPPED: the WebKit smoke test did not run, {what}. See apps/editor/e2e/README.md for what it needs.")
    sys.exit(0)


try:
    from selenium import webdriver
    from selenium.webdriver.common.actions.action_builder import ActionBuilder
    from selenium.webdriver.common.actions.pointer_input import PointerInput
    from selenium.webdriver.common.keys import Keys
    from selenium.webdriver.webkitgtk.options import Options
    from selenium.webdriver.webkitgtk.service import Service
except ImportError:
    skip("Selenium for Python is missing")

CARDS = section("s-cards", "cards", "grid", {
    "heading": "What we serve",
    "items": [{"title": t, "text": "Fresh every day, until it is gone."} for t in ("Coffee", "Cake", "Bread")],
})


def start_document():
    doc = copy.deepcopy(SITE)
    doc["pages"][0]["sections"].insert(3, copy.deepcopy(CARDS))  # after the text
    return doc


# ---------------------------------------------------------------- tiny test harness
checks = 0


def check(name, ok, detail=""):
    global checks
    checks += 1
    print(("PASS  " if ok else "FAIL  ") + name + (f"   ({detail})" if detail and not ok else ""), flush=True)
    if not ok:
        raise AssertionError(f"{name}: {detail}")


def wait_until(predicate, timeout=8.0):
    end = time.monotonic() + timeout
    while not predicate():
        if time.monotonic() > end:
            return False
        time.sleep(0.05)
    return True


# Where a section (or an element of it) is in the window: the preview is a scaled frame.
RECT_JS = """
const [id, path] = arguments;
const frame = document.querySelector("iframe[title='Site preview']");
const box = frame.getBoundingClientRect(), k = box.width / frame.offsetWidth;
const section = frame.contentDocument.querySelector(`main [data-wf-section="${id}"]`);
const el = !path ? section : [...section.querySelectorAll(`[data-wf-field="${path}"],[data-wf-item="${path}"]`)]
  .find(e => e.getBoundingClientRect().width > 0);
if (!el) return null;
const r = el.getBoundingClientRect();
return { x: box.left + r.left * k, y: box.top + r.top * k, w: r.width * k, h: r.height * k, k, text: el.textContent };
"""


class Editor:
    def __init__(self, driver, server):
        self.driver = driver
        self.server = server
        self.mouse = PointerInput("mouse", "mouse")

    # ---- the page
    def js(self, code, *args):
        return self.driver.execute_script(code, *args)

    def frame(self, code, *args):
        """Run in the editor page, with the preview's document as `d`."""
        return self.js("const d = document.querySelector(\"iframe[title='Site preview']\").contentDocument;" + code, *args)

    def alive(self):
        return self.frame("return d !== null && d.querySelectorAll('main [data-wf-section]').length") == len(self.sections())

    def rect(self, section_id, path=None):
        r = self.js(RECT_JS, section_id, path)
        if r is None:
            raise AssertionError(f"{section_id} {path or ''} is not in the preview")
        return r

    def middle(self, section_id, path=None):
        r = self.rect(section_id, path)
        return r["x"] + r["w"] / 2, r["y"] + r["h"] / 2

    def show(self, section_id, below_top=60):
        # At once: the page itself may scroll smoothly, and the click would miss.
        self.frame("""const e = d.querySelector(`main [data-wf-section="${arguments[0]}"]`);
                      d.defaultView.scrollBy({ top: e.getBoundingClientRect().top - arguments[1], behavior: "instant" })""", section_id, below_top)
        time.sleep(0.2)

    def writing(self):
        return self.frame("return d.querySelector('[contenteditable]')?.dataset.wfField ?? null")

    def press_button(self, label):
        """Press a button of the editor by its name; false when it is disabled."""
        return self.js("""const b = [...document.querySelectorAll("button")]
            .find(b => (b.getAttribute("aria-label") ?? b.textContent) === arguments[0]);
            if (b.disabled) return false; b.click(); return true;""", label)

    # ---- real input
    def pointer(self, *steps):
        actions = ActionBuilder(self.driver, mouse=self.mouse, duration=15)
        for step, *at in steps:
            if step == "move":
                actions.pointer_action.move_to_location(round(at[0]), round(at[1]))
            elif step == "down":
                actions.pointer_action.pointer_down()
            else:
                actions.pointer_action.pointer_up()
        actions.perform()

    def click(self, x, y, times=1):
        time.sleep(0.6)  # or this click and the one before would count as a double click
        self.pointer(("move", x, y), *[("down",), ("up",)] * times)
        time.sleep(0.2)

    def drag(self, x, y, dx, dy):
        self.pointer(("move", x, y), ("down",), *[("move", x + dx * i / 8, y + dy * i / 8) for i in range(1, 9)])
        time.sleep(0.15)
        self.pointer(("up",))
        time.sleep(0.2)

    def keys(self, *keys, holding=None):
        actions = ActionBuilder(self.driver, mouse=self.mouse)
        if holding:
            actions.key_action.key_down(holding)
        for key in keys:
            actions.key_action.key_down(key)
            actions.key_action.key_up(key)
        if holding:
            actions.key_action.key_up(holding)
        actions.perform()

    # ---- the saved document
    def sections(self):
        return self.server.doc["pages"][0]["sections"]

    def ids(self):
        return [s["id"] for s in self.sections()]

    def section(self, section_id):
        return next(s for s in self.sections() if s["id"] == section_id)

    def saves(self, name, value, expected):
        """The autosave brings the document to where `value()` is `expected`."""
        check(name, wait_until(lambda: value() == expected), f"{value()!r}, expected {expected!r}")


# ---------------------------------------------------------------- the flow
def run(ed):
    ed.driver.get(f"{ed.server.origin}/sites/s1/edit")
    ready = "return document.querySelector(\"iframe[title='Site preview']\")?.contentDocument?.querySelector('[data-wf-section=\"s-hero\"] h1') != null"
    check("1. the editor opens with the preview", wait_until(lambda: ed.js(ready), 20))
    time.sleep(0.5)
    check("1. the hint can be closed", ed.press_button("Got it") and wait_until(lambda: not ed.js("return document.querySelector('.canvas-hint') !== null")))

    ed.click(*ed.middle("s-hero", "primary.label"))
    time.sleep(1)
    check("2. a click on a button in the page leaves the preview alive", ed.alive())
    check("2. and selects its section", ed.frame("return d.querySelector('[data-wf-selected]')?.dataset.wfSection") == "s-hero")
    check("2. and the button", ed.js("return !document.querySelector('.overlay__element').hidden"))
    ed.click(*ed.middle("s-nav", "cta.label"))
    ed.show("s-foot")
    ed.click(*ed.middle("s-foot", "links.0.label"))
    time.sleep(1)
    check("2. so do the navigation button and a footer link", ed.alive())

    ed.show("s-hero")
    ed.click(*ed.middle("s-hero", "title"))
    check("3. one click does not write", ed.writing() is None)
    ed.click(*ed.middle("s-hero", "title"), times=2)
    check("3. a double click writes", ed.writing() == "title", str(ed.writing()))
    ed.keys(Keys.END, holding=Keys.CONTROL)
    ed.keys(*" now")
    ed.keys(Keys.ENTER)
    ed.saves("3. the title is saved", lambda: ed.section("s-hero")["props"]["title"], HERO_TITLE + " now")
    check("3. Enter ends writing", ed.writing() is None)

    ed.show("s-text")
    body = ed.section("s-text")["props"]["body"]
    r = ed.rect("s-text", "body")
    ed.click(r["x"] + 40, r["y"] + 8, times=2)
    check("4. a double click writes in paragraph text", ed.writing() == "body", str(ed.writing()))
    ed.keys(Keys.END, holding=Keys.CONTROL)
    ed.keys(Keys.ENTER)
    ed.keys(*"Open ")
    ed.keys("b", holding=Keys.CONTROL)
    ed.keys(*"daily")
    ed.keys("b", holding=Keys.CONTROL)
    ed.saves("4. a new paragraph with bold words is saved", lambda: ed.section("s-text")["props"]["body"], body + "\n\nOpen **daily**")
    r = ed.rect("s-text")
    ed.click(r["x"] + 12, r["y"] + 12)
    check("4. a click outside ends writing", ed.writing() is None)

    ed.show("s-hero")
    before = ed.rect("s-hero", "title")
    ed.drag(before["x"] + 60, before["y"] + 20, 70, 37)
    moved = lambda: (ed.section("s-hero").get("style") or {}).get("elements", {}).get("title", {})
    check("5. dragging the title saves how far it moved", wait_until(lambda: abs(moved().get("x", 0) * before["k"] - 70) < 8 and abs(moved().get("y", 0) * before["k"] - 37) < 8), str(moved()))
    after = ed.rect("s-hero", "title")
    check("5. and it is where it was dropped", abs(after["x"] - before["x"] - moved()["x"] * before["k"]) < 2 and abs(after["y"] - before["y"] - moved()["y"] * before["k"]) < 2, f"{before} {after} {moved()}")

    ed.show("s-cards")
    x, y = ed.middle("s-cards", "items.0.title")
    to_x, _ = ed.middle("s-cards", "items.1")
    ed.drag(x, y, to_x - x, 10)
    ed.saves("6. dragging a card swaps its place", lambda: [i["title"] for i in ed.section("s-cards")["props"]["items"]], ["Cake", "Coffee", "Bread"])

    r = ed.rect("s-cards")
    ed.click(r["x"] + 12, r["y"] + 12)
    handle = ed.js("const r = document.querySelector('.overlay__handle').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]")
    text = ed.rect("s-text")
    ed.drag(*handle, 0, text["y"] + text["h"] * 0.25 - handle[1])
    ed.saves("7. dragging the handle reorders the sections", ed.ids, ["s-nav", "s-hero", "s-cards", "s-text", "s-foot"])
    order = "return [...d.querySelectorAll('main > [data-wf-section]')].map(e => e.dataset.wfSection)"
    check("7. the preview follows", ed.frame(order) == ed.ids(), str(ed.frame(order)))

    steps = 0
    while steps < 100 and ed.press_button("Undo"):
        steps += 1
        time.sleep(0.05)
    ed.saves(f"8. undo ({steps} steps) goes back to the start", lambda: ed.server.doc, start_document())
    check("8. the preview is still alive", ed.alive() and ed.rect("s-hero", "title")["text"] == HERO_TITLE)


def main():
    if not (DIST / "index.html").exists():
        sys.exit(f"{DIST} is missing. Build first: pnpm --filter editor e2e:webkit")
    driver_path = shutil.which("WebKitWebDriver")
    browsers = sorted(glob.glob("/usr/lib/*/webkit2gtk-4.*/MiniBrowser") + glob.glob("/usr/lib*/webkit2gtk-4.*/MiniBrowser")
                      + glob.glob("/usr/libexec/webkit2gtk-4.*/MiniBrowser"))
    if not driver_path or not browsers:
        skip("WebKitWebDriver (webkit2gtk-driver) is not installed")
    if not os.environ.get("DISPLAY") and not os.environ.get("WAYLAND_DISPLAY"):
        xvfb = shutil.which("xvfb-run")
        if not xvfb:
            skip("there is no display and xvfb-run is not installed")
        os.execv(xvfb, [xvfb, "-a", "-s", "-screen 0 1600x1000x24", sys.executable, "-I", str(Path(__file__).resolve())])
    # This server and the driver are local; a proxy must not get in between.
    for name in ("no_proxy", "NO_PROXY"):
        os.environ[name] = ",".join(filter(None, [os.environ.get(name), "127.0.0.1", "localhost"]))
    if os.geteuid() == 0:
        # WebKit's process sandbox cannot start as root (containers). Only our own page is opened here.
        os.environ.setdefault("WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS", "1")

    options = Options()
    options.binary_location = browsers[-1]
    options.add_argument("--automation")
    server = MockServer(start_document())
    driver = None
    try:
        driver = webdriver.WebKitGTK(options=options, service=Service(driver_path))
        driver.set_window_size(1500, 950)
        run(Editor(driver, server))
    except AssertionError as err:
        print(f"\nWebKit smoke test FAILED: {err}")
        sys.exit(1)
    finally:
        if driver:
            driver.quit()
        server.close()
    print(f"\nWebKit smoke test passed ({checks} checks).")


if __name__ == "__main__":
    main()
