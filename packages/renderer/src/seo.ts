import { MEDIA_SRC_RE, mediaFileName, parseMediaSrc, type Page, type SiteDocument } from "@webfy/schema";
import { escapeAttr, escapeHtml } from "./escape";
import { safeImageSrc } from "./image";
import { sha256Hex } from "./hash";
import { PALETTES } from "./theme";
import { pageTitle } from "./page";
import { pageHref } from "./types";

const meta = (key: "name" | "property", name: string, content: string) =>
  `<meta ${key}="${name}" content="${escapeAttr(content)}">`;

const stripSlash = (u: string) => u.replace(/\/+$/, "");

/** Canonical link plus Open Graph and Twitter card tags for one page. Unsafe images are skipped. */
export function headTags(site: SiteDocument, page: Page, opts: { siteUrl: string; isDemo: boolean }): string {
  const base = stripSlash(opts.siteUrl);
  const url = base + pageHref(page.slug);
  const description = page.seo.description?.trim();
  const image = safeImageSrc(page.seo.image);
  const imageUrl = image === null ? null : MEDIA_SRC_RE.test(image) ? base + image : image;
  return [
    `<link rel="canonical" href="${escapeAttr(url)}">`,
    meta("property", "og:type", "website"),
    meta("property", "og:site_name", site.name),
    meta("property", "og:title", pageTitle(site, page)),
    meta("property", "og:url", url),
    description ? meta("property", "og:description", description) : "",
    imageUrl ? meta("property", "og:image", imageUrl) : "",
    meta("name", "twitter:card", imageUrl ? "summary_large_image" : "summary"),
  ]
    .filter(Boolean)
    .join("");
}

const FAVICON_TYPES: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", gif: "image/gif" };

const MONOGRAM_RX = { none: 0, sm: 6, md: 14, lg: 32 } as const;

function monogramLetter(name: string): string {
  const first = Array.from(name.trim())[0] ?? "";
  return /^\p{L}$/u.test(first) ? first.toUpperCase() : "W";
}

/** The generated favicon (white first letter on the palette accent), used when no valid uploaded favicon is set. */
export function faviconAsset(site: SiteDocument): { path: string; body: string } | null {
  if (typeof site.favicon === "string" && MEDIA_SRC_RE.test(site.favicon)) return null;
  const palette = Object.prototype.hasOwnProperty.call(PALETTES, site.theme.palette)
    ? PALETTES[site.theme.palette as keyof typeof PALETTES]
    : PALETTES.neutral;
  const rx = MONOGRAM_RX[site.theme.radius] ?? MONOGRAM_RX.md;
  const body =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
    `<rect width="64" height="64" rx="${rx}" fill="${escapeAttr(palette.accent)}"/>` +
    `<text x="32" y="32" text-anchor="middle" dominant-baseline="central" font-family="system-ui,sans-serif" font-size="38" font-weight="700" fill="#FFFFFF">${escapeHtml(monogramLetter(site.name))}</text>` +
    `</svg>`;
  return { path: `assets/favicon.${sha256Hex(body).slice(0, 8)}.svg`, body };
}

export function faviconTag(site: SiteDocument): string {
  if (typeof site.favicon === "string" && MEDIA_SRC_RE.test(site.favicon)) {
    const ext = site.favicon.slice(site.favicon.lastIndexOf(".") + 1);
    // A favicon is tiny: use the smallest stored variant (the 480 one exists whenever the original is wider).
    const media = parseMediaSrc(site.favicon);
    const href = media ? `/media/${mediaFileName(media.id, Math.min(media.width, 480), media.ext)}` : site.favicon;
    return `<link rel="icon" type="${FAVICON_TYPES[ext] ?? "image/webp"}" href="${escapeAttr(href)}">`;
  }
  const asset = faviconAsset(site)!;
  return `<link rel="icon" type="image/svg+xml" href="/${escapeAttr(asset.path)}">`;
}

export function robotsTxt(siteUrl: string, isDemo: boolean): string {
  if (isDemo) return "User-agent: *\nDisallow: /\n";
  return `User-agent: *\nDisallow: /_webfy/\n\nSitemap: ${stripSlash(siteUrl)}/sitemap.xml\n`;
}

export function sitemapXml(site: SiteDocument, siteUrl: string): string {
  const base = stripSlash(siteUrl);
  const urls = site.pages.map((p) => `<url><loc>${escapeHtml(base + pageHref(p.slug))}</loc></url>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>\n`;
}
