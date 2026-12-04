import { z } from "zod";
import { CTA_CSS } from "../css/cta";
import { escapeHtml } from "../escape";
import type { SectionDefinition } from "../types";
import { buttonHtml, fieldAttr, LinkSchema, rootAttrs } from "./shared";

export const ctaProps = z.object({
  heading: z.string(),
  text: z.string().optional(),
  primary: LinkSchema.optional(),
  secondary: LinkSchema.optional(),
});
export type CtaProps = z.infer<typeof ctaProps>;

export const cta: SectionDefinition<CtaProps> = {
  type: "cta",
  label: "Call to action",
  description: "A closing prompt with one or two buttons that tells visitors what to do next.",
  variants: ["banner", "centered", "split"],
  fields: [
    { key: "heading", label: "Heading", kind: "text" },
    { key: "text", label: "Text", kind: "textarea", optional: true },
    { key: "primary", label: "Main button", kind: "link", optional: true },
    { key: "secondary", label: "Second button", kind: "link", optional: true },
  ],
  defaultProps: {
    heading: "Ready to get started?",
    text: "Tell us about your project and we will get back to you within one working day.",
    primary: { label: "Contact us", href: "#contact" },
    secondary: { label: "See pricing", href: "#pricing" },
  },
  propsSchema: ctaProps,
  render(props, variant, ctx) {
    const text = props.text?.trim() ? `<p class="wf-cta__text"${fieldAttr(ctx, "text")}>${escapeHtml(props.text)}</p>` : "";
    const buttons =
      buttonHtml(props.primary, "primary", "", fieldAttr(ctx, "primary.label")) +
      buttonHtml(props.secondary, "secondary", "", fieldAttr(ctx, "secondary.label"));
    const actions = buttons ? `<div class="wf-cta__actions">${buttons}</div>` : "";
    return (
      `<section ${rootAttrs("cta", variant)}><div class="wf-container wf-cta__inner"><div class="wf-cta__content">` +
      `<h2 class="wf-cta__heading"${fieldAttr(ctx, "heading")}>${escapeHtml(props.heading)}</h2>${text}</div>${actions}</div></section>`
    );
  },
  css: CTA_CSS,
};
