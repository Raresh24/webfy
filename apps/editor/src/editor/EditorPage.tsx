import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import type { SiteDocument } from "@webfy/schema";
import { ApiError, api, type SiteSummary } from "../lib/api";
import { wasDemoSession } from "../lib/demo";
import { useOnUnauthorized } from "../lib/useUnauthorized";
import { errorMessage } from "../lib/errors";
import ErrorBoundary from "../components/ErrorBoundary";
import Wordmark from "../components/Wordmark";
import PreviewFrame, { type Device } from "./canvas/PreviewFrame";
import Inspector from "./inspector/Inspector";
import { MediaProvider } from "./media/useMedia";
import PagesPanel from "./panels/PagesPanel";
import SectionsPanel from "./panels/SectionsPanel";
import PublishButton from "./PublishButton";
import TopBar from "./TopBar";
import { updateSectionProp } from "./ops";
import { useAutosave } from "./useAutosave";
import { useEditor } from "./useEditor";
import "./editor.css";

type LoadedSite = SiteSummary & { document: SiteDocument };

function isTypingTarget(t: EventTarget | null): boolean {
  if (!(t instanceof Element)) return false;
  if (t.closest("input, textarea, select")) return true;
  const editable = t.closest("[contenteditable]");
  return editable !== null && editable.getAttribute("contenteditable") !== "false";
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
  const [device, setDevice] = useState<Device>("desktop");
  const [addOpen, setAddOpen] = useState(false); // the add-section dialog (panel button or canvas empty state)
  const openAddSection = useCallback(() => setAddOpen(true), []);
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

  const onSelectSection = useCallback(
    (sectionId: string | null) => select({ pageId: selection.pageId, sectionId }),
    [select, selection.pageId],
  );

  // A failed panel tries again as soon as there is something new to show (an edit, an undo, another selection).
  const resetKey = useMemo(() => ({ doc, selection }), [doc, selection]);

  return (
    <MediaProvider siteId={site.id} isDemo={isDemo} flush={flush} saveStatus={autosave.status}>
      <div className="editor">
        <p className="editor__small-screen">The editor works best on a larger screen.</p>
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
        <aside className="editor__panel editor__panel--left" aria-label="Pages and sections">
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
              doc={doc}
              pageId={selection.pageId}
              device={device}
              selectedSectionId={selection.sectionId}
              onSelect={onSelectSection}
              onInlineEdit={onInlineEdit}
              onAddSection={openAddSection}
            />
          </ErrorBoundary>
        </main>
        <aside className="editor__panel editor__panel--right" aria-label="Inspector">
          <ErrorBoundary resetKey={resetKey}>
            <Inspector doc={doc} selection={selection} apply={apply} />
          </ErrorBoundary>
        </aside>
      </div>
    </MediaProvider>
  );
}
