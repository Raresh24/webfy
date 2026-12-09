"""Screenshots of the showcase sites and side-by-side comparisons with the Forme covers.

Usage: python3 -I tools/showcase/shoot.py --out tools/showcase/out --forme /tmp/forme-atlas [--only <id>[,<id>]]
Run render-showcase-cli first (pnpm --filter @webfy/tools showcase -- --out tools/showcase/out).
"""
import argparse
import functools
import http.server
import pathlib
import threading

from playwright.sync_api import sync_playwright

MEDIA_IDS = ["aaaaaaaaaaaaaaaaaaaaaa01", "aaaaaaaaaaaaaaaaaaaaaa02", "aaaaaaaaaaaaaaaaaaaaaa03"]

ART = [
    # landscape: sky, sun, hills
    """<div style="position:relative;width:960px;height:640px;overflow:hidden;background:linear-gradient(#f6c177,#fbe9d0 55%,#7fb069 55%)">
<div style="position:absolute;left:640px;top:90px;width:140px;height:140px;border-radius:50%;background:#e4572e"></div>
<div style="position:absolute;left:-120px;top:330px;width:700px;height:500px;border-radius:50%;background:#4f7942"></div>
<div style="position:absolute;left:380px;top:380px;width:800px;height:500px;border-radius:50%;background:#3a5a40"></div></div>""",
    # portrait-ish figure
    """<div style="position:relative;width:960px;height:640px;overflow:hidden;background:radial-gradient(circle at 50% 30%,#cdb4db,#5e548e)">
<div style="position:absolute;left:400px;top:110px;width:160px;height:160px;border-radius:50%;background:#f2c9a0"></div>
<div style="position:absolute;left:320px;top:290px;width:320px;height:420px;border-radius:160px 160px 0 0;background:#2d3142"></div></div>""",
    # object
    """<div style="position:relative;width:960px;height:640px;overflow:hidden;background:linear-gradient(135deg,#d8e2dc,#ffe5d9)">
<div style="position:absolute;left:300px;top:160px;width:360px;height:360px;border-radius:24px;transform:rotate(18deg);background:linear-gradient(135deg,#ef476f,#ffd166)"></div>
<div style="position:absolute;left:560px;top:380px;width:200px;height:200px;border-radius:50%;background:#118ab2;opacity:.85"></div>
<div style="position:absolute;left:200px;top:480px;width:600px;height:30px;border-radius:50%;background:rgba(0,0,0,.15);filter:blur(12px)"></div></div>""",
]


def serve(folder: pathlib.Path):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a, **k):
            pass

    handler = functools.partial(Quiet, directory=str(folder))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def make_media(browser, sites):
    page = browser.new_page(viewport={"width": 960, "height": 640})
    for i, mid in enumerate(MEDIA_IDS):
        page.set_content(f'<body style="margin:0">{ART[i]}</body>')
        data = page.screenshot(type="jpeg", quality=85, clip={"x": 0, "y": 0, "width": 960, "height": 640})
        for site in sites:
            target = site / "media" / f"{mid}-960.jpg"
            if not target.exists():
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(data)
    page.close()


def goto_ok(page, url):
    resp = page.goto(url, wait_until="load")
    if resp is None or resp.status >= 400:
        status = "no response" if resp is None else resp.status
        raise RuntimeError(f"GET {url} failed: {status}")


LOAD_IMAGES_JS = """
async () => {
  const imgs = Array.from(document.images);
  imgs.forEach((i) => { i.loading = "eager"; });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const done = () => imgs.every((i) => i.complete);
  const deadline = Date.now() + 8000;
  while (!done() && Date.now() < deadline) await wait(100);
  await document.fonts.ready;
}
"""


def load_all_images(page):
    # Lazy images below the fold never load in a full-page shot: scroll through
    # the page, force eager loading, then wait (bounded) for every img to finish.
    height = page.evaluate("document.documentElement.scrollHeight")
    step = max(page.viewport_size["height"], 400)
    y = 0
    while y < height:
        page.evaluate("y => window.scrollTo(0, y)", y)
        page.wait_for_timeout(100)
        y += step
        height = page.evaluate("document.documentElement.scrollHeight")
    page.evaluate(LOAD_IMAGES_JS)
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(300)


def shoot(browser, url, path, width, height, full=True):
    ctx = browser.new_context(viewport={"width": width, "height": height})
    page = ctx.new_page()
    goto_ok(page, url)
    if full:
        load_all_images(page)
    else:
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(300)
    page.screenshot(path=str(path), full_page=full)
    ctx.close()
    print(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--forme", required=True)
    ap.add_argument("--crop-top", action="store_true", help="deprecated no-op: <id>-top.png is always written")
    ap.add_argument("--only", action="append", default=[], help="shoot only these site ids (repeatable or comma list); default: all")
    args = ap.parse_args()
    only = {i for chunk in args.only for i in chunk.split(",") if i}
    out = pathlib.Path(args.out).resolve()
    forme = pathlib.Path(args.forme).resolve()
    shots = out / "shots"
    shots.mkdir(parents=True, exist_ok=True)
    sites = sorted(p for p in out.iterdir() if p.is_dir() and (p / "index.html").exists())
    if only:
        missing = only - {p.name for p in sites}
        if missing:
            raise SystemExit(f"no rendered site for: {', '.join(sorted(missing))}")
        sites = [p for p in sites if p.name in only]
    if not sites:
        raise SystemExit("no site folders in --out; run the showcase CLI first")

    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        make_media(browser, sites)
        for site in sites:
            sid = site.name
            srv = serve(site)
            base = f"http://127.0.0.1:{srv.server_address[1]}"
            try:
                shoot(browser, f"{base}/", shots / f"{sid}-desktop.png", 1280, 800)
                shoot(browser, f"{base}/", shots / f"{sid}-mobile.png", 375, 812)
                shoot(browser, f"{base}/about/", shots / f"{sid}-about-desktop.png", 1280, 800)
                # The 404 and form-sent pages: their CSS comes after the pack's, so check the pack still wins.
                shoot(browser, f"{base}/404.html", shots / f"{sid}-404.png", 1280, 800)
                if (site / "_webfy" / "sent" / "index.html").exists():
                    shoot(browser, f"{base}/_webfy/sent/", shots / f"{sid}-sent.png", 1280, 800)
                top = shots / f"{sid}-top.png"
                shoot(browser, f"{base}/", top, 1280, 800, full=False)
                cover = forme / "audit" / "test" / sid / "cover.webp"
                if not cover.exists():
                    print(f"WARNING: Forme cover missing, no compare image for {sid}: {cover}")
                else:
                    html = (
                        '<body style="margin:0;display:flex;gap:16px;background:#888;width:2576px">'
                        f'<img src="{cover.as_uri()}" style="width:1280px;height:800px;object-fit:cover">'
                        f'<img src="{top.as_uri()}" style="width:1280px;height:800px"></body>'
                    )
                    cmp_path = shots / f"compare-{sid}.png"
                    htmlfile = shots / f"_compare-{sid}.html"
                    htmlfile.write_text(html)
                    page = browser.new_page(viewport={"width": 2576, "height": 800})
                    goto_ok(page, htmlfile.as_uri())
                    page.wait_for_timeout(300)
                    page.screenshot(path=str(cmp_path))
                    page.close()
                    htmlfile.unlink()
                    print(cmp_path)
            finally:
                srv.shutdown()
        browser.close()


if __name__ == "__main__":
    main()
