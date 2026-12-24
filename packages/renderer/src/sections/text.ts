import { TEXT_CSS } from "../css";
import { z } from "zod";
import { escapeHtml } from "../escape";
import { renderRichText } from "../inline";
import type { SectionDefinition } from "../types";
import { fieldAttr, rootAttrs } from "./shared";

export const textProps = z.object({
  heading: z.string().optional(),
  body: z.string().max(10_000),
});
export type TextProps = z.infer<typeof textProps>;

export const text: SectionDefinition<TextProps> = {
  type: "text",
  label: "Text",
  description: "A heading with one or more paragraphs of text.",
  variants: ["single", "two-column", "editorial"],
  fields: [
    { key: "heading", label: "Heading", kind: "text", optional: true },
    { key: "body", label: "Text", kind: "richtext", maxLength: 10_000 },
  ],
  defaultProps: {
    heading: "A few words about us",
    body: "Write a short paragraph here. Say what you offer, where you work and what makes your approach different.\n\nA second paragraph can add detail. Use **bold** for the words that matter, *italics* for a softer emphasis and [links](#contact) to point people onward.",
  },
  propsSchema: textProps,
  render(props, variant, ctx) {
    const heading = props.heading?.trim() ? `<h2 class="wf-text__heading"${fieldAttr(ctx, "heading")}>${escapeHtml(props.heading)}</h2>` : "";
    return (
      `<section ${rootAttrs("text", variant)}><div class="wf-container wf-text__inner">` +
      `${heading}<div class="wf-text__body wf-prose${variant === "editorial" ? " wf-text__body--editorial" : ""}"${fieldAttr(ctx, "body")}>${renderRichText(props.body, ctx.mode === "preview")}</div>` +
      `</div></section>`
    );
  },
  css: TEXT_CSS,
};
