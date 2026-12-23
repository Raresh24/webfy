import { z } from "zod";
import { TESTIMONIALS_CSS } from "../css/testimonials";
import { escapeHtml } from "../escape";
import { ImageSchema, imageHtml } from "../image";
import type { SectionDefinition } from "../types";
import { fewClass, fieldAttr, itemAttr, rootAttrs } from "./shared";

export const testimonialsProps = z.object({
  heading: z.string().optional(),
  items: z
    .array(z.object({ quote: z.string(), name: z.string(), role: z.string().optional(), avatar: ImageSchema.optional() }))
    .min(1)
    .max(12),
});
export type TestimonialsProps = z.infer<typeof testimonialsProps>;

export const testimonials: SectionDefinition<TestimonialsProps> = {
  type: "testimonials",
  label: "Testimonials",
  description: "Quotes from customers or partners, with their names and roles.",
  variants: ["grid", "spotlight"],
  fields: [
    { key: "heading", label: "Heading", kind: "text", optional: true },
    {
      key: "items",
      label: "Testimonials",
      kind: "list",
      min: 1,
      max: 12,
      itemLabel: "Testimonial",
      fields: [
        { key: "quote", label: "Quote", kind: "textarea" },
        { key: "name", label: "Name", kind: "text" },
        { key: "role", label: "Role", kind: "text", optional: true },
        { key: "avatar", label: "Photo", kind: "image", optional: true },
      ],
      newItem: { quote: "Add what this person said about you.", name: "Customer name" },
    },
  ],
  defaultProps: {
    heading: "What our customers say",
    items: [
      { quote: "They understood what we needed after one call, and the site was live a week later.", name: "Maria Lopez", role: "Owner, Lopez Bakery" },
      { quote: "Our bookings went up as soon as the new pages were online. Everything is easy to find now.", name: "Daniel Okafor", role: "Founder, Northside Physio" },
      { quote: "I update the site myself in a few minutes. I never thought I would say that.", name: "Hannah Weber", role: "Photographer" },
    ],
  },
  propsSchema: testimonialsProps,
  render(props, variant, ctx) {
    const heading = props.heading?.trim() ? `<h2 class="wf-testimonials__heading"${fieldAttr(ctx, "heading")}>${escapeHtml(props.heading)}</h2>` : "";
    const items = props.items
      .map((item, i) => {
        const avatar = imageHtml(item.avatar, ctx, { cls: "wf-testimonials__avatar", sizes: "48px" });
        const role = item.role?.trim()
          ? `<span class="wf-testimonials__role"${fieldAttr(ctx, `items.${i}.role`)}>${escapeHtml(item.role)}</span>`
          : "";
        return (
          `<figure class="wf-testimonials__item"${itemAttr(ctx, `items.${i}`)}>` +
          `<blockquote class="wf-testimonials__quote"${fieldAttr(ctx, `items.${i}.quote`)}>${escapeHtml(item.quote)}</blockquote>` +
          `<figcaption class="wf-testimonials__who">${avatar}<span>` +
          `<span class="wf-testimonials__name"${fieldAttr(ctx, `items.${i}.name`)}>${escapeHtml(item.name)}</span>${role}</span></figcaption></figure>`
        );
      })
      .join("");
    return `<section ${rootAttrs("testimonials", variant)}><div class="wf-container">${heading}<div class="wf-testimonials__list${fewClass("testimonials", props.items.length)}">${items}</div></div></section>`;
  },
  css: TESTIMONIALS_CSS,
};
