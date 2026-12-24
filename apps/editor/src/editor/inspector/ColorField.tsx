import { useId, type Ref } from "react";
import { COLOR_TOKENS, type ColorToken } from "@webfy/renderer";
import { SameAsPage } from "./controls";

export const COLOR_NAMES: Record<ColorToken, string> = {
  text: "Main text",
  muted: "Soft text",
  accent: "Accent",
  bg: "Page background",
  surface: "Panel background",
  "accent-soft": "Soft accent",
};

type Props = {
  label: string;
  /** A theme colour, `#RRGGBB`, or undefined for the page's own. */
  value: string | undefined;
  /** What the theme colours are where the element sits. */
  tokens: Record<ColorToken, string>;
  /** `live`: more changes may follow in the same movement (the browser's colour picker is open). */
  onChange: (color: string | undefined, live?: boolean) => void;
  ref?: Ref<HTMLDivElement>;
};

/** The colours of the theme, one of your own, or the page's. */
export default function ColorField({ label, value, tokens, onChange, ref }: Props) {
  const id = useId();
  const own = value?.startsWith("#") ? value : undefined;
  const hex = own ?? (value ? tokens[value as ColorToken] : undefined);
  return (
    <div className="insp-field insp-color" ref={ref}>
      <div className="insp-label-row">
        <span id={id} className="insp-label">
          {label}
        </span>
        {value !== undefined && <SameAsPage label={label} onClick={() => onChange(undefined)} />}
      </div>
      <div className="insp-colors" role="group" aria-labelledby={id}>
        {COLOR_TOKENS.map((t) => (
          <button
            key={t}
            type="button"
            className="insp-dot"
            aria-label={COLOR_NAMES[t]}
            aria-pressed={value === t}
            data-tooltip={COLOR_NAMES[t]}
            data-tooltip-side="top"
            style={{ backgroundColor: tokens[t] }}
            onClick={() => value !== t && onChange(t)}
          />
        ))}
        <label className="insp-dot insp-dot--own" data-on={own !== undefined || undefined} data-tooltip="Your own colour" data-tooltip-side="top" style={own ? { background: own } : undefined}>
          <input
            type="color"
            aria-label="Your own colour"
            value={hex && /^#[0-9a-f]{6}$/i.test(hex) ? hex.toLowerCase() : "#000000"}
            onChange={(e) => onChange(e.target.value, true)}
          />
        </label>
      </div>
    </div>
  );
}
