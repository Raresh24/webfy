import { useId } from "react";
import { safeUrl } from "@webfy/renderer";
import { str, type FieldProps } from "./types";

export default function ImageField({ field, value, set }: FieldProps<"image">) {
  const legend = useId();
  const srcId = useId();
  const altId = useId();
  const warnId = useId();
  const obj = typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  const src = str(obj.src);
  const alt = str(obj.alt);
  const write = (next: { src: string; alt: string }, part: "src" | "alt") =>
    set(field.key, next.src === "" && next.alt === "" ? undefined : next, `${field.key}.${part}`);
  // The renderer drops an image whose URL it would not link to (and a "#" anchor is no image).
  const unsafe = (src.trim() !== "" && safeUrl(src) === "#") || src.trim().startsWith("#");
  return (
    <fieldset className="insp-group" aria-labelledby={legend}>
      <div className="insp-group__head">
        <span id={legend} className="insp-label">
          {field.label}
        </span>
      </div>
      <div className="insp-link">
        <div className="insp-link__row">
          <label htmlFor={srcId} className="insp-link__key">
            URL
          </label>
          <input
            id={srcId}
            aria-label="Image URL"
            className="input insp-input insp-input--url"
            value={src}
            inputMode="url"
            spellCheck={false}
            placeholder="https://…/photo.jpg"
            aria-invalid={unsafe || undefined}
            aria-describedby={unsafe ? warnId : undefined}
            onChange={(e) => write({ src: e.target.value, alt }, "src")}
          />
        </div>
        <div className="insp-link__row">
          <label htmlFor={altId} className="insp-link__key">
            Alt text
          </label>
          <input
            id={altId}
            aria-label="Image alt text"
            className="input insp-input"
            value={alt}
            placeholder="Describe the image"
            onChange={(e) => write({ src, alt: e.target.value }, "alt")}
          />
        </div>
        {unsafe && (
          <p id={warnId} className="insp-warn">
            Image addresses must start with https:// or /.
          </p>
        )}
      </div>
      <p className="insp-hint">Image uploads arrive in a later update.</p>
    </fieldset>
  );
}
