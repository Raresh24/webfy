import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { Link, useNavigate, useParams } from "react-router";
import type { SiteDocument } from "@webfy/schema";
import { ApiError, api, type SiteSummary } from "../lib/api";
import { wasDemoSession } from "../lib/demo";
import { useOnUnauthorized } from "../lib/useUnauthorized";
import { errorMessage } from "../lib/errors";
import ErrorBoundary from "../components/ErrorBoundary";
import Wordmark from "../components/Wordmark";
import CanvasHint, { useCanvasHint } from "./canvas/CanvasHint";
import ElementToolbar from "./canvas/ElementToolbar";
import TouchDock from "./canvas/TouchDock";
import PreviewFrame, { type CanvasApi, type Device, type Measured, type WritingState } from "./canvas/PreviewFrame";
import BottomBar, { type Sheet } from "./BottomBar";
import Inspector, { type Tab } from "./inspector/Inspector";
import { MediaProvider } from "./media/useMedia";
import PagesPanel from "./panels/PagesPanel";
import SectionsPanel from "./panels/SectionsPanel";
import PublishButton from "./PublishButton";
import SheetHead from "./SheetHead";
import TopBar from "./TopBar";
import { duplicateSection, moveItem, moveSection, removeSection, setElementStyle, updateSectionProp } from "./ops";
import { useAutosave } from "./useAutosave";
import { useCompact } from "./useCompact";
import { useKeyboardInset } from "./useKeyboardInset";
import { useEditor } from "./useEditor";
import { useSelectedElement } from "./useSelectedElement";
import "./editor.css";
import "./compact.css"; // last: it overrides the panels' own files

type LoadedSite = SiteSummary & { document: SiteDocument };

const NOTICE_MS = 5000;
/** The dock, its border included (`.dock` in compact.css). */
const DOCK_HEIGHT = 49;
const TAB_TITLES: Record<Tab, string> = { selection: "Edit", site: "Site", theme: "Theme" };

function isTypingTarget(t: EventTarget | null): boolean {
  if (!(t instanceof Element)) return false;
  if (t.closest("input, textarea, select")) return true;
  const editable = t.closest("[contenteditable]");
  return editable !== null && editable.getAttribute("contenteditable") !== "false";
}

/** Whether Escape does something in the field itself: it ends the composing of a letter, or empties a search. */
function isOfField(e: KeyboardEvent): boolean {
  if (e.isComposing || e.keyCode === 229) return true; // 229: Safari, whose composing has ended by then
  return e.target instanceof HTMLInputElement && e.target.type === "search" && e.target.value !== "";
}

export default function EditorPage() {
  const { id = "" } = useParams();
  const onUnauthorized = useOnUnauthorized();
  const navigate = useNavigate();
  const [site, setSite] = useState<LoadedSite | null>(null);
  const [error, setError] = useState<"not_found" | "other" | null>(null);

  useEffect(() => {
    let cancelled = false;
    setSite(null);
    setError(null);
    api.getSite(id).then(
      ({ site }) => {
        if (cancelled) return;
        // An uploaded site has no builder document: its page is the upload page.
        if (site.kind === "upload") navigate(`/sites/${encodeURIComponent(site.id)}/upload`, { replace: true });
        else setSite(site);
      },
      (err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) onUnauthorized();
        else if (err instanceof ApiError && err.status === 404) setError("not_found");
        else setError("other");
      },
    );
    return () => {
      cancelled = true;
    };
  }, [id, onUnauthorized, navigate]);

  if (!site) {
    return (
      <div className="app">
        <header className="topbar">
          <Wordmark />
        </header>
        <main className="page page--center">
          {error === "not_found" ? (
            <div className="ed-missing">
              <h1 className="empty__title">This site doesn't exist or isn't yours.</h1>
              <p className="muted">Check the link, or open the site from your list.</p>
              <Link to="/" className="btn">
                Back to your sites
              </Link>
            </div>
          ) : error ? (
            <p role="alert" className="form-error">
              {errorMessage("unknown")}
            </p>
          ) : (
            <p className="muted" aria-busy="true">
              Loading editor…
            </p>
          )}
        </main>
      </div>
    );
  }

  // Keyed by site id: useAutosave only reads siteId/baseUpdatedAt on mount.
  return <EditorBody key={site.id} site={site} onUnauthorized={() => onUnauthorized({ midSession: true })} />;
}

