import type { Section, SiteDocument, Theme } from "@webfy/schema";
import { elementStyles } from "./elements";
import type { PointerUse } from "./js";
import { STYLE_PACKS, packOf } from "./packs/index";
import { PALETTES, themeDeclarations } from "./theme";

/** A palette or style pack that one section or element can use while the page keeps its own. */
export interface Look {
  id: string;
  name: string;
  kind: "palette" | "pack";
  scheme: "light" | "dark";
  colors: { bg: string; surface: string; text: string; muted: string; accent: string };
}

export const LOOKS: readonly Look[] = [
  ...Object.entries(PALETTES).map(([id, p]): Look => ({
    id,
    name: id[0]!.toUpperCase() + id.slice(1),
    kind: "palette",
    scheme: p.scheme,
    colors: { bg: p.bg, surface: p.surface, text: p.text, muted: p.muted, accent: p.accent },
  })),
  ...Object.values(STYLE_PACKS).map(({ id, name, tokens: { scheme, vars } }): Look => ({
    id,
    name,
    kind: "pack",
    scheme,
    colors: {
      bg: vars["--color-bg"]!,
      surface: vars["--color-surface"]!,
      text: vars["--color-text"]!,
      muted: vars["--color-muted"]!,
      accent: vars["--color-accent"]!,
    },
  })),
];

export const isLook = (id: unknown): id is string => LOOKS.some((l) => l.id === id);

/** Reads `style.look` from a section's untrusted style bag. */
export function sectionLook(style: unknown): string | null {
  if (typeof style !== "object" || style === null || Array.isArray(style)) return null;
  const { look } = style as Record<string, unknown>;
  return isLook(look) ? look : null;
}

/** The page theme with a look in place of its palette or pack (the theme itself without one). */
export function lookTheme(theme: Theme, look: string | null): Theme {
  if (look === null) return theme;
  const { pack: _pack, ...rest } = theme;
  return Object.hasOwn(STYLE_PACKS, look) ? { ...rest, pack: look } : { ...rest, palette: look };
}

/** The looks a document uses, and whether on sections, on elements or both. */
export function usedLooks(doc: SiteDocument): Map<string, { section: boolean; element: boolean }> {
  const used = new Map<string, { section: boolean; element: boolean }>();
  const add = (look: string | null | undefined, where: "section" | "element") => {
    if (look) used.set(look, { section: false, element: false, ...used.get(look), [where]: true });
  };
  const visit = (section: Section) => {
    add(sectionLook(section.style), "section");
    for (const style of elementStyles(section).values()) add(style.look, "element");
  };
  for (const page of doc.pages) page.sections.forEach(visit);
  return used;
}

/** Whether the page's pack or a look on it follows the pointer, and how. */
export function usesPointer(doc: SiteDocument): PointerUse {
  const packs = [packOf(doc.theme), ...[...usedLooks(doc).keys()].map((look) => packOf(lookTheme(doc.theme, look)))].filter((p) => p?.pointer);
  if (packs.length === 0) return false;
  return packs.some((p) => p!.css.includes("var(--wf-px")) ? "page" : "element";
}

// --- Scoping a pack stylesheet -------------------------------------------------------------------------------

interface CssNode {
  prelude: string;
  body: string;
}

/** Index just after the string, comment or (…) / […] group that starts at `i`; `i` itself when none does. */
function skip(css: string, i: number): number {
  const ch = css[i];
  if (ch === '"' || ch === "'") {
    let j = i + 1;
    while (j < css.length && css[j] !== ch) j += css[j] === "\\" ? 2 : 1;
    return j + 1;
  }
  if (ch === "\\") return i + 2;
  if (ch === "(" || ch === "[") {
    const close = ch === "(" ? ")" : "]";
    let j = i + 1;
    while (j < css.length && css[j] !== close) j = Math.max(skip(css, j), j + 1);
    return j + 1;
  }
  return i;
}

