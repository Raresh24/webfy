import { HERO_CSS } from "../css";
import { z } from "zod";
import { escapeAttr, escapeHtml, safeUrl } from "../escape";
import type { SectionDefinition } from "../types";
import { buttonHtml, fieldAttr, LinkSchema, rootAttrs } from "./shared";

export const heroProps = z.object({
  eyebrow: z.string().optional(),
  title: z.string(),
  subtitle: z.string().optional(),
  primary: LinkSchema.optional(),
  secondary: LinkSchema.optional(),
  image: z.object({ src: z.string(), alt: z.string() }).optional(),
});
export type HeroProps = z.infer<typeof heroProps>;

/** Placeholder composition in theme colours, shown by the split hero until an image is added. */
const ART =
  `<div class="wf-hero__art" aria-hidden="true">` +
  `<span class="wf-hero__shape wf-hero__shape--a"></span>` +
  `<span class="wf-hero__shape wf-hero__shape--b"></span>` +
  `<span class="wf-hero__shape wf-hero__shape--c"></span>` +
  `<span class="wf-hero__shape wf-hero__shape--d"></span>` +
  `</div>`;

export const hero: SectionDefinition<HeroProps> = {
  type: "hero",
  label: "Hero",
  description: "A big headline with a short intro and buttons, to open a page.",
  variants: ["split", "centered", "fullbleed"],
  fields: [
    { key: "eyebrow", label: "Eyebrow", kind: "text", optional: true },
    { key: "title", label: "Title", kind: "text" },
    { key: "subtitle", label: "Subtitle", kind: "textarea", optional: true },
    { key: "primary", label: "Main button", kind: "link", optional: true },
    { key: "secondary", label: "Second button", kind: "link", optional: true },
    { key: "image", label: "Image", kind: "image", optional: true },
  ],
  defaultProps: {
    eyebrow: "New this season",
    title: "Say what you do in one clear sentence",
    subtitle: "Add a line or two about who it is for and why it matters. Visitors decide in seconds whether to keep reading.",
    primary: { label: "Get started", href: "#contact" },
    secondary: { label: "See our work", href: "#work" },
  },
  propsSchema: heroProps,
  render(props, variant, ctx) {
    const src = props.image ? safeUrl(props.image.src) : "#";
    const img =
      props.image && src !== "#"
        ? `<img class="wf-hero__img" src="${escapeAttr(src)}" alt="${escapeAttr(props.image.alt)}" decoding="async">`
        : "";
    const eyebrow = props.eyebrow?.trim() ? `<p class="wf-eyebrow wf-hero__eyebrow"${fieldAttr(ctx, "eyebrow")}>${escapeHtml(props.eyebrow)}</p>` : "";
    const subtitle = props.subtitle?.trim() ? `<p class="wf-hero__subtitle"${fieldAttr(ctx, "subtitle")}>${escapeHtml(props.subtitle)}</p>` : "";
    const buttons = buttonHtml(props.primary, "primary", "", fieldAttr(ctx, "primary.label")) +
      buttonHtml(props.secondary, "secondary", "", fieldAttr(ctx, "secondary.label"));
    const actions = buttons ? `<div class="wf-hero__actions">${buttons}</div>` : "";
    const content =
      `<div class="wf-hero__content">${eyebrow}` +
      `<h1 class="wf-hero__title"${fieldAttr(ctx, "title")}>${escapeHtml(props.title)}</h1>${subtitle}${actions}</div>`;

    let media = "";
    if (img) media = `<div class="wf-hero__media">${img}</div>`;
    else if (variant === "split") media = `<div class="wf-hero__media">${ART}</div>`;

    const extra = img ? "wf-hero--with-image" : "";
    if (variant === "fullbleed") {
      return `<section ${rootAttrs("hero", variant, extra)}>${media}<div class="wf-container wf-hero__inner">${content}</div></section>`;
    }
    return `<section ${rootAttrs("hero", variant, extra)}><div class="wf-container wf-hero__inner">${content}${media}</div></section>`;
  },
  css: HERO_CSS,
};
