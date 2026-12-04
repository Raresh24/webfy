import { z } from "zod";
import { MEDIA_SRC_RE, mediaFileName, parseMediaSrc } from "@webfy/schema";
import { escapeAttr } from "./escape";
import type { RenderContext } from "./types";

export const ImageSchema = z.object({
  src: z.string(),
  alt: z.string(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  widths: z.array(z.number().int().positive()).max(5).optional(),
});
export type Image = z.infer<typeof ImageSchema>;

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001F\u007F-\u009F\\\s]/;

/** Image allow-list: `https://host/…` or `/media/{file}`. Anything else is `null`. */
export function safeImageSrc(src: unknown): string | null {
  if (typeof src !== "string") return null;
  const s = src.trim();
  if (s === "" || CONTROL_CHARS.test(s)) return null;
  if (/^https:\/\/[^/]/i.test(s)) return s;
  if (MEDIA_SRC_RE.test(s)) return s;
  return null;
}

export function imageHtml(
  img: Image | undefined,
  ctx: RenderContext,
  opts: { cls: string; sizes: string; eager?: boolean; fieldPath?: string },
): string {
  if (!img) return "";
  const src = safeImageSrc(img.src);
  if (!src) return "";
  const attrs: string[] = [`class="${escapeAttr(opts.cls)}"`, `src="${escapeAttr(ctx.mediaUrl(src))}"`];
  const media = parseMediaSrc(src);
  if (media && img.widths && img.widths.length > 0) {
    const set = img.widths
      .map((w) => `${ctx.mediaUrl(`/media/${mediaFileName(media.id, w, media.ext)}`)} ${w}w`)
      .join(", ");
    attrs.push(`srcset="${escapeAttr(set)}"`, `sizes="${escapeAttr(opts.sizes)}"`);
  }
  attrs.push(`alt="${escapeAttr(img.alt)}"`);
  if (img.width) attrs.push(`width="${img.width}"`);
  if (img.height) attrs.push(`height="${img.height}"`);
  if (!opts.eager) attrs.push(`loading="lazy"`);
  attrs.push(`decoding="async"`);
  if (ctx.mode === "preview" && opts.fieldPath) attrs.push(`data-wf-field="${escapeAttr(opts.fieldPath)}"`);
  return `<img ${attrs.join(" ")}>`;
}
