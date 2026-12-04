import type { Page, Section, SiteDocument, Theme } from "@webfy/schema";

export type Props = Record<string, unknown>;

export const section = (type: string, variant: string, props: Props): Section => ({
  id: crypto.randomUUID(),
  type,
  variant,
  props,
});

export const page = (slug: string, title: string, description: string, sections: Section[]): Page => ({
  id: crypto.randomUUID(),
  slug,
  title,
  seo: { description },
  sections,
});

export const theme = (palette: string, fontPair: string): Theme => ({ palette, fontPair, radius: "md", spacing: "normal" });

export const site = (name: string, t: Theme, pages: Page[]): SiteDocument => ({ version: 1, name, theme: t, pages });
