import { useId, useState } from "react";
import { ImageOff, ImagePlus, RefreshCw, X } from "lucide-react";
import type { MediaItem } from "../../../lib/api";
import MediaLibrary from "../../media/MediaLibrary";
import { previewUrl, useMediaContext } from "../../media/useMedia";

type Props = {
  label: string;
  /** The stored src, or undefined. */
  value: string | undefined;
  onChange: (src: string | null) => void;
  /** Shown instead of a preview while empty. */
  emptyNote?: string;
  hint?: string;
};

/** Picks one uploaded image and stores only its src string (favicon, social image). */
export default function SrcImagePicker({ label, value, onChange, emptyNote, hint }: Props) {
  const { siteId } = useMediaContext();
  const legend = useId();
  const hintId = useId();
  const [open, setOpen] = useState(false);
  const has = !!value && value.trim() !== "";
  const thumb = has ? previewUrl(siteId, { src: value }) : null;

  return (
    <fieldset className="insp-group" aria-labelledby={legend} aria-describedby={hint || (!has && emptyNote) ? hintId : undefined}>
      <div className="insp-group__head">
        <span id={legend} className="insp-label">
          {label}
        </span>
      </div>
      {has ? (
        <div className="img-field">
          <div className="img-field__preview" data-broken={thumb === null || undefined}>
            {thumb ? <img src={thumb} alt="" /> : <ImageOff size={18} aria-hidden="true" />}
          </div>
          <div className="img-field__actions">
            <button type="button" className="btn btn--sm" onClick={() => setOpen(true)}>
              <RefreshCw size={13} aria-hidden="true" />
              Replace
            </button>
            <button type="button" className="btn btn--sm btn--ghost img-field__remove" onClick={() => onChange(null)}>
              <X size={13} aria-hidden="true" />
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="img-field__choose" onClick={() => setOpen(true)}>
          <ImagePlus size={16} aria-hidden="true" />
          Choose image
        </button>
      )}
      {(hint || (!has && emptyNote)) && (
        <p id={hintId} className="insp-hint">
          {has ? hint : (emptyNote ?? hint)}
        </p>
      )}
      <MediaLibrary
        open={open}
        mode="single"
        onClose={() => setOpen(false)}
        onPick={([m]: MediaItem[]) => {
          setOpen(false);
          if (m) onChange(m.src);
        }}
      />
    </fieldset>
  );
}
