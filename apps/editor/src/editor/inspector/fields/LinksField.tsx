import { useId } from "react";
import LinksList from "./LinksList";
import { asLinks, type FieldProps } from "./types";

export default function LinksField({ field, value, set }: FieldProps<"links">) {
  const legend = useId();
  return (
    <fieldset className="insp-group" aria-labelledby={legend}>
      <div className="insp-group__head">
        <span id={legend} className="insp-label">
          {field.label}
        </span>
      </div>
      <LinksList path={field.key} links={asLinks(value)} max={field.max} set={set} />
    </fieldset>
  );
}
