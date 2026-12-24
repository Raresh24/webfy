import { describe, expect, it } from "vitest";
import { PILOT_IDS, toFormeStyle } from "../src/import-forme";

function neo(): Record<string, any> {
  return {
    id: "neo-brutalism",
    name: ["Neo-Brutalism", "Neo-Brutalism"],
    desc: ["Borduri groase.", "Thick borders, hard blur-free shadows and flat colour."],
    pal: ["#FFF4E0", "#FFFFFF", "#111111", "#FF5C39", "#3D5AFE", "#6B6455"],
    x: ["#FFD43B"],
    font: { d: "Space Grotesk", dw: 700, b: "Space Mono", bw: 400, df: "sans", bf: "mono" },
    dna: {
      sc: [17, 1.333],
      r: "0",
      bd: "3px solid #111111",
      sh: "6px 6px 0 #111111",
      dur: "140ms",
      ease: "cubic-bezier(.3,1.4,.5,1)",
    },
  };
}

describe("toFormeStyle", () => {
  it("maps a Forme style to the vendored shape", () => {
    const s = toFormeStyle(neo());
    expect(s.id).toBe("neo-brutalism");
    expect(s.name).toBe("Neo-Brutalism");
    expect(s.description).toContain("Thick borders");
    expect(s.pal[0]).toBe("#FFF4E0");
    expect(s.extra).toEqual(["#FFD43B"]);
    expect(s.font.display).toBe("Space Grotesk");
    expect(s.font.bodyFallback).toBe("mono");
    expect(s.dna.shadow).toBe("6px 6px 0 #111111");
    expect(s.dna.base).toBe(17);
    expect(s.dna.ratio).toBe(1.333);
  });

  it("defaults extra to an empty list", () => {
    const raw = neo();
    delete raw.x;
    expect(toFormeStyle(raw).extra).toEqual([]);
  });

  it("throws naming the id and pal for a 5-colour palette", () => {
    const raw = neo();
    raw.pal = raw.pal.slice(0, 5);
    expect(() => toFormeStyle(raw)).toThrow(/neo-brutalism.*pal/);
  });

  it("throws naming dna.sh when it is missing", () => {
    const raw = neo();
    delete raw.dna.sh;
    expect(() => toFormeStyle(raw)).toThrow(/neo-brutalism.*dna\.sh/);
  });

  it("throws on malformed weights, sc, fallbacks and non-objects", () => {
    const a = neo();
    a.font.dw = "700";
    expect(() => toFormeStyle(a)).toThrow(/font\.dw/);
    const b = neo();
    b.dna.sc = [17, "x"];
    expect(() => toFormeStyle(b)).toThrow(/dna\.sc/);
    const c = neo();
    c.font.df = "cursive";
    expect(() => toFormeStyle(c)).toThrow(/font\.df/);
    const d = neo();
    d.pal[2] = "red";
    expect(() => toFormeStyle(d)).toThrow(/pal/);
    expect(() => toFormeStyle(null)).toThrow(Error);
    expect(() => toFormeStyle({ id: "x" })).toThrow(/x.*name/);
  });
});

describe("toFormeStyle dna values that land in CSS", () => {
  const fields = [
    ["r", "dna.r"],
    ["bd", "dna.bd"],
    ["sh", "dna.sh"],
    ["dur", "dna.dur"],
    ["ease", "dna.ease"],
  ] as const;
  const bad = [";", "{", "}", "<", ">", "\\", "@", "url("];
  it.each(fields)("rejects CSS-breaking characters in %s", (key, field) => {
    for (const token of bad) {
      const raw = neo();
      raw.dna[key] = `0 ${token} x`;
      expect(() => toFormeStyle(raw), `${field} with ${token}`).toThrow(new RegExp(`neo-brutalism.*${field.replace(".", "\\.")}`));
    }
  });
  it("still accepts the real values", () => {
    expect(() => toFormeStyle(neo())).not.toThrow();
  });
});

describe("PILOT_IDS", () => {
  it("lists the pilots in order", () => {
    expect(PILOT_IDS).toEqual([
      "neo-brutalism",
      "swiss-grid",
      "liquid-glass",
      "terminal-tui",
      "accessible-calm",
      "risograph-duotone",
      "editorial-magazine",
      "soft-neumorphism",
      "claymorphism",
      "memphis-pop",
      "dopamine-playful",
      "comic-halftone",
      "paper-collage",
      "botanical-earth",
      "synthwave-grid",
      "neon-maximalism",
      "dark-futuristic",
      "noir-cinematic",
      "art-deco-luxe",
      "blueprint-technical",
      "pixel-art",
      "aurora-gradient",
      "grainy-gradient",
      "organic-fluid",
      "y2k-chrome",
      "retro-desktop",
      "skeuo-hardware",
      "wabi-sabi-minimal",
      "bento-grid",
      "anti-design-chaos",
      "isometric-world",
      "scrollytelling",
      "kinetic-typography",
      "conversational-ui",
      "command-palette-saas",
      "data-dense-dashboard",
      "rpg-quest-ui",
      "spatial-ui",
      "immersive-3d",
      "spotlight-cursor",
    ]);
  });
});
