import { escapeHtml, hrefAttr } from "./escape";

// [label](url) | **bold** | *italic* — markers must hug non-space text, as in Markdown.
// Every body excludes the characters that start another token, so a failed match
// stops at the next marker instead of scanning to the end (keeps parsing linear).
const TOKEN = /\[([^[\]\n]+)\]\(([^()\s]+)\)|\*\*(?=\S)((?:[^*]|\*(?!\*))+?)(?<=\S)\*\*|\*(?=\S)([^*\n]+?)(?<=\S)\*/;

function text(s: string): string {
  return escapeHtml(s).replace(/\n/g, "<br>");
}

/** Render the tiny inline syntax (`**bold**`, `*italic*`, `[label](url)`) with everything else escaped. */
export function renderInline(source: string, allowLinks = true): string {
  let out = "";
  let rest = source;
  for (;;) {
    const m = TOKEN.exec(rest);
    if (!m) return out + text(rest);
    out += text(rest.slice(0, m.index));
    const [whole, label, url, bold, italic] = m;
    if (label !== undefined) {
      out += allowLinks ? `<a href="${hrefAttr(url)}">${renderInline(label, false)}</a>` : text(whole);
    } else if (bold !== undefined) {
      out += `<strong>${renderInline(bold, allowLinks)}</strong>`;
    } else {
      out += `<em>${renderInline(italic ?? "", allowLinks)}</em>`;
    }
    rest = rest.slice(m.index + whole.length);
  }
}

/** Paragraphs are separated by blank lines; single newlines become `<br>`. */
export function renderRichText(source: string): string {
  return source
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p !== "")
    .map((p) => `<p>${renderInline(p)}</p>`)
    .join("");
}
