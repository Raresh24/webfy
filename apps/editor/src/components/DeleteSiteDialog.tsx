import { useEffect, useId, useRef, useState } from "react";
import { ApiError, api, type SiteSummary } from "../lib/api";
import { hostOf } from "../lib/host";

interface Props {
  site: SiteSummary;
  /** Demo slugs are generated, so demo users confirm with the button alone. */
  isDemo?: boolean;
  onDeleted: () => void;
  onCancel: () => void;
  onUnauthorized: () => void;
}

export default function DeleteSiteDialog({ site, isDemo = false, onDeleted, onCancel, onUnauthorized }: Props) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const confirmed = isDemo || typed === site.slug;

  useEffect(() => {
    const d = ref.current;
    if (!d || d.open) return;
    if (typeof d.showModal === "function") d.showModal();
    else d.setAttribute("open", "");
    // With no field to type into, the first focusable control would be Delete: a stray Enter or
    // Space must not delete, so demo users start on Cancel.
    if (isDemo) cancelRef.current?.focus();
  }, [isDemo]);

  async function onDelete() {
    setBusy(true);
    setFailed(false);
    try {
      await api.deleteSite(site.id);
      onDeleted();
    } catch (err) {
      // Already gone (another tab or a retry after a lost response): that is what the user wanted.
      if (err instanceof ApiError && err.status === 404) return onDeleted();
      setBusy(false);
      if (err instanceof ApiError && err.status === 401) return onUnauthorized();
      setFailed(true);
    }
  }

  return (
    <dialog
      ref={ref}
      className="delete-dialog"
      aria-labelledby={`${id}-title`}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
    >
      <h2 id={`${id}-title`} className="delete-dialog__title">
        Delete {site.name}?
      </h2>
      <p className="delete-dialog__body">
        This deletes the site, its published pages at {hostOf(site.url)}, all versions, images and messages. It can't be
        undone.
      </p>
      {!isDemo && (
        <div className="field">
          <label htmlFor={`${id}-confirm`} className="field__label">
            Type {site.slug} to confirm
          </label>
          <input
            id={`${id}-confirm`}
            className="input"
            value={typed}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            readOnly={busy}
            onChange={(e) => setTyped(e.target.value)}
          />
        </div>
      )}
      {failed && (
        <p role="alert" className="form-error">
          Couldn't delete the site. Please try again.
        </p>
      )}
      <div className="delete-dialog__actions">
        <button type="button" className="btn btn--danger" disabled={!confirmed || busy} onClick={onDelete}>
          {busy ? "Deleting…" : "Delete site"}
        </button>
        <button ref={cancelRef} type="button" className="btn" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </dialog>
  );
}
