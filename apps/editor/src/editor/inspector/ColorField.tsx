import { useEffect, useId, useRef, useState, type Ref } from "react";
import { COLOR_TOKENS, type ColorToken } from "@webfy/renderer";
import { toHex } from "../canvas/cssColor";
import { SameAsPage } from "./controls";

export const COLOR_NAMES: Record<ColorToken, string> = {
  text: "Main text",
  muted: "Soft text",
  accent: "Accent",
  bg: "Page background",
  surface: "Panel background",
  "accent-soft": "Soft accent",
};

type Props = {
  label: string;
  /** A theme colour, `#RRGGBB`, or undefined for the page's own. */
  value: string | undefined;
  /** What the theme colours are where the element sits. */
  tokens: Record<ColorToken, string>;
  /** The colour people see now, whoever decided it: the browser's picker starts from it. */
  shown: string;
  /** `gesture`: the same for all changes of one opening of the browser's colour picker, and never used again. */
  onChange: (color: string | undefined, gesture?: string) => void;
  ref?: Ref<HTMLDivElement>;
};

let gestures = 0; // for all fields: a field that comes back must not go on with an old gesture

/** The colours of the theme, one of your own, or the page's. */
export default function ColorField({ label, value, tokens, shown, onChange, ref }: Props) {
  const id = useId();
  const own = value?.startsWith("#") ? value.toLowerCase() : undefined;
  const seed = own ?? toHex(value && tokens[value as ColorToken]) ?? toHex(shown) ?? "#000000";
  const inputRef = useRef<HTMLInputElement>(null);
  const [opened, setOpened] = useState(false);
  const gesture = useRef<string | null>(null);
  const endGesture = () => {
    gesture.current = null;
  };

  // Browsers send `input`, `change` or both for one colour: `stored` lets it through once.
  const stored = useRef(own);
  stored.current = own;
  const pick = (color: string) => {
    if (color === stored.current) return;
    stored.current = color;
    setOpened(false);
    gesture.current ??= String(++gestures);
    onChange(color, gesture.current);
  };

  // React's onChange is the `input` event, and skips a colour equal to the one the picker started from. The native
  // `change` comes when the picker closes.
  const closed = useRef(pick);
  closed.current = (color) => {
    pick(color);
    endGesture();
  };
  useEffect(() => {
    const input = inputRef.current!;
    const onClosed = () => closed.current(input.value);
    input.addEventListener("change", onClosed);
    return () => input.removeEventListener("change", onClosed);
  }, []);

  return (
    <div className="insp-field insp-color" ref={ref}>
      <div className="insp-label-row">
        <span id={id} className="insp-label">
          {label}
        </span>
        {value !== undefined && (
          <SameAsPage
            label={label}
            onClick={() => {
              setOpened(false);
              onChange(undefined);
            }}
          />
        )}
      </div>
      <div className="insp-colors" role="group" aria-labelledby={id}>
        {COLOR_TOKENS.map((t) => (
          <button
            key={t}
            type="button"
            className="insp-dot"
            aria-label={COLOR_NAMES[t]}
            aria-pressed={value === t}
            data-tooltip={COLOR_NAMES[t]}
            data-tooltip-side="top"
            style={{ backgroundColor: tokens[t] }}
            onClick={() => {
              setOpened(false);
              if (value !== t) onChange(t);
            }}
          />
        ))}
        <label className="insp-dot insp-dot--own" data-on={own !== undefined || undefined} data-tooltip="Your own colour" data-tooltip-side="top" style={own ? { background: own } : undefined}>
          <input
            ref={inputRef}
            type="color"
            aria-label="Your own colour"
            value={seed}
            onClick={() => setOpened(own === undefined)}
            onChange={(e) => pick(e.target.value)}
            onBlur={endGesture}
          />
        </label>
      </div>
      {opened && own === undefined && (
        // Choosing the colour the picker starts from changes nothing there, so browsers do not tell.
        <button
          type="button"
          className="btn btn--sm insp-usecolor"
          aria-label={`${label}: Use this colour, ${seed}`}
          onClick={() => {
            onChange(seed);
            setOpened(false);
            inputRef.current?.focus(); // this button goes away
          }}
        >
          <span className="insp-usecolor__dot" style={{ background: seed }} aria-hidden="true" />
          Use this colour
        </button>
      )}
    </div>
  );
}
