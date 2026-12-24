import { useCallback, useState } from "react";
import { MousePointerClick, Move, TextCursor } from "lucide-react";
import "./canvas.css";

const KEY = "webfy:canvas-hint";

/** Whether the hint still has to be shown in this browser, and how to be done with it for good. */
export function useCanvasHint(): [shown: boolean, dismiss: () => void] {
  const [shown, setShown] = useState(() => {
    try {
      return localStorage.getItem(KEY) === null;
    } catch {
      return true; // storage unavailable: once per visit
    }
  });
  const dismiss = useCallback(() => {
    setShown(false);
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      // storage unavailable; it stays away for this visit
    }
  }, []);
  return [shown, dismiss];
}

/** One-time note over the preview: what the mouse does there. */
export default function CanvasHint({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div className="canvas-hint" role="note" aria-label="How the page works">
      <ul className="canvas-hint__lines">
        <li>
          <MousePointerClick size={16} aria-hidden="true" />
          Click to select.
        </li>
        <li>
          <TextCursor size={16} aria-hidden="true" />
          Double-click to write.
        </li>
        <li>
          <Move size={16} aria-hidden="true" />
          Drag to move.
        </li>
      </ul>
      <button type="button" className="canvas-hint__done" onClick={onDismiss}>
        Got it
      </button>
    </div>
  );
}
