import { useId } from "react";
import { Counter, LabelRow } from "../controls";
import { str, type FieldProps } from "./types";

export default function RichTextField({ field, value, set }: FieldProps<"richtext">) {
  const id = useId();
  const hint = useId();
  const v = str(value);
  return (
    <div className="insp-field">
      <LabelRow htmlFor={id} label={field.label} aside={<Counter value={v} max={field.maxLength} />} />
      <textarea
        id={id}
        className="textarea insp-textarea insp-textarea--tall"
        rows={8}
        value={v}
        aria-describedby={hint}
        aria-invalid={v.length > field.maxLength ? true : undefined}
        onChange={(e) => set(field.key, e.target.value, true)}
      />
      <p id={hint} className="insp-hint">
        <code>**bold**</code>, <code>*italic*</code>, <code>[link](https://…)</code>. A blank line starts a new paragraph.
      </p>
    </div>
  );
}
