import { describe, it, expect } from "vitest";
import { createStarterSite } from "@webfy/schema";
import { imageHtml, makeRenderContext, safeImageSrc } from "../src/index";

const site = createStarterSite("Acme");
const page = site.pages[0]!;
const ctx = makeRenderContext(site, page, { isDemo: false });
const id = "b".repeat(24);
const opts = { cls: "wf-x", sizes: "100vw" };

describe("imageHtml", () => {
  it("rejects hostile sources", () => {
    for (const src of [
      "javascript:alert(1)",
      "//evil.com/x.png",
      "/media/../secret",
      "data:image/svg+xml,<svg/>",
      "http://x/y.png",
      `/media/${"A".repeat(24)}-480.webp`,
    ]) {
      expect(safeImageSrc(src)).toBeNull();
      expect(imageHtml({ src, alt: "a" }, ctx, opts)).toBe("");
    }
    expect(imageHtml(undefined, ctx, opts)).toBe("");
  });
  it("renders external images without srcset", () => {
    const html = imageHtml({ src: "https://images.example.com/a.jpg", alt: "A", widths: [480] }, ctx, opts);
    expect(html).toContain('src="https://images.example.com/a.jpg"');
    expect(html).not.toContain("srcset");
  });
  it("drops widths whose file name the server would not accept", () => {
    const html = imageHtml({ src: `/media/${id}-960.webp`, alt: "A", widths: [1, 480, 999999, 960] }, ctx, opts);
    expect(html).toContain(`srcset="/media/${id}-480.webp 480w, /media/${id}-960.webp 960w"`);
    expect(html).not.toContain("-1.webp");
    expect(html).not.toContain("999999");
  });
  it("renders media images with srcset", () => {
    const html = imageHtml({ src: `/media/${id}-960.webp`, alt: "A", width: 960, height: 540, widths: [480, 960] }, ctx, opts);
    expect(html).toContain(`srcset="/media/${id}-480.webp 480w, /media/${id}-960.webp 960w"`);
    expect(html).toContain('sizes="100vw"');
    expect(html).toContain('width="960"');
    expect(html).toContain('height="540"');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('decoding="async"');
    expect(imageHtml({ src: `/media/${id}-960.webp`, alt: "A" }, ctx, { ...opts, eager: true })).not.toContain("loading=");
  });
  it("maps urls through mediaBase in preview", () => {
    const base = "https://api.test/media/site1";
    const pctx = makeRenderContext(site, page, { isDemo: false, mode: "preview", mediaBase: base });
    const html = imageHtml({ src: `/media/${id}-960.webp`, alt: "A", widths: [480, 960] }, pctx, opts);
    expect(html).toContain(`src="${base}/${id}-960.webp"`);
    expect(html).toContain(`${base}/${id}-480.webp 480w`);
    expect(html).not.toContain('"/media/');
  });
  it("escapes alt", () => {
    expect(imageHtml({ src: "https://a.test/x.jpg", alt: `"<>&` }, ctx, opts)).toContain('alt="&quot;&lt;&gt;&amp;"');
  });
});
