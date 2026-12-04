import { useId } from "react";
import { Counter, LabelRow } from "../controls";
import { str, type FieldProps } from "./types";

export default function TextareaField({ field, value, set }: FieldProps<"textarea">) {
  const id = useId();
  const v = str(value);
  return (
    <div className="insp-field">
      <LabelRow htmlFor={id} label={field.label} aside={field.maxLength ? <Counter value={v} max={field.maxLength} /> : undefined} />
      <textarea
        id={id}
        className="textarea insp-textarea"
        rows={3}
        value={v}
        placeholder={field.optional ? "Optional" : undefined}
        aria-invalid={field.maxLength && v.length > field.maxLength ? true : undefined}
        onChange={(e) => set(field.key, field.optional && e.target.value === "" ? undefined : e.target.value, true)}
      />
    </div>
  );
}
