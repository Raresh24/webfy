import type { Theme } from "@webfy/schema";
import { FORME_STYLES } from "./forme.generated";
import { packFonts, packTokens, type PackTokens } from "./tokens";
import { CSS as NEO_BRUTALISM } from "./css/neo-brutalism";
import { CSS as SWISS_GRID } from "./css/swiss-grid";
import { CSS as LIQUID_GLASS } from "./css/liquid-glass";
import { CSS as TERMINAL_TUI } from "./css/terminal-tui";
import { CSS as ACCESSIBLE_CALM } from "./css/accessible-calm";
import { CSS as RISOGRAPH_DUOTONE } from "./css/risograph-duotone";
import { CSS as EDITORIAL_MAGAZINE } from "./css/editorial-magazine";
import { CSS as SOFT_NEUMORPHISM } from "./css/soft-neumorphism";
import { CSS as CLAYMORPHISM } from "./css/claymorphism";
import { CSS as MEMPHIS_POP } from "./css/memphis-pop";
import { CSS as DOPAMINE_PLAYFUL } from "./css/dopamine-playful";
import { CSS as COMIC_HALFTONE } from "./css/comic-halftone";
import { CSS as PAPER_COLLAGE } from "./css/paper-collage";
import { CSS as BOTANICAL_EARTH } from "./css/botanical-earth";
import { CSS as SYNTHWAVE_GRID } from "./css/synthwave-grid";
import { CSS as NEON_MAXIMALISM } from "./css/neon-maximalism";
import { CSS as DARK_FUTURISTIC } from "./css/dark-futuristic";
import { CSS as NOIR_CINEMATIC } from "./css/noir-cinematic";
import { CSS as ART_DECO_LUXE } from "./css/art-deco-luxe";
import { CSS as BLUEPRINT_TECHNICAL } from "./css/blueprint-technical";
import { CSS as PIXEL_ART } from "./css/pixel-art";
import { CSS as AURORA_GRADIENT } from "./css/aurora-gradient";
import { CSS as GRAINY_GRADIENT } from "./css/grainy-gradient";
import { CSS as ORGANIC_FLUID } from "./css/organic-fluid";
import { CSS as Y2K_CHROME } from "./css/y2k-chrome";
import { CSS as RETRO_DESKTOP } from "./css/retro-desktop";
import { CSS as SKEUO_HARDWARE } from "./css/skeuo-hardware";
import { CSS as WABI_SABI_MINIMAL } from "./css/wabi-sabi-minimal";

export type { PackTokens } from "./tokens";

export interface StylePack {
  id: string;
  name: string;
  description: string;
  tokens: PackTokens;
  fonts: { heading: string; body: string };
  css: string;
  editorial: boolean;
}

const PACK_CSS: Record<string, string> = {
  "neo-brutalism": NEO_BRUTALISM,
  "swiss-grid": SWISS_GRID,
  "liquid-glass": LIQUID_GLASS,
  "terminal-tui": TERMINAL_TUI,
  "accessible-calm": ACCESSIBLE_CALM,
  "risograph-duotone": RISOGRAPH_DUOTONE,
  "editorial-magazine": EDITORIAL_MAGAZINE,
  "soft-neumorphism": SOFT_NEUMORPHISM,
  "claymorphism": CLAYMORPHISM,
  "memphis-pop": MEMPHIS_POP,
  "dopamine-playful": DOPAMINE_PLAYFUL,
  "comic-halftone": COMIC_HALFTONE,
  "paper-collage": PAPER_COLLAGE,
  "botanical-earth": BOTANICAL_EARTH,
  "synthwave-grid": SYNTHWAVE_GRID,
  "neon-maximalism": NEON_MAXIMALISM,
  "dark-futuristic": DARK_FUTURISTIC,
  "noir-cinematic": NOIR_CINEMATIC,
  "art-deco-luxe": ART_DECO_LUXE,
  "blueprint-technical": BLUEPRINT_TECHNICAL,
  "pixel-art": PIXEL_ART,
  "aurora-gradient": AURORA_GRADIENT,
  "grainy-gradient": GRAINY_GRADIENT,
  "organic-fluid": ORGANIC_FLUID,
  "y2k-chrome": Y2K_CHROME,
  "retro-desktop": RETRO_DESKTOP,
  "skeuo-hardware": SKEUO_HARDWARE,
  "wabi-sabi-minimal": WABI_SABI_MINIMAL,
};

const EDITORIAL_PACKS = new Set(["editorial-magazine"]);

function build(): Record<string, StylePack> {
  const out: Record<string, StylePack> = {};
  for (const style of Object.values(FORME_STYLES)) {
    const fonts = packFonts(style);
    // Throws at module load when a pack font is missing from @webfy/fonts.
    out[style.id] = {
      id: style.id,
      name: style.name,
      description: style.description,
      tokens: packTokens(style),
      fonts,
      css: PACK_CSS[style.id] ?? "",
      editorial: EDITORIAL_PACKS.has(style.id),
    };
  }
  return out;
}

export const STYLE_PACKS: Readonly<Record<string, StylePack>> = build();
export const STYLE_PACK_IDS: readonly string[] = Object.keys(STYLE_PACKS);

/** The style pack a theme selects; null when `theme.pack` is missing or unknown. */
export function packOf(theme: Theme): StylePack | null {
  const id = theme.pack;
  if (typeof id !== "string" || !Object.prototype.hasOwnProperty.call(STYLE_PACKS, id)) return null;
  return STYLE_PACKS[id] ?? null;
}
