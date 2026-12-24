import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft, ChevronRight, CircleCheck, ExternalLink, FileArchive, FolderOpen, FolderUp, RotateCcw } from "lucide-react";
import { ApiError, api, uploadSite } from "../lib/api";
import { CollectError, collectFromFiles, collectFromZip, type Collected, type Skipped } from "../lib/uploadFiles";
import { errorMessage, fileTooLargeMessage } from "../lib/errors";
import { useOnUnauthorized } from "../lib/useUnauthorized";
import Wordmark from "../components/Wordmark";
import "./upload.css";

type Phase = "pick" | "reading" | "ready" | "uploading" | "done";

const SKIP_REASON: Record<Skipped["reason"], string> = {
  hidden: "Hidden or system file",
  unsupported: "File type not supported",
  invalid_path: "Name not allowed in a web address",
};

const REPLACED = "This upload was replaced by a newer one, maybe in another tab. Your live site wasn't changed.";

const NOT_A_ZIP = "Drop a .zip file. To upload a folder, use Choose folder.";

/** "12 bytes", "34 KB", "1.2 MB" (powers of 1024, like the limits). */
export function formatBytes(n: number): string {
  if (n < 1024) return `${n} ${n === 1 ? "byte" : "bytes"}`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  const mb = n / (1024 * 1024);
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
}

