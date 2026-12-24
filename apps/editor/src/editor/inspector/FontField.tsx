import { FONT_OPTIONS, fontOptionCss } from "@webfy/renderer";
import { previewFontUrl } from "../../lib/fonts";
import { Picker, SameAsPage } from "./controls";

let css: string | null = null; // made once, when a list first opens

/** The list of fonts, each name in its own letters. The faces are in this page only while the list is open. */
function FontList({ value, onChange }: { value: string | undefined; onChange: (font: string) => void }) {
  css ??= fontOptionCss(previewFontUrl);
  return (
    <>
      <style data-font-list="">{css}</style>
      <div className="insp-fontlist" role="group" aria-label="Font">
        {FONT_OPTIONS.map((f) => (
          <button
            key={f.id}
            type="button"
            className="insp-fontlist__item"
            aria-pressed={f.id === value}
            style={{ fontFamily: f.stack }}
            onClick={() => f.id !== value && onChange(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>
    </>
  );
}

export default function FontField({ value, onChange }: { value: string | undefined; onChange: (font: string | undefined) => void }) {
  const current = FONT_OPTIONS.find((f) => f.id === value);
  return (
    <Picker
      label="Font"
      value={current?.label ?? "Same as page"}
      aside={current && <SameAsPage label="Font" onClick={() => onChange(undefined)} />}
    >
      <FontList value={value} onChange={onChange} />
    </Picker>
  );
}
