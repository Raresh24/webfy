import { z } from "zod";
import { isSafeId } from "../elements";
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

/** The style hooks of an element that has its own style or look (both modes); nothing otherwise. */
function styleAttrs(ctx: RenderContext, path: string): string {
  const style = ctx.elementStyles?.get(path);
  if (!style || !isSafeId(ctx.sectionId)) return "";
  const look = style.look ? ` data-wf-el-look="${escapeAttr(style.look)}"` : "";
  return ` data-wf-el="${escapeAttr(`${ctx.sectionId}:${path}`)}"${look}`;
}

const hookAttr = (name: string) => (ctx: RenderContext, path: string): string =>
  (ctx.mode === "preview" ? ` ${name}="${escapeAttr(path)}"` : "") + styleAttrs(ctx, path);

/** Hooks of a text or button: ` data-wf-field="path"` in preview mode (inline edit), plus its style hooks. */
export const fieldAttr = hookAttr("data-wf-field");

/** Hooks of a repeated item (`items.2`): ` data-wf-item="path"` in preview mode, plus its style hooks. */
export const itemAttr = hookAttr("data-wf-item");

/** Hooks of a picture's container: ` data-wf-box="path"` in preview mode, plus its style hooks. */
export const boxAttr = hookAttr("data-wf-box");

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
