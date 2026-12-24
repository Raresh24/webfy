import { z } from "zod";
import { CARDS_CSS } from "../css/cards";
import { escapeHtml, hrefAttr } from "../escape";
import { ImageSchema, imageHtml } from "../image";
import type { SectionDefinition } from "../types";
import { fewClass, fieldAttr, itemAttr, LinkSchema, rootAttrs } from "./shared";

export const cardsProps = z.object({
  heading: z.string().optional(),
  intro: z.string().optional(),
  items: z
    .array(z.object({ title: z.string(), text: z.string(), image: ImageSchema.optional(), link: LinkSchema.optional() }))
    .min(1)
    .max(12),
});
export type CardsProps = z.infer<typeof cardsProps>;

export const cards: SectionDefinition<CardsProps> = {
  type: "cards",
  label: "Cards",
  description: "A set of short cards, each with a title, text and optional picture or link.",
  variants: ["grid", "boxed", "numbered"],
  fields: [
    { key: "heading", label: "Heading", kind: "text", optional: true },
    { key: "intro", label: "Intro", kind: "textarea", optional: true },
    {
      key: "items",
      label: "Cards",
      kind: "list",
      min: 1,
      max: 12,
      itemLabel: "Card",
      fields: [
        { key: "title", label: "Title", kind: "text" },
        { key: "text", label: "Text", kind: "textarea" },
        { key: "image", label: "Image", kind: "image", optional: true },
        { key: "link", label: "Link", kind: "link", optional: true },
      ],
      newItem: { title: "New card", text: "Describe this card in a sentence or two." },
    },
  ],
  defaultProps: {
    heading: "What we do",
    intro: "Three things we do well, in a few words each.",
    items: [
      { title: "Design", text: "Clear, focused pages that make it easy for visitors to understand what you offer." },
      { title: "Build", text: "Fast websites that work on every device and are simple to keep up to date." },
      { title: "Support", text: "A real person to ask when something is unclear, before and after launch." },
    ],
  },
  propsSchema: cardsProps,
  render(props, variant, ctx) {
    const heading = props.heading?.trim() ? `<h2 class="wf-cards__heading"${fieldAttr(ctx, "heading")}>${escapeHtml(props.heading)}</h2>` : "";
    const intro = props.intro?.trim() ? `<p class="wf-cards__intro"${fieldAttr(ctx, "intro")}>${escapeHtml(props.intro)}</p>` : "";
    const head = heading || intro ? `<div class="wf-cards__head">${heading}${intro}</div>` : "";
    const items = props.items
      .map((item, i) => {
        const img = imageHtml(item.image, ctx, { cls: "wf-cards__img", sizes: "(min-width: 900px) 33vw, (min-width: 720px) 50vw, 100vw" });
        const link =
          item.link && item.link.label.trim() !== ""
            ? `<a class="wf-cards__link" href="${hrefAttr(item.link.href)}"${fieldAttr(ctx, `items.${i}.link.label`)}>${escapeHtml(item.link.label)}</a>`
            : "";
        return (
          `<li class="wf-cards__item"${itemAttr(ctx, `items.${i}`)}>${img}` +
          `<h3 class="wf-cards__title"${fieldAttr(ctx, `items.${i}.title`)}>${escapeHtml(item.title)}</h3>` +
          `<p class="wf-cards__text"${fieldAttr(ctx, `items.${i}.text`)}>${escapeHtml(item.text)}</p>${link}</li>`
        );
      })
      .join("");
    return `<section ${rootAttrs("cards", variant)}><div class="wf-container">${head}<ul class="wf-cards__list${fewClass("cards", props.items.length)}">${items}</ul></div></section>`;
  },
  css: CARDS_CSS,
};
