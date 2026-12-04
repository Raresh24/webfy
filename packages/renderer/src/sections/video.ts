import { z } from "zod";
import { VIDEO_CSS } from "../css/video";
import { escapeAttr, escapeHtml } from "../escape";
import type { SectionDefinition } from "../types";
import { parseVideoUrl } from "../video";
import { fieldAttr, rootAttrs } from "./shared";

export const videoProps = z.object({
  url: z.string().refine((u) => parseVideoUrl(u) !== null, { message: "Use a YouTube or Vimeo video link." }),
  title: z.string().trim().min(1),
  heading: z.string().optional(),
  text: z.string().optional(),
});
export type VideoProps = z.infer<typeof videoProps>;

const PLAY_ICON = `<span class="wf-video__play" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M8 5v14l11-7z"/></svg></span>`;

export const video: SectionDefinition<VideoProps> = {
  type: "video",
  label: "Video",
  description: "A YouTube or Vimeo video with an optional heading and text.",
  variants: ["contained", "wide", "split"],
  fields: [
    { key: "url", label: "Video link", kind: "text", placeholder: "https://www.youtube.com/watch?v=…" },
    { key: "title", label: "Video title", kind: "text", placeholder: "Describes the video for screen readers" },
    { key: "heading", label: "Heading", kind: "text", optional: true },
    { key: "text", label: "Text", kind: "textarea", optional: true },
  ],
  defaultProps: {
    url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    title: "Introduction video",
    heading: "See it in action",
    text: "A short video that shows what we do.",
  },
  propsSchema: videoProps,
  render(props, variant, ctx) {
    // propsSchema guarantees a parsable url.
    const parsed = parseVideoUrl(props.url)!;
    const heading = props.heading?.trim()
      ? `<h2 class="wf-video__heading"${fieldAttr(ctx, "heading")}>${escapeHtml(props.heading)}</h2>`
      : "";
    const text = props.text?.trim()
      ? `<p class="wf-video__text"${fieldAttr(ctx, "text")}>${escapeHtml(props.text)}</p>`
      : "";
    const head = heading || text ? `<div class="wf-video__head">${heading}${text}</div>` : "";
    const inner =
      ctx.mode === "preview"
        ? (parsed.posterUrl ? `<img class="wf-video__poster" src="${escapeAttr(parsed.posterUrl)}" alt="" loading="lazy">` : "") +
          `<div class="wf-video__preview">${PLAY_ICON}<p class="wf-video__note">The video plays on the published site.</p></div>`
        : `<iframe src="${escapeAttr(parsed.embedUrl)}" title="${escapeAttr(props.title)}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
    return `<section ${rootAttrs("video", variant)}><div class="wf-container wf-video__inner">${head}<div class="wf-video__frame">${inner}</div></div></section>`;
  },
  css: VIDEO_CSS,
};
