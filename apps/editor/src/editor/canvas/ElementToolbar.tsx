import { useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { Bold, Check, Italic, Minus, Pencil, Plus, RotateCcw } from "lucide-react";
import type { Editor } from "../useEditor";
import { useSizeStatus } from "../inspector/controls";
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
  /** In the dock of a small screen: the way to say why a button cannot do its work there. */
  onNotice?: (message: string) => void;
};

/** The quick controls of the selected element: next to it (SelectionOverlay places them), or in the dock. */
export default function ElementToolbar({ measuredSize, shown, writing, canvas, apply, onColour, onNotice, ...at }: Props) {
  const s = elementStyling(at, apply, measuredSize, shown);
  const letters = s.kind === "text" || s.kind === "button";
  const [sizeStatus, saySize] = useSizeStatus(s.size);
  const [stop, setStop] = useState(""); // label of the button that Tab goes to: the last one that had the focus
  // A picture has no quick controls: over the page there is nothing to show, in the dock its name fills the row.
  const name = s.kind === "image" && onNotice !== undefined && <span className="overlay__name">{elementTitle(at.section, at.path)}</span>;
  if (s.kind === "image" && !s.moved) return name ? <div className="overlay__tools">{name}</div> : null;
  const ends = onNotice !== undefined && writing !== null; // no Escape or Enter on most phones
  const labels = [
    ...(letters ? [ends ? "Done" : "Write", "Smaller text", "Larger text", "Bold", "Italic"] : []),
    ...(s.kind === "image" ? [] : ["Text colour"]),
    ...(s.moved ? ["Reset position"] : []),
  ];
  const tabStop = (label: string) => ({
    tabIndex: label === (labels.includes(stop) ? stop : labels[0]) ? 0 : -1,
    onFocus: () => setStop(label),
  });
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const buttons = [...e.currentTarget.querySelectorAll("button")];
    const at = buttons.findIndex((b) => b === e.target);
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: -1 }[e.key];
    if (at < 0 || to === undefined) return;
    e.preventDefault();
    buttons.at(to % buttons.length)?.focus();
  };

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
      {...tabStop(label)}
      onClick={() => !extra.off && onClick()}
    >
      {icon}
    </button>
  );

  const step = (direction: 1 | -1) => (s.size === null && onNotice ? onNotice("Switch to Desktop to change the size") : saySize(s.step(direction)));
  const noStep = (direction: 1 | -1) => !s.canStep(direction) && !(s.size === null && onNotice);

  return (
    // The page keeps the focus: writing goes on, and arrow keys still move the element.
    <div className="overlay__tools eltools" role="toolbar" aria-label={elementTitle(at.section, at.path)} onMouseDown={(e) => e.preventDefault()} onKeyDown={onKeyDown}>
      {name}
      {letters && (
        <>
          {ends ? (
            <button type="button" className="overlay__btn eltools__named eltools__done" {...tabStop("Done")} onClick={() => canvas.current?.done()}>
              <Check size={14} aria-hidden="true" />
              Done
            </button>
          ) : (
            button("Write", <Pencil size={14} aria-hidden="true" />, () => canvas.current?.write(), { off: writing !== null })
          )}
          <span className="eltools__line" aria-hidden="true" />
          {button("Smaller text", <Minus size={14} aria-hidden="true" />, () => step(-1), { off: noStep(-1) })}
          {(s.size !== null || !onNotice) && (
            <span className="eltools__size" aria-hidden="true">
              {s.size ?? "\u2013"}
            </span>
          )}
          {sizeStatus}
          {button("Larger text", <Plus size={14} aria-hidden="true" />, () => step(1), { off: noStep(1) })}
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
        <button type="button" className="overlay__btn eltools__named" {...tabStop("Text colour")} onClick={onColour}>
          <span className="eltools__dot" style={{ background: shown?.color }} />
          Text colour
        </button>
      )}
      {s.moved && button("Reset position", <RotateCcw size={14} aria-hidden="true" />, s.resetPosition)}
    </div>
  );
}
