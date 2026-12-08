import { createStarterSite } from "@webfy/schema";
import type { SiteDocument } from "@webfy/schema";

export function createStarterTemplate(name: string): SiteDocument {
  return createStarterSite(name);
}
