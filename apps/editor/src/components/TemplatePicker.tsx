import { FONT_PAIRS, PALETTES, TEMPLATES, type TemplateId } from "@webfy/renderer";

type PaletteName = keyof typeof PALETTES;
type FontPairName = keyof typeof FONT_PAIRS;

interface Props {
  value: TemplateId;
  onChange: (id: TemplateId) => void;
}

/** "Start from" radio group: one card per template with its palette swatches and a heading sample. */
export default function TemplatePicker({ value, onChange }: Props) {
  return (
    <fieldset className="template-picker">
      <legend className="field__label">Start from</legend>
      {TEMPLATES.map((t) => {
        const palette = PALETTES[t.theme.palette as PaletteName] ?? PALETTES.neutral;
        const font = FONT_PAIRS[t.theme.fontPair as FontPairName] ?? FONT_PAIRS.inter;
        return (
          <label key={t.id} className="template-card">
            <input
              type="radio"
              name="template"
              className="template-card__input"
              value={t.id}
              checked={value === t.id}
              onChange={() => onChange(t.id)}
            />
            <span className="template-card__body">
              <span className="template-card__top">
                <span
                  className="template-card__name"
                  style={{ fontFamily: font.heading, fontWeight: font.headingWeight }}
                >
                  {t.name}
                </span>
                <span className="template-card__swatches" aria-hidden="true">
                  {[palette.bg, palette.text, palette.accent].map((c, i) => (
                    <span key={i} className="template-card__swatch" style={{ background: c }} />
                  ))}
                </span>
              </span>
              <span className="template-card__desc">{t.description}</span>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
