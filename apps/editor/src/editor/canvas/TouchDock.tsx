import { useLayoutEffect, useRef, type ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import type { Section } from "@webfy/schema";
import { SectionTile, sectionLabel } from "../panels/sectionMeta";
import SectionToolbar from "./SectionToolbar";
import "./canvas.css";

type Props = {
  section: Section;
  index: number;
  count: number;
  /** Path of the selected element; null when the section itself is selected. */
  element: string | null;
  /** The quick controls of the selected element. */
  elementControls: ReactNode;
  writing: boolean;
  onSelectSection: () => void;
  onMove: (to: number) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onSettings: () => void;
};

/** Small screens: the controls of what is selected, in a row at the thumb instead of over the page. */
export default function TouchDock({ section, index, count, element, elementControls, writing, onSelectSection, onSettings, ...actions }: Props) {
  const rowRef = useRef<HTMLDivElement>(null);
  // Each selection, and writing, starts with the first controls in sight.
  useLayoutEffect(() => {
    if (rowRef.current) rowRef.current.scrollLeft = 0;
  }, [section.id, element, writing]);

  // The button that selects the section is gone once it did: someone on a keyboard goes on from the settings button.
  const settingsRef = useRef<HTMLButtonElement>(null);
  const keepFocus = useRef(false);
  useLayoutEffect(() => {
    if (keepFocus.current) settingsRef.current?.focus();
    keepFocus.current = false;
  }, [element]);

  const settings = (
    <button ref={settingsRef} type="button" className="overlay__btn" aria-label="Edit settings" onClick={onSettings}>
      <SlidersHorizontal size={14} aria-hidden="true" />
    </button>
  );
  return (
    <div className="dock">
      {/* The page keeps the focus: the keyboard stays open while a text is written in. */}
      <div className="dock__row" onMouseDown={(e) => e.preventDefault()}>
        {element === null ? (
          <SectionToolbar section={section} index={index} count={count} {...actions} extra={settings} />
        ) : (
          <>
            <button
              type="button"
              className="overlay__btn dock__section"
              aria-label={`Select ${sectionLabel(section.type)} section`}
              onClick={(e) => {
                keepFocus.current = e.currentTarget === document.activeElement;
                onSelectSection();
              }}
            >
              <SectionTile type={section.type} />
            </button>
            <div className="dock__scroll" ref={rowRef}>
              {elementControls}
            </div>
            {settings}
          </>
        )}
      </div>
    </div>
  );
}
