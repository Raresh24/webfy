import { useEffect, useId, useRef } from "react";
import { AlignCenter, AlignLeft, AlignRight, ArrowLeft, Bold, Image, Italic, LayoutGrid, Minus, Move, Palette, Plus, RectangleHorizontal, TriangleAlert, Type } from "lucide-react";
import { elementColors, type ElementKind } from "@webfy/renderer";
import type { Section, SiteDocument } from "@webfy/schema";
import type { Editor } from "../useEditor";
import ColorField from "./ColorField";
import { SameAsPage, useSizeStatus } from "./controls";
import { elementStyling, elementTitle, isHardToRead, type Shown } from "./elementStyling";
import FontField from "./FontField";
import LookField from "./LookField";

type Props = {
  doc: SiteDocument;
  section: Section;
  pageId: string;
  /** `title`, `primary.label`, `items.2`, `items.2.title`, `image`. */
  path: string;
  /** Font size on a desktop page, in px; null when it is not known (another preview size). */
  measuredSize: number | null;
  shown?: Shown | null;
  apply: Editor["apply"];
  /** Back to the section alone. */
  onClose: () => void;
  /** Select another element of the section: the card a text is in. */
  onSelectElement?: (path: string) => void;
  /** Take the focus to the text colour (asked for in the toolbar), then call `onColourFocused`. */
  focusColour?: boolean;
  onColourFocused?: () => void;
};

const ICONS: Record<ElementKind, typeof Type> = { text: Type, button: RectangleHorizontal, item: LayoutGrid, image: Image };
const ALIGNS = [
  { value: "left", label: "Left", Icon: AlignLeft },
  { value: "center", label: "Center", Icon: AlignCenter },
  { value: "right", label: "Right", Icon: AlignRight },
] as const;

