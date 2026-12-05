import { describe, it, expect } from "vitest";
import { createStarterSite, type Section } from "@webfy/schema";
import { SECTION_TYPES, renderSection, renderPreviewParts, makeRenderContext, parseVideoUrl } from "../src/index";

const site = createStarterSite("Acme");
const home = site.pages[0]!;
const pub = makeRenderContext(site, home, { isDemo: false });
const prev = makeRenderContext(site, home, { isDemo: false, mode: "preview" });
const sec = (variant: string, props: unknown): Section => ({ id: "v1", type: "video", variant, props: props as Record<string, unknown> });
const def = SECTION_TYPES.video;
const YT = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

describe("parseVideoUrl", () => {
  const yt = (id = "dQw4w9WgXcQ") => ({
    provider: "youtube",
    id,
    embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
    posterUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  });
  it.each([
    "https://youtu.be/dQw4w9WgXcQ?t=42",
    "https://www.youtube.com/shorts/dQw4w9WgXcQ",
    "https://m.youtube.com/watch?v=dQw4w9WgXcQ&list=PL1",
    "https://youtube.com/watch?v=dQw4w9WgXcQ",
    "https://www.youtube.com/embed/dQw4w9WgXcQ",
    "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    "http://youtu.be/dQw4w9WgXcQ",
  ])("parses %s", (u) => expect(parseVideoUrl(u)).toEqual(yt()));
  it("parses vimeo", () => {
    const want = { provider: "vimeo", id: "123456789", embedUrl: "https://player.vimeo.com/video/123456789?dnt=1", posterUrl: null };
    expect(parseVideoUrl("https://vimeo.com/123456789")).toEqual(want);
    expect(parseVideoUrl("https://player.vimeo.com/video/123456789")).toEqual(want);
  });
  it("parses vimeo links that ignore unrelated query params", () => {
    expect(parseVideoUrl("https://vimeo.com/123456789?foo=bar")).toEqual({
      provider: "vimeo",
      id: "123456789",
      embedUrl: "https://player.vimeo.com/video/123456789?dnt=1",
      posterUrl: null,
    });
  });
  it("parses unlisted vimeo links with a hash", () => {
    const want = {
      provider: "vimeo",
      id: "123456789",
      embedUrl: "https://player.vimeo.com/video/123456789?h=abcdef123&dnt=1",
      posterUrl: null,
    };
    expect(parseVideoUrl("https://vimeo.com/123456789/abcdef123")).toEqual(want);
    expect(parseVideoUrl("https://vimeo.com/123456789?h=abcdef123")).toEqual(want);
    expect(parseVideoUrl("https://player.vimeo.com/video/123456789?h=abcdef123")).toEqual(want);
  });
  it.each([
    "https://vimeo.com/123/ZZZ",
    "https://vimeo.com/123/abcde",
    "https://vimeo.com/123/abcdef0123456789abcdef0",
    "https://vimeo.com/123?h=<script>",
    "https://vimeo.com/123?h=",
    "https://player.vimeo.com/video/123?h=ABCDEF",
  ])("rejects an invalid vimeo hash in %s", (u) => expect(parseVideoUrl(u)).toBeNull());
  it.each([
    "https://www.youtube.com/playlist?list=PL1",
    "javascript:alert(1)",
    "https://evil.com/watch?v=dQw4w9WgXcQ",
    "https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ",
    "https://www.youtube.com/watch?v=short",
    "https://www.youtube.com/watch?v=dQw4w9WgXcQx",
    "https://vimeo.com/abc",
    "https://vimeo.com/123/abcdef/extra",
    "https://player.vimeo.com/video/123/abcdef",
    "ftp://youtu.be/dQw4w9WgXcQ",
    "not a url",
    "",
  ])("rejects %s", (u) => expect(parseVideoUrl(u)).toBeNull());
});

describe("video section", () => {
  it("has label, variants and fields", () => {
    expect(def.label).toBe("Video");
    expect([...def.variants]).toEqual(["contained", "wide", "split"]);
  });
  it("rejects a playlist url with the message", () => {
    const r = def.propsSchema.safeParse({ url: "https://www.youtube.com/playlist?list=PL1", title: "t" });
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error?.issues)).toContain("Use a YouTube or Vimeo video link.");
    expect(def.propsSchema.safeParse({ url: YT, title: "t" }).success).toBe(true);
  });
  it("requires a title that is not just spaces", () => {
    expect(def.propsSchema.safeParse({ url: YT, title: "   " }).success).toBe(false);
    const r = def.propsSchema.safeParse({ url: YT, title: "  Demo  " });
    expect(r.success && r.data.title).toBe("Demo");
  });
  it("preview shows the invalid placeholder for a bad url", () => {
    const parts = renderPreviewParts({ ...site, pages: [{ ...home, sections: [sec("contained", { url: "https://www.youtube.com/playlist?list=PL1", title: "t" })] }] }, home.slug);
    expect(JSON.stringify(parts)).toContain("wf-invalid");
  });
  for (const v of ["contained", "wide", "split"]) {
    it(`${v} renders one root with an iframe on publish`, () => {
      const html = renderSection(sec(v, { url: YT, title: 'A "demo" <b>', heading: "Watch" }), pub);
      expect(html).toMatch(new RegExp(`^<section [^>]*class="[^"]*wf-video--${v}[ "]`));
      expect(html.match(/<section/g)).toHaveLength(1);
      expect(html).toContain('<iframe src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"');
      expect(html).toContain('title="A &quot;demo&quot; &lt;b&gt;"');
      expect(html).toContain('loading="lazy"');
      expect(html).toContain('referrerpolicy="strict-origin-when-cross-origin"');
      expect(html).toContain("allowfullscreen");
      expect(html).not.toContain("data-wf-field");
      expect(html).not.toContain("style=");
    });
  }
  it("preview never has an iframe and shows the poster", () => {
    const html = renderSection(sec("contained", { url: YT, title: "Demo", heading: "Watch", text: "Hi" }), prev);
    expect(html).not.toContain("<iframe");
    expect(html).toContain('<img class="wf-video__poster" src="https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg" alt=""');
    expect(html).toContain("The video plays on the published site.");
    expect(html).toContain('data-wf-field="heading"');
    expect(html).toContain('data-wf-field="text"');
  });
  it("vimeo preview uses a neutral frame without an img", () => {
    const html = renderSection(sec("wide", { url: "https://vimeo.com/123456789", title: "Demo" }), prev);
    expect(html).not.toContain("<iframe");
    expect(html).not.toContain("<img");
    expect(html).toContain("The video plays on the published site.");
    expect(renderSection(sec("wide", { url: "https://vimeo.com/123456789", title: "Demo" }), pub)).toContain(
      'src="https://player.vimeo.com/video/123456789?dnt=1"',
    );
  });
});
