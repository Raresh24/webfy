import { describe, it, expect } from "vitest";
import { SiteDocumentSchema, createEmptySite } from "../src/site";

describe("SiteDocumentSchema", () => {
  it("parses an empty site", () => {
    const doc = SiteDocumentSchema.parse(createEmptySite("Test"));
    expect(doc.pages).toHaveLength(1);
    expect(doc.pages[0]?.slug).toBe("");
    expect(doc.pages[0]?.title).toBe("Home");
    expect(doc.theme).toEqual({ palette: "neutral", fontPair: "inter", radius: "md", spacing: "normal" });
  });
  it("rejects version 2", () => {
    const bad = { ...createEmptySite("T"), version: 2 };
    expect(SiteDocumentSchema.safeParse(bad).success).toBe(false);
  });
  it("rejects empty pages", () => {
    const bad = { ...createEmptySite("T"), pages: [] };
    expect(SiteDocumentSchema.safeParse(bad).success).toBe(false);
  });
  it("rejects more than 20 pages", () => {
    const s = createEmptySite("T");
    const bad = { ...s, pages: Array.from({ length: 21 }, () => s.pages[0]) };
    expect(SiteDocumentSchema.safeParse(bad).success).toBe(false);
  });
  it("accepts unknown section type", () => {
    const s = createEmptySite("T");
    const doc = {
      ...s,
      pages: [{ ...s.pages[0], sections: [{ id: "s1", type: "totally-unknown", variant: "a", props: { x: 1 } }] }],
    };
    expect(SiteDocumentSchema.safeParse(doc).success).toBe(true);
  });
  it("trims the name and rejects blank or over-80-char names", () => {
    const ok = SiteDocumentSchema.parse({ ...createEmptySite("T"), name: "  Hi  " });
    expect(ok.name).toBe("Hi");
    expect(SiteDocumentSchema.safeParse({ ...createEmptySite("T"), name: "   " }).success).toBe(false);
    expect(SiteDocumentSchema.safeParse({ ...createEmptySite("T"), name: "" }).success).toBe(false);
    expect(SiteDocumentSchema.safeParse({ ...createEmptySite("T"), name: "x".repeat(81) }).success).toBe(false);
    expect(SiteDocumentSchema.safeParse({ ...createEmptySite("T"), name: "x".repeat(80) }).success).toBe(true);
  });
});