function EditorBody({ site, onUnauthorized }: { site: LoadedSite; onUnauthorized: () => void }) {
  const navigate = useNavigate();
  const editor = useEditor(site.document);
  const { doc, selection, select, apply, undo, redo } = editor;
  const compact = useCompact();
  const [device, setDevice] = useState<Device>(() => (!compact ? "desktop" : window.innerWidth < 600 ? "phone" : "tablet"));
  // The compact layout shows one side panel at a time, as a sheet; the wide one always shows both.
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [tall, setTall] = useState(false);
  const [slide, setSlide] = useState(false); // a sheet that takes another one's place does not slide in
  const [tab, setTab] = useState<Tab>("selection");
  const barRef = useRef<HTMLElement>(null);
  // A tablet turned upright while someone types in a side panel: that panel becomes the open sheet, in this
  // same render. Hidden even for a moment, its field would lose the focus and a text not yet saved.
  const [wasCompact, setWasCompact] = useState(compact);
  if (compact !== wasCompact) {
    setWasCompact(compact);
    if (compact) {
      const focused = document.activeElement?.closest("[data-sheet-of]")?.getAttribute("data-sheet-of");
      setSheet((focused as Sheet | null | undefined) ?? null);
      setTall(false);
      setSlide(false);
    }
  }
  // The sheet is lower than the side panel was.
  useEffect(() => {
    const field = document.activeElement;
    if (compact && field?.closest("[data-sheet-of]")) field.scrollIntoView?.({ block: "nearest" });
  }, [compact]);
  const openSheet = (next: Sheet | null, nextTab?: Tab) => {
    if (next === null) setTall(false);
    setSlide(sheet === null);
    setSheet(next);
    if (nextTab) setTab(nextTab);
  };
  const closeSheet = useCallback(() => {
    // Before the panel is hidden, so that a field in it is left the normal way and saves its text.
    barRef.current?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus();
    setSheet(null);
    setTall(false);
  }, []);
  useEffect(() => {
    if (!compact || sheet === null) return;
    let dragged = false;
    // Before dnd-kit sees the key: it ends the drag without a sign on the event.
    const before = () => {
      dragged = document.querySelector('.editor__panel [aria-roledescription="sortable"][aria-pressed="true"]') !== null;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented && !dragged && !isOfField(e)) closeSheet();
    };
    window.addEventListener("keydown", before, true);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", before, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [compact, sheet, closeSheet]);
  const [addOpen, setAddOpen] = useState(false); // the add-section dialog (panel button or canvas empty state)
  // For a new section after the given one: the picker inserts after the selected section.
  const openAddSection = useCallback(
    (afterSectionId?: string) => {
      if (afterSectionId !== undefined) select({ pageId: selection.pageId, sectionId: afterSectionId });
      setAddOpen(true);
    },
    [select, selection.pageId],
  );
  const page = doc.pages.find((p) => p.id === selection.pageId);
  const section = page?.sections.find((s) => s.id === selection.sectionId);
  const [selectedElement, selectElement, elementPick] = useSelectedElement(section);
  const [measured, setMeasured] = useState<Measured | null>(null);
  // Sizes are stored for a desktop page; a smaller preview shows smaller letters.
  const measuredSize = device === "desktop" ? (measured?.size ?? null) : null;
  const [writing, setWriting] = useState<WritingState | null>(null);
  const canvas = useRef<CanvasApi | null>(null);
  const [focusColour, setFocusColour] = useState(false); // the toolbar asked for the text colour
  const onColourFocused = useCallback(() => setFocusColour(false), []);
  const isWriting = writing !== null;
  // The dock is the way to Bold, Italic and Done, and a sheet would take its place.
  useEffect(() => {
    if (!compact || !isWriting) return;
    setSheet(null);
    setTall(false);
  }, [compact, isWriting]);
  const keyboard = useKeyboardInset(compact && isWriting);
  // The dock waits until a drag is over: the page must not change its height under the finger.
  const [dragging, setDragging] = useState(false);
  const wantsDock = compact && section !== undefined && sheet === null;
  const hadDock = useRef(false);
  if (!dragging) hadDock.current = wantsDock;
  const dockShown = wantsDock && hadDock.current;
  const settingsFromDock = () => {
    canvas.current?.done();
    // The button that was pressed goes away with the dock.
    flushSync(() => openSheet("settings", "selection"));
    barRef.current?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus();
  };
  const [hintShown, dismissHint] = useCanvasHint();
  useEffect(() => {
    if (writing) dismissHint();
  }, [writing, dismissHint]);
  const [notice, setNotice] = useState<{ text: string } | null>(null); // a new object restarts the timer
  const showNotice = useCallback((text: string) => setNotice({ text }), []);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(t);
  }, [notice]);
  // Set once a save hit 401: onUnauthorized has already navigated away, so nothing else may navigate.
  const unauthorizedRef = useRef(false);
  const handleUnauthorized = useCallback(() => {
    unauthorizedRef.current = true;
    onUnauthorized();
  }, [onUnauthorized]);
  const leavingRef = useRef(false); // a back-click flush is in progress
  const autosave = useAutosave({ siteId: site.id, doc, baseUpdatedAt: site.updatedAt, onUnauthorized: handleUnauthorized });
  const { flush } = autosave;
  // Only used to word the image-limit message: demo sites have a demo- slug.
  const [isDemo] = useState(() => site.slug.startsWith("demo-") || wasDemoSession());

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      if (isTypingTarget(e.target) || isTypingTarget(document.activeElement)) return;
      const key = e.key.toLowerCase();
      if (key === "z" && e.shiftKey) {
        e.preventDefault();
        redo();
      } else if (key === "z") {
        e.preventDefault();
        undo();
      } else if (key === "y" && e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const onBack = useCallback(
    async (e: MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // new tab: nothing to flush here
      e.preventDefault();
      if (leavingRef.current) return; // a second click while the first one is still saving
      leavingRef.current = true;
      try {
        const saved = await flush();
        if (unauthorizedRef.current) return; // already sent to /login or /try
        if (saved || window.confirm("Your latest changes aren't saved yet. Leave anyway?")) navigate("/");
      } finally {
        leavingRef.current = false;
      }
    },
    [flush, navigate],
  );

  const onInlineEdit = useCallback(
    (sectionId: string, path: string, value: string) => {
      apply((d) => updateSectionProp(d, selection.pageId, sectionId, path, value), {
        key: `inline:${sectionId}:${path}`,
      });
    },
    [apply, selection.pageId],
  );

  const onMoveElement = useCallback(
    (sectionId: string, path: string, x: number, y: number, key?: string) => {
      // The element's own place is no offset at all.
      apply((d) => setElementStyle(d, selection.pageId, sectionId, path, { x: x || undefined, y: y || undefined }), { key });
    },
    [apply, selection.pageId],
  );

  const onMoveItem = useCallback(
    (sectionId: string, listKey: string, from: number, to: number) =>
      apply((d) => moveItem(d, selection.pageId, sectionId, listKey, from, to)),
    [apply, selection.pageId],
  );

  const onMoveSection = useCallback(
    (from: number, to: number) => apply((d) => moveSection(d, selection.pageId, from, to)),
    [apply, selection.pageId],
  );

  const onDuplicateSection = useCallback(
    (sectionId: string) => {
      let copy = sectionId;
      apply((d) => {
        const r = duplicateSection(d, selection.pageId, sectionId);
        copy = r.sectionId;
        return r.doc;
      });
      select({ pageId: selection.pageId, sectionId: copy });
    },
    [apply, select, selection.pageId],
  );

  const onDeleteSection = useCallback(
    (sectionId: string) => {
      apply((d) => removeSection(d, selection.pageId, sectionId));
      showNotice("Section deleted. Undo to bring it back.");
    },
    [apply, selection.pageId, showNotice],
  );

  const onSelectSection = useCallback(
    (sectionId: string | null) => select({ pageId: selection.pageId, sectionId }),
    [select, selection.pageId],
  );

  const index = section && page ? page.sections.indexOf(section) : -1;
  const elementControls = section && selectedElement !== null && (
    <ElementToolbar
      key={elementPick}
      doc={doc}
      section={section}
      pageId={selection.pageId}
      path={selectedElement}
      measuredSize={measuredSize}
      shown={measured}
      writing={writing}
      canvas={canvas}
      apply={apply}
      onColour={() => {
        setFocusColour(true);
        if (compact) openSheet("settings", "selection");
      }}
      onNotice={compact ? showNotice : undefined}
    />
  );

  // A failed panel tries again as soon as there is something new to show (an edit, an undo, another selection).
  const resetKey = useMemo(() => ({ doc, selection }), [doc, selection]);

  return (
    <MediaProvider siteId={site.id} isDemo={isDemo} flush={flush} saveStatus={autosave.status}>
      <div
        className="editor"
        data-sheet={(compact && sheet) || undefined}
        data-tall={(compact && tall) || undefined}
        data-slide={slide || undefined}
        data-keyboard={keyboard.open || undefined}
        style={keyboard.open ? ({ "--keyboard": `${keyboard.covered}px` } as CSSProperties) : undefined}
      >
        <TopBar
          siteName={doc.name}
          onBack={onBack}
          canUndo={editor.canUndo}
          canRedo={editor.canRedo}
          onUndo={undo}
          onRedo={redo}
          device={device}
          onDevice={setDevice}
          status={autosave.status}
          issues={autosave.issues}
          compact={compact}
          slot={
            <PublishButton
              siteId={site.id}
              flush={flush}
              status={autosave.status}
              onUnauthorized={handleUnauthorized}
              isUnauthorized={() => unauthorizedRef.current}
            />
          }
        />
        <aside className="editor__panel editor__panel--left" aria-label="Pages and sections" data-sheet-of="structure" hidden={compact && sheet !== "structure"}>
          {compact && <SheetHead title="Pages and sections" tall={tall} onTall={setTall} onClose={closeSheet} />}
          <ErrorBoundary resetKey={resetKey}>
            <PagesPanel doc={doc} selection={selection} apply={apply} select={select} />
          </ErrorBoundary>
          <ErrorBoundary resetKey={resetKey}>
            <SectionsPanel
              doc={doc}
              selection={selection}
              apply={apply}
              select={select}
              dialogOpen={addOpen}
              onDialogOpenChange={setAddOpen}
            />
          </ErrorBoundary>
        </aside>
        <main className="editor__canvas" aria-label="Preview">
          <ErrorBoundary resetKey={resetKey}>
            <PreviewFrame
              siteId={site.id}
              siteUrl={site.url}
              doc={doc}
              pageId={selection.pageId}
              device={device}
              compact={compact}
              sheet={compact ? sheet : null}
              docked={dockShown}
              selectedSectionId={selection.sectionId}
              onSelect={onSelectSection}
              selectedElement={selectedElement}
              onSelectElement={selectElement}
              onInlineEdit={onInlineEdit}
              onMoveElement={onMoveElement}
              onMoveItem={onMoveItem}
              onMoveSection={onMoveSection}
              onDuplicateSection={onDuplicateSection}
              onDeleteSection={onDeleteSection}
              onDragged={dismissHint}
              onDragging={setDragging}
              onNotice={showNotice}
              onAddSection={openAddSection}
              onMeasure={setMeasured}
              onWriting={setWriting}
              canvas={canvas}
              covered={keyboard.open ? keyboard.covered + DOCK_HEIGHT : 0}
              elementControls={compact ? null : elementControls}
            />
          </ErrorBoundary>
          <div className="canvas__float">
            <p className="canvas__notice" role="status">
              {notice?.text}
            </p>
            {hintShown && page !== undefined && page.sections.length > 0 && <CanvasHint onDismiss={dismissHint} />}
          </div>
        </main>
        {compact && (
          <div className="editor__dock">
            {dockShown && (
              <TouchDock
                section={section}
                index={index}
                count={page!.sections.length}
                element={selectedElement}
                elementControls={elementControls}
                writing={isWriting}
                onSelectSection={() => {
                  canvas.current?.done();
                  selectElement(null);
                }}
                onMove={(to) => {
                  canvas.current?.reveal();
                  onMoveSection(index, to);
                }}
                onDuplicate={() => onDuplicateSection(section.id)}
                onDelete={() => onDeleteSection(section.id)}
                onSettings={settingsFromDock}
              />
            )}
          </div>
        )}
        <aside className="editor__panel editor__panel--right" aria-label="Inspector" data-sheet-of="settings" hidden={compact && sheet !== "settings"}>
          {compact && <SheetHead title={TAB_TITLES[tab]} tall={tall} onTall={setTall} onClose={closeSheet} />}
          <ErrorBoundary resetKey={resetKey}>
            <Inspector
              doc={doc}
              selection={selection}
              apply={apply}
              selectedElement={selectedElement}
              elementPick={elementPick}
              measuredSize={measuredSize}
              shown={measured}
              onSelectElement={selectElement}
              focusColour={focusColour}
              onColourFocused={onColourFocused}
              tab={tab}
              onTab={setTab}
            />
          </ErrorBoundary>
        </aside>
        {compact && <BottomBar ref={barRef} sheet={sheet} tab={tab} onOpen={openSheet} device={device} onDevice={setDevice} />}
      </div>
    </MediaProvider>
  );
}
