import { z } from "zod";
import { escapeHtml, hrefAttr, safeUrl } from "../escape";
import type { RenderContext } from "../types";

export const LinkSchema = z.object({ label: z.string(), href: z.string() });
export type Link = z.infer<typeof LinkSchema>;

/** Class attribute shared by every section root (renderSection adds `data-wf-section`). */
export function rootAttrs(type: string, variant: string, extra = ""): string {
  return `class="wf-section wf-${type} wf-${type}--${variant}${extra ? ` ${extra}` : ""}"`;
}

export function isCurrent(href: string, ctx: RenderContext): boolean {
  return safeUrl(href) === ctx.hrefFor(ctx.page.slug);
}

export function linkHtml(link: Link, ctx: RenderContext | null, cls = ""): string {
  const current = ctx && isCurrent(link.href, ctx) ? ' aria-current="page"' : "";
  const c = cls ? ` class="${cls}"` : "";
  return `<a${c} href="${hrefAttr(link.href)}"${current}>${escapeHtml(link.label)}</a>`;
}

/** Call-to-action link styled as a button (never marked as the current page). */
export function buttonHtml(link: Link | undefined, kind: "primary" | "secondary", cls = ""): string {
  if (!link || link.label.trim() === "") return "";
  return linkHtml(link, null, `wf-btn wf-btn--${kind}${cls ? ` ${cls}` : ""}`);
}
