"""The sample site of the browser tests, and a small web server for browsers whose requests a test cannot intercept.

editor_smoke.py (Chromium) uses only the sample site: Playwright answers the API calls inside the browser.
webkit_smoke.py uses the server, which hands out the built editor and the API from one free local port.
"""
import copy
import http.server
import json
import threading
from pathlib import Path

DIST = Path(__file__).resolve().parent.parent / "dist"
BUILT_API = "http://api.test"  # the value of VITE_API_URL the e2e scripts build with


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


# ---------------------------------------------------------------- the server
class MockServer:
    """Serves the built editor and an in-memory site `s1`. `doc` is the document as last saved."""

    def __init__(self, doc=SITE, dist=DIST):
        self.doc = copy.deepcopy(doc)
        self.dist = Path(dist)
        self.updated_at = 1
        self.puts = 0
        handler = type("Handler", (_Handler,), {"mock": self})
        self.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)  # port 0: any free port
        self.origin = f"http://127.0.0.1:{self.server.server_address[1]}"
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def close(self):
        self.server.shutdown()
        self.server.server_close()

    def site(self):
        return {"id": "s1", "slug": "corner-cafe", "name": self.doc["name"], "updatedAt": self.updated_at,
                "url": "https://corner-cafe.webfy.site", "publishedAt": None, "messageCount": 0, "kind": "builder"}


class _Handler(http.server.SimpleHTTPRequestHandler):
    mock: MockServer

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(self.mock.dist), **kwargs)

    def log_message(self, *args):
        pass

    def end_headers(self):
        # As in production: this is what left the preview blank when a click followed a link in it.
        self.send_header("X-Frame-Options", "DENY")
        super().end_headers()

    def reply(self, body, content_type="application/json", status=200):
        data = body if isinstance(body, bytes) else json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        path = self.path.split("?")[0]
        if path.startswith("/api/"):
            return self.api_get(path[len("/api"):])
        file = Path(self.translate_path(path))
        if not file.is_file():
            self.path = "/index.html"
        elif file.suffix == ".js":
            # The build has one fixed API address; the port of this server is only known now.
            text = file.read_text().replace(BUILT_API, f"{self.mock.origin}/api")
            return self.reply(text.encode(), "text/javascript")
        super().do_GET()

    def api_get(self, path):
        if path == "/auth/me":
            return self.reply({"user": {"id": "u1", "email": "owner@example.com", "isDemo": False}})
        if path == "/sites":
            return self.reply({"sites": [self.mock.site()]})
        if path == "/sites/s1":
            return self.reply({"site": {**self.mock.site(), "document": self.mock.doc}})
        if path == "/sites/s1/media":
            return self.reply({"media": []})
        self.reply({"error": "not_found"}, status=404)

    def do_PUT(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        if self.path != "/api/sites/s1":
            return self.reply({"error": "not_found"}, status=404)
        self.mock.doc = body["document"]
        self.mock.updated_at += 1
        self.mock.puts += 1
        self.reply({"updatedAt": self.mock.updated_at})
