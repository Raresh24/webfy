import { describe, expect, it } from "vitest";
import { fontBytes } from "@webfy/fonts/data";
import { TEMPLATES, TEMPLATE_IDS, createSiteFromTemplate, renderSite, validateForPublish } from "../src/index";

const ids = (doc: ReturnType<typeof createSiteFromTemplate>) =>
  doc.pages.flatMap((p) => [p.id, ...p.sections.map((s) => s.id)]);

describe("templates", () => {
  it("lists every template id in order", () => {
    expect(TEMPLATES.map((t) => t.id)).toEqual([...TEMPLATE_IDS]);
  });

  for (const id of TEMPLATE_IDS) {
    describe(id, () => {
      const doc = createSiteFromTemplate(id, "Acme & Co");

      it("validates and renders", () => {
        expect(validateForPublish(doc).ok).toBe(true);
        const files = renderSite(doc, { isDemo: false, fontBytes, siteUrl: "https://acme.example.com" });
        const home = files.find((f) => f.path === "index.html")!;
        expect(home.body).toContain("Acme &amp; Co");
        expect(home.body).not.toContain("Acme & Co");
      });

      it("uses the advertised theme", () => {
        expect(doc.theme).toEqual(TEMPLATES.find((t) => t.id === id)!.theme);
      });

      it("gives fresh ids on every call", () => {
        const other = ids(createSiteFromTemplate(id, "Acme & Co"));
        expect(ids(doc).filter((x) => other.includes(x))).toEqual([]);
      });
    });
  }

  it("template copy has no gendered pronouns", () => {
    for (const id of TEMPLATE_IDS) {
      expect(JSON.stringify(createSiteFromTemplate(id, "Acme")), id).not.toMatch(/\b(she|her|he|him|his)\b/i);
    }
  });

  it("business and landing copy make no invented claims or duplicate buttons", () => {
    expect(JSON.stringify(createSiteFromTemplate("business", "Acme"))).not.toMatch(/since \d{4}/);
    const hero = createSiteFromTemplate("landing", "Acme").pages[0]!.sections.find((s) => s.type === "hero")!;
    expect((hero.props as Record<string, unknown>).secondary).toBeUndefined();
  });

  it("portfolio, business and landing use at least five section types", () => {
    for (const id of ["portfolio", "business", "landing"] as const) {
      const types = new Set(createSiteFromTemplate(id, "X").pages.flatMap((p) => p.sections.map((s) => s.type)));
      expect(types.size, id).toBeGreaterThanOrEqual(5);
    }
  });

  it("portfolio, business and landing contain a form section", () => {
    for (const id of ["portfolio", "business", "landing"] as const) {
      const has = createSiteFromTemplate(id, "X").pages.some((p) => p.sections.some((s) => s.type === "form"));
      expect(has, id).toBe(true);
    }
  });

  it("starter has the home and about pages", () => {
    expect(createSiteFromTemplate("starter", "X").pages.map((p) => p.slug)).toEqual(["", "about"]);
  });
});
