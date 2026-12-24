import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { isSectionType } from "@webfy/renderer";
import type { SiteDocument } from "@webfy/schema";
import type { Editor, Selection } from "../useEditor";
import ElementForm from "./ElementForm";
import type { Shown } from "./elementStyling";
import PageForm from "./PageForm";
import SectionForm from "./SectionForm";
import SiteForm from "./SiteForm";
import ThemeForm from "./ThemeForm";
import "./inspector.css";

export type Tab = "selection" | "site" | "theme";
const TABS: { value: Tab; label: string }[] = [
  { value: "selection", label: "Selection" },
  { value: "site", label: "Site" },
  { value: "theme", label: "Theme" },
];

type Props = {
  doc: SiteDocument;
  selection: Selection;
  apply: Editor["apply"];
  /** Path of the selected element in the selected section. */
  selectedElement?: string | null;
  /** Another number for every selection someone makes; the same while the element only changes place. */
  elementPick?: number;
  /** Font size of that element on a desktop page, and how it shows. */
  measuredSize?: number | null;
  shown?: Shown | null;
  onSelectElement?: (path: string | null) => void;
  /** Bring the element's text colour forward, then call `onColourFocused`. */
  focusColour?: boolean;
  onColourFocused?: () => void;
  /** The open tab, and how to open another one. The inspector keeps it itself when these are left out. */
  tab?: Tab;
  onTab?: (tab: Tab) => void;
};

export default function Inspector(props: Props) {
  const { doc, selection, apply, selectedElement = null, elementPick = 0, measuredSize = null, shown = null, onSelectElement, focusColour = false, onColourFocused } = props;
  const base = useId();
  const [ownTab, setOwnTab] = useState<Tab>("selection");
  const tab = props.tab ?? ownTab;
  const setTab = props.onTab ?? setOwnTab;
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ selection: null, site: null, theme: null });

  // Picking a page, a section or an element (in the preview or the panels) brings its settings forward.
  const { pageId, sectionId } = selection;
  useEffect(() => {
    setTab("selection");
  }, [pageId, sectionId, selectedElement !== null, elementPick]);
  useEffect(() => {
    if (focusColour) setTab("selection");
  }, [focusColour]);

  const page = doc.pages.find((p) => p.id === pageId);
  const section = sectionId ? page?.sections.find((s) => s.id === sectionId) : undefined;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const i = TABS.findIndex((t) => t.value === tab);
    const next =
      e.key === "Home"
        ? TABS[0]!
        : e.key === "End"
          ? TABS[TABS.length - 1]!
          : TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length]!;
    setTab(next.value);
    tabRefs.current[next.value]?.focus();
  };

  return (
    <div className="insp">
      <div className="insp-tabs-bar">
        <div className="insp-tabs" role="tablist" aria-label="Inspector" onKeyDown={onKeyDown}>
          {TABS.map((t) => (
            <button
              key={t.value}
              ref={(el) => {
                tabRefs.current[t.value] = el;
              }}
              id={`${base}-tab-${t.value}`}
              type="button"
              role="tab"
              className="insp-tabs__tab"
              aria-selected={tab === t.value}
              aria-controls={`${base}-panel`}
              tabIndex={tab === t.value ? 0 : -1}
              onClick={() => setTab(t.value)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div id={`${base}-panel`} role="tabpanel" aria-labelledby={`${base}-tab-${tab}`} className="insp-panel">
        {tab === "theme" ? (
          <ThemeForm doc={doc} apply={apply} />
        ) : tab === "site" ? (
          <SiteForm doc={doc} apply={apply} />
        ) : section ? (
          <>
            {selectedElement !== null && isSectionType(section.type) && (
              <ElementForm
                key={`${section.id}:${elementPick}`}
                doc={doc}
                section={section}
                pageId={pageId}
                path={selectedElement}
                measuredSize={measuredSize}
                shown={shown}
                apply={apply}
                onClose={() => onSelectElement?.(null)}
                onSelectElement={onSelectElement}
                focusColour={focusColour}
                onColourFocused={onColourFocused}
              />
            )}
            <SectionForm key={section.id} doc={doc} section={section} pageId={pageId} apply={apply} />
          </>
        ) : (
          <PageForm key={pageId} doc={doc} pageId={pageId} apply={apply} />
        )}
      </div>
    </div>
  );
}
