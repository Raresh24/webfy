import type { Section, SiteDocument } from "@webfy/schema";
import { escapeAttr, escapeHtml } from "./escape";
import { renderSection } from "./sections/index";
import type { FontFace } from "./fonts";
import { renderSiteCss } from "./site";
import { RenderError, makeRenderContext, type RenderContext } from "./types";

/**
 * The editor scales the preview iframe down to fit; `--wf-ed-scale` (set on the preview document's root
 * element from the parent, through the CSSOM) is that factor, so outlines keep their on-screen thickness.
 * Editor-only: it never appears in published HTML.
 */
export const PREVIEW_CSS = `[data-wf-section]{cursor:default}
@media (hover:hover){[data-wf-section]:hover{outline:calc(2px / var(--wf-ed-scale, 1)) solid rgba(79,107,255,.7);outline-offset:calc(-2px / var(--wf-ed-scale, 1))}}
[data-wf-selected]{outline:calc(2px / var(--wf-ed-scale, 1)) solid #4F6BFF;outline-offset:calc(-2px / var(--wf-ed-scale, 1))}
[data-wf-item],[data-wf-item] *{cursor:grab}
@media (min-width:900px){[data-wf-field],[data-wf-field] *,[data-wf-box]{cursor:grab}.wf-navbar__panel [data-wf-field]{cursor:default}}
[data-wf-field]:empty{min-height:1lh;min-width:2ch}
a[data-wf-field]:empty,span[data-wf-field]:empty{display:inline-block}
html{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:manipulation}
[contenteditable],[contenteditable] *{cursor:text}
[contenteditable],[contenteditable] *{-webkit-user-select:text;user-select:text}
[contenteditable]{outline:calc(2px / var(--wf-ed-scale, 1)) solid #4F6BFF;outline-offset:calc(3px / var(--wf-ed-scale, 1))}
[data-wf-busy],[data-wf-busy] *{cursor:grabbing!important}
[data-wf-busy] [data-wf-section]:not([data-wf-selected]):hover{outline:none}
[data-wf-drag]{transition:none!important}
[data-wf-drag="move"],[data-wf-drag="item"]{position:relative;z-index:20}
[data-wf-drag="item"]{opacity:.9;box-shadow:0 1rem 2.5rem rgba(20,23,28,.3)}
[data-wf-drag="section"]{opacity:.45}
.wf-invalid{padding:2.5rem 1.5rem;text-align:center;color:#5b6070;font:500 14px/1.5 system-ui,sans-serif;background:repeating-linear-gradient(135deg,#f3f4f8,#f3f4f8 12px,#e9ebf2 12px,#e9ebf2 24px)}
.wf-invalid p{margin:0}
html{scroll-behavior:auto}
.wf-navbar{position:relative}
:where(a:not([href])){text-decoration:underline;cursor:default}`;

function invalidMessage(err: RenderError, section: Section): string {
  return err.code === "invalid_props"
    ? "This section has invalid settings. Select it to fix them."
    : `Unknown section "${section.type}"`;
}

/** Like renderSection, but a RenderError becomes a selectable placeholder instead of throwing. */
export function renderSectionSafe(section: Section, ctx: RenderContext): string {
  try {
    return renderSection(section, ctx);
  } catch (err) {
    if (!(err instanceof RenderError)) throw err;
    return `<section class="wf-section wf-invalid" data-wf-section="${escapeAttr(section.id)}" data-wf-invalid="${escapeAttr(err.code)}"><div class="wf-container"><p>${escapeHtml(invalidMessage(err, section))}</p></div></section>`;
  }
}

/**
 * Rename every attribute that can navigate, so a click in the preview has nowhere to go: the address stays
 * readable as `data-wf-href` (and so on). Only tags are rewritten. Renderer output always escapes `<`, `>` and
 * quotes in text and attribute values, so ` href="` inside a tag is always an attribute.
 */
export function inertHtml(html: string): string {
  return html.replace(/<[a-zA-Z][^>]*>/g, (tag) => tag.replace(/(\s)(href|action|formaction|target)="/g, '$1data-wf-$2="'));
}

export interface PreviewParts {
  css: string;
  sections: { id: string; html: string }[];
}

export interface PreviewOptions {
  /** Base URL that `/media/{file}` image sources are served from in the editor. */
  mediaBase?: string;
  /** URL of a self-hosted font face; defaults to its published path. */
  fontUrl?: (face: FontFace) => string;
}

export function renderPreviewParts(doc: SiteDocument, pageId: string, opts: PreviewOptions = {}): PreviewParts {
  const page = doc.pages.find((p) => p.id === pageId) ?? doc.pages[0];
  const css = [renderSiteCss(doc, { isDemo: false, allSections: true, fontUrl: opts.fontUrl }), PREVIEW_CSS].join("\n");
  if (!page) return { css, sections: [] };
  const ctx = makeRenderContext(doc, page, { isDemo: false, mode: "preview", mediaBase: opts.mediaBase });
  return { css, sections: page.sections.map((s) => ({ id: s.id, html: inertHtml(renderSectionSafe(s, ctx)) })) };
}

export function renderPreviewHtml(doc: SiteDocument, pageId: string, opts: PreviewOptions = {}): string {
  const { css, sections } = renderPreviewParts(doc, pageId, opts);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="script-src 'none'"><meta name="viewport" content="width=device-width, initial-scale=1"><style data-wf-preview-css>${css}</style></head><body><main data-wf-preview-main>${sections.map((s) => s.html).join("\n")}</main></body></html>`;
}
