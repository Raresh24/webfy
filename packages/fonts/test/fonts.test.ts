import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FONT_FACES } from "../src/index";
import { fontBytes } from "../src/data";

const read = (file: string) => new Uint8Array(readFileSync(new URL(`../files/${file}`, import.meta.url)));

describe("@webfy/fonts", () => {
  it("has latin and latin-ext for every family and weight", () => {
    const groups = new Map<string, string[]>();
    for (const face of FONT_FACES) {
      const key = `${face.family}|${face.weight}`;
      groups.set(key, [...(groups.get(key) ?? []), /-latin-ext(-\d+)?\.woff2$/.test(face.file) ? "latin-ext" : "latin"]);
      expect(face.unicodeRange).toMatch(/^U\+0/);
      expect(face.weight).toMatch(/^(\d{3}|\d{3} \d{3,4})$/);
    }
    expect(groups.size).toBeGreaterThanOrEqual(14);
    for (const [key, subsets] of groups) expect([key, subsets.sort()]).toEqual([key, ["latin", "latin-ext"]]);
  });

  it("ships a licence file for every family", () => {
    const slugs = new Set(FONT_FACES.map((f) => f.file.replace(/-latin(-ext)?(-\d+)?\.woff2$/, "")));
    expect(slugs.size).toBe(14);
    for (const slug of slugs) {
      const licence = readFileSync(new URL(`../files/OFL-${slug}.txt`, import.meta.url), "utf8");
      expect(licence).toContain("SIL Open Font License");
    }
  });

  it("includes the pilot families", () => {
    const families = new Set(FONT_FACES.map((f) => f.family));
    for (const name of [
      "Inter Variable",
      "Source Serif 4 Variable",
      "JetBrains Mono Variable",
      "Space Grotesk Variable",
      "Space Mono",
      "Archivo Variable",
      "Sora Variable",
      "DM Sans Variable",
      "VT323",
      "IBM Plex Mono",
      "Atkinson Hyperlegible",
      "Archivo Black",
      "Courier Prime",
      "Playfair Display Variable",
    ]) {
      expect(families, name).toContain(name);
    }
  });

  it("generated hashes and bytes match files/ (regenerate with scripts/generate.mjs)", () => {
    for (const face of FONT_FACES) {
      const bytes = read(face.file);
      expect(face.hash).toBe(createHash("sha256").update(bytes).digest("hex").slice(0, 8));
      expect(fontBytes(face.file)).toEqual(bytes);
    }
  });

  it("throws for an unknown file", () => {
    expect(() => fontBytes("nope.woff2")).toThrow();
  });
});
