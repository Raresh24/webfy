import { z } from "zod";
import { mediaFileName, parseMediaSrc } from "@webfy/schema";
import { GALLERY_CSS } from "../css/gallery";
import { escapeAttr, escapeHtml } from "../escape";
import { ImageSchema, imageHtml, safeImageSrc } from "../image";
import type { RenderContext, SectionDefinition } from "../types";
import { fieldAttr, itemAttr, rootAttrs } from "./shared";

const galleryImage = ImageSchema.extend({ caption: z.string().optional() });
export const galleryProps = z.object({
  heading: z.string().optional(),
  intro: z.string().optional(),
  images: z.array(galleryImage).max(24),
});
export type GalleryProps = z.infer<typeof galleryProps>;

const SIZES: Record<string, string> = {
  grid: "(min-width: 900px) 33vw, (min-width: 560px) 50vw, 100vw",
  masonry: "(min-width: 900px) 33vw, (min-width: 560px) 50vw, 100vw",
  carousel: "(min-width: 900px) 40vw, 80vw",
};

/** The file the lightbox opens: the widest variant of an uploaded image, or the external URL itself. */
function largestHref(img: z.infer<typeof galleryImage>, src: string, ctx: RenderContext): string {
  const media = parseMediaSrc(src);
  if (!media) return ctx.mediaUrl(src);
  const width = Math.max(media.width, ...(img.widths ?? []));
  return ctx.mediaUrl(`/media/${mediaFileName(media.id, width, media.ext)}`);
}

export const gallery: SectionDefinition<GalleryProps> = {
  type: "gallery",
  label: "Gallery",
  description: "A set of pictures that open full size, as a grid, masonry columns or a carousel.",
  variants: ["grid", "masonry", "carousel"],
  fields: [
    { key: "heading", label: "Heading", kind: "text", optional: true },
    { key: "intro", label: "Intro", kind: "textarea", optional: true },
    { key: "images", label: "Images", kind: "images", max: 24 },
  ],
  defaultProps: { heading: "Gallery", intro: "A few pictures from our work.", images: [] },
  propsSchema: galleryProps,
  render(props, variant, ctx) {
    const heading = props.heading?.trim()
      ? `<h2 class="wf-gallery__heading"${fieldAttr(ctx, "heading")}>${escapeHtml(props.heading)}</h2>`
      : "";
    const intro = props.intro?.trim()
      ? `<p class="wf-gallery__intro"${fieldAttr(ctx, "intro")}>${escapeHtml(props.intro)}</p>`
      : "";
    const head = heading || intro ? `<div class="wf-gallery__head">${heading}${intro}</div>` : "";
    const sizes = SIZES[variant] ?? SIZES.grid!;
    const items = props.images.flatMap((image, i) => {
      const src = safeImageSrc(image.src);
      if (!src) return [];
      const picture = imageHtml(image, ctx, { cls: "wf-gallery__img", sizes });
      const caption = image.caption?.trim()
        ? `<figcaption class="wf-gallery__caption"${fieldAttr(ctx, `images.${i}.caption`)}>${escapeHtml(image.caption)}</figcaption>`
        : "";
      // An image with no alt text leaves the link without a name: fall back to the caption, then the position.
      const label = image.alt.trim()
        ? ""
        : ` aria-label="${escapeAttr(image.caption?.trim() || `Open image ${i + 1} of ${props.images.length}`)}"`;
      const link = `<a class="wf-gallery__link" href="${escapeAttr(largestHref(image, src, ctx))}"${label} data-wf-lightbox>${picture}</a>`;
      return [`<li class="wf-gallery__item"${itemAttr(ctx, `images.${i}`)}>${link}${caption}</li>`];
    });
    const list =
      items.length > 0
        ? items.join("")
        : Array.from({ length: 3 }, () => `<li class="wf-gallery__item wf-gallery__placeholder" aria-hidden="true"></li>`).join("");
    const ul = `<ul class="wf-gallery__list">${list}</ul>`;
    const body =
      variant === "carousel"
        ? `<div class="wf-gallery__carousel">${ul}` +
          `<button class="wf-gallery__nav wf-gallery__nav--prev" type="button" hidden data-wf-carousel-prev aria-label="Previous images">‹</button>` +
          `<button class="wf-gallery__nav wf-gallery__nav--next" type="button" hidden data-wf-carousel-next aria-label="Next images">›</button></div>`
        : ul;
    return `<section ${rootAttrs("gallery", variant)}><div class="wf-container">${head}${body}</div></section>`;
  },
  css: GALLERY_CSS,
};
