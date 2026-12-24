import { useCallback, useState } from "react";
import { Hand, MousePointerClick, Move, Pointer, TextCursor } from "lucide-react";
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

/** One-time note over the preview: what the mouse, or a finger, does there. */
export default function CanvasHint({ onDismiss }: { onDismiss: () => void }) {
  const touch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  const Select = touch ? Pointer : MousePointerClick;
  const Drag = touch ? Hand : Move;
  return (
    <div className="canvas-hint" role="note" aria-label="How the page works">
      <ul className="canvas-hint__lines">
        <li>
          <Select size={16} aria-hidden="true" />
          {touch ? "Tap to select." : "Click to select."}
        </li>
        <li>
          <TextCursor size={16} aria-hidden="true" />
          {touch ? "Tap again to write." : "Double-click to write."}
        </li>
        <li>
          <Drag size={16} aria-hidden="true" />
          {touch ? "Hold a card to move it." : "Drag to move."}
        </li>
      </ul>
      <button type="button" className="canvas-hint__done" onClick={onDismiss}>
        Got it
      </button>
    </div>
  );
}
