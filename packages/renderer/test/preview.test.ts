import { describe, it, expect } from "vitest";
import { createStarterSite } from "@webfy/schema";
import type { SiteDocument } from "@webfy/schema";
import { renderPreviewParts, renderPreviewHtml, renderSectionSafe, makeRenderContext, SECTION_TYPES, PREVIEW_CSS } from "../src/index";

const starter = () => createStarterSite("Acme");
const withSections = (doc: SiteDocument, fn: (s: SiteDocument["pages"][number]["sections"]) => void) => {
  const copy = structuredClone(doc);
  fn(copy.pages[0]!.sections);
  return copy;
};

describe("preview rendering", () => {
  it("renders one part per section of the starter home page", () => {
    const doc = starter();
    const parts = renderPreviewParts(doc, doc.pages[0]!.id);
    expect(parts.sections.map((s) => s.id)).toEqual(doc.pages[0]!.sections.map((s) => s.id));
    expect(parts.sections).toHaveLength(4);
    for (const s of parts.sections) expect(s.html).toContain(`data-wf-section="${s.id}"`);
  });

  it("falls back to the first page for an unknown id", () => {
    const doc = starter();
    expect(renderPreviewParts(doc, "nope").sections.map((s) => s.id)).toEqual(doc.pages[0]!.sections.map((s) => s.id));
  });

  it("renders a placeholder for invalid props and keeps the others", () => {
    const doc = withSections(starter(), (s) => {
      const hero = s.find((x) => x.type === "hero")!;
      hero.props = {};
    });
    const hero = doc.pages[0]!.sections.find((x) => x.type === "hero")!;
    const parts = renderPreviewParts(doc, doc.pages[0]!.id);
    expect(parts.sections).toHaveLength(4);
    const part = parts.sections.find((p) => p.id === hero.id)!;
    expect(part.html).toContain('class="wf-section wf-invalid"');
    expect(part.html).toContain('data-wf-invalid="invalid_props"');
    expect(part.html).toContain("This section has invalid settings. Select it to fix them.");
    expect(part.html.match(/data-wf-section=/g)).toHaveLength(1);
    expect(parts.sections.filter((p) => !p.html.includes("wf-invalid"))).toHaveLength(3);
  });

  it("renders a placeholder for an unknown type, escaped", () => {
    const doc = withSections(starter(), (s) => {
      s.push({ id: 'x"<b>', type: "<i>weird", variant: "", props: {}, style: {} } as never);
    });
    const parts = renderPreviewParts(doc, doc.pages[0]!.id);
    const html = parts.sections[parts.sections.length - 1]!.html;
    expect(html).toContain('data-wf-invalid="unknown_section"');
    expect(html).toContain("Unknown section &quot;&lt;i&gt;weird&quot;");
    expect(html).not.toContain("<i>");
    expect(html).not.toContain("<b>");
    expect(html.match(/data-wf-section=/g)).toHaveLength(1);
  });

  it("renderSectionSafe rethrows nothing for valid sections", () => {
    const doc = starter();
    const ctx = makeRenderContext(doc, doc.pages[0]!, { isDemo: false, mode: "preview" });
    expect(renderSectionSafe(doc.pages[0]!.sections[0]!, ctx)).toContain("data-wf-section");
  });

  it("full html has CSP, no script and no site.js", () => {
    const doc = starter();
    const html = renderPreviewHtml(doc, doc.pages[0]!.id);
    expect(html).toContain('<meta http-equiv="Content-Security-Policy" content="script-src \'none\'">');
    expect(html).toContain('name="viewport"');
    expect(html).toContain("<style data-wf-preview-css>");
    expect(html).toContain("<main data-wf-preview-main>");
    expect(html).not.toContain("<script");
    expect(html).not.toContain("site.js");
  });

  it("renders a document with duplicate page slugs", () => {
    const doc = starter();
    doc.pages[0]!.slug = "";
    doc.pages[1]!.slug = "";
    expect(renderPreviewParts(doc, doc.pages[1]!.id).sections.length).toBeGreaterThan(0);
  });

  it("css contains every section css and the preview css", () => {
    const doc = starter();
    const { css } = renderPreviewParts(doc, doc.pages[0]!.id);
    for (const def of Object.values(SECTION_TYPES)) expect(css).toContain(def.css);
    expect(css).toContain(PREVIEW_CSS);
    expect(css).toContain(".wf-bg-surface");
    expect(css).not.toContain("wf-demo-badge");
  });

  it("scales the selection and hover outlines by --wf-ed-scale, and the hover outline is clearly visible", () => {
    expect(PREVIEW_CSS).toMatch(/\[data-wf-selected\]\{outline:calc\(2px \/ var\(--wf-ed-scale, 1\)\) solid #4F6BFF/);
    expect(PREVIEW_CSS).toMatch(/\[data-wf-section\]:hover\{outline:calc\(2px \/ var\(--wf-ed-scale, 1\)\) solid rgba\(79,107,255,\.7\)/);
  });

  it("keeps an emptied inline field clickable", () => {
    expect(PREVIEW_CSS).toMatch(/\[data-wf-field\]:empty\{[^}]*min-height:/);
  });

  it("keeps hostile text escaped", () => {
    const doc = withSections(starter(), (s) => {
      const hero = s.find((x) => x.type === "hero")!;
      hero.props = { ...(hero.props as object), title: "<img src=x onerror=alert(1)>" };
    });
    const html = renderPreviewParts(doc, doc.pages[0]!.id).sections.map((p) => p.html).join("");
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
  });
});
