import {
  SECTION_TYPES,
  contrast,
  elementColors,
  elementKind,
  elementStyleAt,
  isSectionType,
  type ElementKind,
  type ElementStyle,
  type FieldDef,
} from "@webfy/renderer";
import type { Section, SiteDocument } from "@webfy/schema";
import { fieldOf } from "../canvas/frameDom";
import { setElementStyle } from "../ops";
import type { Editor } from "../useEditor";

/** How the preview shows an element, whoever decided it (the page, a style pack or the person). */
export type Shown = { bold: boolean; italic: boolean; align: "left" | "center" | "right"; color: string; background: string };

export type ElementRef = { doc: SiteDocument; section: Section; pageId: string; path: string };

const MIN_SIZE = 10;
const MAX_SIZE = 160;

/** The next font size: small steps for small letters, larger ones for headings; the same size at the ends. */
export function stepSize(size: number, direction: 1 | -1): number {
  const from = Math.round(size);
  // Going down, 24 and 64 still belong to the smaller steps, so that up and down meet at the same sizes.
  const at = direction > 0 ? from : from - 1;
  const step = at < 24 ? 2 : at < 64 ? 4 : 8;
  const next = Math.min(MAX_SIZE, Math.max(MIN_SIZE, from + direction * step));
  return (next - size) * direction > 0 ? next : size; // the page's own size may be outside the range
}

function topField(section: Section, key: string): FieldDef | undefined {
  const fields: readonly FieldDef[] = isSectionType(section.type) ? SECTION_TYPES[section.type].fields : [];
  return fields.find((f) => f.key === key);
}

/** The element's name as its section's settings call it: "Title", "Main button", "Card 2", "Card 2: Title". */
export function elementTitle(section: Section, path: string): string {
  const [list = "", index, sub] = path.split(".");
  if (index === undefined || !/^\d+$/.test(index)) return fieldOf(section, path)?.label ?? "Element";
  const top = topField(section, list);
  const kind = top?.kind === "list" ? top.itemLabel : top?.kind === "images" ? "Image" : "Link";
  const item = `${kind} ${Number(index) + 1}`;
  if (sub === undefined) return item;
  if (top?.kind === "list") return `${item}: ${fieldOf(section, path)?.label ?? "Text"}`;
  return `${item}: ${sub === "caption" ? "Caption" : "Text"}`;
}

/** Whether the colours someone picked for text and background are too close (WCAG AA: 4.5:1, 3:1 from 24 px). */
export function isHardToRead({ doc, section, path }: ElementRef, size: number | null): boolean {
  const { color, background } = elementColors(doc, section, path);
  if (!color?.startsWith("#") || !background?.startsWith("#")) return false;
  const large = elementKind(path) !== "item" && size !== null && size >= 24;
  return contrast(color, background) < (large ? 3 : 4.5);
}

const NO_STYLE: Partial<Record<keyof ElementStyle, undefined>> = {
  look: undefined,
  color: undefined,
  background: undefined,
  font: undefined,
  size: undefined,
  bold: undefined,
  italic: undefined,
  align: undefined,
};

/** What the inspector and the toolbar show and change of one element. */
export function elementStyling(at: ElementRef, apply: Editor["apply"], measuredSize: number | null, shown: Shown | null) {
  const { section, pageId, path } = at;
  const style = elementStyleAt(section, path);
  const kind: ElementKind = elementKind(path);
  const size = style.size ?? (measuredSize === null ? null : Math.round(measuredSize));
  /** `live`: many changes in a row (quick clicks on +) are one undo step; with `hold` also slow ones (a colour picker). */
  const set = (patch: Partial<ElementStyle>, live?: string, hold?: boolean) =>
    apply((d) => setElementStyle(d, pageId, section.id, path, patch), live ? { key: `style:${section.id}:${path}:${live}`, hold } : undefined);
  return {
    kind,
    style,
    set,
    size,
    canStep: (direction: 1 | -1) => size !== null && stepSize(size, direction) !== size,
    /** Returns the new size; null when there is no step in that direction. */
    step(direction: 1 | -1): number | null {
      const next = size === null ? null : stepSize(size, direction);
      if (next === null || next === size) return null;
      set({ size: next }, "size");
      return next;
    },
    bold: style.bold ?? shown?.bold ?? false,
    italic: style.italic ?? shown?.italic ?? false,
    align: style.align ?? shown?.align ?? null,
    moved: style.x !== undefined || style.y !== undefined,
    styled: Object.keys(NO_STYLE).some((key) => style[key as keyof ElementStyle] !== undefined),
    resetPosition: () => set({ x: undefined, y: undefined }),
    resetStyle: () => set(NO_STYLE),
  };
}
