import type { Section, SiteDocument, Theme } from "@webfy/schema";
import { fontOption } from "./font-options";
import { ITEM_PADDING, isLook, itemPadding, lookTheme, sectionLook } from "./looks";
import { contrast } from "./packs/color";
import { packOf } from "./packs/index";
import { themeVars } from "./theme";

export const COLOR_TOKENS = ["text", "muted", "accent", "bg", "surface", "accent-soft"] as const;
export type ColorToken = (typeof COLOR_TOKENS)[number];

/** The style of one element, over what its section and theme give it. */
export interface ElementStyle {
  /** Palette or style pack id; not on a text inside an item. */
  look?: string;
  /** A theme colour (follows the theme) or `#RRGGBB`. */
  color?: string;
  background?: string;
  /** A FONT_OPTIONS id. */
  font?: string;
  /** Desktop px, 10..160. */
  size?: number;
  bold?: boolean;
  italic?: boolean;
  align?: "left" | "center" | "right";
  /** Offset in px at 1280 wide, -1200..1200; top-level elements only. */
  x?: number;
  y?: number;
}

export type ElementKind = "text" | "button" | "image" | "item";

const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;
const HEX = /^#[0-9A-Fa-f]{6}$/;
const KEY = "[A-Za-z][A-Za-z0-9]{0,39}";
/** `title`, `primary.label`: no list index, so never an item. */
const NAME_PATH = new RegExp(`^${KEY}(?:\\.${KEY})?$`);
const ITEM_PATH = new RegExp(`^${KEY}\\.\\d+$`);
const ALIGNS = ["left", "center", "right"] as const;

/** The list, links and images fields of each section type: the only props whose items can carry styles. */
export const LIST_KEYS: Readonly<Record<string, readonly string[]>> = {
  cards: ["items"],
  testimonials: ["items"],
  gallery: ["images"],
  footer: ["links"],
};
/** The longest of those lists (the gallery). */
const MAX_ITEMS = 24;

/** Whether a section id can be written into a selector as it is. */
export const isSafeId = (id: string | undefined): id is string => id !== undefined && SAFE_ID.test(id);

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Read an untrusted element style; every key that is not valid is dropped. */
export function readElementStyle(v: unknown): ElementStyle {
  if (!isObj(v)) return {};
  const out: ElementStyle = {};
  const color = (c: unknown): c is string => typeof c === "string" && (HEX.test(c) || COLOR_TOKENS.some((t) => t === c));
  const within = (n: unknown, min: number, max: number): n is number => typeof n === "number" && n >= min && n <= max;
  if (isLook(v.look)) out.look = v.look;
  if (color(v.color)) out.color = v.color;
  if (color(v.background)) out.background = v.background;
  const font = fontOption(v.font);
  if (font) out.font = font.id;
  if (within(v.size, 10, 160)) out.size = v.size;
  if (typeof v.bold === "boolean") out.bold = v.bold;
  if (typeof v.italic === "boolean") out.italic = v.italic;
  const align = ALIGNS.find((a) => a === v.align);
  if (align) out.align = align;
  if (within(v.x, -1200, 1200)) out.x = v.x;
  if (within(v.y, -1200, 1200)) out.y = v.y;
  return out;
}

/** What an element is, from its path: the picture box, a repeated item, a button or a text. */
export function elementKind(path: string): ElementKind {
  if (path === "image") return "image";
  if (ITEM_PATH.test(path)) return "item";
  if (path === "submitLabel" || (NAME_PATH.test(path) && path.endsWith(".label"))) return "button";
  return "text";
}

