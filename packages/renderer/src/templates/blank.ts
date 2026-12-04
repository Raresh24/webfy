import type { SiteDocument } from "@webfy/schema";
import { page, section, site, theme } from "./build";

export function createBlankSite(name: string): SiteDocument {
  return site(name, theme("neutral", "inter"), [
    page("", "Home", `Welcome to ${name}.`, [
      section("navbar", "simple", { brand: name, links: "auto" }),
      section("footer", "simple", { text: `© ${name}`, links: [] }),
    ]),
  ]);
}
