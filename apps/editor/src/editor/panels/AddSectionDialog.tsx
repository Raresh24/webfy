import { useEffect, useId, useRef, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { SECTION_TYPES, type SectionType } from "@webfy/renderer";
import { SectionIcon } from "./sectionMeta";
import "./panels.css";

type Props = {
  onPick: (type: SectionType) => void;
  onClose: () => void;
  /** Where the new section will go, e.g. "It goes after Hero." */
  hint?: string;
};

const TYPES = Object.keys(SECTION_TYPES) as SectionType[];
const FOCUSABLE = 'button:not(:disabled), [href], input:not(:disabled), [tabindex]:not([tabindex="-1"])';

/** A miniature page with the region this section type usually fills highlighted. */
function Schematic({ type }: { type: SectionType }) {
  return (
    <span className={`schematic schematic--${type}`} aria-hidden="true">
      <span className="schematic__bar schematic__bar--top" />
      <span className="schematic__hero">
        <span />
        <span />
        <span />
      </span>
      <span className="schematic__text">
        <span />
        <span />
        <span />
      </span>
      <span className="schematic__bar schematic__bar--bottom" />
    </span>
  );
}

export default function AddSectionDialog({ onPick, onClose, hint }: Props) {
  const titleId = useId();
  const hintId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLButtonElement>(null);

  // Focus the first option on open; give focus back to whatever opened the dialog on close.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    firstRef.current?.focus();
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const items = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    if (items.length === 0) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    const active = document.activeElement;
    if (e.shiftKey && (active === first || !dialogRef.current?.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !dialogRef.current?.contains(active))) {
      e.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div
      className="modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="modal__dialog add-section"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={hint ? hintId : undefined}
        onKeyDown={onKeyDown}
      >
        <header className="modal__head">
          <div>
            <h2 id={titleId} className="modal__title">
              Add a section
            </h2>
            {hint && (
              <p id={hintId} className="modal__hint">
                {hint}
              </p>
            )}
          </div>
          <button type="button" className="icon-btn" aria-label="Close" data-tooltip="Close (Esc)" onClick={onClose}>
            <X size={16} aria-hidden="true" />
          </button>
        </header>
        <ul className="add-section__list">
          {TYPES.map((type, i) => {
            const def = SECTION_TYPES[type];
            const n = def.variants.length;
            return (
              <li key={type}>
                <button
                  ref={i === 0 ? firstRef : undefined}
                  type="button"
                  className="add-section__option"
                  onClick={() => onPick(type)}
                >
                  <Schematic type={type} />
                  <span className="add-section__body">
                    <span className="add-section__name">
                      <SectionIcon type={type} size={14} />
                      {def.label}
                    </span>
                    <span className="add-section__desc">{def.description}</span>
                  </span>
                  <span className="add-section__count">
                    {n} {n === 1 ? "layout" : "layouts"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
