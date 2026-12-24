import { STYLE_PACKS, type Look } from "@webfy/renderer";

export type ThumbColors = { bg: string; surface: string; text: string; muted: string; accent: string };

/** A palette's or pack's colours for its thumbnail: with the fill of its buttons as the accent. */
export function lookThumbColors(look: Look): ThumbColors {
  const fill = look.kind === "pack" ? STYLE_PACKS[look.id]?.tokens.vars["--color-accent-fill"] : undefined;
  return { ...look.colors, accent: fill ?? look.colors.accent };
}

/** A miniature page: background, two lines of text, a button and a surface band. */
export default function LookThumb({ colors, small }: { colors: ThumbColors; small?: boolean }) {
  return (
    <span className={small ? "insp-palette__page insp-palette__page--small" : "insp-palette__page"} aria-hidden="true" style={{ background: colors.bg }}>
      <span className="insp-palette__text" style={{ background: colors.text }} />
      <span className="insp-palette__text insp-palette__text--short" style={{ background: colors.muted }} />
      <span className="insp-palette__button" style={{ background: colors.accent }} />
      <span className="insp-palette__band" style={{ background: colors.surface }} />
    </span>
  );
}
