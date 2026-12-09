import { SECTION_TYPES, validateForPublish } from "@webfy/renderer";
import { describe, expect, it } from "vitest";
import { showcaseDoc } from "../src/showcase-doc";

describe("showcaseDoc", () => {
  it("validates for publish and sets the pack", () => {
    const doc = showcaseDoc("neo-brutalism");
    const res = validateForPublish(doc);
    expect(res.ok ? [] : res.errors).toEqual([]);
    expect(doc.theme.pack).toBe("neo-brutalism");
  });

  it("has no pack when null", () => {
    expect(showcaseDoc(null).theme).not.toHaveProperty("pack");
  });

  it("uses every section type", () => {
    const used = new Set(showcaseDoc(null).pages.flatMap((p) => p.sections.map((s) => s.type)));
    for (const type of Object.keys(SECTION_TYPES)) expect(used.has(type), type).toBe(true);
  });

  it("uses every variant of every section type", () => {
    const seen = new Set(showcaseDoc(null).pages.flatMap((p) => p.sections.map((s) => `${s.type}/${s.variant}`)));
    for (const [type, def] of Object.entries(SECTION_TYPES)) {
      for (const v of def.variants) expect(seen.has(`${type}/${v}`), `${type}/${v}`).toBe(true);
    }
  });
});
