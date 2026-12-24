import type { z } from "zod";
import type { Page, SiteDocument } from "@webfy/schema";
import type { ElementStyle } from "./elements";
import type { FieldDef } from "./fields";

export interface RenderContext {
  site: SiteDocument;
  /** Id of the section being rendered (set by renderSection). */
  sectionId?: string;
  /** Styles of single elements in that section, by path (set by renderSection). */
  elementStyles?: ReadonlyMap<string, ElementStyle>;
  /** The page being rendered. */
  page: Page;
  pages: Page[];
  isDemo: boolean;
  /** `preview` adds `data-wf-field` hooks for the editor; `publish` never does. */
  mode: "publish" | "preview";
  /** Link to a page by slug: `""` → `"/"`, `"about"` → `"/about/"`. */
  hrefFor(pageSlug: string): string;
  /** Maps a `/media/{file}` source to its served URL: identity when publishing, `mediaBase` in preview. */
  mediaUrl(src: string): string;
}

export interface SectionDefinition<P> {
  type: string;
  /** Human name for the editor. */
  label: string;
  /** One sentence for the editor's add-section picker. */
  description: string;
  variants: readonly string[];
  /** Every prop key is covered by exactly one field. */
  fields: readonly FieldDef[];
  defaultProps: P;
  propsSchema: z.ZodType<P>;
  /** Returns an HTML string. Every user-provided value must be escaped / passed through safeUrl. */
  render(props: P, variant: string, ctx: RenderContext): string;
  /** Section stylesheet: `wf-` classes and theme variables only. */
  css: string;
}

export type RenderErrorCode = "unknown_section" | "invalid_props";

export class RenderError extends Error {
  readonly code: RenderErrorCode;
  readonly sectionId: string;
  constructor(code: RenderErrorCode, sectionId: string, message: string) {
    super(message);
    this.name = "RenderError";
    this.code = code;
    this.sectionId = sectionId;
  }
}

export function pageHref(pageSlug: string): string {
  return pageSlug === "" ? "/" : `/${pageSlug}/`;
}

export function makeRenderContext(
  site: SiteDocument,
  page: Page,
  opts: { isDemo: boolean; mode?: "publish" | "preview"; hrefFor?: (pageSlug: string) => string; mediaBase?: string },
): RenderContext {
  return {
    site,
    page,
    pages: site.pages,
    isDemo: opts.isDemo,
    mode: opts.mode ?? "publish",
    hrefFor: opts.hrefFor ?? pageHref,
    mediaUrl: (src) => {
      const base = opts.mediaBase;
      return base !== undefined && src.startsWith("/media/") ? `${base.replace(/\/+$/, "")}/${src.slice("/media/".length)}` : src;
    },
  };
}
