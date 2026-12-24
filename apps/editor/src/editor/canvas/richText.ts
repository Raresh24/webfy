type Mark = "strong" | "em" | `a:${string}`;
type Run = { text: string; marks: Mark[] };

const MARKS: Record<string, Mark> = { STRONG: "strong", B: "strong", EM: "em", I: "em" };
const BLOCKS = new Set(["P", "DIV", "LI", "UL", "OL", "BLOCKQUOTE", "PRE", "H1", "H2", "H3", "H4", "H5", "H6"]);

function markOf(node: Node): Mark | null {
  if (node.nodeName !== "A") return MARKS[node.nodeName] ?? null;
  const a = node as Element;
  const href = a.getAttribute("data-wf-src-href") ?? a.getAttribute("data-wf-href"); // as typed, before the safe one
  // The source format ends an address at a space or a bracket.
  return href ? `a:${href.replace(/[\s()]/g, (c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`)}` : null;
}

/** Marks from the outside in. Italic cannot hold bold in the source format, so bold goes outside it. */
function addMark(marks: Mark[], mark: Mark): Mark[] {
  if (marks.includes(mark) || (mark.startsWith("a:") && marks.some((m) => m.startsWith("a:")))) return marks;
  const em = marks.indexOf("em");
  return mark === "strong" && em >= 0 ? [...marks.slice(0, em), mark, ...marks.slice(em)] : [...marks, mark];
}

/** `wrap` around the text without its outer spaces: a marker must touch the words. */
function hug(text: string, wrap: (inner: string) => string): string {
  const inner = text.trim();
  if (inner === "") return text;
  const start = text.indexOf(inner);
  return text.slice(0, start) + wrap(inner) + text.slice(start + inner.length);
}

const perLine = (text: string, fn: (line: string) => string): string => text.split("\n").map(fn).join("\n");

function write(runs: Run[]): string {
  let out = "";
  for (let i = 0; i < runs.length; ) {
    const mark = runs[i]!.marks[0];
    let end = i + 1;
    while (end < runs.length && runs[end]!.marks[0] === mark) end++;
    const group = runs.slice(i, end);
    i = end;
    if (mark === undefined) {
      out += group.map((r) => r.text).join("");
      continue;
    }
    const inner = group.map((r) => ({ ...r, marks: r.marks.slice(1) }));
    if (mark === "strong") {
      // `**a *b***` closes too early: italic that reaches the end of the bold text is left out.
      let last = inner.length - 1;
      while (last > 0 && inner[last]!.text.trim() === "") last--;
      while (last >= 0 && inner[last]!.marks.includes("em")) {
        inner[last]!.marks = inner[last]!.marks.filter((m) => m !== "em");
        last--;
      }
      out += hug(write(inner), (t) => `**${t}**`);
    } else if (mark === "em") {
      out += perLine(write(inner), (line) => hug(line, (t) => `*${t}*`));
    } else {
      const label = write(inner.map((r) => ({ ...r, text: r.text.replace(/\[/g, "(").replace(/\]/g, ")") })));
      out += perLine(label, (line) => (line.trim() === "" ? line : `[${line}](${mark.slice(2)})`));
    }
  }
  return out;
}

/** The source text (`**bold**`, `*italic*`, `[label](url)`, blank line between paragraphs) of edited paragraph text. */
export function serializeRichText(root: Node): string {
  const paragraphs: string[] = [];
  let runs: Run[] = [];
  const flush = () => {
    const text = write(runs).trim();
    if (text !== "") paragraphs.push(text);
    runs = [];
  };
  const walk = (node: Node, marks: Mark[]) => {
    node.childNodes.forEach((child) => {
      if (child.nodeType === 3) {
        const text = (child as Text).data.replace(/[\u00a0\r\n]/g, " ");
        if (text !== "") runs.push({ text, marks });
      } else if (child.nodeName === "BR") {
        runs.push({ text: "\n", marks });
      } else if (child.nodeType === 1) {
        const block = BLOCKS.has(child.nodeName);
        if (block) flush();
        const mark = markOf(child);
        walk(child, mark ? addMark(marks, mark) : marks);
        if (block) flush();
      }
    });
  };
  walk(root, []);
  flush();
  return paragraphs.join("\n\n").replace(/\n[^\S\n]*\n\s*/g, "\n\n");
}
