export const SECTION_BACKGROUNDS = ["default", "surface", "accent-soft"] as const;
export type SectionBackground = (typeof SECTION_BACKGROUNDS)[number];

/** Reads `style.background` from a section's untrusted style bag; anything unknown is `"default"`. */
export function sectionBackground(style: unknown): SectionBackground {
  if (typeof style !== "object" || style === null || Array.isArray(style)) return "default";
  const value = (style as Record<string, unknown>).background;
  return SECTION_BACKGROUNDS.find((b) => b === value) ?? "default";
}

export const STYLE_CSS = `.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{background:var(--color-accent-soft)}`;
