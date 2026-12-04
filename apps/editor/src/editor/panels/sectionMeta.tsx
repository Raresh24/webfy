import { Heading1, PanelBottom, PanelTop, Square, Text, type LucideIcon } from "lucide-react";
import { SECTION_TYPES, isSectionType } from "@webfy/renderer";

const ICONS: Record<string, LucideIcon> = { navbar: PanelTop, hero: Heading1, text: Text, footer: PanelBottom };

export function SectionIcon({ type, size = 15 }: { type: string; size?: number }) {
  const Icon = ICONS[type] ?? Square;
  return <Icon size={size} aria-hidden="true" />;
}

export function sectionLabel(type: string): string {
  return isSectionType(type) ? SECTION_TYPES[type].label : "Unknown section";
}

/** "two-column" → "Two column". */
export function variantName(variant: string): string {
  const words = variant.replace(/[-_]+/g, " ").trim();
  return words ? words[0]!.toUpperCase() + words.slice(1) : "";
}
