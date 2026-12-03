import type { z } from "zod";
import type { Page, SiteDocument } from "@webfy/schema";

export interface RenderContext {
  site: SiteDocument;
  /** The page being rendered. */
  page: Page;
  pages: Page[];
  isDemo: boolean;
  /** Link to a page by slug: `""` → `"/"`, `"about"` → `"/about/"`. */
  hrefFor(pageSlug: string): string;
}

export interface SectionDefinition<P> {
  type: string;
  /** Human name for the editor. */
  label: string;
  variants: readonly string[];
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
  opts: { isDemo: boolean; hrefFor?: (pageSlug: string) => string },
): RenderContext {
  return { site, page, pages: site.pages, isDemo: opts.isDemo, hrefFor: opts.hrefFor ?? pageHref };
}
