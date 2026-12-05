import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { validateSlug } from "@webfy/schema";
import { ApiError, api, type SiteSummary } from "../lib/api";
import { errorMessage } from "../lib/errors";

interface Props {
  site: SiteSummary;
  onSaved: (site: SiteSummary) => void;
  onClose: () => void;
  onUnauthorized: () => void;
}

/** The slug is the first label of the site's host: corner-cafe.example.com. */
export function slugOf(url: string): string | null {
  try {
    const label = new URL(url).hostname.split(".")[0];
    return label || null;
  } catch {
    return null;
  }
}

/** The full new host, found by swapping the slug label in the current URL; the bare slug if that fails. */
export function newHost(url: string, slug: string): string {
  try {
    const u = new URL(url);
    const labels = u.host.split(".");
    if (labels.length < 2) return slug;
    labels[0] = slug;
    return labels.join(".");
  } catch {
    return slug;
  }
}

export default function SiteSettings({ site, onSaved, onClose, onUnauthorized }: Props) {
  const id = useId();
  const current = slugOf(site.url) ?? site.slug;
  const [slug, setSlug] = useState(current);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const next = slug.trim();
  const inputRef = useRef<HTMLInputElement>(null);
  const moveRef = useRef<HTMLButtonElement>(null);
  const wasConfirming = useRef(false);

  // Focus follows the step: Move site on confirm, the input when going back to the form.
  useEffect(() => {
    if (confirming) moveRef.current?.focus();
    else if (wasConfirming.current) inputRef.current?.focus();
    wasConfirming.current = confirming;
  }, [confirming]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (next === current) return onClose();
    const result = validateSlug(next, { isDemo: false });
    if (!result.ok) {
      setError(result.reason);
      inputRef.current?.focus();
      return;
    }
    setError(null);
    setConfirming(true);
  }

  async function onMove() {
    setBusy(true);
    setError(null);
    try {
      const { site: updated } = await api.changeSlug(site.id, next);
      onSaved(updated);
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return onUnauthorized();
      setConfirming(false);
      if (err instanceof ApiError) {
        setError(err.code === "invalid_slug" && err.reason ? err.reason : errorMessage(err.code));
      } else {
        setError(errorMessage("unknown"));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="site-settings" onSubmit={onSubmit} aria-label="Site settings">
      <label htmlFor={id} className="field__label">
        Site address
      </label>
      <input
        id={id}
        ref={inputRef}
        className="input"
        value={slug}
        spellCheck={false}
        autoCapitalize="off"
        readOnly={confirming || busy}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-msg`}
        onChange={(e) => {
          setSlug(e.target.value);
          setError(null);
        }}
      />
      <div id={`${id}-msg`} aria-live="polite">
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        {confirming && (
          <p className="site-settings__confirm">
            Your site will move to {newHost(site.url, next)}. The old address stops working right away.
          </p>
        )}
      </div>
      <div className="site-settings__actions">
        {confirming ? (
          <>
            <button ref={moveRef} type="button" className="btn btn--primary" onClick={onMove} disabled={busy}>
              {busy ? "Moving…" : "Move site"}
            </button>
            <button type="button" className="btn" onClick={() => setConfirming(false)} disabled={busy}>
              Cancel
            </button>
          </>
        ) : (
          <>
            <button type="submit" className="btn btn--primary">
              Save
            </button>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
          </>
        )}
      </div>
    </form>
  );
}
