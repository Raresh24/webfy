import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { SiteDocument } from "@webfy/schema";
import type { Editor, Selection } from "../useEditor";
import PageForm from "./PageForm";
import SectionForm from "./SectionForm";
import SiteForm from "./SiteForm";
import ThemeForm from "./ThemeForm";
import "./inspector.css";

type Tab = "selection" | "site" | "theme";
const TABS: { value: Tab; label: string }[] = [
  { value: "selection", label: "Selection" },
  { value: "site", label: "Site" },
  { value: "theme", label: "Theme" },
];

type Props = { doc: SiteDocument; selection: Selection; apply: Editor["apply"] };

export default function Inspector({ doc, selection, apply }: Props) {
  const base = useId();
  const [tab, setTab] = useState<Tab>("selection");
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ selection: null, site: null, theme: null });

  // Picking a section or a page (in the preview or the panels) brings its settings forward.
  const { pageId, sectionId } = selection;
  useEffect(() => {
    setTab("selection");
  }, [pageId, sectionId]);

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
          <SectionForm key={section.id} doc={doc} section={section} pageId={pageId} apply={apply} />
        ) : (
          <PageForm key={pageId} doc={doc} pageId={pageId} apply={apply} />
        )}
      </div>
    </div>
  );
}
