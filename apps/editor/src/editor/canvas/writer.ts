import { SECTION_TYPES, isSectionType } from "@webfy/renderer";
import type { Section } from "@webfy/schema";
import { asElement, fieldOf, fieldValue, placeCaret, readText, writeMode } from "./frameDom";
import { serializeRichText } from "./richText";

type Writing = {
  el: HTMLElement;
  sectionId: string;
  path: string;
  rich: boolean;
  multiline: boolean;
  max: number;
  /** The source text before writing started. */
  original: string;
  /** The text the document should hold now. */
  last: string;
  changed: boolean;
  /** The text is empty now, which its section does not take: the document still has the text from before. */
  held: boolean;
  /** The content after the last change that was accepted. */
  accepted: Node;
};

type Env = {
  section: (id: string) => Section | null;
  onInlineEdit: (sectionId: string, path: string, value: string) => void;
  onNotice: (message: string) => void;
};

/** What paragraph text takes: text, deletion, paragraphs, line breaks, bold, italic and history. */
const RICH_INPUT = /^(insert(Text|CompositionText|FromComposition|ReplacementText|Transpose|Paragraph|LineBreak)|delete.*|format(Bold|Italic)|history(Undo|Redo))$/;

/** Whether a section stops working when the text at `path` is empty (it worked before). */
function needsText(section: Section | null, path: string): boolean {
  if (!section || !isSectionType(section.type)) return false;
  const schema = SECTION_TYPES[section.type].propsSchema;
  const props = structuredClone(section.props);
  if (!schema.safeParse(props).success) return false;
  const keys = path.split(".");
  const last = keys.pop()!;
  let at: unknown = props;
  for (const key of keys) at = (at as Record<string, unknown> | undefined)?.[key];
  if (typeof at !== "object" || at === null) return false;
  (at as Record<string, unknown>)[last] = "";
  return !schema.safeParse(props).success;
}

/** Writing in place, in one element of the preview at a time. */
export function createWriter(env: Env) {
  let now: Writing | null = null;

  const value = (w: Writing): string => {
    if (w.rich) return serializeRichText(w.el);
    const text = readText(w.el);
    return w.multiline ? text : text.replace(/\r?\n/g, " ");
  };
  const atLimit = (w: Writing) => env.onNotice(`This text is at its ${w.max.toLocaleString("en-US")} character limit.`);
  const selectedLength = (w: Writing) => w.el.ownerDocument.getSelection()?.toString().length ?? 0;

  return {
    current: () => now,
    has: (target: EventTarget | null): boolean => {
      const el = asElement(target);
      return now !== null && el !== null && now.el.contains(el);
    },

    /** Whether the document got another text from somewhere else (undo, the inspector). */
    outdated: (): boolean => now !== null && (fieldValue(env.section(now.sectionId), now.path) ?? now.original) !== now.last,

    /** Start writing in an element; false when its text is not written in place. The caret goes to `point` or the end. */
    start(el: HTMLElement, sectionId: string, point: { x: number; y: number } | null): boolean {
      const path = el.dataset.wfField;
      if (path === undefined) return false;
      const section = env.section(sectionId);
      const field = fieldOf(section, path);
      const mode = writeMode(el, field, path);
      if (!mode || !field) return false;
      const d = el.ownerDocument;
      const rich = mode === "rich";
      const original = fieldValue(section, path) ?? readText(el);
      now = {
        el,
        sectionId,
        path,
        rich,
        multiline: rich || field.kind === "textarea",
        max: ("maxLength" in field ? field.maxLength : undefined) ?? Infinity,
        original,
        last: original,
        changed: false,
        held: false,
        accepted: el.cloneNode(true),
      };
      if (rich && !el.firstElementChild) {
        const p = d.createElement("p");
        p.append(d.createElement("br"));
        el.replaceChildren(p);
      }
      el.setAttribute("contenteditable", rich ? "true" : "plaintext-only");
      el.setAttribute("spellcheck", "true");
      el.focus({ preventScroll: true });
      if (rich) d.execCommand?.("defaultParagraphSeparator", false, "p");
      placeCaret(d, el, point);
      return true;
    },

    /** Stop writing. The element keeps what is in it until its section is rendered again. */
    stop(): Writing | null {
      const was = now;
      now = null;
      if (was) {
        was.el.removeAttribute("contenteditable");
        was.el.ownerDocument.getSelection()?.removeAllRanges();
      }
      return was;
    },

    /** Put the text from before back into the document (same undo step as quick typing). */
    revert() {
      if (!now) return;
      now.held = false;
      if (now.changed) env.onInlineEdit(now.sectionId, now.path, now.original);
    },

    input(e: Event) {
      if (!now || e.target !== now.el) return;
      const text = value(now);
      if (text.length > now.max) {
        now.el.replaceChildren(...Array.from(now.accepted.cloneNode(true).childNodes));
        placeCaret(now.el.ownerDocument, now.el, null);
        atLimit(now);
        return;
      }
      now.accepted = now.el.cloneNode(true);
      // Never in the document, so never in the undo history either.
      now.held = text.trim() === "" && needsText(env.section(now.sectionId), now.path);
      if (now.held) return;
      now.changed = true;
      now.last = text;
      env.onInlineEdit(now.sectionId, now.path, text);
    },

    beforeInput(e: InputEvent) {
      if (!now || e.target !== now.el) return;
      if (now.rich && !RICH_INPUT.test(e.inputType)) {
        e.preventDefault();
      } else if (e.inputType === "insertText" && now.max < Infinity) {
        // Stopped before it happens, so the caret stays; anything else over the limit is undone in `input`.
        if (value(now).length - selectedLength(now) + (e.data?.length ?? 0) > now.max) {
          e.preventDefault();
          atLimit(now);
        }
      }
    },

    paste(e: ClipboardEvent) {
      if (!now?.rich) return; // plaintext-only elements paste plain text by themselves
      e.preventDefault();
      const text = (e.clipboardData?.getData("text/plain") ?? "").replace(/\r\n?/g, "\n");
      if (value(now).length - selectedLength(now) + text.length > now.max) return atLimit(now);
      const d = now.el.ownerDocument;
      text.split(/\n[^\S\n]*\n\s*/).forEach((paragraph, i) => {
        if (i > 0) d.execCommand("insertParagraph");
        paragraph.split("\n").forEach((line, j) => {
          if (j > 0) d.execCommand("insertLineBreak");
          if (line !== "") d.execCommand("insertText", false, line);
        });
      });
    },

    /** Keys while writing. `stop` or `revert`: the caller ends the writing. */
    key(e: KeyboardEvent): "stop" | "revert" | null {
      if (!now || e.isComposing) return null;
      if (e.key === "Escape") return "revert";
      if (e.key === "Enter" && !now.multiline) return "stop";
      if (e.key === " " && now.el.tagName === "BUTTON") {
        // A focused <button> takes Space as a press.
        e.preventDefault();
        now.el.ownerDocument.execCommand("insertText", false, " ");
      }
      return null;
    },
  };
}
