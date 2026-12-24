import type { MouseEvent, ReactNode } from "react";
import { Link } from "react-router";
import { ArrowLeft, Redo2, Undo2 } from "lucide-react";
import { Mark } from "../components/Wordmark";
import DeviceToggle from "./DeviceToggle";
import SaveStatus from "./SaveStatus";
import type { Device } from "./canvas/PreviewFrame";
import type { SaveIssue, SaveStatus as Status } from "./useAutosave";

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const MOD = isMac ? "⌘" : "Ctrl+";

type Props = {
  siteName: string;
  onBack: (e: MouseEvent<HTMLAnchorElement>) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  device: Device;
  onDevice: (d: Device) => void;
  status: Status;
  issues: SaveIssue[];
  /** Small screens: the preview sizes are in the bottom bar, and a save problem gets a line of its own. */
  compact?: boolean;
  /** The Publish button. */
  slot?: ReactNode;
};

export default function TopBar({ siteName, onBack, canUndo, canRedo, onUndo, onRedo, device, onDevice, status, issues, compact = false, slot }: Props) {
  const problem = status !== "saved" && status !== "saving" && status !== "pending";
  return (
    <header className="ed-topbar" data-problem={problem || undefined}>
      <div className="ed-topbar__start">
        <Mark size={22} />
        <Link to="/" className="ed-back" onClick={onBack} data-tooltip="All sites">
          <ArrowLeft size={16} aria-hidden="true" />
          All sites
        </Link>
      </div>
      <div className="ed-topbar__center">
        <h1 className="ed-topbar__name" title={siteName}>
          {siteName}
        </h1>
        {!compact && <DeviceToggle value={device} onChange={onDevice} />}
        <div className="ed-topbar__history">
          <button
            type="button"
            className="icon-btn"
            aria-label="Undo"
            data-tooltip={`Undo (${MOD}Z)`}
            onClick={onUndo}
            disabled={!canUndo}
          >
            <Undo2 size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="Redo"
            data-tooltip={`Redo (${isMac ? "⇧⌘Z" : "Ctrl+Y"})`}
            onClick={onRedo}
            disabled={!canRedo}
          >
            <Redo2 size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="ed-topbar__end">
        <SaveStatus status={status} issues={issues} />
        {slot}
      </div>
    </header>
  );
}
