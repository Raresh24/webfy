import type { ReactNode, RefObject } from "react";
import { Bold, Italic, Minus, Pencil, Plus, RotateCcw } from "lucide-react";
import type { Editor } from "../useEditor";
import { elementStyling, elementTitle, type ElementRef, type Shown } from "../inspector/elementStyling";
import type { CanvasApi, WritingState } from "./PreviewFrame";

type Props = ElementRef & {
  /** Font size on a desktop page, in px; null when it is not known. */
  measuredSize: number | null;
  shown: Shown | null;
  writing: WritingState | null;
  canvas: RefObject<CanvasApi | null>;
  apply: Editor["apply"];
  /** Go to the text colour in the inspector. */
  onColour: () => void;
};

/** The quick controls next to the selected element. SelectionOverlay places it. */
export default function ElementToolbar({ measuredSize, shown, writing, canvas, apply, onColour, ...at }: Props) {
  const s = elementStyling(at, apply, measuredSize, shown);
  const letters = s.kind === "text" || s.kind === "button";
  if (s.kind === "image" && !s.moved) return null;

  // In paragraph text being written, bold and italic are for the selected words.
  const words = writing?.rich ? writing : null;
  const button = (label: string, icon: ReactNode, onClick: () => void, extra: { pressed?: boolean; off?: boolean } = {}) => (
    // aria-disabled: a press on a disabled button cannot be stopped from taking the focus out of the page.
    <button
      type="button"
      className="overlay__btn"
      aria-label={label}
      data-tooltip={label}
      aria-pressed={extra.pressed}
      aria-disabled={extra.off || undefined}
      onClick={() => !extra.off && onClick()}
    >
      {icon}
    </button>
  );

  return (
    // The page keeps the focus: writing goes on, and arrow keys still move the element.
    <div className="overlay__tools eltools" role="toolbar" aria-label={elementTitle(at.section, at.path)} onMouseDown={(e) => e.preventDefault()}>
      {letters && (
        <>
          {button("Write", <Pencil size={14} aria-hidden="true" />, () => canvas.current?.write(), { off: writing !== null })}
          <span className="eltools__line" aria-hidden="true" />
          {button("Smaller text", <Minus size={14} aria-hidden="true" />, () => s.step(-1), { off: !s.canStep(-1) })}
          <span className="eltools__size" aria-hidden="true">
            {s.size ?? "\u2013"}
          </span>
          {button("Larger text", <Plus size={14} aria-hidden="true" />, () => s.step(1), { off: !s.canStep(1) })}
          <span className="eltools__line" aria-hidden="true" />
          {button("Bold", <Bold size={14} aria-hidden="true" />, () => (words ? canvas.current?.format("bold") : s.set({ bold: !s.bold })), {
            pressed: words ? words.bold : s.bold,
          })}
          {button("Italic", <Italic size={14} aria-hidden="true" />, () => (words ? canvas.current?.format("italic") : s.set({ italic: !s.italic })), {
            pressed: words ? words.italic : s.italic,
          })}
        </>
      )}
      {letters && button("Text colour", <span className="eltools__dot" style={{ background: shown?.color }} />, onColour)}
      {s.kind === "item" && (
        // Alone in the bar, a dot would say nothing.
        <button type="button" className="overlay__btn eltools__named" onClick={onColour}>
          <span className="eltools__dot" style={{ background: shown?.color }} />
          Text colour
        </button>
      )}
      {s.moved && button("Reset position", <RotateCcw size={14} aria-hidden="true" />, s.resetPosition)}
    </div>
  );
}
