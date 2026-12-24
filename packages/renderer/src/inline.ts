import { escapeAttr, escapeHtml, hrefAttr } from "./escape";

// [label](url) | **bold** | *italic* — markers must hug non-space text, as in Markdown.
// Every body excludes the characters that start another token, so a failed match
// stops at the next marker instead of scanning to the end (keeps parsing linear).
const TOKEN = /\[([^[\]\n]+)\]\(([^()\s]+)\)|\*\*(?=\S)((?:[^*]|\*(?!\*))+?)(?<=\S)\*\*|\*(?=\S)([^*\n]+?)(?<=\S)\*/;

function text(s: string): string {
  return escapeHtml(s).replace(/\n/g, "<br>");
}

/**
 * Render the tiny inline syntax (`**bold**`, `*italic*`, `[label](url)`) with everything else escaped.
 * `sources` (preview only) adds each address as typed, in an attribute nothing follows: the editor writes the
 * source text back from the page, and `href` only holds what the allow-list left of it.
 */
export function renderInline(source: string, allowLinks = true, sources = false): string {
  let out = "";
  let rest = source;
  for (;;) {
    const m = TOKEN.exec(rest);
    if (!m) return out + text(rest);
    out += text(rest.slice(0, m.index));
    const [whole, label, url, bold, italic] = m;
    if (label !== undefined) {
      out += allowLinks ? `<a href="${hrefAttr(url)}"${sources ? ` data-wf-src-href="${escapeAttr(url ?? "")}"` : ""}>${renderInline(label, false)}</a>` : text(whole);
    } else if (bold !== undefined) {
      out += `<strong>${renderInline(bold, allowLinks, sources)}</strong>`;
    } else {
      out += `<em>${renderInline(italic ?? "", allowLinks, sources)}</em>`;
    }
    rest = rest.slice(m.index + whole.length);
  }
}

/** Paragraphs are separated by blank lines; single newlines become `<br>`. `sources`: see `renderInline`. */
export function renderRichText(source: string, sources = false): string {
  return source
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p !== "")
    .map((p) => `<p>${renderInline(p, true, sources)}</p>`)
    .join("");
}
