import { useEffect, useId, useRef, useState } from "react";
import { Palette as PaletteIcon } from "lucide-react";
import { FONT_PAIRS, PALETTES, STYLE_PACKS, STYLE_PACK_IDS, packOf } from "@webfy/renderer";
import { type SiteDocument, type Theme } from "@webfy/schema";
import { setPack, updateTheme } from "../ops";
import type { Editor } from "../useEditor";
import { Choice, LabelRow } from "./controls";

type Props = { doc: SiteDocument; apply: Editor["apply"] };

type PaletteKey = keyof typeof PALETTES;
type FontKey = keyof typeof FONT_PAIRS;

const PALETTE_KEYS = Object.keys(PALETTES) as PaletteKey[];
const FONT_KEYS = Object.keys(FONT_PAIRS) as FontKey[];

const FONT_NAMES: Record<FontKey, { name: string; desc: string }> = {
  inter: { name: "Modern", desc: "Sans-serif" },
  classic: { name: "Classic", desc: "Serif headings" },
  "mono-accent": { name: "Technical", desc: "Mono headings" },
};

const RADIUS: readonly { value: Theme["radius"]; label: string }[] = [
  { value: "none", label: "None" },
  { value: "sm", label: "Small" },
  { value: "md", label: "Medium" },
  { value: "lg", label: "Large" },
];
const RADIUS_PX: Record<Theme["radius"], string> = { none: "0", sm: "2px", md: "4px", lg: "7px" };

