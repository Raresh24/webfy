import { useEffect, useId, useRef, useState } from "react";
import { ChevronRight, ImageOff, ImagePlus, RefreshCw, X } from "lucide-react";
import { safeImageSrc } from "@webfy/renderer";
import { MEDIA_SRC_RE } from "@webfy/schema";
import type { MediaItem } from "../../../lib/api";
import MediaLibrary from "../../media/MediaLibrary";
import { previewUrl, useMediaContext } from "../../media/useMedia";
import { str, type FieldProps } from "./types";

export const IMAGE_URL_WARNING = "Image links must start with https://";
export const ALT_HINT = "Describe the image for people who can't see it.";

/** The prop value written for a picked library image. */
export const imageFromMedia = (m: MediaItem, alt: string) => ({ src: m.src, alt, width: m.width, height: m.height, widths: m.widths });

export default function ImageField({ field, value, set }: FieldProps<"image">) {
  const { siteId } = useMediaContext();
  const legend = useId();
  const srcId = useId();
  const altId = useId();
  const hintId = useId();
  const warnId = useId();
  const linkId = useId();
  const obj = typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  const src = str(obj.src);
  const alt = str(obj.alt);
  const isMedia = MEDIA_SRC_RE.test(src.trim());
  const [linkOpen, setLinkOpen] = useState(() => src.trim() !== "" && !isMedia);
  const [libOpen, setLibOpen] = useState(false);
  const has = src.trim() !== "";
  const thumb = previewUrl(siteId, obj);
  const unsafe = has && safeImageSrc(src) === null;
  // Choose turns into Replace (and back after Remove): keep keyboard focus on the field's main button.
  const mainRef = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    mainRef.current?.focus();
  }, [has]);

  const writeLink = (nextSrc: string) =>
    set(field.key, nextSrc === "" && alt === "" ? undefined : { src: nextSrc, alt }, `${field.key}.src`);
  const writeAlt = (nextAlt: string) =>
    set(field.key, src === "" && nextAlt === "" ? undefined : { ...obj, src, alt: nextAlt }, `${field.key}.alt`);

  return (
    <fieldset className="insp-group" aria-labelledby={legend}>
      <div className="insp-group__head">
        <span id={legend} className="insp-label">
          {field.label}
        </span>
      </div>

      {has ? (
        <div className="img-field">
          <div className="img-field__preview" data-broken={thumb === null || undefined}>
            {thumb ? <img src={thumb} alt="" /> : <ImageOff size={18} aria-hidden="true" />}
          </div>
          <div className="img-field__actions">
            <button ref={mainRef} type="button" className="btn btn--sm" onClick={() => setLibOpen(true)}>
              <RefreshCw size={13} aria-hidden="true" />
              Replace
            </button>
            <button
              type="button"
              className="btn btn--sm btn--ghost img-field__remove"
              onClick={() => {
                refocus.current = true;
                set(field.key, undefined);
              }}
            >
              <X size={13} aria-hidden="true" />
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button ref={mainRef} type="button" className="img-field__choose" onClick={() => setLibOpen(true)}>
          <ImagePlus size={16} aria-hidden="true" />
          Choose image
        </button>
      )}

      {has && (
        <div className="img-field__alt">
          <label htmlFor={altId} className="insp-link__key">
            Alt text
          </label>
          <input id={altId} className="input insp-input" value={alt} aria-describedby={hintId} onChange={(e) => writeAlt(e.target.value)} />
          <p id={hintId} className="insp-hint">
            {ALT_HINT}
          </p>
        </div>
      )}

      <button
        type="button"
        className="img-field__disclose"
        aria-expanded={linkOpen}
        aria-controls={linkOpen ? linkId : undefined}
        onClick={() => setLinkOpen((o) => !o)}
      >
        <ChevronRight size={13} className="img-field__chevron" aria-hidden="true" />
        Use an image link instead
      </button>
      {linkOpen && (
        <div id={linkId} className="insp-link">
          <div className="insp-link__row">
            <label htmlFor={srcId} className="insp-link__key">
              URL
            </label>
            <input
              id={srcId}
              aria-label="Image URL"
              className="input insp-input insp-input--url"
              value={isMedia ? "" : src}
              inputMode="url"
              spellCheck={false}
              placeholder="https://…/photo.jpg"
              aria-invalid={unsafe || undefined}
              aria-describedby={unsafe ? warnId : undefined}
              onChange={(e) => writeLink(e.target.value)}
            />
          </div>
          {unsafe && (
            <p id={warnId} className="insp-warn">
              {IMAGE_URL_WARNING}
            </p>
          )}
        </div>
      )}

      <MediaLibrary
        open={libOpen}
        mode="single"
        onClose={() => setLibOpen(false)}
        onPick={([m]) => {
          setLibOpen(false);
          // One set call: one undo step. The alt text stays with the slot.
          if (!m) return;
          refocus.current = !has;
          set(field.key, imageFromMedia(m, alt));
        }}
      />
    </fieldset>
  );
}