/** Style of the selected element, over what the page and its section give it. Give each new selection a new key. */
export default function ElementForm(props: Props) {
  const { doc, section, pageId, path, measuredSize, shown = null, apply, onClose, onSelectElement, focusColour, onColourFocused } = props;
  const sizeId = useId();
  const letterId = useId();
  const alignId = useId();
  const rootRef = useRef<HTMLElement>(null);
  const colourRef = useRef<HTMLDivElement>(null);
  const s = elementStyling({ doc, section, pageId, path }, apply, measuredSize, shown);
  const { kind, style, set } = s;
  const [sizeStatus, saySize] = useSizeStatus(s.size);
  const { tokens } = elementColors(doc, section, path);
  const { tokens: around } = elementColors(doc, section, "");
  const item = kind === "item" ? null : (/^[^.]+\.\d+(?=\.)/.exec(path)?.[0] ?? null); // the card the text is in
  const letters = kind === "text" || kind === "button";
  const Icon = ICONS[kind];

  // The settings of what was just selected are at the top. Not again when the element only changes place.
  useEffect(() => {
    const panel = rootRef.current?.closest(".editor__panel");
    if (panel) panel.scrollTop = 0;
  }, []);

  useEffect(() => {
    if (!focusColour) return;
    const field = colourRef.current;
    field?.scrollIntoView?.({ block: "nearest" });
    (field?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? field?.querySelector("button"))?.focus({ preventScroll: true });
    // The focus ring alone does not show after a mouse click: point the field out once, without fading if so asked.
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    field?.animate?.([{ backgroundColor: "var(--accent-soft)", boxShadow: "0 0 0 8px var(--accent-soft)" }, { backgroundColor: "transparent", boxShadow: "0 0 0 8px transparent" }], {
      duration: 1200,
      easing: still ? "steps(1, end)" : "ease-in",
    });
    onColourFocused?.();
  }, [focusColour, onColourFocused]);

  return (
    <section ref={rootRef} className="insp-element" aria-label="Selected element">
      <button type="button" className="insp-back" onClick={onClose}>
        <ArrowLeft size={14} aria-hidden="true" />
        Back to section
      </button>
      <header className="insp-head insp-head--element">
        <span className="insp-head__icon" aria-hidden="true">
          <Icon size={16} />
        </span>
        <h2 className="insp-head__title">{elementTitle(section, path)}</h2>
      </header>

      <div className="insp-element__body">
        {item !== null && onSelectElement && (
          // Its texts often cover a card, so there is hardly a place to click the card itself.
          <button type="button" className="btn btn--sm insp-whole" onClick={() => onSelectElement(item)}>
            <LayoutGrid size={13} aria-hidden="true" />
            Style the whole {elementTitle(section, item).replace(/ \d+$/, "").toLowerCase()}
          </button>
        )}
        {kind === "image" && <p className="insp-hint">Drag the picture on the page to move it.</p>}

        {kind !== "image" && item === null && (
          <LookField
            label="Look"
            value={style.look ?? null}
            onChange={(look) => set({ look: look ?? undefined })}
            page={around}
          />
        )}

        {kind !== "image" && (
          <>
            <ColorField
              ref={colourRef}
              label="Text colour"
              value={style.color}
              tokens={tokens}
              shown={shown?.color ?? tokens.text}
              onChange={(color, gesture) => set({ color }, gesture && `color:${gesture}`, true)}
            />
            <ColorField
              label="Background"
              value={style.background}
              tokens={tokens}
              shown={shown?.background ?? tokens.bg}
              onChange={(background, gesture) => set({ background }, gesture && `background:${gesture}`, true)}
            />
            {isHardToRead({ doc, section, pageId, path }, s.size) && (
              <p className="insp-caution" role="status">
                <TriangleAlert size={14} aria-hidden="true" />
                This text may be hard to read.
              </p>
            )}
          </>
        )}

        {letters && (
          <>
            <FontField value={style.font} onChange={(font) => set({ font })} />
            <div className="insp-pair">
              <div className="insp-field">
                <div className="insp-label-row">
                  <span id={sizeId} className="insp-label">
                    Size
                  </span>
                  {style.size !== undefined && <SameAsPage label="Size" onClick={() => set({ size: undefined })} />}
                </div>
                <div className="insp-stepper" role="group" aria-labelledby={sizeId}>
                  <button type="button" aria-label="Smaller text" aria-disabled={!s.canStep(-1) || undefined} onClick={() => saySize(s.step(-1))}>
                    <Minus size={14} aria-hidden="true" />
                  </button>
                  <span className="insp-stepper__value">{s.size ?? "\u2013"}</span>
                  <button type="button" aria-label="Larger text" aria-disabled={!s.canStep(1) || undefined} onClick={() => saySize(s.step(1))}>
                    <Plus size={14} aria-hidden="true" />
                  </button>
                </div>
                {sizeStatus}
              </div>
              <div className="insp-field">
                <div className="insp-label-row">
                  <span id={letterId} className="insp-label">
                    Bold and italic
                  </span>
                </div>
                <div className="insp-seg" role="group" aria-labelledby={letterId}>
                  <button type="button" className="insp-seg__btn" aria-label="Bold" aria-pressed={s.bold} onClick={() => set({ bold: !s.bold })}>
                    <Bold size={15} aria-hidden="true" />
                  </button>
                  <button type="button" className="insp-seg__btn" aria-label="Italic" aria-pressed={s.italic} onClick={() => set({ italic: !s.italic })}>
                    <Italic size={15} aria-hidden="true" />
                  </button>
                </div>
                {(style.bold !== undefined || style.italic !== undefined) && (
                  <SameAsPage label="Bold and italic" onClick={() => set({ bold: undefined, italic: undefined })} />
                )}
              </div>
            </div>
            {s.size === null && <p className="insp-hint">Switch to Desktop to change the size.</p>}
          </>
        )}

        {kind === "text" && (
          <div className="insp-field">
            <div className="insp-label-row">
              <span id={alignId} className="insp-label">
                Align
              </span>
              {style.align !== undefined && <SameAsPage label="Align" onClick={() => set({ align: undefined })} />}
            </div>
            <div className="insp-seg" role="group" aria-labelledby={alignId}>
              {ALIGNS.map(({ value, label, Icon: AlignIcon }) => (
                <button
                  key={value}
                  type="button"
                  className="insp-seg__btn"
                  aria-label={label}
                  aria-pressed={s.align === value}
                  onClick={() => style.align !== value && set({ align: value })}
                >
                  <AlignIcon size={15} aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        )}

        {(s.moved || s.styled) && (
          <div className="insp-resets">
            {s.moved && (
              <button type="button" className="btn btn--sm" onClick={s.resetPosition}>
                <Move size={13} aria-hidden="true" />
                Reset position
              </button>
            )}
            {s.styled && (
              <button type="button" className="btn btn--sm" onClick={s.resetStyle}>
                <Palette size={13} aria-hidden="true" />
                Reset style
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
