import {
  Heading1,
  Images,
  LayoutGrid,
  Mail,
  Megaphone,
  PanelBottom,
  PanelTop,
  PanelsLeftRight,
  Play,
  Quote,
  Square,
  Text,
  type LucideIcon,
} from "lucide-react";
import "./panels.css";
import { SECTION_TYPES, isSectionType } from "@webfy/renderer";

const ICONS: Record<string, LucideIcon> = {
  navbar: PanelTop,
  hero: Heading1,
  text: Text,
  "text-image": PanelsLeftRight,
  cards: LayoutGrid,
  testimonials: Quote,
  cta: Megaphone,
  gallery: Images,
  video: Play,
  form: Mail,
  footer: PanelBottom,
};

export function SectionIcon({ type, size = 15 }: { type: string; size?: number }) {
  const Icon = ICONS[type] ?? Square;
  return <Icon size={size} aria-hidden="true" />;
}

/** The icon on a tile in the colour of its section type: the same in the list, on the canvas and in the inspector. */
export function SectionTile({ type, size = "md" }: { type: string; size?: "sm" | "md" | "lg" }) {
  return (
    <span className={`tile tile--${size}`} data-type={type} aria-hidden="true">
      <SectionIcon type={type} size={size === "sm" ? 12 : size === "md" ? 14 : 16} />
    </span>
  );
}

export function sectionLabel(type: string): string {
  return isSectionType(type) ? SECTION_TYPES[type].label : "Unknown section";
}

/** "two-column" → "Two column". */
export function variantName(variant: string): string {
  const words = variant.replace(/[-_]+/g, " ").trim();
  return words ? words[0]!.toUpperCase() + words.slice(1) : "";
}
