import { SECTION_TYPES, STYLE_PACKS, type ElementStyle, type SectionBackground, type SectionType } from "@webfy/renderer";
import { PAGE_SLUG_RE, RESERVED_PAGE_SLUGS, type Page, type Section, type SiteDocument, type Theme } from "@webfy/schema";

type Props = Record<string, unknown>;

function mapPage(doc: SiteDocument, pageId: string, fn: (page: Page) => Page): SiteDocument {
  let changed = false;
  const pages = doc.pages.map((p) => {
    if (p.id !== pageId) return p;
    const n = fn(p);
    if (n !== p) changed = true;
    return n;
  });
  return changed ? { ...doc, pages } : doc;
}

function mapSection(doc: SiteDocument, pageId: string, sectionId: string, fn: (s: Section) => Section): SiteDocument {
  return mapPage(doc, pageId, (page) => {
    let changed = false;
    const sections = page.sections.map((s) => {
      if (s.id !== sectionId) return s;
      const n = fn(s);
      if (n !== s) changed = true;
      return n;
    });
    return changed ? { ...page, sections } : page;
  });
}

function insertAt<T>(list: readonly T[], index: number, item: T): T[] {
  const i = Math.max(0, Math.min(index, list.length));
  return [...list.slice(0, i), item, ...list.slice(i)];
}

export function addSection(
  doc: SiteDocument,
  pageId: string,
  type: SectionType,
  index?: number,
): { doc: SiteDocument; sectionId: string } {
  const def = SECTION_TYPES[type];
  const section: Section = {
    id: crypto.randomUUID(),
    type,
    variant: def.variants[0] ?? "",
    props: structuredClone(def.defaultProps) as Props,
  };
  const next = mapPage(doc, pageId, (page) => {
    const last = page.sections[page.sections.length - 1];
    const at = index ?? (last?.type === "footer" ? page.sections.length - 1 : page.sections.length);
    return { ...page, sections: insertAt(page.sections, at, section) };
  });
  return { doc: next, sectionId: section.id };
}

export function removeSection(doc: SiteDocument, pageId: string, sectionId: string): SiteDocument {
  return mapPage(doc, pageId, (page) =>
    page.sections.some((s) => s.id === sectionId) ? { ...page, sections: page.sections.filter((s) => s.id !== sectionId) } : page,
  );
}

export function duplicateSection(
  doc: SiteDocument,
  pageId: string,
  sectionId: string,
): { doc: SiteDocument; sectionId: string } {
  const newId = crypto.randomUUID();
  let created = false;
  const next = mapPage(doc, pageId, (page) => {
    const i = page.sections.findIndex((s) => s.id === sectionId);
    if (i < 0) return page;
    created = true;
    const copy: Section = { ...structuredClone(page.sections[i]!), id: newId };
    return { ...page, sections: insertAt(page.sections, i + 1, copy) };
  });
  return { doc: next, sectionId: created ? newId : sectionId };
}

export function moveSection(doc: SiteDocument, pageId: string, fromIndex: number, toIndex: number): SiteDocument {
  return mapPage(doc, pageId, (page) => {
    const n = page.sections.length;
    if (fromIndex < 0 || fromIndex >= n || toIndex < 0 || toIndex >= n || fromIndex === toIndex) return page;
    const sections = [...page.sections];
    const [moved] = sections.splice(fromIndex, 1);
    sections.splice(toIndex, 0, moved!);
    return { ...page, sections };
  });
}

function setPath(target: unknown, keys: string[], value: unknown): unknown {
  const [key, ...rest] = keys;
  if (key === undefined) return value;
  if (Array.isArray(target)) {
    const i = Number(key);
    const copy = [...target];
    copy[i] = setPath(target[i], rest, value);
    return copy;
  }
  const obj: Props = typeof target === "object" && target !== null ? { ...(target as Props) } : {};
  if (rest.length === 0 && value === undefined) {
    delete obj[key];
    return obj;
  }
  obj[key] = setPath(obj[key], rest, value);
  return obj;
}

/** `path` is dot-separated, with numeric segments for array indexes. `undefined` deletes the key. */
export function updateSectionProp(
  doc: SiteDocument,
  pageId: string,
  sectionId: string,
  path: string,
  value: unknown,
): SiteDocument {
  const keys = path.split(".").filter((k) => k !== "");
  if (keys.length === 0) return doc;
  return mapSection(doc, pageId, sectionId, (s) => ({ ...s, props: setPath(s.props, keys, value) as Props }));
}

const asProps = (v: unknown): Props => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Props) : {});

