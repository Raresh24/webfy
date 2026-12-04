import { describe, it, expect } from "vitest";
import { createStarterSite } from "@webfy/schema";
import { renderSite, renderSiteCss, validateForPublish, sha256Hex } from "../src/index";

const CSS_RE = /^assets\/site\.[0-9a-f]{8}\.css$/;
const JS_RE = /^assets\/site\.[0-9a-f]{8}\.js$/;

describe("sha256Hex", () => {
  it("matches known vectors", () => {
    expect(sha256Hex("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    expect(sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(sha256Hex("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq")).toBe(
      "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1",
    );
    expect(sha256Hex("é")).toBe("4a99557e4033c3539de2eb65472017cad5f9557f7a0625a09f1c3f6e2ba69c4c");
  });
});

describe("renderSite", () => {
  const doc = createStarterSite("Acme");
  const files = renderSite(doc, { isDemo: false });
  const byPath = (p: string) => files.find((f) => f.path === p)!;

  it("produces the expected files", () => {
    const paths = files.map((f) => f.path);
    expect(paths.filter((p) => !CSS_RE.test(p) && !JS_RE.test(p)).sort()).toEqual(["404.html", "about/index.html", "index.html"]);
    expect(paths.filter((p) => CSS_RE.test(p))).toHaveLength(1);
    expect(paths.filter((p) => JS_RE.test(p))).toHaveLength(1);
    expect(byPath("index.html").contentType).toMatch(/^text\/html/);
    expect(files.find((f) => CSS_RE.test(f.path))!.contentType).toMatch(/^text\/css/);
    expect(files.find((f) => JS_RE.test(f.path))!.contentType).toMatch(/javascript/);
  });

  it("is stable and the hash is the body's sha256 prefix", () => {
    const again = renderSite(doc, { isDemo: false });
    expect(again.map((f) => f.path)).toEqual(files.map((f) => f.path));
    const css = files.find((f) => CSS_RE.test(f.path))!;
    expect(css.path).toBe(`assets/site.${sha256Hex(css.body).slice(0, 8)}.css`);
  });

  it("builds well-formed pages", () => {
    const html = byPath("index.html").body;
    expect(html.startsWith("<!doctype html>")).toBe(true);
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('<meta name="viewport"');
    expect(html).toContain("<title>Acme</title>");
    expect(html).toContain('content="Welcome to Acme."');
    const css = files.find((f) => CSS_RE.test(f.path))!.path;
    const js = files.find((f) => JS_RE.test(f.path))!.path;
    expect(html).toContain(`href="/${css}"`);
    expect(html).toContain(`<script src="/${js}" defer></script>`);
    expect(html).not.toMatch(/<script>|style=|onclick=/);
    expect(byPath("about/index.html").body).toContain("<title>About · Acme</title>");
    expect(byPath("404.html").body).toContain("Page not found");
    expect(byPath("404.html").body).toContain('href="/"');
  });

  it("only includes CSS of used section types, and no js without navbar", () => {
    const d = createStarterSite("Acme");
    for (const p of d.pages) p.sections = p.sections.filter((s) => s.type === "text");
    const out = renderSite(d, { isDemo: false });
    expect(out.some((f) => JS_RE.test(f.path))).toBe(false);
    expect(out.find((f) => f.path === "index.html")!.body).not.toContain("<script");
    const css = out.find((f) => CSS_RE.test(f.path))!.body;
    const full = files.find((f) => CSS_RE.test(f.path))!.body;
    expect(css.length).toBeLessThan(full.length);
  });

  it("demo mode adds noindex and badge to every page, non-demo neither", () => {
    const demo = renderSite(doc, { isDemo: true });
    for (const f of demo.filter((x) => x.path.endsWith(".html"))) {
      expect(f.body).toContain('<meta name="robots" content="noindex">');
      expect(f.body).toContain("Made with Webfy · demo");
    }
    for (const f of files.filter((x) => x.path.endsWith(".html"))) {
      expect(f.body).not.toContain("noindex");
      expect(f.body).not.toContain("Made with Webfy");
    }
  });

  it("escapes the site name in titles", () => {
    const d = createStarterSite("<b>x</b>");
    expect(renderSite(d, { isDemo: false })[0]!.body).not.toContain("<title><b>");
  });

  it("throws RenderError for bad props", () => {
    const d = createStarterSite("Acme");
    d.pages[0]!.sections[1]!.props = {};
    expect(() => renderSite(d, { isDemo: false })).toThrow();
  });
});

describe("validateForPublish", () => {
  it("accepts the starter site", () => {
    const r = validateForPublish(createStarterSite("Acme"));
    expect(r.ok).toBe(true);
  });

  it("reports duplicate slugs and invalid props together", () => {
    const d = createStarterSite("Acme");
    d.pages[1]!.slug = "";
    delete (d.pages[0]!.sections[1]!.props as Record<string, unknown>).title;
    const r = validateForPublish(d);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors.some((e) => e.path === "pages.1.slug")).toBe(true);
    const props = r.errors.find((e) => e.path === "pages.0.sections.1.props");
    expect(props).toBeDefined();
    expect(props!.message).toContain("title");
  });

  it("reports unknown section types", () => {
    const d = createStarterSite("Acme");
    d.pages[0]!.sections[2]!.type = "carousel";
    const r = validateForPublish(d);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toContainEqual({ path: "pages.0.sections.2.type", message: expect.stringContaining("carousel") });
  });

  it("rejects non-documents without throwing", () => {
    expect(validateForPublish(null).ok).toBe(false);
    expect(validateForPublish({ pages: "x" }).ok).toBe(false);
    expect(validateForPublish({ pages: [null, { sections: 3 }] }).ok).toBe(false);
  });
});

