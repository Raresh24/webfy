import { SiteDocumentSchema, type SiteDocument } from "@webfy/schema";
import { BASE_CSS } from "./css";
import { sha256Hex } from "./hash";
import { DEMO_BADGE_CSS, NOT_FOUND_CSS, renderNotFoundHtml, renderPageHtml } from "./page";
import { SECTION_TYPES, isSectionType } from "./sections/index";
import { STYLE_CSS, sectionBackground } from "./style";
import { themeCss } from "./theme";

export interface RenderedFile {
  path: string;
  contentType: string;
  body: string;
}

/** Enhances the no-JS `<details>` menu: aria-expanded, close on link click, Escape and outside click. */
export const SITE_JS = `(function(){
var menus=document.querySelectorAll("details[data-wf-menu]");
function sync(m){var s=m.querySelector("summary");if(s)s.setAttribute("aria-expanded",m.open?"true":"false");}
function close(m){if(m.open){m.open=false;sync(m);}}
menus.forEach(function(m){
sync(m);
m.addEventListener("toggle",function(){sync(m);});
m.addEventListener("click",function(e){var t=e.target;if(t&&t.closest&&t.closest("a"))close(m);});
});
document.addEventListener("keydown",function(e){if(e.key==="Escape"){menus.forEach(function(m){if(m.open){close(m);var s=m.querySelector("summary");if(s)s.focus();}});}});
document.addEventListener("click",function(e){menus.forEach(function(m){if(m.open&&!m.contains(e.target))close(m);});});
})();
`;

function hashed(base: string, ext: string, body: string): string {
  return `assets/${base}.${sha256Hex(body).slice(0, 8)}.${ext}`;
}

/** The site stylesheet: theme, base, the sections in use, and section styles only when a section uses one. */
export function renderSiteCss(doc: SiteDocument, opts: { isDemo: boolean; allSections?: boolean }): string {
  const used = new Set<string>();
  let usesBackground = false;
  for (const page of doc.pages) {
    for (const s of page.sections) {
      if (isSectionType(s.type)) {
        used.add(s.type);
        if (sectionBackground(s.style) !== "default") usesBackground = true;
      }
    }
  }
  if (opts.allSections) {
    for (const type of Object.keys(SECTION_TYPES)) used.add(type);
    usesBackground = true;
  }
  return [
    themeCss(doc.theme),
    BASE_CSS,
    ...Object.values(SECTION_TYPES)
      .filter((def) => used.has(def.type))
      .map((def) => def.css),
    usesBackground ? STYLE_CSS : "",
    NOT_FOUND_CSS,
    opts.isDemo ? DEMO_BADGE_CSS : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Render a validated site document to the static files that get published. Throws RenderError on bad sections. */
export function renderSite(doc: SiteDocument, opts: { isDemo: boolean }): RenderedFile[] {
  const hasNavbar = doc.pages.some((page) => page.sections.some((s) => s.type === "navbar"));
  const css = renderSiteCss(doc, opts);
  const cssPath = hashed("site", "css", css);
  const jsPath = hasNavbar ? hashed("site", "js", SITE_JS) : null;
  const assets = { css: cssPath, js: jsPath };

  const files: RenderedFile[] = doc.pages.map((page) => ({
    path: page.slug === "" ? "index.html" : `${page.slug}/index.html`,
    contentType: "text/html; charset=utf-8",
    body: renderPageHtml(doc, page, { isDemo: opts.isDemo, assets }),
  }));
  files.push({
    path: "404.html",
    contentType: "text/html; charset=utf-8",
    body: renderNotFoundHtml(doc, { isDemo: opts.isDemo, assets }),
  });
  files.push({ path: cssPath, contentType: "text/css; charset=utf-8", body: css });
  if (jsPath) files.push({ path: jsPath, contentType: "text/javascript; charset=utf-8", body: SITE_JS });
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