/** The object without its `undefined` values, or undefined when nothing is left. */
function compact(obj: Props): Props | undefined {
  const entries = Object.entries(obj).filter(([, v]) => v !== undefined);
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

/** The section with `patch` merged into its style bag; an empty bag goes away. */
function patchStyle(s: Section, patch: Props): Section {
  const { style: _style, ...rest } = s;
  const style = compact({ ...s.style, ...patch });
  return style ? { ...rest, style } : rest;
}

/**
 * Merge `patch` into the stored style of one element, or remove that style (null). `items.2` is the item's box,
 * `items.2.title` a text in it. Returns the same section when nothing changes.
 */
function patchElementStyle(section: Section, path: string, patch: Partial<ElementStyle> | null): Section {
  const [, list = "", index, sub = "box"] = /^([^.]+)\.(\d+)(?:\.(.+))?$/.exec(path) ?? [];
  /** `styles` with the change applied under `key`; null when it changes nothing. */
  const update = (styles: unknown, key: string): { styles: Props | undefined } | null => {
    const bag = asProps(styles);
    const current = asProps(bag[key]);
    const same = patch ? Object.entries(patch).every(([k, v]) => current[k] === v) : bag[key] === undefined;
    return same ? null : { styles: compact({ ...bag, [key]: patch ? compact({ ...current, ...patch }) : undefined }) };
  };
  if (index === undefined) {
    const next = update(section.style?.elements, path);
    return next ? patchStyle(section, { elements: next.styles }) : section;
  }
  const items = section.props[list];
  const item: unknown = Array.isArray(items) ? items[Number(index)] : undefined;
  if (!Array.isArray(items) || typeof item !== "object" || item === null) return section;
  const { _style, ...rest } = item as Props;
  const next = update(_style, sub);
  if (!next) return section;
  const changed = next.styles ? { ...rest, _style: next.styles } : rest;
  return { ...section, props: { ...section.props, [list]: items.map((it: unknown, i) => (i === Number(index) ? changed : it)) } };
}

/** Merge `patch` into the style of one element; an `undefined` value removes that key. */
export function setElementStyle(
  doc: SiteDocument,
  pageId: string,
  sectionId: string,
  path: string,
  patch: Partial<ElementStyle>,
): SiteDocument {
  return mapSection(doc, pageId, sectionId, (s) => patchElementStyle(s, path, patch));
}

export function clearElementStyle(doc: SiteDocument, pageId: string, sectionId: string, path: string): SiteDocument {
  return mapSection(doc, pageId, sectionId, (s) => patchElementStyle(s, path, null));
}

/** Give a section a palette or pack of its own; null goes back to the page's. */
export function setSectionLook(doc: SiteDocument, pageId: string, sectionId: string, look: string | null): SiteDocument {
  return mapSection(doc, pageId, sectionId, (s) => ((s.style?.look ?? null) === look ? s : patchStyle(s, { look: look ?? undefined })));
}

/** Move an item of a list prop (cards, testimonials, pictures, links); its styles live in it and move along. */
export function moveItem(
  doc: SiteDocument,
  pageId: string,
  sectionId: string,
  listKey: string,
  from: number,
  to: number,
): SiteDocument {
  return mapSection(doc, pageId, sectionId, (s) => {
    const items = s.props[listKey];
    if (!Array.isArray(items) || from === to || !(from in items) || !(to in items)) return s;
    const next: unknown[] = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    return { ...s, props: { ...s.props, [listKey]: next } };
  });
}

/** Offsets are made for one layout: a section that changes variant loses them and keeps its other styles. */
function dropOffsets(s: Section): Section {
  const elements = asProps(s.style?.elements);
  if (!Object.values(elements).some((v) => "x" in asProps(v) || "y" in asProps(v))) return s;
  const kept = Object.entries(elements).map(([path, style]) => [path, compact({ ...asProps(style), x: undefined, y: undefined })]);
  return patchStyle(s, { elements: compact(Object.fromEntries(kept) as Props) });
}

export function setSectionVariant(doc: SiteDocument, pageId: string, sectionId: string, variant: string): SiteDocument {
  return mapSection(doc, pageId, sectionId, (s) => (s.variant === variant ? s : { ...dropOffsets(s), variant }));
}

export function setSectionBackground(
  doc: SiteDocument,
  pageId: string,
  sectionId: string,
  bg: SectionBackground,
): SiteDocument {
  return mapSection(doc, pageId, sectionId, (s) => {
    if (bg === "default") {
      if (!s.style || !("background" in s.style)) return s;
      const { background: _drop, ...rest } = s.style;
      const { style: _style, ...section } = s;
      return Object.keys(rest).length > 0 ? { ...section, style: rest } : section;
    }
    return { ...s, style: { ...s.style, background: bg } };
  });
}

/** Letters that NFKD does not split into a base letter and a mark. */
const FOLD: Record<string, string> = { ß: "ss", ø: "o", ł: "l", đ: "d", æ: "ae", œ: "oe", þ: "th" };

export function slugifyPage(title: string, taken: ReadonlySet<string>): string {
  const base =
    title
      .replace(/[ßøłđæœþ]/gi, (ch) => FOLD[ch.toLowerCase()] ?? ch)
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40)
      .replace(/-+$/g, "") || "page";
  const isFree = (s: string) => !taken.has(s) && !RESERVED_PAGE_SLUGS.includes(s);
  if (isFree(base)) return base;
  for (let n = 2; ; n++) {
    const suffix = `-${n}`;
    const candidate = base.slice(0, 40 - suffix.length).replace(/-+$/g, "") + suffix;
    if (isFree(candidate)) return candidate;
  }
}

