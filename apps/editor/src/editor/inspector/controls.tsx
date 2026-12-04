import { useId, type ReactNode } from "react";

/** A labelled on/off switch (`role="switch"`). */
export function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="insp-switch" onClick={() => onChange(!checked)}>
      <span className="insp-switch__track" aria-hidden="true">
        <span className="insp-switch__thumb" />
      </span>
      <span className="insp-switch__label">{label}</span>
    </button>
  );
}

/** "12 / 60"; turns red over the limit. */
export function Counter({ value, max, id }: { value: string; max: number; id?: string }) {
  const over = value.length > max;
  return (
    <span id={id} className="insp-counter" data-over={over || undefined} aria-live={over ? "polite" : undefined}>
      {value.length} / {max}
    </span>
  );
}

/** A text-labelled segmented control: a group of `aria-pressed` buttons. */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
  render,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  render?: (v: T) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="insp-field">
      <span id={id} className="insp-label">
        {label}
      </span>
      <div className={render ? "insp-seg insp-seg--stacked" : "insp-seg"} role="group" aria-labelledby={id}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className="insp-seg__btn"
            aria-pressed={o.value === value}
            onClick={() => o.value !== value && onChange(o.value)}
          >
            {render?.(o.value)}
            <span>{o.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Label row: the label, then an optional counter at the right. */
export function LabelRow({ htmlFor, label, aside }: { htmlFor: string; label: string; aside?: ReactNode }) {
  return (
    <div className="insp-label-row">
      <label htmlFor={htmlFor} className="insp-label">
        {label}
      </label>
      {aside}
    </div>
  );
}
