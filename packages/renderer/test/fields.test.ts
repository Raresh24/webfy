import { describe, it, expect } from "vitest";
import { z } from "zod";
import { SECTION_TYPES, fieldAt, type FieldDef } from "../src/index";

describe("section field metadata", () => {
  for (const def of Object.values(SECTION_TYPES)) {
    it(`${def.type}: fields cover exactly the props keys`, () => {
      const keys = Object.keys((def.propsSchema as unknown as z.ZodObject).shape).sort();
      const fieldKeys = def.fields.map((f) => f.key);
      expect(new Set(fieldKeys).size).toBe(fieldKeys.length);
      expect([...fieldKeys].sort()).toEqual(keys);
    });
    it(`${def.type}: has a description and labelled fields`, () => {
      expect(def.description.trim().length).toBeGreaterThan(0);
      for (const f of def.fields) expect(f.label.trim().length).toBeGreaterThan(0);
    });
  }
  it("uses the specified kinds", () => {
    const kinds = (t: keyof typeof SECTION_TYPES) => Object.fromEntries(SECTION_TYPES[t].fields.map((f) => [f.key, f.kind]));
    expect(kinds("navbar")).toEqual({ brand: "text", links: "navLinks", cta: "link" });
    expect(kinds("hero")).toEqual({ eyebrow: "text", title: "text", subtitle: "textarea", primary: "link", secondary: "link", image: "image" });
    expect(kinds("text")).toEqual({ heading: "text", body: "richtext" });
    expect(kinds("footer")).toEqual({ text: "textarea", links: "links" });
  });
});

describe("fieldAt", () => {
  const fields: readonly FieldDef[] = [
    { key: "title", label: "Title", kind: "text" },
    { key: "primary", label: "Button", kind: "link" },
    {
      key: "items",
      label: "Items",
      kind: "list",
      max: 6,
      min: 1,
      itemLabel: "Item",
      fields: [{ key: "title", label: "Item title", kind: "text" }],
      newItem: { title: "New" },
    },
  ];
  it("resolves paths", () => {
    expect(fieldAt(fields, "title")?.kind).toBe("text");
    expect(fieldAt(fields, "primary.label")?.kind).toBe("link");
    expect(fieldAt(fields, "items.2.title")).toEqual({ key: "title", label: "Item title", kind: "text" });
    expect(fieldAt(fields, "nope")).toBeNull();
    expect(fieldAt(fields, "items.2.nope")).toBeNull();
  });
  it("list fields cover their newItem keys", () => {
    for (const def of Object.values(SECTION_TYPES))
      for (const f of def.fields)
        if (f.kind === "list") for (const k of Object.keys(f.newItem)) expect(f.fields.map((x) => x.key)).toContain(k);
  });
});
