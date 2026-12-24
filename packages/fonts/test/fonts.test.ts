import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FONT_FACES } from "../src/index";
import { fontBytes } from "../src/data";

const read = (file: string) => new Uint8Array(readFileSync(new URL(`../files/${file}`, import.meta.url)));

// Families whose package ships no latin-ext subset.
const LATIN_ONLY = new Set(["Bowlby One", "Comic Neue", "Permanent Marker", "Orbitron Variable", "Share Tech Mono"]);
// Families licensed under Apache-2.0 instead of the SIL OFL (licence file is APACHE-<slug>.txt).
const APACHE = new Set(["permanent-marker", "special-elite"]);

// Stand-in faces (same family name, other font file) supply the Romanian letters a family lacks.
const isStandIn = (f: { unicodeRange: string }) => /^U\+(0102|015E|0162|0218)/.test(f.unicodeRange);

/** Whether a CSS unicode-range list (`U+0102-0103,U+0218`) covers a code point. */
const covers = (range: string, cp: number) =>
  range.split(",").some((part) => {
    const [lo, hi = lo] = part.trim().slice(2).split("-").map((h) => parseInt(h, 16));
    return cp >= (lo as number) && cp <= (hi as number);
  });

describe("@webfy/fonts", () => {
  it("covers Romanian letters in every family", () => {
    const families = new Set(FONT_FACES.map((f) => f.family));
    for (const family of families) {
      const ranges = FONT_FACES.filter((f) => f.family === family).map((f) => f.unicodeRange);
      for (const cp of [0x102, 0x103, 0x218, 0x219, 0x21a, 0x21b]) {
        expect(
          ranges.some((r) => covers(r, cp)),
          `${family} U+${cp.toString(16).toUpperCase()}`,
        ).toBe(true);
      }
    }
  });

  it("registers stand-in faces after the family's own faces", () => {
    const families = new Set(FONT_FACES.filter(isStandIn).map((f) => f.family));
    expect(families.size).toBe(13);
    for (const family of families) {
      const own = FONT_FACES.filter((f) => f.family === family);
      const firstStandIn = own.findIndex(isStandIn);
      expect(own.slice(firstStandIn).every(isStandIn), family).toBe(true);
    }
  });

  it("has latin and latin-ext for every family and weight", () => {
    const groups = new Map<string, string[]>();
    for (const face of FONT_FACES.filter((f) => !isStandIn(f))) {
      const key = `${face.family}|${face.weight}`;
      groups.set(key, [...(groups.get(key) ?? []), /-latin-ext(-\d+)?\.woff2$/.test(face.file) ? "latin-ext" : "latin"]);
      expect(face.unicodeRange).toMatch(/^U\+0/);
      expect(face.weight).toMatch(/^(\d{3}|\d{3} \d{3,4})$/);
    }
    expect(groups.size).toBeGreaterThanOrEqual(26);
    for (const [key, subsets] of groups) {
      const latinOnly = LATIN_ONLY.has(key.split("|")[0] as string);
      expect([key, subsets.sort()]).toEqual([key, latinOnly ? ["latin"] : ["latin", "latin-ext"]]);
    }
  });

  it("ships a licence file for every family", () => {
    const slugs = new Set(FONT_FACES.map((f) => f.file.replace(/-latin(-ext)?(-\d+)?\.woff2$/, "")));
    expect(slugs.size).toBe(65);
    for (const slug of slugs) {
      const apache = APACHE.has(slug);
      const file = apache ? `APACHE-${slug}.txt` : `OFL-${slug}.txt`;
      const licence = readFileSync(new URL(`../files/${file}`, import.meta.url), "utf8");
      expect(licence).toContain(apache ? "Apache License" : "SIL Open Font License");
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
      "Urbanist Variable",
      "Fredoka Variable",
      "Nunito Variable",
      "Bowlby One",
      "Work Sans Variable",
      "Lilita One",
      "Baloo 2 Variable",
      "Bangers",
      "Comic Neue",
      "Permanent Marker",
      "Special Elite",
      "Young Serif",
      "Orbitron Variable",
      "Exo 2 Variable",
      "Monoton",
      "Rajdhani",
      "Chakra Petch",
      "Bebas Neue",
      "Cinzel Variable",
      "Josefin Sans Variable",
      "Barlow Condensed",
      "Share Tech Mono",
      "Press Start 2P",
      "Pixelify Sans Variable",
      "Outfit Variable",
      "Manrope Variable",
      "Instrument Serif",
      "Instrument Sans Variable",
      "Fraunces Variable",
      "Michroma",
      "Silkscreen",
      "Big Shoulders Display Variable",
      "DM Mono",
      "Cormorant Garamond Variable",
      "Karla Variable",
      "Plus Jakarta Sans Variable",
      "Anton",
      "Rubik Variable",
      "Newsreader Variable",
      "Public Sans Variable",
      "Bricolage Grotesque Variable",
      "Onest Variable",
      "Inter Tight Variable",
      "IBM Plex Sans Variable",
      "MedievalSharp",
      "Alegreya Sans",
      "Lexend Variable",
      "Syne Variable",
      "Familjen Grotesk Variable",
    ]) {
      expect(families, name).toContain(name);
    }
  });

  it("generated hashes and bytes match files/ (regenerate with scripts/generate.mjs)", () => {
    for (const face of FONT_FACES) {
      const bytes = read(face.file);
      expect(face.hash).toBe(createHash("sha256").update(bytes).digest("hex").slice(0, 8));
      expect(Buffer.compare(fontBytes(face.file), bytes), face.file).toBe(0);
    }
  });

  it("throws for an unknown file", () => {
    expect(() => fontBytes("nope.woff2")).toThrow();
  });
});
