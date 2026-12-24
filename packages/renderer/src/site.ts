import { SiteDocumentSchema, type SiteDocument } from "@webfy/schema";
import { BASE_CSS, HERO_EDITORIAL_CSS, TEXT_EDITORIAL_CSS } from "./css";
import { elementCss } from "./elements";
import { fontAssetPath, fontFaceRules, siteFontFaces, type FontFace } from "./fonts";
import { sha256Hex } from "./hash";
import { faviconAsset, faviconTag, headTags, robotsTxt, sitemapXml } from "./seo";
import { POINTER_CSS, siteJs } from "./js";
import { DEMO_BADGE_CSS, NOT_FOUND_CSS, renderFormSentHtml, renderNotFoundHtml, renderPageHtml } from "./page";
import { SECTION_TYPES, isSectionType } from "./sections/index";
import { STYLE_CSS, sectionBackground } from "./style";
import { lookCss, pagePackCss, usesPointer } from "./looks";
import { themeCss } from "./theme";

export interface RenderedFile {
  path: string;
  contentType: string;
  body: string | Uint8Array;
}

function hashed(base: string, ext: string, body: string): string {
  return `assets/${base}.${sha256Hex(body).slice(0, 8)}.${ext}`;
}

/** The site stylesheet: theme, base, the sections in use, and section styles only when a section uses one. */
export function renderSiteCss(
  doc: SiteDocument,
  opts: { isDemo: boolean; allSections?: boolean; fontUrl?: (face: FontFace) => string },
): string {
  const used = new Set<string>();
  let usesBackground = false;
  const editorial = new Set<string>();
  for (const page of doc.pages) {
    for (const s of page.sections) {
      if (isSectionType(s.type)) {
        used.add(s.type);
        if (s.variant === "editorial") editorial.add(s.type);
        if (sectionBackground(s.style) !== "default") usesBackground = true;
      }
    }
  }
  if (opts.allSections) {
    for (const type of Object.keys(SECTION_TYPES)) used.add(type);
    usesBackground = true;
    editorial.add("hero").add("text");
  }
  const fontUrl = opts.fontUrl ?? ((face: FontFace) => "/" + fontAssetPath(face));
  return [
    fontFaceRules(siteFontFaces(doc), fontUrl),
    themeCss(doc.theme),
    BASE_CSS,
    ...Object.values(SECTION_TYPES)
      .filter((def) => used.has(def.type))
      .map((def) => def.css),
    editorial.has("hero") ? HERO_EDITORIAL_CSS : "",
    editorial.has("text") ? TEXT_EDITORIAL_CSS : "",
    usesBackground ? STYLE_CSS : "",
    usesPointer(doc) ? POINTER_CSS : "",
    pagePackCss(doc),
    lookCss(doc),
    elementCss(doc),
    NOT_FOUND_CSS,
    opts.isDemo ? DEMO_BADGE_CSS : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Render a validated site document to the static files that get published. Throws RenderError on bad sections.
 * `fontBytes` supplies the woff2 bytes of a font file (`@webfy/fonts/data`); it is injected so the editor bundle,
 * which also imports the renderer, never carries the font data.
 */
export function renderSite(
  doc: SiteDocument,
  opts: { isDemo: boolean; fontBytes: (file: string) => Uint8Array; siteUrl: string },
): RenderedFile[] {
  const hasNavbar = doc.pages.some((page) => page.sections.some((s) => s.type === "navbar"));
  const css = renderSiteCss(doc, { isDemo: opts.isDemo });
  const cssPath = hashed("site", "css", css);
  const hasGallery = doc.pages.some((page) => page.sections.some((s) => s.type === "gallery"));
  const hasForm = doc.pages.some((page) => page.sections.some((s) => s.type === "form"));
  const js = siteJs({ menu: hasNavbar, gallery: hasGallery, form: hasForm, pointer: usesPointer(doc) });
  const jsPath = js === null ? null : hashed("site", "js", js);
  const assets = { css: cssPath, js: jsPath };
  const siteUrl = opts.siteUrl.replace(/\/+$/, "");
  const icon = faviconTag(doc);

  const files: RenderedFile[] = doc.pages.map((page) => ({
    path: page.slug === "" ? "index.html" : `${page.slug}/index.html`,
    contentType: "text/html; charset=utf-8",
    body: renderPageHtml(doc, page, {
      isDemo: opts.isDemo,
      assets,
      headExtra: headTags(doc, page, { siteUrl, isDemo: opts.isDemo }) + icon,
    }),
  }));
  files.push({
    path: "404.html",
    contentType: "text/html; charset=utf-8",
    body: renderNotFoundHtml(doc, { isDemo: opts.isDemo, assets, headExtra: icon }),
  });
  if (hasForm) {
    files.push({
      path: "_webfy/sent/index.html",
      contentType: "text/html; charset=utf-8",
      body: renderFormSentHtml(doc, { isDemo: opts.isDemo, assets, headExtra: icon }),
    });
  }
  const favicon = faviconAsset(doc);
  if (favicon) files.push({ path: favicon.path, contentType: "image/svg+xml", body: favicon.body });
  files.push({ path: "robots.txt", contentType: "text/plain; charset=utf-8", body: robotsTxt(siteUrl, opts.isDemo) });
  if (!opts.isDemo) {
    files.push({ path: "sitemap.xml", contentType: "application/xml; charset=utf-8", body: sitemapXml(doc, siteUrl) });
  }
  files.push({ path: cssPath, contentType: "text/css; charset=utf-8", body: css });
  if (jsPath && js !== null) files.push({ path: jsPath, contentType: "text/javascript; charset=utf-8", body: js });
  // A stand-in face may share its file with another family: publish each file once.
  const fontPaths = new Set<string>();
  for (const face of siteFontFaces(doc)) {
    const path = fontAssetPath(face);
    if (fontPaths.has(path)) continue;
    fontPaths.add(path);
    files.push({ path, contentType: "font/woff2", body: opts.fontBytes(face.file) });
  }
  return files;
}

export interface PublishError {
  path: string;
  message: string;
}

export type ValidateResult = { ok: true; doc: SiteDocument } | { ok: false; errors: PublishError[] };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Schema parse plus a props check of every section; reports every problem, not just the first. */
export function validateForPublish(input: unknown): ValidateResult {
  const parsed = SiteDocumentSchema.safeParse(input);
  const errors: PublishError[] = [];
  const seen = new Set<string>();
  const add = (path: string, message: string) => {
    const key = `${path}\u0000${message}`;
    if (!seen.has(key)) {
      seen.add(key);
      errors.push({ path, message });
    }
  };
  if (!parsed.success) {
    for (const i of parsed.error.issues) add(i.path.map(String).join("."), i.message);
  }
  const pages = isObj(input) && Array.isArray(input.pages) ? input.pages : [];
  pages.forEach((page, pi) => {
    const sections = isObj(page) && Array.isArray(page.sections) ? page.sections : [];
    sections.forEach((section, si) => {
      if (!isObj(section) || typeof section.type !== "string") return;
      const base = `pages.${pi}.sections.${si}`;
      if (!isSectionType(section.type)) {
        add(`${base}.type`, `Unknown section type "${section.type}"`);
        return;
      }
      const res = SECTION_TYPES[section.type].propsSchema.safeParse(section.props);
      if (!res.success) {
        const detail = res.error.issues
          .map((i) => (i.path.length ? `${i.path.map(String).join(".")}: ${i.message}` : i.message))
          .join("; ");
        add(`${base}.props`, detail);
      }
    });
  });
  if (errors.length === 0 && parsed.success) return { ok: true, doc: parsed.data };
  if (errors.length === 0) add("", "Invalid site document");
  return { ok: false, errors };
}
