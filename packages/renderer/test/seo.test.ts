import { describe, expect, it } from "vitest";
import { createStarterSite } from "@webfy/schema";
import { fontBytes } from "@webfy/fonts/data";
import { SECTION_TYPES, faviconTag, headTags, renderSite, robotsTxt, sitemapXml } from "../src/index";

const URL = "https://cafe.example.com";
const MEDIA = "/media/0123456789abcdef01234567-960.webp";

describe("headTags", () => {
  const doc = createStarterSite("Cafe");
  const [home, about] = doc.pages;

  it("builds canonical and og:url from the site url and the page address", () => {
    const h = headTags(doc, home!, { siteUrl: URL, isDemo: false });
    expect(h).toContain(`<link rel="canonical" href="https://cafe.example.com/">`);
    expect(h).toContain(`<meta property="og:url" content="https://cafe.example.com/">`);
    expect(h).toContain(`<meta property="og:type" content="website">`);
    expect(h).toContain(`<meta property="og:title" content="Cafe">`);
    expect(h).toContain(`<meta name="twitter:card" content="summary">`);
    expect(headTags(doc, about!, { siteUrl: URL, isDemo: false })).toContain(
      `<link rel="canonical" href="https://cafe.example.com/about/">`,
    );
  });

  it("has og:description only with a description", () => {
    const d = structuredClone(doc);
    d.pages[0]!.seo.description = "  ";
    expect(headTags(d, d.pages[0]!, { siteUrl: URL, isDemo: false })).not.toContain("og:description");
    expect(headTags(doc, home!, { siteUrl: URL, isDemo: false })).toContain(
      `<meta property="og:description" content="Welcome to Cafe.">`,
    );
  });

  it("uses a media social image as an absolute og:image with summary_large_image", () => {
    const d = structuredClone(doc);
    d.pages[0]!.seo.image = MEDIA;
    const h = headTags(d, d.pages[0]!, { siteUrl: URL, isDemo: false });
    expect(h).toContain(`<meta property="og:image" content="https://cafe.example.com${MEDIA}">`);
    expect(h).toContain(`<meta name="twitter:card" content="summary_large_image">`);
    d.pages[0]!.seo.image = "https://img.example.com/a.png";
    expect(headTags(d, d.pages[0]!, { siteUrl: URL, isDemo: false })).toContain(
      `<meta property="og:image" content="https://img.example.com/a.png">`,
    );
  });

  it("ignores unsafe values and escapes the rest", () => {
    const d = structuredClone(doc);
    d.name = "A & B";
    d.pages[0]!.seo.image = "http://x/y.png";
    d.pages[0]!.seo.description = '"><script>alert(1)</script>';
    const h = headTags(d, d.pages[0]!, { siteUrl: URL, isDemo: false });
    expect(h).not.toContain("og:image");
    expect(h).toContain(`<meta name="twitter:card" content="summary">`);
    expect(h).toContain(`<meta property="og:site_name" content="A &amp; B">`);
    expect(h).not.toContain("<script>");
    expect(h).toContain("&quot;&gt;&lt;script&gt;");
  });
});

describe("faviconTag", () => {
  it("links an uploaded favicon with a type from its extension", () => {
    const d = createStarterSite("Cafe");
    d.favicon = MEDIA;
    expect(faviconTag(d)).toBe(`<link rel="icon" type="image/webp" href="/media/0123456789abcdef01234567-480.webp">`);
    d.favicon = "/media/0123456789abcdef01234567-960.jpg";
    expect(faviconTag(d)).toContain('type="image/jpeg"');
    d.favicon = "/media/0123456789abcdef01234567-960.gif";
    expect(faviconTag(d)).toContain('type="image/gif"');
  });

  it("uses the smallest stored variant: 480 for wider originals, the original otherwise", () => {
    const d = createStarterSite("Cafe");
    d.favicon = "/media/0123456789abcdef01234567-2400.jpg";
    expect(faviconTag(d)).toContain('href="/media/0123456789abcdef01234567-480.jpg"');
    d.favicon = "/media/0123456789abcdef01234567-320.jpg";
    expect(faviconTag(d)).toContain('href="/media/0123456789abcdef01234567-320.jpg"');
  });

  it("falls back to the monogram for unsafe or missing favicons", () => {
    const d = createStarterSite("cafe");
    for (const f of [undefined, "javascript:alert(1)", "https://x/y.png"]) {
      d.favicon = f;
      expect(faviconTag(d)).toMatch(/^<link rel="icon" type="image\/svg\+xml" href="\/assets\/favicon\.[0-9a-f]{8}\.svg">$/);
      expect(faviconTag(d)).not.toContain("javascript");
    }
  });
});

