import { useRef, type MouseEvent, type PointerEvent } from "react";

/**
 * Close a dialog by a click on the ground around it (`.modal`). On the click, the last event of a tap: closed
 * at the press, the rest of the tap would land on what is under the dialog. A press that starts in the dialog
 * and ends outside, as when selecting text, does not close it.
 */
export function useBackdropClose(onClose: () => void) {
  const fromInside = useRef(false);
  return {
    onPointerDown: (e: PointerEvent) => {
      fromInside.current = e.target !== e.currentTarget;
    },
    onClick: (e: MouseEvent) => {
      if (e.target === e.currentTarget && !fromInside.current) onClose();
      fromInside.current = false;
    },
  };
}
