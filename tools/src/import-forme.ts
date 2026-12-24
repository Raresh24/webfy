export const PILOT_IDS = [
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
] as const;

export type FormeFallback = "sans" | "serif" | "mono" | "display";

export interface FormeStyle {
  id: string;
  name: string;
  description: string;
  pal: [string, string, string, string, string, string];
  extra: string[];
  font: {
    display: string;
    displayWeight: number;
    body: string;
    bodyWeight: number;
    displayFallback: FormeFallback;
    bodyFallback: FormeFallback;
  };
  dna: { radius: string; border: string; shadow: string; dur: string; ease: string; base: number; ratio: number };
}

const HEX = /^#[0-9a-fA-F]{6}$/;
const FALLBACKS: readonly string[] = ["sans", "serif", "mono", "display"];

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Maps one raw Forme style module default export to FormeStyle; throws naming the id and field. */
export function toFormeStyle(raw: unknown): FormeStyle {
  const id = isRecord(raw) && typeof raw.id === "string" && raw.id ? raw.id : "<unknown>";
  const fail = (field: string, why: string): never => {
    throw new Error(`forme style ${id}: ${field} ${why}`);
  };
  if (!isRecord(raw)) return fail("style", "is not an object");
  if (id === "<unknown>") fail("id", "must be a non-empty string");

  const str = (v: unknown, field: string): string =>
    typeof v === "string" && v !== "" ? v : fail(field, "must be a non-empty string");
  const num = (v: unknown, field: string): number =>
    typeof v === "number" && Number.isFinite(v) ? v : fail(field, "must be a finite number");
  const obj = (v: unknown, field: string): Record<string, unknown> =>
    isRecord(v) ? v : fail(field, "must be an object");
  const pair = (v: unknown, field: string): string => {
    if (!Array.isArray(v) || v.length < 2) return fail(field, "must be a [ro, en] pair");
    return str(v[1], `${field}[1]`);
  };
  const fallback = (v: unknown, field: string): FormeFallback =>
    typeof v === "string" && FALLBACKS.includes(v)
      ? (v as FormeFallback)
      : fail(field, `must be one of ${FALLBACKS.join(", ")}`);

  const name = pair(raw.name, "name");
  const description = pair(raw.desc, "desc");

  const palRaw = raw.pal;
  if (!Array.isArray(palRaw) || palRaw.length !== 6 || !palRaw.every((c) => typeof c === "string" && HEX.test(c))) {
    fail("pal", "must be 6 hex colours (#rrggbb)");
  }
  const pal = [...(palRaw as string[])] as FormeStyle["pal"];

  let extra: string[] = [];
  if (raw.x !== undefined) {
    if (!Array.isArray(raw.x) || !raw.x.every((c) => typeof c === "string" && HEX.test(c))) {
      fail("x", "must be an array of hex colours");
    }
    extra = [...(raw.x as string[])];
  }

  const f = obj(raw.font, "font");
  const font: FormeStyle["font"] = {
    display: str(f.d, "font.d"),
    displayWeight: num(f.dw, "font.dw"),
    body: str(f.b, "font.b"),
    bodyWeight: num(f.bw, "font.bw"),
    displayFallback: fallback(f.df, "font.df"),
    bodyFallback: fallback(f.bf, "font.bf"),
  };

  const d = obj(raw.dna, "dna");
  const sc = d.sc;
  if (!Array.isArray(sc) || sc.length !== 2 || !sc.every((n) => typeof n === "number" && Number.isFinite(n))) {
    fail("dna.sc", "must be [number, number]");
  }
  const [base, ratio] = sc as [number, number];
  // These strings become CSS custom-property values: nothing that ends the declaration or rule, opens markup,
  // escapes, starts an at-rule or loads a resource.
  const cssValue = (v: unknown, field: string): string => {
    const s = str(v, field);
    return /[;{}<>\\@]|url\(/i.test(s) ? fail(field, "must not contain ; { } < > \\ @ or url(") : s;
  };
  const dna: FormeStyle["dna"] = {
    radius: cssValue(d.r, "dna.r"),
    border: cssValue(d.bd, "dna.bd"),
    shadow: cssValue(d.sh, "dna.sh"),
    dur: cssValue(d.dur, "dna.dur"),
    ease: cssValue(d.ease, "dna.ease"),
    base,
    ratio,
  };

  return { id, name, description, pal, extra, font, dna };
}

/** Renders the self-contained generated module. Deterministic for the same input. */
export function renderGenerated(commit: string, styles: readonly FormeStyle[]): string {
  const record: Record<string, FormeStyle> = {};
  for (const s of styles) record[s.id] = s;
  return `// Generated by tools/src/import-forme-cli.ts from forme-atlas ${commit}. Do not edit.

export type FormeFallback = "sans" | "serif" | "mono" | "display";

export interface FormeStyle {
  id: string;
  name: string;
  description: string;
  /** bg, surface, text, accent, accent-2, muted */
  pal: [string, string, string, string, string, string];
  extra: string[];
  font: {
    display: string;
    displayWeight: number;
    body: string;
    bodyWeight: number;
    displayFallback: FormeFallback;
    bodyFallback: FormeFallback;
  };
  dna: { radius: string; border: string; shadow: string; dur: string; ease: string; base: number; ratio: number };
}

export const FORME_COMMIT: string = ${JSON.stringify(commit)};

export const FORME_STYLES: Readonly<Record<string, FormeStyle>> = ${JSON.stringify(record, null, 2)};
`;
}
