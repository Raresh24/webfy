import { describe, expect, it } from "vitest";
import { fontBytes } from "@webfy/fonts/data";
import { createStarterSite, type SiteDocument } from "@webfy/schema";
import { SECTION_TYPES, renderSite, sha256Hex } from "../src/index";

/** Every section type and variant on one page, with fixed ids. */
function allSections(pack?: string): SiteDocument {
  const doc = createStarterSite("Acme");
  const sections = Object.values(SECTION_TYPES).flatMap((def) =>
    def.variants.map((variant) => ({ id: `${def.type}-${variant}`, type: def.type, variant, props: structuredClone(def.defaultProps) as Record<string, unknown> })),
  );
  return { ...doc, theme: { ...doc.theme, ...(pack ? { pack } : {}) }, pages: [{ id: "home", slug: "", title: "Home", seo: {}, sections }] };
}

const digest = (doc: SiteDocument) =>
  sha256Hex(
    renderSite(doc, { isDemo: false, fontBytes, siteUrl: "https://acme.example.com" })
      .map((f) => `${f.path}\n${typeof f.body === "string" ? f.body : f.body.length}`)
      .join("\n"),
  );

/** Recorded before styles on single elements existed: a document that uses none publishes the same bytes. */
describe("a document without looks or element styles", () => {
  it.each([
    [undefined, "33920a1347fc7aa241017568dc5cc692f734c32f024c7748b29c1b9b97dc637f"],
    ["neo-brutalism", "62db82c3d8eab07b2ded72ae1fc5b9ce9484bf379141c8648466120925be11e8"],
    ["editorial-magazine", "81dc283fadd053c2f6880c411730db97ba2a912e39111cc05fca10e4988f401b"],
  ])("publishes the same files as before (%s)", (pack, hash) => {
    expect(digest(allSections(pack))).toBe(hash);
  });
});
