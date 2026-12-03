import { z } from "zod";

export const ThemeSchema = z.object({
  palette: z.string(),
  fontPair: z.string(),
  radius: z.enum(["none", "sm", "md", "lg"]),
  spacing: z.enum(["compact", "normal", "relaxed"]),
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
  title: z.string(),
  seo: z.object({ description: z.string().optional() }),
  sections: z.array(SectionSchema),
});

export const SiteNameSchema = z.string().trim().min(1).max(80);

export const SiteDocumentSchema = z.object({
  version: z.literal(1),
  name: SiteNameSchema,
  theme: ThemeSchema,
  pages: z.array(PageSchema).min(1).max(20),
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
