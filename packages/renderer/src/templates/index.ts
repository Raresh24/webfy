import type { SiteDocument, Theme } from "@webfy/schema";
import { createBlankSite } from "./blank";
import { createBusinessSite } from "./business";
import { createLandingSite } from "./landing";
import { createPortfolioSite } from "./portfolio";
import { createStarterTemplate } from "./starter";

export const TEMPLATE_IDS = ["blank", "starter", "portfolio", "business", "landing"] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export interface TemplateInfo {
  id: TemplateId;
  name: string;
  description: string;
  theme: Theme;
}

const theme = (palette: string, fontPair: string): Theme => ({ palette, fontPair, radius: "md", spacing: "normal" });

export const TEMPLATES: readonly TemplateInfo[] = [
  { id: "blank", name: "Blank", description: "An empty home page with a navigation bar and footer.", theme: theme("neutral", "inter") },
  { id: "starter", name: "Starter", description: "Two simple pages to get going.", theme: theme("neutral", "inter") },
  { id: "portfolio", name: "Portfolio", description: "Show your work with a gallery, a short bio and a contact form.", theme: theme("midnight", "classic") },
  { id: "business", name: "Business", description: "Services, reviews and a contact form for a local business.", theme: theme("forest", "classic") },
  { id: "landing", name: "Landing page", description: "Launch a product with features, testimonials and a clear call to action.", theme: theme("ocean", "inter") },
];

const BUILDERS: Record<TemplateId, (name: string) => SiteDocument> = {
  blank: createBlankSite,
  starter: createStarterTemplate,
  portfolio: createPortfolioSite,
  business: createBusinessSite,
  landing: createLandingSite,
};

/** A new site document from a template; every page and section gets a fresh id. */
export function createSiteFromTemplate(id: TemplateId, name: string): SiteDocument {
  return BUILDERS[id](name);
}