const fileCount = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "file" : "files"}`;

/** A typical single-page build has one HTML file, the root index.html. */
const looksLikeSpa = (c: Collected) =>
  c.files.filter((f) => /\.html?$/i.test(f.path)).every((f) => f.path === "index.html");

function isZip(file: File): boolean {
  return /\.zip$/i.test(file.name) || file.type === "application/zip" || file.type === "application/x-zip-compressed";
}

function readError(err: unknown): string {
  if (err instanceof CollectError) {
    return err.code === "file_too_large" && err.detail ? fileTooLargeMessage(err.detail) : errorMessage(err.code);
  }
  return errorMessage("bad_zip");
}

export default function UploadPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const onUnauthorized = useOnUnauthorized();
  const [site, setSite] = useState<{ name: string } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("pick");
  const [collected, setCollected] = useState<Collected | null>(null);
  const [spa, setSpa] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [liveUrl, setLiveUrl] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const controller = useRef<AbortController | null>(null);
  // Ignores the result of a read that a newer pick replaced.
  const readSeq = useRef(0);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { site } = await api.getSite(id);
        if (cancelled) return;
        if (site.kind !== "upload") {
          navigate(`/sites/${encodeURIComponent(id)}/edit`, { replace: true });
          return;
        }
        setSite({ name: site.name });
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) onUnauthorized({ midSession: true });
        else if (err instanceof ApiError && err.status === 404) setLoadError("This site doesn't exist or was deleted.");
        else setLoadError(errorMessage("unknown"));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, navigate, onUnauthorized]);

  // Leaving the page mid-upload aborts it (uploadSite then discards the pending upload).
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      controller.current?.abort();
    };
  }, []);

  // Warn before the tab closes or reloads while files are being uploaded.
  useEffect(() => {
    if (phase !== "uploading") return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [phase]);

  const read = useCallback(async (job: () => Promise<Collected>) => {
    const seq = ++readSeq.current;
    setPhase("reading");
    setError(null);
    setNotice(null);
    setCollected(null);
    setLiveUrl(null);
    try {
      const result = await job();
      if (seq !== readSeq.current) return;
      setCollected(result);
      setSpa(looksLikeSpa(result));
      setPhase("ready");
    } catch (err) {
      if (seq !== readSeq.current) return;
      setError(readError(err));
      setPhase("pick");
    }
  }, []);

  const uploading = phase === "uploading";
  const pickDisabled = uploading || phase === "reading";

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    if (pickDisabled) return;
    const file = e.dataTransfer.files[0];
    if (!file) return;
    if (!isZip(file)) {
      setError(NOT_A_ZIP);
      return;
    }
    void read(() => collectFromZip(file));
  }

  async function onUpload() {
    if (!collected) return;
    const ctrl = new AbortController();
    controller.current = ctrl;
    setPhase("uploading");
    setError(null);
    setNotice(null);
    setProgress({ done: 0, total: collected.files.length });
    // uploadSite reports progress only once the pending upload exists: a 404 after that means a
    // newer upload (or a cancel elsewhere) discarded this one, not that the site is gone.
    let started = false;
    try {
      const { url } = await uploadSite(
        id,
        collected,
        spa,
        (done, total) => {
          started = true;
          setProgress({ done, total });
        },
        ctrl.signal,
      );
      // The upload is live even if Cancel was clicked while it was finishing.
      if (!mounted.current) return;
      setLiveUrl(url);
      setPhase("done");
    } catch (err) {
      if (!mounted.current) return;
      // Cancel: back to the summary, nothing changed.
      if (ctrl.signal.aborted) {
        setNotice("Upload cancelled. Your live site wasn't changed.");
      } else if (err instanceof ApiError && err.status === 401) {
        onUnauthorized({ midSession: true });
        return;
      } else if (err instanceof ApiError && err.status === 404 && started) {
        setError(REPLACED);
      } else if (err instanceof ApiError) {
        setError(errorMessage(err.code));
      } else {
        setError(errorMessage("upload_failed"));
      }
      setPhase("ready");
    } finally {
      if (controller.current === ctrl) controller.current = null;
    }
  }

  function onCancel() {
    controller.current?.abort();
  }

  function onAnother() {
    readSeq.current++;
    setCollected(null);
    setLiveUrl(null);
    setError(null);
    setNotice(null);
    setPhase("pick");
    headingRef.current?.focus();
  }

  const header = (
    <header className="topbar">
      <Wordmark />
    </header>
  );

  if (!site) {
    return (
      <div className="app">
        {header}
        <main className="page upload">
          <Link to="/" className="back-link">
            <ArrowLeft size={14} aria-hidden="true" />
            All sites
          </Link>
          {loadError ? <p role="alert" className="form-error">{loadError}</p> : <p className="muted">Loading…</p>}
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      {header}
      <main className="page upload">
        <Link to="/" className="back-link">
          <ArrowLeft size={14} aria-hidden="true" />
          All sites
        </Link>
        <div className="dashboard__head upload__head">
          <h1 className="page__title" ref={headingRef} tabIndex={-1}>
            Upload a version
          </h1>
          <span className="messages__site">{site.name}</span>
        </div>

        {phase === "done" && liveUrl ? (
          <section className="panel upload__done" aria-labelledby="upload-done">
            <CircleCheck size={28} className="upload__done-icon" aria-hidden="true" />
            <h2 id="upload-done" className="upload__done-title">
              Live at{" "}
              <a href={liveUrl} target="_blank" rel="noopener noreferrer" className="upload__live">
                {liveUrl}
              </a>
              <ExternalLink size={14} className="upload__live-icon" aria-hidden="true" />
            </h2>
            <p className="muted">
              {collected ? `${fileCount(collected.files.length)}, ${formatBytes(collected.bytes)} published.` : null}
            </p>
            <div className="upload__actions">
              <Link to="/" className="btn">
                Back to sites
              </Link>
              <button type="button" className="btn btn--primary" onClick={onAnother}>
                <RotateCcw size={14} aria-hidden="true" />
                Upload another version
              </button>
            </div>
          </section>
        ) : (
          <>
            <div
              className="upload__drop"
              data-dragging={dragging || undefined}
              data-disabled={pickDisabled || undefined}
              onDragEnter={(e) => {
                e.preventDefault();
                if (!pickDisabled) setDragging(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = pickDisabled ? "none" : "copy";
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
              }}
              onDrop={onDrop}
            >
              <FolderUp size={28} className="upload__drop-icon" aria-hidden="true" />
              <p className="upload__drop-title">
                {phase === "reading" ? (
                  "Reading files…"
                ) : dragging ? (
                  "Drop to read the .zip"
                ) : (
                  <>
                    {/* CSS shows one of the two: a touch screen has nothing to drop. */}
                    <span className="upload__drop-title--mouse">Drop a .zip here</span>
                    <span className="upload__drop-title--touch">Choose a .zip</span>
                  </>
                )}
              </p>
              <p className="upload__drop-hint">
                <span className="upload__drop-or">Or pick a .zip or a folder. </span>
                It needs an index.html at the top; up to 2,000 files and 50 MB.
              </p>
              <div className="upload__pickers">
                <label className="btn" aria-disabled={pickDisabled || undefined}>
                  <FileArchive size={14} aria-hidden="true" />
                  Choose .zip
                  <input
                    type="file"
                    className="upload__file-input"
                    accept=".zip,application/zip"
                    disabled={pickDisabled}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) void read(() => collectFromZip(file));
                    }}
                  />
                </label>
                <label className="btn" aria-disabled={pickDisabled || undefined}>
                  <FolderOpen size={14} aria-hidden="true" />
                  Choose folder
                  <input
                    type="file"
                    className="upload__file-input"
                    disabled={pickDisabled}
                    {...{ webkitdirectory: "", directory: "" }}
                    onChange={(e) => {
                      const files = Array.from(e.target.files ?? []);
                      e.target.value = "";
                      if (files.length > 0) void read(() => collectFromFiles(files));
                    }}
                  />
                </label>
              </div>
            </div>

            {error && (
              <p role="alert" className="form-error upload__error">
                {error}
              </p>
            )}
            {notice && (
              <p role="status" className="upload__notice">
                {notice}
              </p>
            )}

            {collected && (phase === "ready" || uploading) && (
              <section className="panel upload__summary" aria-label="Upload summary">
                <p className="upload__count">
                  {fileCount(collected.files.length)}, {formatBytes(collected.bytes)}
                </p>
                {collected.skipped.length > 0 && (
                  <details className="versions upload__skipped">
                    <summary>
                      <ChevronRight size={14} className="versions__chevron" aria-hidden="true" />
                      Skipped ({collected.skipped.length})
                    </summary>
                    <ul className="upload__skipped-list">
                      {collected.skipped.map((s, i) => (
                        <li key={`${i}:${s.path}`} className="upload__skipped-item">
                          <span className="upload__skipped-path">{s.path}</span>
                          <span className="upload__skipped-reason">{SKIP_REASON[s.reason]}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                <label className="upload__spa">
                  <input
                    type="checkbox"
                    checked={spa}
                    disabled={uploading}
                    onChange={(e) => setSpa(e.target.checked)}
                  />
                  <span>Single-page app (send unknown addresses to index.html)</span>
                </label>

                {uploading ? (
                  <div className="upload__progress">
                    <label className="upload__progress-label" htmlFor="upload-progress">
                      Uploading {progress.done} of {progress.total}
                    </label>
                    <progress id="upload-progress" max={progress.total || 1} value={progress.done} />
                    <button type="button" className="btn" onClick={onCancel}>
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="upload__actions">
                    <button type="button" className="btn btn--primary" onClick={onUpload}>
                      <FolderUp size={14} aria-hidden="true" />
                      Upload and publish
                    </button>
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
