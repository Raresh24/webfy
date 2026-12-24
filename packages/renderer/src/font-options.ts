import { STYLE_PACKS } from "./packs/index";
import { FONT_PAIRS } from "./theme";

export interface FontOption {
  id: string;
  label: string;
  /** CSS font-family value: the hosted family first, then its fallbacks. */
  stack: string;
}

/** The family a stack starts with, e.g. `Inter Variable`. */
export function stackFamily(stack: string): string {
  return /^"([^"]+)"/.exec(stack)?.[1] ?? "";
}

function build(): FontOption[] {
  const stacks = [
    ...Object.values(FONT_PAIRS).flatMap((f) => [f.heading, f.body]),
    ...Object.values(STYLE_PACKS).flatMap((p) => [p.tokens.vars["--font-heading"] ?? "", p.tokens.vars["--font-body"] ?? ""]),
  ];
  const options = new Map<string, FontOption>();
  for (const stack of stacks) {
    const label = stackFamily(stack).replace(/ Variable$/, "");
    const id = label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    if (id !== "" && !options.has(id)) options.set(id, { id, label, stack });
  }
  return [...options.values()].sort((a, b) => a.label.localeCompare(b.label, "en"));
}

/** Every font an element can use: the families of the font pairs and the style packs, once each. */
export const FONT_OPTIONS: readonly FontOption[] = build();

export function fontOption(id: unknown): FontOption | null {
  return FONT_OPTIONS.find((f) => f.id === id) ?? null;
}
