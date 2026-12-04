import { useId, useRef } from "react";
import { safeUrl } from "@webfy/renderer";
import { Switch } from "../controls";
import { asLink, type FieldProps, type Link, type SetProp } from "./types";

export const URL_WARNING = "Links must start with https://, /, #, mailto: or tel:";

export function isUnsafeUrl(href: string): boolean {
  const t = href.trim();
  return t !== "" && safeUrl(t) === "#" && t !== "#";
}

/** Label + URL inputs for one link at `path`. */
export function LinkInputs({ link, path, set, labelText = "Label" }: { link: Link; path: string; set: SetProp; labelText?: string }) {
  const labelId = useId();
  const urlId = useId();
  const warnId = useId();
  const unsafe = isUnsafeUrl(link.href);
  return (
    <div className="insp-link">
      <div className="insp-link__row">
        <label htmlFor={labelId} className="insp-link__key">
          {labelText}
        </label>
        <input id={labelId} className="input insp-input" value={link.label} onChange={(e) => set(`${path}.label`, e.target.value, true)} />
      </div>
      <div className="insp-link__row">
        <label htmlFor={urlId} className="insp-link__key">
          Link
        </label>
        <input
          id={urlId}
          className="input insp-input insp-input--url"
          value={link.href}
          inputMode="url"
          spellCheck={false}
          placeholder="https:// or /page/"
          aria-invalid={unsafe || undefined}
          aria-describedby={unsafe ? warnId : undefined}
          onChange={(e) => set(`${path}.href`, e.target.value, true)}
        />
      </div>
      {unsafe && (
        <p id={warnId} className="insp-warn">
          {URL_WARNING}
        </p>
      )}
    </div>
  );
}

const DEFAULT_LINK: Link = { label: "Learn more", href: "/" };

export default function LinkField({ field, value, set, fallback }: FieldProps<"link">) {
  const legend = useId();
  const link = asLink(value);
  // Remember what was switched off, so switching back on restores it.
  const lastRef = useRef<Link | null>(link);
  if (link) lastRef.current = link;
  const on = link !== null;
  return (
    <fieldset className="insp-group" aria-labelledby={legend}>
      <div className="insp-group__head">
        <span id={legend} className="insp-label">
          {field.label}
        </span>
        {field.optional && (
          <Switch
            label="Show button"
            checked={on}
            onChange={(next) => set(field.key, next ? (lastRef.current ?? asLink(fallback) ?? DEFAULT_LINK) : undefined)}
          />
        )}
      </div>
      {on && <LinkInputs link={link} path={field.key} set={set} />}
    </fieldset>
  );
}
