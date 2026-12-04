import { z } from "zod";
import { escapeAttr, escapeHtml, hrefAttr, safeUrl } from "../escape";
import type { RenderContext } from "../types";

export const LinkSchema = z.object({ label: z.string(), href: z.string() });
export type Link = z.infer<typeof LinkSchema>;

/** Class attribute shared by every section root (renderSection adds `data-wf-section`). */
export function rootAttrs(type: string, variant: string, extra = ""): string {
  return `class="wf-section wf-${type} wf-${type}--${variant}${extra ? ` ${extra}` : ""}"`;
}

/** ` {block}__list--1` / `--2` for lists of one or two items, so their grid has no empty columns. */
export function fewClass(type: string, count: number): string {
  return count === 1 || count === 2 ? ` wf-${type}__list--${count}` : "";
}

/** ` data-wf-field="path"` in preview mode (the editor's inline-edit hook), nothing when publishing. */
export function fieldAttr(ctx: RenderContext, path: string): string {
  return ctx.mode === "preview" ? ` data-wf-field="${escapeAttr(path)}"` : "";
}

const trimSlash = (p: string): string => (p.length > 1 ? p.replace(/\/+$/, "") : p);

export function isCurrent(href: string, ctx: RenderContext): boolean {
  return trimSlash(safeUrl(href)) === trimSlash(ctx.hrefFor(ctx.page.slug));
}

export function linkHtml(link: Link, ctx: RenderContext | null, cls = "", attrs = ""): string {
  const current = ctx && isCurrent(link.href, ctx) ? ' aria-current="page"' : "";
  const c = cls ? ` class="${cls}"` : "";
  return `<a${c} href="${hrefAttr(link.href)}"${current}${attrs}>${escapeHtml(link.label)}</a>`;
}

/** Call-to-action link styled as a button (never marked as the current page). */
export function buttonHtml(link: Link | undefined, kind: "primary" | "secondary", cls = "", attrs = ""): string {
  if (!link || link.label.trim() === "") return "";
  return linkHtml(link, null, `wf-btn wf-btn--${kind}${cls ? ` ${cls}` : ""}`, attrs);
}
