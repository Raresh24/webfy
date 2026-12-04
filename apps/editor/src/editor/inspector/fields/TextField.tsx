import { useId } from "react";
import { Counter, LabelRow } from "../controls";
import { str, type FieldProps } from "./types";

export default function TextField({ field, value, set }: FieldProps<"text">) {
  const id = useId();
  const v = str(value);
  return (
    <div className="insp-field">
      <LabelRow htmlFor={id} label={field.label} aside={field.maxLength ? <Counter value={v} max={field.maxLength} /> : undefined} />
      <input
        id={id}
        className="input insp-input"
        value={v}
        placeholder={field.placeholder ?? (field.optional ? "Optional" : undefined)}
        aria-invalid={field.maxLength && v.length > field.maxLength ? true : undefined}
        onChange={(e) => set(field.key, field.optional && e.target.value === "" ? undefined : e.target.value, true)}
      />
    </div>
  );
}