/** The rules at the top level of a stylesheet. */
function parseRules(source: string): CssNode[] {
  // Comments go first, except inside strings.
  const css = source.replace(/("(?:[^"\\]|\\[\s\S])*"|'(?:[^'\\]|\\[\s\S])*')|\/\*[\s\S]*?\*\//g, "$1");
  const nodes: CssNode[] = [];
  let start = 0;
  let open = -1;
  let depth = 0;
  for (let i = 0; i < css.length; ) {
    const next = skip(css, i);
    if (next > i) {
      i = next;
      continue;
    }
    if (css[i] === "{" && depth++ === 0) open = i;
    else if (css[i] === "}" && --depth === 0) {
      nodes.push({ prelude: css.slice(start, open).trim(), body: css.slice(open + 1, i) });
      start = i + 1;
    }
    i += 1;
  }
  return nodes;
}

function splitTop(source: string, separator: string): string[] {
  const parts: string[] = [];
  let start = 0;
  for (let i = 0; i < source.length; ) {
    const next = skip(source, i);
    if (next === i && source[i] === separator) {
      parts.push(source.slice(start, i));
      start = i + 1;
    }
    i = Math.max(next, i + 1);
  }
  parts.push(source.slice(start));
  return parts.map((p) => p.trim()).filter(Boolean);
}

/** Append `where` to the last compound of a selector, before its pseudo-element. */
function scopeSelector(selector: string, where: string): string {
  for (let i = 0; i < selector.length; ) {
    const next = skip(selector, i);
    if (next === i && /^:(?::|(?:before|after|first-letter|first-line)\b)/.test(selector.slice(i, i + 14))) {
      return selector.slice(0, i) + where + selector.slice(i);
    }
    i = Math.max(next, i + 1);
  }
  return selector + where;
}

/**
 * What a look root needs after a pack rule that would let the page behind it show through: packs count on `body`
 * having their own background, a look root sits on another one. The same goes for text colours taken from around it. Null when the rule needs nothing.
 */
function backing(body: string): string | null {
  const decls = splitTop(body, ";");
  if (decls.some((d) => /^(?:-webkit-)?background-clip:\s*text/.test(d))) {
    return "background:var(--color-bg);color:var(--color-text);-webkit-text-fill-color:currentColor";
  }
  const ink = decls.filter((d) => d.startsWith("color:")).pop();
  const color = ink === "color:inherit" || ink === "color:currentColor" ? "color:var(--color-text)" : null;
  return [color, backdrop(decls)].filter(Boolean).join(";") || null;
}

