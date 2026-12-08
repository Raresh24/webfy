import { z } from "zod";

export const ThemeSchema = z.object({
  palette: z.string(),
  fontPair: z.string(),
  radius: z.enum(["none", "sm", "md", "lg"]),
  spacing: z.enum(["compact", "normal", "relaxed"]),
  /** Style pack id (see @webfy/renderer STYLE_PACKS); unknown ids render like no pack. */
  pack: z.string().max(40).optional(),
});

export const SectionSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  variant: z.string(),
  props: z.record(z.string(), z.unknown()),
  style: z.record(z.string(), z.unknown()).optional(),
});

export const PageSchema = z.object({
  id: z.string().min(1),
  slug: z.string(),
  title: z.string().trim().min(1).max(60),
  seo: z.object({ description: z.string().optional(), image: z.string().max(2048).optional() }),
  sections: z.array(SectionSchema),
});

export const SiteNameSchema = z.string().trim().min(1).max(80);

export const PAGE_SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
export const RESERVED_PAGE_SLUGS: readonly string[] = ["assets"];

export const SiteDocumentSchema = z
  .object({
    version: z.literal(1),
    name: SiteNameSchema,
    favicon: z.string().max(200).optional(),
    theme: ThemeSchema,
    pages: z.array(PageSchema).min(1).max(20),
  })
  .superRefine((doc, ctx) => {
    const seen = new Set<string>();
    const sectionIds = new Set<string>();
    let homeCount = 0;
    doc.pages.forEach((page, i) => {
      page.sections.forEach((section, j) => {
        if (sectionIds.has(section.id)) {
          ctx.addIssue({ code: "custom", message: "Duplicate section id", path: ["pages", i, "sections", j, "id"] });
        }
        sectionIds.add(section.id);
      });
      const issue = (message: string) => ctx.addIssue({ code: "custom", message, path: ["pages", i, "slug"] });
      if (page.slug === "") {
        homeCount += 1;
        if (homeCount > 1) issue("Only one home page is allowed");
        return;
      }
      if (!PAGE_SLUG_RE.test(page.slug)) {
        issue("Invalid page address");
        return;
      }
      if (RESERVED_PAGE_SLUGS.includes(page.slug)) {
        issue("Reserved page address");
        return;
      }
      if (seen.has(page.slug)) issue("Duplicate page address");
      seen.add(page.slug);
    });
    if (homeCount === 0) {
      ctx.addIssue({ code: "custom", message: "A home page is required", path: ["pages", 0, "slug"] });
    }
  });

export type Theme = z.infer<typeof ThemeSchema>;
export type Section = z.infer<typeof SectionSchema>;
export type Page = z.infer<typeof PageSchema>;
export type SiteDocument = z.infer<typeof SiteDocumentSchema>;

export function createEmptySite(name: string): SiteDocument {
  return {
    version: 1,
    name,
    theme: { palette: "neutral", fontPair: "inter", radius: "md", spacing: "normal" },
    pages: [{ id: crypto.randomUUID(), slug: "", title: "Home", seo: {}, sections: [] }],
  };
}

export function createStarterSite(name: string): SiteDocument {
  const section = (type: string, variant: string, props: Record<string, unknown>): Section => ({
    id: crypto.randomUUID(),
    type,
    variant,
    props,
  });
  const navbar = () =>
    section("navbar", "simple", { brand: name, links: "auto", cta: { label: "Get in touch", href: "/about/" } });
  const footer = () =>
    section("footer", "simple", {
      text: `\u00a9 ${name}`,
      links: [
        { label: "Home", href: "/" },
        { label: "About", href: "/about/" },
      ],
    });
  return {
    version: 1,
    name,
    theme: createEmptySite(name).theme,
    pages: [
      {
        id: crypto.randomUUID(),
        slug: "",
        title: "Home",
        seo: { description: `Welcome to ${name}.` },
        sections: [
          navbar(),
          section("hero", "split", {
            eyebrow: "Welcome",
            title: `Welcome to ${name}`,
            subtitle: "A short sentence that explains what you do and who it is for. Replace this text with your own.",
            primary: { label: "Learn more", href: "/about/" },
          }),
          section("text", "single", {
            heading: "What we do",
            body: "Use this space to tell visitors about your work, your products or your services.\n\nKeep it short and friendly. You can **highlight** the important words.",
          }),
          footer(),
        ],
      },
      {
        id: crypto.randomUUID(),
        slug: "about",
        title: "About",
        seo: { description: `About ${name}.` },
        sections: [
          navbar(),
          section("text", "two-column", {
            heading: `About ${name}`,
            body: "Tell your story here: who you are, why you started and what you care about.\n\nAdd a second paragraph with details people often ask about, like where you are based or how to reach you.",
          }),
          footer(),
        ],
      },
    ],
  };
}
