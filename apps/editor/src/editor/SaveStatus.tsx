import { useEffect, useId, useRef, useState } from "react";
import { AlertCircle, Check, CircleDashed, LoaderCircle, RefreshCw } from "lucide-react";
import type { SaveIssue, SaveStatus as Status } from "./useAutosave";

type Props = { status: Status; issues: SaveIssue[]; onReload?: () => void };

export default function SaveStatus({ status, issues, onReload = () => window.location.reload() }: Props) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status !== "invalid") setOpen(false);
  }, [status]);

  useEffect(() => {
    if (!open) return;
    // Not mousedown: iOS sends no mouse events for a tap on plain ground.
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault(); // used up: an open sheet below stays open
      setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  let body: React.ReactNode;
  switch (status) {
    case "saved":
      body = (
        <span className="save save--saved">
          <Check size={14} aria-hidden="true" />
          Saved
        </span>
      );
      break;
    case "saving":
      body = (
        <span className="save">
          <LoaderCircle size={14} aria-hidden="true" className="save__spin" />
          Saving…
        </span>
      );
      break;
    case "pending":
      body = (
        <span className="save">
          <CircleDashed size={14} aria-hidden="true" />
          Unsaved changes
        </span>
      );
      break;
    case "retrying":
      body = (
        <span className="save save--error">
          <RefreshCw size={14} aria-hidden="true" />
          Couldn't save — retrying
        </span>
      );
      break;
    case "too_large":
      body = (
        <span className="save save--error">
          <AlertCircle size={14} aria-hidden="true" />
          Too big to save
        </span>
      );
      break;
    case "conflict":
      body = (
        <span className="save save--error">
          <AlertCircle size={14} aria-hidden="true" />
          Changed elsewhere
          <button type="button" className="btn btn--sm" onClick={onReload}>
            Reload
          </button>
        </span>
      );
      break;
    case "invalid": {
      const n = issues.length;
      body = (
        <>
          <button
            type="button"
            className="save save--error save__toggle"
            aria-expanded={open}
            aria-controls={listId}
            onClick={() => setOpen((o) => !o)}
          >
            <AlertCircle size={14} aria-hidden="true" />
            Fix {n} {n === 1 ? "problem" : "problems"} to save
          </button>
          {open && (
            <div className="save__popover" id={listId}>
              <p className="save__popover-title">These problems stop your changes from saving:</p>
              <ul className="save__issues">
                {issues.map((i, k) => (
                  <li key={k}>
                    <span className="save__issue-msg">{i.message}</span>
                    {i.path && <code className="save__issue-path">{i.path}</code>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      );
      break;
    }
  }

  return (
    <div className="save-status" ref={wrapRef}>
      {body}
      <span className="sr-only" role="status" aria-live="polite">
        {announcement(status, issues.length)}
      </span>
    </div>
  );
}

/** What screen readers hear: problems only, so routine saves stay quiet. */
function announcement(status: Status, issueCount: number): string {
  switch (status) {
    case "retrying":
      return "Couldn't save — retrying";
    case "too_large":
      return "Too big to save";
    case "conflict":
      return "Changed elsewhere. Reload to see the latest version.";
    case "invalid":
      return `Fix ${issueCount} ${issueCount === 1 ? "problem" : "problems"} to save`;
    default:
      return "";
  }
}