function backdrop(decls: string[]): string | null {
  const last = decls.filter((d) => /^background(?:-color)?:/.test(d)).pop();
  if (last === undefined) return null;
  const layers = splitTop(last.slice(last.indexOf(":") + 1), ",");
  // Only the last layer can hold a colour; what is left without its pictures is that colour.
  const color = (layers.pop() ?? "").replace(/(?:[\w-]*gradient|url)\((?:[^()"]|"[^"]*"|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))*\)/g, "").trim();
  if (/\bvar\(|\bcolor-mix\(/.test(color) && !/\btransparent\b|\brgba\(/.test(color)) return null;
  const tint = /^(?:rgba|color-mix)\(/.test(color) && layers.length === 0;
  return `background-color:var(--color-bg)${tint ? `;background-image:linear-gradient(${color},${color})` : ""}`;
}

/**
 * An element with a look has a background of its own, but the look's pack still sees the hero, banner or footer around
 * it and picks colours for a backdrop that is not there. Those rules lose their ink and tints, unless they paint a whole background too.
 * A hover or focus colour for text on the accent fill stays: such a rule goes with a fill the pack paints elsewhere, in a `::before`.
 */
const ON_FILL_STATE = /:(?:hover|focus-visible|active)(?![\w-])/;
const GROUND = /\.wf-(?:hero|cta|footer)(?![\w]).*[\s>+~]/;
const INK = /^(?:color|opacity|background(?:-color|-image)?|-webkit-text-fill-color|box-shadow|border(?:-color)?):/;
const NO_PAINT = /^background(?:-color|-image)?:\s*(?:none|transparent|inherit|rgba\([^()]*\))\s*$/;

function dropGroundInk(body: string): string {
  const decls = splitTop(body, ";");
  const paints = decls.some((d) => /^background(?:-color|-image)?:/.test(d) && !NO_PAINT.test(d));
  return paints ? body : decls.filter((d) => !INK.test(d)).join(";");
}

/** The pack's radius for a box of text: a pill or an egg would cut off its letters. */
function boxRadius(vars: string): string {
  const radius = /--radius:([^;]*)/.exec(vars)?.[1]?.trim() ?? "";
  return /[%/ ]/.test(radius) || parseFloat(radius) > 24 ? "1.5rem" : "var(--radius)";
}

interface Scope {
  where: string;
  /** Selector of the look root, or null for the page's own pack. */
  body: string | null;
  /** Whether keyframes and font faces are passed through. */
  globals: boolean;
  /** Set for a look: keeps its roots opaque (see `backing`), and holds the pack's own variables. */
  look?: Record<string, string>;
  /** Set for the look of single elements (see `dropGroundInk`). */
  element?: boolean;
}

/**
 * On a page, a pack variable built from a theme colour is worked out on `:root`, before a section redefines that
 * colour. On a look root both happen on one element, so the colour is written in.
 */
function resolveVars(decl: string, vars: Record<string, string> = {}): string {
  return decl.startsWith("--") ? decl.replace(/var\((--color-[\w-]+)\)/g, (whole, name: string) => vars[name] ?? whole) : decl;
}

function scopeRules(css: string, scope: Scope): string[] {
  const { where, body, globals, look } = scope;
  const out: string[] = [];
  for (const node of parseRules(css)) {
    if (/^@(?:-webkit-)?(?:keyframes|font-face)\b/.test(node.prelude)) {
      if (globals) out.push(`${node.prelude}{${node.body}}`);
      continue;
    }
    if (node.prelude.startsWith("@")) {
      const inner = scopeRules(node.body, scope).join("");
      if (inner) out.push(`${node.prelude}{${inner}}`);
      continue;
    }
    const all = splitTop(node.prelude, ",");
    const fillsElsewhere = /(?:^|;)\s*color:\s*var\(--color-on-accent-fill\)/.test(node.body) && !/(?:^|;)\s*background/.test(node.body);
    const onGround = scope.element ? all.filter((s) => GROUND.test(s) && !/__item\b/.test(s) && !(fillsElsewhere && ON_FILL_STATE.test(s))) : [];
    if (onGround.length > 0 && onGround.length < all.length) {
      const rest = all.filter((s) => !onGround.includes(s));
      out.push(...scopeRules([rest, onGround].map((l) => `${l.join(",")}{${node.body}}`).join(""), scope));
      continue;
    }
    if (onGround.length > 0) node.body = dropGroundInk(node.body);
    if (onGround.length > 0 && node.body.trim() === "") continue;
    const selectors: string[] = [];
    for (const selector of all) {
      if (body === null) selectors.push(scopeSelector(selector, where));
      else if (selector === "body") selectors.push(body);
      else if (selector === ":root") {
        // Page chrome, but some packs keep their own variables here and their other rules need them.
        const vars = splitTop(node.body, ";").filter((d) => d.startsWith("--"));
        if (vars.length > 0) out.push(`${body}{${vars.map((d) => resolveVars(d, look)).join(";")}}`);
      } else if (!/^(?:html|body|:root)(?![\w-])/.test(selector)) selectors.push(scopeSelector(selector, where));
    }
    if (selectors.length === 0) continue;
    const decls = look && body !== null && selectors.includes(body) ? splitTop(node.body, ";").map((d) => resolveVars(d, look)).join(";") : node.body;
    out.push(`${selectors.join(",")}{${decls}}`);
    const back = look && body !== null ? backing(node.body) : null;
    if (body === null || back === null) continue;
    const roots = selectors.filter((s) => s === body || s.endsWith(where)).map((s) => (s === body ? s : s.slice(0, -where.length) + body));
    if (roots.length > 0) out.push(`${roots.join(",")}{${back}}`);
  }
  return out;
}

/**
 * Limit a stylesheet to the elements `where` matches (a `:where(…)`, so specificity does not change). With `body`,
 * the selector of a look root, `body` rules move to that root and other page-level rules are dropped.
 */
export function scopeCss(css: string, where: string, body: string | null): string {
  return scopeRules(css, { where, body, globals: true }).join("\n");
}

const LOOK = "[data-wf-look],[data-wf-look] *,[data-wf-el-look],[data-wf-el-look] *";
const cache = new Map<string, string>();

function cached(key: string, make: () => string): string {
  let css = cache.get(key);
  if (css === undefined) cache.set(key, (css = make()));
  return css;
}

/** The stylesheet of the page's own pack, kept out of sections and elements with a look when there are any. */
export function pagePackCss(doc: SiteDocument): string {
  const pack = packOf(doc.theme);
  if (!pack) return "";
  if (usedLooks(doc).size === 0) return pack.css;
  return cached(`page ${pack.id}`, () => scopeCss(pack.css, `:where(:not(${LOOK}))`, null));
}

// How packs lay out repeated items. An item with a look or a background of its own needs padding where the design
// around it has none; items that are boxes already keep theirs, because their pictures bleed by exactly that much.
export const BOXED_GRID = new Set(["anti-design-chaos", "art-deco-luxe", "aurora-gradient", "bento-grid", "botanical-earth", "claymorphism", "comic-halftone", "command-palette-saas", "conversational-ui", "data-dense-dashboard", "dopamine-playful", "grainy-gradient", "immersive-3d", "isometric-world", "kinetic-typography", "liquid-glass", "memphis-pop", "neo-brutalism", "paper-collage", "pixel-art", "risograph-duotone", "rpg-quest-ui", "spatial-ui", "spotlight-cursor", "y2k-chrome"]);
export const BOXED_NUMBERED = new Set(["anti-design-chaos", "bento-grid", "comic-halftone", "command-palette-saas", "conversational-ui", "data-dense-dashboard", "dopamine-playful", "immersive-3d", "isometric-world", "kinetic-typography", "liquid-glass", "memphis-pop", "neo-brutalism", "paper-collage", "risograph-duotone", "rpg-quest-ui", "spatial-ui", "spotlight-cursor", "y2k-chrome"]);
/** The number stands above the title instead of in the corner beside it. */
export const STACKED_NUMBERED = new Set(["swiss-grid", "editorial-magazine"]);
export const FLAT_TESTIMONIALS = new Set(["editorial-magazine", "scrollytelling", "swiss-grid", "wabi-sabi-minimal"]);

// The other side of each list. A test makes a new pack be put on one side.
export const PADDED_GRID = new Set(["accessible-calm", "blueprint-technical", "dark-futuristic", "editorial-magazine", "neon-maximalism", "noir-cinematic", "organic-fluid", "retro-desktop", "scrollytelling", "skeuo-hardware", "soft-neumorphism", "swiss-grid", "synthwave-grid", "terminal-tui", "wabi-sabi-minimal"]);
export const CORNER_NUMBERED = new Set(["accessible-calm", "art-deco-luxe", "aurora-gradient", "blueprint-technical", "botanical-earth", "claymorphism", "dark-futuristic", "grainy-gradient", "neon-maximalism", "noir-cinematic", "organic-fluid", "pixel-art", "retro-desktop", "scrollytelling", "skeuo-hardware", "soft-neumorphism", "synthwave-grid", "terminal-tui", "wabi-sabi-minimal"]);
export const BOXED_TESTIMONIALS = new Set(["accessible-calm", "anti-design-chaos", "art-deco-luxe", "aurora-gradient", "bento-grid", "blueprint-technical", "botanical-earth", "claymorphism", "comic-halftone", "command-palette-saas", "conversational-ui", "dark-futuristic", "data-dense-dashboard", "dopamine-playful", "grainy-gradient", "immersive-3d", "isometric-world", "kinetic-typography", "liquid-glass", "memphis-pop", "neo-brutalism", "neon-maximalism", "noir-cinematic", "organic-fluid", "paper-collage", "pixel-art", "retro-desktop", "risograph-duotone", "rpg-quest-ui", "skeuo-hardware", "soft-neumorphism", "spatial-ui", "spotlight-cursor", "synthwave-grid", "terminal-tui", "y2k-chrome"]);

/** What to add to an item with its own background: nothing, padding, or padding around a number in the corner. */
export function itemPadding(pack: string | undefined, type: string, variant: string): "own" | "pad" | "number" {
  const id = pack ?? "";
  if (type === "cards" && variant === "boxed") return "own";
  if (type === "cards" && variant === "numbered") return BOXED_NUMBERED.has(id) ? "own" : STACKED_NUMBERED.has(id) ? "pad" : "number";
  if (type === "cards") return BOXED_GRID.has(id) ? "own" : "pad";
  if (type === "testimonials" && variant === "grid") return FLAT_TESTIMONIALS.has(id) ? "pad" : "own";
  return "pad";
}

export const ITEM_PADDING = { pad: "1.25rem", number: "1.25rem 1.25rem 1.25rem 5rem" } as const;

/** Inherited properties a page pack sets on `body` or above, back at their base values. */
const RESET = "font-weight:400;font-style:normal;letter-spacing:normal;text-transform:none;text-shadow:none";
const SURFACE = `background:var(--color-bg);color:var(--color-text);font-family:var(--font-body);${RESET}`;

/**
 * Variables and pack stylesheets of every look in use; "" without any. The roots have no specificity, like
 * `:root` and `body` for a page, so a section's own background (a banner, a footer) still wins.
 */
export function lookCss(doc: SiteDocument): string {
  const out: string[] = [];
  const looks = usedLooks(doc);
  if ([...looks.values()].some((l) => l.section)) {
    // Text sections drop their top padding after a hero or text; next to another background they need it back.
    out.push(
      ".wf-section.wf-text[data-wf-look],[data-wf-look]+.wf-section.wf-text{padding-top:var(--space-section)}",
    );
  }
  for (const [id, used] of looks) {
    const theme = lookTheme(doc.theme, id);
    const pack = packOf(theme);
    // Palettes have no pack variables: without these the page's pack would show through.
    const vars = themeDeclarations(theme) + (pack ? "" : "--border:0 solid transparent;--shadow:none;");
    const inSection = `[data-wf-look="${id}"]`;
    const inElement = `[data-wf-el-look="${id}"]`;
    if (used.section) {
      const root = `:where(${inSection})`;
      out.push(`${root}{${vars}${SURFACE};font-size:1.0625rem;line-height:1.6;isolation:isolate}`);
      if (pack) {
        const where = `:where(${inSection},${inSection} *):where(:not([data-wf-el-look],[data-wf-el-look] *))`;
        out.push(cached(`section ${id}`, () => scopeRules(pack.css, { where, body: root, globals: true, look: pack.tokens.vars }).join("\n")));
      }
    }
    if (used.element) {
      const root = `:where(${inElement})`;
      out.push(
        `${root}{${vars}}`,
        `:where(${inElement}:not(.wf-btn)){${SURFACE};isolation:isolate}`,
        `:where(${inElement}:not(.wf-btn,li,figure)){padding:.5em .75em;border-radius:${boxRadius(vars)};border:var(--border,0);box-shadow:var(--shadow,none)}`,
        `:where(li${inElement},figure${inElement}){padding:1.25rem;border-radius:${boxRadius(vars)}}`,
        // The shadow of a boxed text must not fall over the buttons after it.
        ":where(.wf-hero__actions,.wf-cta__actions){position:relative}",
        // Texts over a fullbleed picture take the picture's text colour, but these have a background now.
        `.wf-hero--fullbleed :is(.wf-eyebrow,.wf-hero__subtitle):where(${inElement}){color:var(--color-text)}`,
        // The outline button takes its colours from around it: give it those of the look instead.
        `.wf-btn--secondary:where(${inElement}){background:var(--color-bg);color:var(--color-text)}`,
        `.wf-btn--secondary:hover:where(${inElement}){background:color-mix(in srgb,var(--color-text) 9%,var(--color-bg))}`,
      );
      if (pack) {
        const where = `:where(${inElement},${inElement} *)`;
        const globals = !used.section;
        out.push(cached(`element ${id} ${globals}`, () => scopeRules(pack.css, { where, body: root, globals, look: pack.tokens.vars, element: true }).join("\n")));
        // A page backdrop (a desktop, a sky) is not what a box of text sits on.
        out.push(`:where(${inElement}:not(.wf-btn)){background:var(--color-bg)}`);
      }
      for (const [type, variant] of [["cards", "grid"], ["cards", "numbered"], ["testimonials", "grid"]] as const) {
        const padding = itemPadding(pack?.id, type, variant);
        if (padding === "own") continue;
        const item = `.wf-${type}--${variant} .wf-${type}__item:where(${inElement})`;
        out.push(`${item}{padding:${ITEM_PADDING[padding]}}`);
        if (padding === "number") out.push(`${item}::before{top:1.25rem;left:1.25rem}`);
      }
    }
  }
  return out.join("\n");
}