describe("sha256Hex vs WebCrypto", () => {
  it("agrees on varied lengths", async () => {
    for (const n of [0, 1, 55, 56, 63, 64, 65, 1000, 5000]) {
      const s = "aé😀".repeat(n);
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
      const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
      expect(sha256Hex(s)).toBe(hex);
    }
  });
});

describe("renderSiteCss and metadata safety", () => {
  it("renderSiteCss equals the css file body from renderSite", () => {
    for (const isDemo of [false, true]) {
      const doc = createStarterSite("Acme");
      const css = renderSite(doc, { isDemo }).find((f) => CSS_RE.test(f.path))!;
      expect(renderSiteCss(doc, { isDemo })).toBe(css.body);
    }
  });

  it("keeps the starter site css hash unchanged (recorded before this task)", () => {
    const paths = renderSite(createStarterSite("Acme"), { isDemo: false }).map((f) => f.path);
    expect(paths).toContain("assets/site.387cd482.css");
  });

  it("includes STYLE_CSS only when a section uses a background", () => {
    const doc = createStarterSite("Acme");
    expect(renderSiteCss(doc, { isDemo: false })).not.toContain("wf-bg-");
    doc.pages[0]!.sections[2]!.style = { background: "surface" };
    expect(renderSiteCss(doc, { isDemo: false })).toContain(".wf-bg-surface");
    doc.pages[0]!.sections[2]!.style = { background: "red" };
    expect(renderSiteCss(doc, { isDemo: false })).not.toContain("wf-bg-");
  });

  it("renders a hostile seo description inert", () => {
    const doc = createStarterSite("Acme");
    doc.pages[0]!.seo.description = '"><script>alert(1)</script>';
    const html = renderSite(doc, { isDemo: false }).find((f) => f.path === "index.html")!.body;
    expect(html).not.toContain("<script>alert");
  });

  it("reports section errors with stringified paths", () => {
    const doc = createStarterSite("Acme");
    doc.pages[0]!.sections[1]!.props = { title: 5 };
    const r = validateForPublish(doc);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors[0]!.message).toContain("title");
  });
});
