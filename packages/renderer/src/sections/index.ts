import type { Section } from "@webfy/schema";
import { elementStyles } from "../elements";
import { sectionLook } from "../looks";
import { sectionBackground } from "../style";
import { RenderError, type RenderContext, type SectionDefinition } from "../types";
import { escapeAttr } from "../escape";
import { cards, type CardsProps } from "./cards";
import { cta, type CtaProps } from "./cta";
import { form, type FormProps } from "./form";
import { footer, type FooterProps } from "./footer";
import { gallery, type GalleryProps } from "./gallery";
import { hero, type HeroProps } from "./hero";
import { navbar, type NavbarProps } from "./navbar";
import { testimonials, type TestimonialsProps } from "./testimonials";
import { text, type TextProps } from "./text";
import { video, type VideoProps } from "./video";
import { textImage, type TextImageProps } from "./text-image";

export interface SectionPropsMap {
  navbar: NavbarProps;
  hero: HeroProps;
  text: TextProps;
  "text-image": TextImageProps;
  cards: CardsProps;
  testimonials: TestimonialsProps;
  cta: CtaProps;
  gallery: GalleryProps;
  video: VideoProps;
  form: FormProps;
  footer: FooterProps;
}
export type SectionType = keyof SectionPropsMap;
export type PropsOf<K extends SectionType> = SectionPropsMap[K];

export const SECTION_TYPES: { readonly [K in SectionType]: SectionDefinition<PropsOf<K>> } = {
  navbar,
  hero,
  text,
  "text-image": textImage,
  cards,
  testimonials,
  cta,
  gallery,
  video,
  form,
  footer,
};

export function isSectionType(type: string): type is SectionType {
  return Object.prototype.hasOwnProperty.call(SECTION_TYPES, type);
}

function renderWith<P>(def: SectionDefinition<P>, section: Section, ctx: RenderContext): string {
  const parsed = def.propsSchema.safeParse(section.props);
  if (!parsed.success) {
    const detail = parsed.error.issues
      .map((i) => (i.path.length ? `${i.path.map(String).join(".")}: ${i.message}` : i.message))
      .join("; ");
    throw new RenderError("invalid_props", section.id, `Invalid ${def.label.toLowerCase()} settings: ${detail}`);
  }
  const variant = def.variants.includes(section.variant) ? section.variant : (def.variants[0] ?? "");
  const html = def.render(parsed.data, variant, { ...ctx, sectionId: section.id, elementStyles: elementStyles(section) });
  // Tag the root element so the editor preview can map clicks back to sections.
  const bg = sectionBackground(section.style);
  const bgClass = bg === "default" ? "" : ` wf-bg-${bg}`;
  const look = sectionLook(section.style);
  const lookAttr = look ? ` data-wf-look="${escapeAttr(look)}"` : "";
  const tagged = html.replace(/^<([a-z]+)/, (tag) => `${tag} data-wf-section="${escapeAttr(section.id)}"${lookAttr}`);
  // Every root comes from rootAttrs, so the class attribute is there; append the background class to it.
  return bgClass ? tagged.replace(/^(<[a-z]+ data-wf-section="[^"]*"[^>]*? class="[^"]*)"/, `$1${bgClass}"`) : tagged;
}

/** Validate a section's props and render it to an HTML string. */
export function renderSection(section: Section, ctx: RenderContext): string {
  const type = section.type;
  if (!isSectionType(type)) {
    throw new RenderError("unknown_section", section.id, `Unknown section type "${type}"`);
  }
  switch (type) {
    case "navbar":
      return renderWith(SECTION_TYPES.navbar, section, ctx);
    case "hero":
      return renderWith(SECTION_TYPES.hero, section, ctx);
    case "text":
      return renderWith(SECTION_TYPES.text, section, ctx);
    case "text-image":
      return renderWith(SECTION_TYPES["text-image"], section, ctx);
    case "cards":
      return renderWith(SECTION_TYPES.cards, section, ctx);
    case "testimonials":
      return renderWith(SECTION_TYPES.testimonials, section, ctx);
    case "cta":
      return renderWith(SECTION_TYPES.cta, section, ctx);
    case "gallery":
      return renderWith(SECTION_TYPES.gallery, section, ctx);
    case "video":
      return renderWith(SECTION_TYPES.video, section, ctx);
    case "form":
      return renderWith(SECTION_TYPES.form, section, ctx);
    case "footer":
      return renderWith(SECTION_TYPES.footer, section, ctx);
  }
}
