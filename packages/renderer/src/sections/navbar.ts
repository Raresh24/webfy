import { NAVBAR_CSS } from "../css";
import { z } from "zod";
import { escapeAttr, escapeHtml } from "../escape";
import type { RenderContext, SectionDefinition } from "../types";
import { buttonHtml, fieldAttr, LinkSchema, linkHtml, rootAttrs, type Link } from "./shared";

export const navbarProps = z.object({
  brand: z.string(),
  links: z.union([z.literal("auto"), z.array(LinkSchema).max(8)]),
  cta: LinkSchema.optional(),
});
export type NavbarProps = z.infer<typeof navbarProps>;

function resolveLinks(props: NavbarProps, ctx: RenderContext): Link[] {
  if (props.links !== "auto") return props.links;
  return ctx.pages.map((p) => ({ label: p.title, href: ctx.hrefFor(p.slug) }));
}

function list(links: Link[], ctx: RenderContext, cls: string): string {
  if (links.length === 0) return "";
  return `<ul class="${cls}">${links.map((l) => `<li>${linkHtml(l, ctx)}</li>`).join("")}</ul>`;
}

export const navbar: SectionDefinition<NavbarProps> = {
  type: "navbar",
  label: "Navigation bar",
  description: "Your site name and links to your pages, at the top of every page.",
  variants: ["simple", "centered"],
  fields: [
    { key: "brand", label: "Site name", kind: "text" },
    { key: "links", label: "Links", kind: "navLinks", max: 8 },
    { key: "cta", label: "Button", kind: "link", optional: true },
  ],
  defaultProps: { brand: "Your brand", links: "auto", cta: { label: "Contact", href: "#contact" } },
  propsSchema: navbarProps,
  render(props, variant, ctx) {
    const links = resolveLinks(props, ctx);
    const brand = `<a class="wf-navbar__brand" href="${escapeAttr(ctx.hrefFor(""))}"${fieldAttr(ctx, "brand")}>${escapeHtml(props.brand)}</a>`;
    const desktop = links.length
      ? `<nav class="wf-navbar__nav" aria-label="Main">${list(links, ctx, "wf-navbar__links")}</nav>`
      : "";
    const cta = buttonHtml(props.cta, "primary", "wf-navbar__cta", fieldAttr(ctx, "cta.label"));
    const panelCta = buttonHtml(props.cta, "primary", "", fieldAttr(ctx, "cta.label"));
    const menu =
      links.length || panelCta
        ? `<details class="wf-navbar__menu" data-wf-menu>` +
          `<summary class="wf-navbar__toggle"><span class="wf-navbar__icon" aria-hidden="true"></span>Menu</summary>` +
          `<nav class="wf-navbar__panel" aria-label="Main">${list(links, ctx, "wf-navbar__panel-links")}${panelCta}</nav>` +
          `</details>`
        : "";
    return (
      `<header ${rootAttrs("navbar", variant)}>` +
      `<div class="wf-container wf-navbar__inner">${brand}${desktop}${cta}${menu}</div>` +
      `</header>`
    );
  },
  css: NAVBAR_CSS,
};
