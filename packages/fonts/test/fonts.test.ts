import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FONT_FACES } from "../src/index";
import { fontBytes } from "../src/data";

const read = (file: string) => new Uint8Array(readFileSync(new URL(`../files/${file}`, import.meta.url)));

describe("@webfy/fonts", () => {
  it("has a latin and a latin-ext face for each family", () => {
    expect(FONT_FACES.map((f) => f.file).sort()).toEqual([
      "inter-latin-ext.woff2",
      "inter-latin.woff2",
      "jetbrains-mono-latin-ext.woff2",
      "jetbrains-mono-latin.woff2",
      "source-serif-4-latin-ext.woff2",
      "source-serif-4-latin.woff2",
    ]);
    for (const face of FONT_FACES) {
      expect(face.weight).toMatch(/^\d{3} \d{3}$/);
      expect(face.unicodeRange).toMatch(/^U\+0/);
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
