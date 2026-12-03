const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Escape text for use between HTML tags. Quotes are escaped too, so the result is also attribute-safe. */
export function escapeHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => HTML_ESCAPES[c] ?? c);
}

/** Escape a value for a double-quoted HTML attribute. */
export function escapeAttr(s: string): string {
  return escapeHtml(s);
}

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001F\u007F-\u009F\\]/;
const ALLOWED = [/^https?:\/\/[^/]/i, /^mailto:./i, /^tel:./i, /^\/(?!\/)/, /^#/];

/**
 * Apply the URL allow-list: `https:`, `http:`, `mailto:`, `tel:`, a root-relative `/path`
 * (not `//host`) or a `#anchor`. Anything else, including non-strings, becomes `"#"`.
 * The result is NOT escaped: always pass it through `escapeAttr` when writing it into HTML.
 */
export function safeUrl(u: unknown): string {
  if (typeof u !== "string") return "#";
  const url = u.trim();
  if (url === "" || CONTROL_CHARS.test(url)) return "#";
  return ALLOWED.some((re) => re.test(url)) ? url : "#";
}

/** `href="…"` attribute value for a user-provided link. */
export function hrefAttr(u: unknown): string {
  return escapeAttr(safeUrl(u));
}
