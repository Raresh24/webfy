import { FOOTER_CSS } from "../css";
import { z } from "zod";
import { escapeHtml } from "../escape";
import type { SectionDefinition } from "../types";
import { LinkSchema, linkHtml, rootAttrs } from "./shared";

export const footerProps = z.object({
  text: z.string(),
  links: z.array(LinkSchema),
});
export type FooterProps = z.infer<typeof footerProps>;

export const footer: SectionDefinition<FooterProps> = {
  type: "footer",
  label: "Footer",
  variants: ["simple", "columns"],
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
      ? `<p class="wf-footer__text">${escapeHtml(props.text).replace(/\r?\n/g, "<br>")}</p>`
      : "";
    const links = props.links.length
      ? `<nav class="wf-footer__nav" aria-label="Footer"><ul class="wf-footer__links">${props.links
          .map((l) => `<li>${linkHtml(l, ctx)}</li>`)
          .join("")}</ul></nav>`
      : "";
    return `<footer ${rootAttrs("footer", variant)}><div class="wf-container wf-footer__inner">${text}${links}</div></footer>`;
  },
  css: FOOTER_CSS,
};
