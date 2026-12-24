import { useId, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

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

/** Says a size to screen readers after `say(size)`; quiet when it changes in another way, such as an undo. */
export function useSizeStatus(size: number | null): [status: ReactNode, say: (size: number | null) => void] {
  const [said, say] = useState<number | null>(null);
  const status = (
    <span className="sr-only" role="status">
      {said !== null && said === size ? `Size ${said}` : ""}
    </span>
  );
  return [status, say];
}

/** Takes one setting back to what the page gives; stands beside the setting's label. */
export function SameAsPage({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="insp-same" aria-label={`${label}: Same as page`} onClick={onClick}>
      Same as page
    </button>
  );
}

/** A setting with many choices: a button with the current one, which opens the choices below it. */
export function Picker({ label, value, preview, aside, children }: { label: string; value: string; preview?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  return (
    <div
      className="insp-field"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }}
    >
      <div className="insp-label-row">
        <span className="insp-label">{label}</span>
        {aside}
      </div>
      <button
        ref={triggerRef}
        type="button"
        className="insp-picker"
        aria-label={`${label}: ${value}`}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
      >
        {preview}
        <span className="insp-picker__value">{value}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div id={id} className="insp-picker__panel">
          {children}
        </div>
      )}
    </div>
  );
}