const SPACING: readonly { value: Theme["spacing"]; label: string }[] = [
  { value: "compact", label: "Compact" },
  { value: "normal", label: "Normal" },
  { value: "relaxed", label: "Relaxed" },
];

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function ThemeForm({ doc, apply }: Props) {
  const paletteId = useId();
  const fontsId = useId();
  const filterId = useId();
  const [query, setQuery] = useState("");
  const gridRef = useRef<HTMLDivElement>(null);
  const { theme } = doc;

  const setTheme = <K extends keyof Theme>(key: K, value: Theme[K]) => {
    if (theme[key] !== value) apply((d) => updateTheme(d, { [key]: value } as Partial<Theme>));
  };

  const pack = packOf(theme);
  const classic = PALETTES[theme.palette as PaletteKey] ?? PALETTES.neutral;
  useEffect(() => {
    const el = gridRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    el?.scrollIntoView?.({ block: "nearest" });
  }, []);
  const needle = fold(query.trim());
  const visibleIds = STYLE_PACK_IDS.filter((id) => {
    const p = STYLE_PACKS[id]!;
    return !needle || fold(`${p.name} ${p.description}`).includes(needle);
  });
  const pickPack = (id: string | null) => apply((d) => setPack(d, id));

  return (
    <div className="insp-body">
      <header className="insp-head">
        <span className="insp-head__icon" aria-hidden="true">
          <PaletteIcon size={16} />
        </span>
        <div className="insp-head__text">
          <h2 className="insp-head__title">Site style</h2>
          <p className="insp-head__desc">Applies to every page of your site.</p>
        </div>
      </header>

      <section className="insp-block" aria-label="Look">
        <div className="insp-field">
          <span className="insp-label">Style</span>
          <label htmlFor={filterId} className="insp-label insp-styles-filter__label">
            Filter styles
          </label>
          <input
            id={filterId}
            type="search"
            className="input insp-input insp-styles-filter"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search styles"
            autoComplete="off"
          />
          <div
            ref={gridRef}
            className="insp-palettes insp-styles insp-styles-scroll"
            role="group"
            aria-label="Styles"
          >
            <button
              type="button"
              className="insp-palette insp-style"
              aria-pressed={pack === null}
              title="Your own palette, fonts and corners"
              onClick={() => pickPack(null)}
            >
              <span
                className="insp-palette__page"
                aria-hidden="true"
                style={{ background: classic.bg }}
              >
                <span className="insp-palette__text" style={{ background: classic.text }} />
                <span
                  className="insp-palette__text insp-palette__text--short"
                  style={{ background: classic.muted }}
                />
                <span className="insp-palette__button" style={{ background: classic.accent }} />
                <span className="insp-palette__band" style={{ background: classic.surface }} />
              </span>
              <span className="insp-palette__name">Webfy classic</span>
            </button>
            {visibleIds.map((id) => {
              const p = STYLE_PACKS[id]!;
              const v = p.tokens.vars;
              return (
                <button
                  key={id}
                  type="button"
                  className="insp-palette insp-style"
                  aria-pressed={pack?.id === id}
                  title={p.description}
                  onClick={() => pickPack(id)}
                >
                  <span className="insp-palette__page" aria-hidden="true" style={{ background: v["--color-bg"] }}>
                    <span className="insp-palette__text" style={{ background: v["--color-text"] }} />
                    <span
                      className="insp-palette__text insp-palette__text--short"
                      style={{ background: v["--color-muted"] }}
                    />
                    <span className="insp-palette__button" style={{ background: v["--color-accent-fill"] }} />
                    <span className="insp-palette__band" style={{ background: v["--color-surface"] }} />
                  </span>
                  <span className="insp-palette__name">{p.name}</span>
                </button>
              );
            })}
          </div>
          {needle && visibleIds.length === 0 && (
            <p className="insp-hint" role="status">
              No style matches {"\u201c"}
              {query.trim()}
              {"\u201d"}.
            </p>
          )}
          {pack === null && <p className="insp-hint">Your own palette, fonts and corners</p>}
          {pack?.editorial && <p className="insp-hint">Headers and text blocks switched to the editorial layout.</p>}
        </div>

        {pack ? (
          <p className="insp-hint">
            Colours, fonts and corners come from the {pack.name} style. Choose Webfy classic to customise them.
          </p>
        ) : (
          <>
          <div className="insp-field">
            <span id={paletteId} className="insp-label">
              Palette
            </span>
            <div className="insp-palettes" role="group" aria-labelledby={paletteId}>
              {PALETTE_KEYS.map((key) => {
                const p = PALETTES[key];
                return (
                  <button
                    key={key}
                    type="button"
                    className="insp-palette"
                    aria-pressed={theme.palette === key}
                    onClick={() => setTheme("palette", key)}
                  >
                    {/* A miniature page in the palette's colours: background, a surface band, text and an accent button. */}
                    <span className="insp-palette__page" aria-hidden="true" style={{ background: p.bg }}>
                      <span className="insp-palette__text" style={{ background: p.text }} />
                      <span className="insp-palette__text insp-palette__text--short" style={{ background: p.muted }} />
                      <span className="insp-palette__button" style={{ background: p.accent }} />
                      <span className="insp-palette__band" style={{ background: p.surface }} />
                    </span>
                    <span className="insp-palette__name">{titleCase(key)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="insp-field">
            <span id={fontsId} className="insp-label">
              Fonts
            </span>
            <div className="insp-fonts" role="group" aria-labelledby={fontsId}>
              {FONT_KEYS.map((key) => {
                const f = FONT_PAIRS[key];
                return (
                  <button
                    key={key}
                    type="button"
                    className="insp-font"
                    aria-pressed={theme.fontPair === key}
                    onClick={() => setTheme("fontPair", key)}
                  >
                    <span
                      className="insp-font__sample"
                      aria-hidden="true"
                      style={{ fontFamily: f.heading, fontWeight: f.headingWeight, letterSpacing: f.headingTracking }}
                    >
                      Aa
                    </span>
                    <span className="insp-font__name">{FONT_NAMES[key].name}</span>
                    <span className="insp-font__desc">{FONT_NAMES[key].desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <Choice
            label="Corners"
            options={RADIUS}
            value={theme.radius}
            onChange={(v) => setTheme("radius", v)}
            render={(v) => <span className="insp-corner" aria-hidden="true" style={{ borderTopLeftRadius: RADIUS_PX[v] }} />}
          />
          </>
        )}
        <Choice label="Spacing" options={SPACING} value={theme.spacing} onChange={(v) => setTheme("spacing", v)} />
      </section>
    </div>
  );
}