function cloneWithNewId(s: Section): Section {
  return { ...structuredClone(s), id: crypto.randomUUID() };
}

export function addPage(doc: SiteDocument, title: string): { doc: SiteDocument; pageId: string } {
  const home = doc.pages.find((p) => p.slug === "") ?? doc.pages[0];
  const navbar = home?.sections.find((s) => s.type === "navbar");
  const footer = home ? [...home.sections].reverse().find((s) => s.type === "footer") : undefined;
  const textDefaults = structuredClone(SECTION_TYPES.text.defaultProps);
  const text: Section = {
    id: crypto.randomUUID(),
    type: "text",
    variant: SECTION_TYPES.text.variants[0] ?? "",
    props: { ...textDefaults, heading: title } as Props,
  };
  const page: Page = {
    id: crypto.randomUUID(),
    slug: slugifyPage(title, new Set(doc.pages.map((p) => p.slug))),
    title,
    seo: {},
    sections: [...(navbar ? [cloneWithNewId(navbar)] : []), text, ...(footer ? [cloneWithNewId(footer)] : [])],
  };
  return { doc: { ...doc, pages: [...doc.pages, page] }, pageId: page.id };
}

export function updatePage(
  doc: SiteDocument,
  pageId: string,
  patch: { title?: string; slug?: string; description?: string; image?: string | null },
): SiteDocument {
  return mapPage(doc, pageId, (page) => {
    const next: Page = { ...page };
    if (patch.title !== undefined) next.title = patch.title;
    if (patch.slug !== undefined) next.slug = patch.slug;
    if (patch.description !== undefined) {
      if (patch.description === "") {
        const { description: _d, ...seo } = page.seo;
        next.seo = seo;
      } else {
        next.seo = { ...page.seo, description: patch.description };
      }
    }
    if (patch.image !== undefined) {
      if (patch.image === null) {
        const { image: _i, ...seo } = next.seo;
        next.seo = seo;
      } else {
        next.seo = { ...next.seo, image: patch.image };
      }
    }
    return next;
  });
}

export function pageSlugError(doc: SiteDocument, pageId: string, slug: string): string | null {
  const page = doc.pages.find((p) => p.id === pageId);
  if (page?.slug === "") return slug === "" ? null : "Invalid page address";
  if (!PAGE_SLUG_RE.test(slug)) return "Invalid page address";
  if (RESERVED_PAGE_SLUGS.includes(slug)) return "Reserved page address";
  if (doc.pages.some((p) => p.id !== pageId && p.slug === slug)) return "Duplicate page address";
  return null;
}

export function removePage(doc: SiteDocument, pageId: string): SiteDocument {
  const page = doc.pages.find((p) => p.id === pageId);
  if (!page) return doc;
  if (page.slug === "") throw new Error("cannot_remove_home");
  return { ...doc, pages: doc.pages.filter((p) => p.id !== pageId) };
}

export function updateTheme(doc: SiteDocument, patch: Partial<Theme>): SiteDocument {
  return { ...doc, theme: { ...doc.theme, ...patch } };
}

/**
 * Select a style pack (null = Webfy classic: removes `theme.pack`). Picking a pack with an editorial layout
 * switches every hero and text section to the `editorial` variant; going back leaves variants as they are.
 * Returns the same object when nothing changes.
 */
export function setPack(doc: SiteDocument, pack: string | null): SiteDocument {
  let next = doc;
  if (pack === null) {
    if ("pack" in doc.theme) {
      const { pack: _p, ...theme } = doc.theme;
      next = { ...doc, theme };
    }
  } else if (doc.theme.pack !== pack) {
    next = { ...doc, theme: { ...doc.theme, pack } };
  }
  if (pack !== null && STYLE_PACKS[pack]?.editorial) {
    let changed = false;
    const pages = next.pages.map((page) => {
      let pageChanged = false;
      const sections = page.sections.map((s) => {
        if ((s.type !== "hero" && s.type !== "text") || s.variant === "editorial") return s;
        pageChanged = true;
        return { ...dropOffsets(s), variant: "editorial" };
      });
      if (!pageChanged) return page;
      changed = true;
      return { ...page, sections };
    });
    if (changed) next = { ...next, pages };
  }
  return next;
}

export function renameSite(doc: SiteDocument, name: string): SiteDocument {
  return name === doc.name ? doc : { ...doc, name };
}

/** Set the favicon (a /media/ src), or clear it with null. */
export function setFavicon(doc: SiteDocument, src: string | null): SiteDocument {
  if (src === null) {
    const { favicon: _f, ...rest } = doc;
    return rest;
  }
  return src === doc.favicon ? doc : { ...doc, favicon: src };
}

/** Replace a section's props wholesale (e.g. "Reset to defaults" for props that fail validation). */
export function replaceSectionProps(doc: SiteDocument, pageId: string, sectionId: string, props: Props): SiteDocument {
  return mapSection(doc, pageId, sectionId, (s) => ({ ...s, props: structuredClone(props) }));
}