/** Styles of a section's elements by full path: `title`, `items.2` (the item's box), `items.2.title`. */
export function elementStyles(section: Section): Map<string, ElementStyle> {
  const out = new Map<string, ElementStyle>();
  const add = (path: string, raw: unknown, inItem: boolean) => {
    let style = readElementStyle(raw);
    if (inItem) {
      delete style.x;
      delete style.y;
      if (elementKind(path) !== "item") delete style.look;
    } else if (elementKind(path) === "image") {
      const { x, y } = style;
      style = { ...(x === undefined ? {} : { x }), ...(y === undefined ? {} : { y }) };
    }
    if (!style.x && !style.y) {
      delete style.x;
      delete style.y;
    }
    if (Object.keys(style).length > 0) out.set(path, style);
  };
  const elements: unknown = section.style?.elements;
  if (isObj(elements)) {
    for (const [path, raw] of Object.entries(elements)) if (NAME_PATH.test(path)) add(path, raw, false);
  }
  for (const key of Object.hasOwn(LIST_KEYS, section.type) ? LIST_KEYS[section.type]! : []) {
    const list: unknown = section.props[key];
    if (!Array.isArray(list)) continue;
    list.slice(0, MAX_ITEMS).forEach((item: unknown, i) => {
      const styles = isObj(item) ? item._style : undefined;
      if (!isObj(styles)) return;
      // The box first, so that the item's texts come after it in the stylesheet and win.
      add(`${key}.${i}`, styles.box, true);
      for (const [sub, raw] of Object.entries(styles)) {
        if (sub !== "box" && NAME_PATH.test(sub)) add(`${key}.${i}.${sub}`, raw, true);
      }
    });
  }
  return out;
}

export function elementStyleAt(section: Section, path: string): ElementStyle {
  return elementStyles(section).get(path) ?? {};
}

const num = (n: number): string => String(Math.round(n * 10_000) / 10_000);

const ANY_HEX = /^#(?:[0-9A-Fa-f]{3}){1,2}$/;

/**
 * A theme colour as the value it has in this theme: packs redefine the variables inside their cards and bands,
 * which would leave a text unreadable on the background picked for it. `var()` only for what is not a hex.
 */
function colorCss(c: string, theme: Theme): string {
  if (c.startsWith("#")) return c;
  const value = String(themeVars(theme).vars.find(([name]) => name === `--color-${c}`)?.[1]);
  return ANY_HEX.test(value) ? value : `var(--color-${c})`;
}

/** The theme colours as they are written for an element of this theme: hexes. */
export function tokenColors(theme: Theme): Record<ColorToken, string> {
  return Object.fromEntries(COLOR_TOKENS.map((t) => [t, colorCss(t, theme)])) as Record<ColorToken, string>;
}

/** The theme an element takes its colours from: its own look, that of the item it is in, of its section, the page. */
function themeAt(doc: SiteDocument, section: Section, style: ElementStyle | undefined, box: ElementStyle | undefined): Theme {
  return lookTheme(doc.theme, style?.look ?? box?.look ?? sectionLook(section.style));
}

/** `items.2` for `items.2.title`: the item a text is in; null for anything else. */
const boxPath = (path: string): string | null => (/^[^.]+\.\d+(?=\.)/.exec(path) ?? [null])[0];

/**
 * The colours of an element as `elementCss` writes them: the theme colours on offer, and the text colour and
 * background someone picked (null when not picked). A text in an item is on the item's background, in its colour.
 */
export function elementColors(
  doc: SiteDocument,
  section: Section,
  path: string,
): { tokens: Record<ColorToken, string>; color: string | null; background: string | null } {
  const styles = elementStyles(section);
  const style = styles.get(path);
  const box = styles.get(boxPath(path) ?? "");
  const theme = themeAt(doc, section, style, box);
  const color = style?.color ?? (style?.background ? undefined : box?.color);
  const background = style?.background ?? box?.background;
  return { tokens: tokenColors(theme), color: color ? colorCss(color, theme) : null, background: background ? colorCss(background, theme) : null };
}

/** The text colour for a background: the soft one of two, or pure black where a mid tone needs it. */
function inkOn(hex: string): string {
  const soft = contrast("#17181A", hex) >= contrast("#FFFFFF", hex) ? "#17181A" : "#FFFFFF";
  return contrast(soft, hex) >= 4.5 ? soft : "#000000";
}

