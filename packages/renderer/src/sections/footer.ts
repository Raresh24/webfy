import { FOOTER_CSS } from "../css";
import { z } from "zod";
import { escapeHtml } from "../escape";
import type { SectionDefinition } from "../types";
import { fieldAttr, itemAttr, LinkSchema, linkHtml, rootAttrs } from "./shared";

export const footerProps = z.object({
  text: z.string(),
  links: z.array(LinkSchema),
});
export type FooterProps = z.infer<typeof footerProps>;

export const footer: SectionDefinition<FooterProps> = {
  type: "footer",
  label: "Footer",
  description: "A closing line and a few links, at the bottom of a page.",
  variants: ["simple", "columns"],
  fields: [
    { key: "text", label: "Text", kind: "textarea" },
    { key: "links", label: "Links", kind: "links", max: 8 },
  ],
  defaultProps: {
    text: "© Your brand",
    links: [
      { label: "Home", href: "/" },
      { label: "Contact", href: "#contact" },
    ],
  },
  propsSchema: footerProps,
  render(props, variant, ctx) {
    const text = props.text.trim()
      ? `<p class="wf-footer__text"${fieldAttr(ctx, "text")}>${escapeHtml(props.text).replace(/\r?\n/g, "<br>")}</p>`
      : "";
    const links = props.links.length
      ? `<nav class="wf-footer__nav" aria-label="Footer"><ul class="wf-footer__links">${props.links
          .map((l, i) => `<li${itemAttr(ctx, `links.${i}`)}>${linkHtml(l, ctx, "", fieldAttr(ctx, `links.${i}.label`))}</li>`)
          .join("")}</ul></nav>`
      : "";
    return `<footer ${rootAttrs("footer", variant)}><div class="wf-container wf-footer__inner">${text}${links}</div></footer>`;
  },
  css: FOOTER_CSS,
};
