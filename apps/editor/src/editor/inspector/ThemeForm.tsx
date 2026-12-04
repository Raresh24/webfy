import { useId } from "react";
import { Palette as PaletteIcon } from "lucide-react";
import { FONT_PAIRS, PALETTES } from "@webfy/renderer";
import { SiteNameSchema, type SiteDocument, type Theme } from "@webfy/schema";
import { renameSite, updateTheme } from "../ops";
import type { Editor } from "../useEditor";
import { Choice, Counter, LabelRow } from "./controls";
import { useDraft } from "./useDraft";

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

const NAME_MAX = 80;

function nameError(v: string): string | null {
  if (v.trim() === "") return "Add a site name";
  return SiteNameSchema.safeParse(v).success ? null : `Use ${NAME_MAX} characters or fewer`;
}

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function ThemeForm({ doc, apply }: Props) {
  const nameId = useId();
  const nameErrId = useId();
  const paletteId = useId();
  const fontsId = useId();
  const { theme } = doc;

  const name = useDraft(doc.name, nameError, (v) => {
    const t = v.trim();
    if (t !== doc.name) apply((d) => renameSite(d, t), { key: "site:name" });
  });

  const setTheme = <K extends keyof Theme>(key: K, value: Theme[K]) => {
    if (theme[key] !== value) apply((d) => updateTheme(d, { [key]: value } as Partial<Theme>));
  };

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

      <section className="insp-block" aria-label="Site">
        <div className="insp-field">
          <LabelRow htmlFor={nameId} label="Site name" aside={<Counter value={name.value.trim()} max={NAME_MAX} />} />
          <input
            id={nameId}
            className="input insp-input"
            value={name.value}
            aria-invalid={name.error ? true : undefined}
            aria-describedby={name.error ? nameErrId : undefined}
            onChange={(e) => name.onChange(e.target.value)}
            onBlur={name.reset}
          />
          {name.error && (
            <p id={nameErrId} className="insp-error">
              {name.error}
            </p>
          )}
        </div>
      </section>

      <section className="insp-block" aria-label="Look">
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
        <Choice label="Spacing" options={SPACING} value={theme.spacing} onChange={(v) => setTheme("spacing", v)} />
      </section>
    </div>
  );
}