/** An offset drawn for a 1280px page, shrinking with narrower ones. */
function offsetCss(n: number): string {
  return n === 0 ? "0" : `${n > 0 ? "min" : "max"}(${num(n)}px, ${num(n / 12.8)}vw)`;
}

function sizeCss(size: number): string {
  if (size <= 20) return `${num(size)}px`;
  return `clamp(${Math.max(18, Math.round(size * 0.55))}px, ${num(size / 12.8)}vw, ${num(size)}px)`;
}

/** The child texts of an item or of paragraph text; they have colours of their own that a new one must reach. */
const INNER = ":where(h3,p,blockquote,figcaption,span,strong,em,a)";

function rules(doc: SiteDocument, section: Section, path: string, style: ElementStyle, box?: ElementStyle): string {
  const kind = elementKind(path);
  const selector = `[data-wf-el="${section.id}:${path}"]`;
  const out: string[] = [];
  const rule = (sel: string, decls: string[]) => {
    if (decls.length > 0) out.push(`${sel}{${decls.map((d) => `${d}!important`).join(";")}}`);
  };
  const decls: string[] = [];
  const { background, font, size, bold, italic, align, x = 0, y = 0 } = style;

  const theme = themeAt(doc, section, style, box);
  let color = style.color ? colorCss(style.color, theme) : null;
  if (background) {
    const fill = colorCss(background, theme);
    if (!color && fill.startsWith("#")) color = inkOn(fill);
    decls.push(`background:${fill}`);
  }
  // Some packs paint letters with a clipped gradient: the fill has to follow the colour again.
  if (color) decls.push(`color:${color}`, "-webkit-text-fill-color:currentColor");
  if (background && kind === "text") decls.push("padding:.5em .75em", "border-radius:var(--radius-control)");
  const padding = background && kind === "item" ? itemPadding(packOf(theme)?.id, section.type, section.variant) : "own";
  if (padding !== "own") decls.push(`padding:${ITEM_PADDING[padding]}`, "border-radius:var(--radius)");
  const stack = fontOption(font)?.stack;
  if (stack) {
    decls.push(`font-family:${stack}`);
    if (kind === "item") decls.push(`--font-heading:${stack}`, `--font-body:${stack}`);
  }
  if (size !== undefined) decls.push(`font-size:${sizeCss(size)}`);
  if (bold !== undefined) decls.push(`font-weight:${bold ? 700 : 400}`);
  if (italic !== undefined) decls.push(`font-style:${italic ? "italic" : "normal"}`);
  if (align) decls.push(`text-align:${align}`);
  rule(selector, decls);

  if (color && (kind === "item" || path === "body")) {
    rule(`${selector} ${INNER}`, ["color:inherit", "-webkit-text-fill-color:currentColor"]);
    // A link drawn as a chip has a fill made for its own colour.
    if (background) rule(`${selector} :where(a)`, ["background:transparent"]);
  }
  // The number sits in the corner of the item: move it inside the new padding.
  if (padding === "number") rule(`${selector}::before`, ["top:1.25rem", "left:1.25rem"]);
  if (x !== 0 || y !== 0) {
    // On top of what it was moved over: a picture later in the section would hide it.
    out.push(
      `@media (min-width:900px){${selector}{translate:${offsetCss(x)} ${offsetCss(y)}!important;position:relative;z-index:1}` +
        `[data-wf-section="${section.id}"]{overflow-x:clip}}`,
    );
  }
  return out.join("\n");
}

/** The rules of every element style in the document; "" when nothing is set. */
export function elementCss(doc: SiteDocument): string {
  const out: string[] = [];
  for (const page of doc.pages) {
    for (const section of page.sections) {
      if (!isSafeId(section.id)) continue;
      const styles = elementStyles(section);
      for (const [path, style] of styles) {
        out.push(rules(doc, section, path, style, styles.get(boxPath(path) ?? "")));
      }
    }
  }
  return out.filter(Boolean).join("\n");
}
