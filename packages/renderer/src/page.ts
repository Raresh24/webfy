import type { Page, SiteDocument } from "@webfy/schema";
import { escapeAttr, escapeHtml } from "./escape";
import { renderSection } from "./sections/index";
import { makeRenderContext } from "./types";

export const DEMO_BADGE_TEXT = "Made with Webfy · demo";

/** Styles for the demo badge and the 404 page; served from the CSS file (no inline styles). */
export const DEMO_BADGE_CSS = `.wf-demo-badge{position:fixed;right:12px;bottom:12px;z-index:50;padding:6px 12px;border-radius:999px;background:var(--color-text);color:var(--color-bg);font:600 12px/1.2 var(--font-body);letter-spacing:.01em;opacity:.92;pointer-events:none}`;

export const NOT_FOUND_CSS = `.wf-404{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.25rem;padding:2rem;text-align:center}.wf-404 h1{margin:0;font-family:var(--font-heading);font-weight:var(--heading-weight);letter-spacing:var(--heading-tracking);font-size:clamp(2rem,6vw,3.25rem)}.wf-404 a{color:var(--color-accent);font-weight:600}`;

export interface HeadAssets {
  css: string;
  js: string | null;
}

function shell(opts: {
  title: string;
  description?: string;
  isDemo: boolean;
  assets: HeadAssets;
  body: string;
  headExtra?: string;
}): string {
  const { title, description, isDemo, assets, body, headExtra } = opts;
  const head = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1">`,
    `<title>${escapeHtml(title)}</title>`,
    description ? `<meta name="description" content="${escapeAttr(description)}">` : "",
    isDemo ? `<meta name="robots" content="noindex">` : "",
    headExtra ?? "",
    `<link rel="stylesheet" href="/${escapeAttr(assets.css)}">`,
    assets.js ? `<script src="/${escapeAttr(assets.js)}" defer></script>` : "",
  ]
    .filter(Boolean)
    .join("");
  const badge = isDemo ? `<div class="wf-demo-badge">${escapeHtml(DEMO_BADGE_TEXT)}</div>` : "";
  return `<!doctype html><html lang="en"><head>${head}</head><body>${body}${badge}</body></html>`;
}

export function pageTitle(site: SiteDocument, page: Page): string {
  return page.slug === "" ? site.name : `${page.title} · ${site.name}`;
}

/** `headExtra` is trusted, pre-escaped head markup (SEO tags, favicon); the editor preview passes none. */
export interface PageOpts {
  isDemo: boolean;
  assets: HeadAssets;
  headExtra?: string;
}

export function renderPageHtml(site: SiteDocument, page: Page, opts: PageOpts): string {
  const ctx = makeRenderContext(site, page, { isDemo: opts.isDemo });
  const body = page.sections.map((s) => renderSection(s, ctx)).join("\n");
  return shell({
    title: pageTitle(site, page),
    description: page.seo.description?.trim() || undefined,
    isDemo: opts.isDemo,
    assets: opts.assets,
    headExtra: opts.headExtra,
    body: `<main>${body}</main>`,
  });
}

export function renderNotFoundHtml(site: SiteDocument, opts: PageOpts): string {
  return shell({
    title: `Page not found · ${site.name}`,
    isDemo: opts.isDemo,
    assets: opts.assets,
    headExtra: opts.headExtra,
    body: `<main class="wf-404"><h1>Page not found</h1><a href="/">Back to home</a></main>`,
  });
}

export function renderFormSentHtml(site: SiteDocument, opts: PageOpts): string {
  return shell({
    title: `Message sent · ${site.name}`,
    isDemo: opts.isDemo,
    assets: opts.assets,
    headExtra: opts.headExtra,
    body: `<main class="wf-404"><h1>Thanks, your message was sent.</h1><a href="/">Back to the site</a></main>`,
  });
}