describe("monogram favicon in renderSite", () => {
  const find = (files: { path: string }[]) => files.find((f) => /^assets\/favicon\.[0-9a-f]{8}\.svg$/.test(f.path)) as
    | { path: string; contentType: string; body: string }
    | undefined;

  it("is published with the first letter, the accent and the radius", () => {
    const files = renderSite(createStarterSite("cafe"), { isDemo: false, fontBytes, siteUrl: URL });
    const svg = find(files)!;
    expect(svg.contentType).toBe("image/svg+xml");
    expect(svg.body).toContain(">C<");
    expect(svg.body).toContain("#3442C9");
    expect(svg.body).toContain('rx="14"');
    const html = files.find((f) => f.path === "index.html")!.body as string;
    expect(html).toContain(`href="/${svg.path}"`);
  });

  it("uses W for names without a leading letter and escapes nothing unsafe", () => {
    for (const name of ["  ", "123 Cafe", "<b>"]) {
      const d = createStarterSite("x");
      d.name = name;
      const svg = find(renderSite(d, { isDemo: false, fontBytes, siteUrl: URL }))!;
      expect(svg.body).toContain(">W<");
    }
    const d = createStarterSite("x");
    d.name = "  élan";
    expect(find(renderSite(d, { isDemo: false, fontBytes, siteUrl: URL }))!.body).toContain(">É<");
  });

  it("is not generated when an uploaded favicon is used", () => {
    const d = createStarterSite("Cafe");
    d.favicon = MEDIA;
    const files = renderSite(d, { isDemo: false, fontBytes, siteUrl: URL });
    expect(find(files)).toBeUndefined();
    expect(files.find((f) => f.path === "index.html")!.body).toContain(`<link rel="icon" type="image/webp" href="/media/0123456789abcdef01234567-480.webp">`);
  });

  it("gives the 404 page a favicon but no canonical or Open Graph tags", () => {
    const files = renderSite(createStarterSite("Cafe"), { isDemo: false, fontBytes, siteUrl: URL });
    const nf = files.find((f) => f.path === "404.html")!.body as string;
    expect(nf).toContain('rel="icon"');
    expect(nf).not.toContain("canonical");
    expect(nf).not.toContain("og:");
  });
});

describe("robots.txt and sitemap.xml", () => {
  it("disallows everything for demo sites", () => {
    expect(robotsTxt(URL, true)).toBe("User-agent: *\nDisallow: /\n");
  });

  it("points real sites at the sitemap", () => {
    const r = robotsTxt(URL, false);
    expect(r).toContain("User-agent: *\n");
    expect(r).toContain("Disallow: /_webfy/\n");
    expect(r).toContain(`Sitemap: ${URL}/sitemap.xml\n`);
  });

  it("lists every page once, escaped", () => {
    const d = createStarterSite("Cafe");
    const xml = sitemapXml(d, URL);
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml.match(/<loc>/g)).toHaveLength(2);
    expect(xml).toContain("<loc>https://cafe.example.com/</loc>");
    expect(xml).toContain("<loc>https://cafe.example.com/about/</loc>");
    expect(sitemapXml(d, "https://a.example.com/?a=1&b=2")).toContain("&amp;");
  });

  it("is published, without the form-sent page; demo gets robots only", () => {
    const d = createStarterSite("Cafe");
    d.pages[0]!.sections.push({ id: "f", type: "form", variant: "simple", props: { ...SECTION_TYPES.form.defaultProps } });
    const files = renderSite(d, { isDemo: false, fontBytes, siteUrl: URL });
    const robots = files.find((f) => f.path === "robots.txt")!;
    expect(robots.contentType).toBe("text/plain; charset=utf-8");
    const sm = files.find((f) => f.path === "sitemap.xml")!;
    expect(sm.contentType).toBe("application/xml; charset=utf-8");
    expect(sm.body as string).not.toContain("_webfy");
    const sent = files.find((f) => f.path === "_webfy/sent/index.html")!.body as string;
    expect(sent).not.toContain("canonical");
    const demo = renderSite(d, { isDemo: true, fontBytes, siteUrl: URL });
    expect(demo.some((f) => f.path === "robots.txt")).toBe(true);
    expect(demo.some((f) => f.path === "sitemap.xml")).toBe(false);
    expect(demo.find((f) => f.path === "robots.txt")!.body).toBe("User-agent: *\nDisallow: /\n");
  });
});
