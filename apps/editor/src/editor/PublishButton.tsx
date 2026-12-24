import { useEffect, useId, useRef, useState } from "react";
import { AlertCircle, CircleCheck, ExternalLink, LoaderCircle, Upload } from "lucide-react";
import { ApiError, api, type Deploy, type ValidationIssue } from "../lib/api";
import { errorMessage } from "../lib/errors";
import type { SaveStatus } from "./useAutosave";

type Props = {
  siteId: string;
  /** Saves pending changes; resolves false when they could not be saved. */
  flush: () => Promise<boolean>;
  /** The autosave status, used to explain why a flush failed. */
  status: SaveStatus;
  onPublished?: (result: { deploy: Deploy; url: string }) => void;
  onUnauthorized?: () => void;
  /** True once a save hit 401 (the session is gone and navigation has started): no "blocked" popover then. */
  isUnauthorized?: () => boolean;
};

type Popover =
  | { kind: "blocked" }
  | { kind: "live"; url: string }
  | { kind: "error"; message: string; issues: ValidationIssue[] };

/** Why nothing was published, from the autosave status that made `flush` fail. */
function blockedReason(status: SaveStatus): string {
  switch (status) {
    case "invalid":
      return "Fix the problems listed next to the save status, then publish again.";
    case "conflict":
      return "This site was changed in another tab or on another device. Reload to see the latest version, then publish again.";
    case "too_large":
      return `${errorMessage("document_too_large")} Nothing was published.`;
    default:
      return "Your latest changes couldn't be saved, so nothing was published. Check your connection and try again.";
  }
}

export default function PublishButton({ siteId, flush, status, onPublished, onUnauthorized, isUnauthorized }: Props) {
  const [busy, setBusy] = useState(false);
  const [popover, setPopover] = useState<Popover | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const popId = useId();

  useEffect(() => {
    if (!popover) return;
    // Not mousedown: iOS sends no mouse events for a tap on plain ground.
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setPopover(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault(); // used up: an open sheet below stays open
      setPopover(null);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [popover]);

  async function publish() {
    if (busy) return;
    setBusy(true);
    setPopover(null);
    try {
      if (!(await flush())) {
        if (!isUnauthorized?.()) setPopover({ kind: "blocked" });
        return;
      }
      const result = await api.publish(siteId);
      setPopover({ kind: "live", url: result.url });
      onPublished?.(result);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized?.();
      } else if (err instanceof ApiError) {
        setPopover({ kind: "error", message: errorMessage(err.code), issues: err.details ?? [] });
      } else {
        setPopover({ kind: "error", message: errorMessage("unknown"), issues: [] });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pub" ref={wrapRef}>
      <button
        type="button"
        className="btn btn--primary"
        onClick={publish}
        disabled={busy}
        aria-describedby={popover ? popId : undefined}
      >
        {busy ? <LoaderCircle size={14} aria-hidden="true" className="save__spin" /> : <Upload size={14} aria-hidden="true" />}
        {busy ? "Publishing…" : "Publish"}
      </button>
      {popover?.kind === "live" && (
        <div className="save__popover pub__popover" id={popId} role="status">
          <p className="pub__title pub__title--ok">
            <CircleCheck size={16} aria-hidden="true" />
            Your site is live
          </p>
          <a className="pub__url" href={popover.url} target="_blank" rel="noopener noreferrer">
            <span>{popover.url.replace(/^https?:\/\//, "")}</span>
            <ExternalLink size={14} aria-hidden="true" />
          </a>
          <p className="pub__note">Published just now</p>
        </div>
      )}
      {popover?.kind === "blocked" && (
        <div className="save__popover pub__popover" id={popId} role="alert">
          <p className="pub__title pub__title--bad">
            <AlertCircle size={16} aria-hidden="true" />
            Not published
          </p>
          <p className="pub__note">{blockedReason(status)}</p>
        </div>
      )}
      {popover?.kind === "error" && (
        <div className="save__popover pub__popover" id={popId} role="alert">
          <p className="pub__title pub__title--bad">
            <AlertCircle size={16} aria-hidden="true" />
            Not published
          </p>
          <p className="pub__note">{popover.message}</p>
          {popover.issues.length > 0 && (
            <ul className="save__issues">
              {popover.issues.map((i, n) => (
                <li key={n}>
                  <span className="save__issue-msg">{`${i.path}: ${i.message}`}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
