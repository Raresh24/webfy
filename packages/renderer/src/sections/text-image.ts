import { z } from "zod";
import { TEXT_IMAGE_CSS } from "../css/text-image";
import { escapeHtml } from "../escape";
import { ImageSchema, imageHtml } from "../image";
import { renderRichText } from "../inline";
import type { SectionDefinition } from "../types";
import { boxAttr, buttonHtml, fieldAttr, LinkSchema, rootAttrs } from "./shared";

export const textImageProps = z.object({
  eyebrow: z.string().optional(),
  heading: z.string(),
  body: z.string().max(10_000),
  image: ImageSchema.optional(),
  link: LinkSchema.optional(),
});
export type TextImageProps = z.infer<typeof textImageProps>;

/** Placeholder composition in theme colours, shown until an image is added. */
const ART =
  `<div class="wf-text-image__art" aria-hidden="true">` +
  `<span class="wf-text-image__shape wf-text-image__shape--a"></span>` +
  `<span class="wf-text-image__shape wf-text-image__shape--b"></span>` +
  `<span class="wf-text-image__shape wf-text-image__shape--c"></span>` +
  `</div>`;

export const textImage: SectionDefinition<TextImageProps> = {
  type: "text-image",
  label: "Text + image",
  description: "A heading and text next to a picture, with an optional link.",
  variants: ["image-left", "image-right"],
  fields: [
    { key: "eyebrow", label: "Eyebrow", kind: "text", optional: true },
    { key: "heading", label: "Heading", kind: "text" },
    { key: "body", label: "Text", kind: "richtext", maxLength: 10_000 },
    { key: "image", label: "Image", kind: "image", optional: true },
    { key: "link", label: "Link", kind: "link", optional: true },
  ],
  defaultProps: {
    eyebrow: "Our story",
    heading: "Made by people who care about the details",
    body: "Tell the story behind your work. Who is on the team, how you got started and what you do differently from everyone else.\n\nKeep it short and specific. A picture of your workspace or your product makes it feel real.",
    link: { label: "Meet the team", href: "#team" },
  },
  propsSchema: textImageProps,
  render(props, variant, ctx) {
    const img = imageHtml(props.image, ctx, {
      cls: "wf-text-image__img",
      sizes: "(min-width: 900px) 50vw, 100vw",
    });
    const eyebrow = props.eyebrow?.trim()
      ? `<p class="wf-eyebrow wf-text-image__eyebrow"${fieldAttr(ctx, "eyebrow")}>${escapeHtml(props.eyebrow)}</p>`
      : "";
    const link = buttonHtml(props.link, "secondary", "", fieldAttr(ctx, "link.label"));
    const content =
      `<div class="wf-text-image__content">${eyebrow}` +
      `<h2 class="wf-text-image__heading"${fieldAttr(ctx, "heading")}>${escapeHtml(props.heading)}</h2>` +
      `<div class="wf-text-image__body wf-prose"${fieldAttr(ctx, "body")}>${renderRichText(props.body, ctx.mode === "preview")}</div>` +
      `${link ? `<div class="wf-text-image__link">${link}</div>` : ""}</div>`;
    const media = `<div class="wf-text-image__media"${boxAttr(ctx, "image")}>${img || ART}</div>`;
    return `<section ${rootAttrs("text-image", variant)}><div class="wf-container wf-text-image__inner">${content}${media}</div></section>`;
  },
  css: TEXT_IMAGE_CSS,
};
