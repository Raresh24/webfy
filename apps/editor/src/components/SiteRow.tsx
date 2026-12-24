import { useRef, useState } from "react";
import { Link } from "react-router";
import { ChevronRight, ExternalLink, FolderUp, Mail, Pencil, RotateCcw, Settings, Trash2, Upload } from "lucide-react";
import { UPLOAD_KEEP_DEPLOYS } from "@webfy/schema";
import { ApiError, api, type Deploy, type SiteSummary, type ValidationIssue } from "../lib/api";
import { errorMessage } from "../lib/errors";
import { hostOf } from "../lib/host";
import RelativeTime from "./RelativeTime";
import SiteSettings from "./SiteSettings";
import DeleteSiteDialog from "./DeleteSiteDialog";

interface Props {
  site: SiteSummary;
  onChange: (site: SiteSummary) => void;
  onDelete: () => void;
  onUnauthorized: () => void;
  isDemo?: boolean;
}

interface Problem {
  message: string;
  issues: ValidationIssue[];
}

/** The API keeps the newest 10 deploys of a built site (5 of an uploaded one); lists are trimmed to match. */
const MAX_VERSIONS = 10;
const RESTORE_FAILED = "Couldn't restore that version. Your live site wasn't changed.";

function toProblem(err: unknown): Problem {
  if (err instanceof ApiError) return { message: errorMessage(err.code), issues: err.details ?? [] };
  return { message: errorMessage("unknown"), issues: [] };
}

export default function SiteRow({ site, onChange, onDelete, onUnauthorized, isDemo = false }: Props) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsBtn = useRef<HTMLButtonElement>(null);
  const deleteBtn = useRef<HTMLButtonElement>(null);
  const [deleting, setDeleting] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [restoring, setRestoring] = useState<string | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [deploys, setDeploys] = useState<Deploy[] | null>(null);
  const [versionsError, setVersionsError] = useState(false);
  // Set after the address of a published site changed; cleared by the next publish from this row.
  const [addressMoved, setAddressMoved] = useState(false);
  // Publish and Restore both change what is live: only one may run at a time.
  const busy = publishing || restoring !== null;
  const live = site.publishedAt !== null;
  const uploaded = site.kind === "upload";
  const maxVersions = uploaded ? UPLOAD_KEEP_DEPLOYS : MAX_VERSIONS;

  async function onPublish() {
    setPublishing(true);
    setProblem(null);
    try {
      const { deploy, url } = await api.publish(site.id);
      onChange({ ...site, url, publishedAt: deploy.createdAt });
      setAddressMoved(false);
      // Keep an already-loaded version list in step with the server (newest 10).
      setDeploys((prev) =>
        prev ? [deploy, ...prev.map((d) => ({ ...d, active: false }))].slice(0, maxVersions) : prev,
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onUnauthorized();
      else setProblem(toProblem(err));
    } finally {
      setPublishing(false);
    }
  }

  async function loadVersions() {
    setVersionsError(false);
    try {
      const { deploys } = await api.listDeploys(site.id);
      // Uploaded sites keep fewer versions (UPLOAD_KEEP_DEPLOYS); trim to match the server.
      setDeploys(uploaded ? deploys.slice(0, maxVersions) : deploys);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onUnauthorized();
      else setVersionsError(true);
    }
  }

  async function onRestore(deployId: string) {
    setRestoring(deployId);
    setProblem(null);
    try {
      const { deploy } = await api.activateDeploy(site.id, deployId);
      setDeploys((prev) => prev && prev.map((d) => ({ ...d, active: d.id === deploy.id })));
      onChange({ ...site, publishedAt: deploy.createdAt });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onUnauthorized();
      else setProblem({ message: RESTORE_FAILED, issues: [] });
    } finally {
      setRestoring(null);
    }
  }

  return (
    <li className="site">
      <div className="site__row">
        <div className="site__thumb" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="site__info">
          <h3 className="site__name">
            <span className="site__name-text" title={site.name}>{site.name}</span>
            <span className={live ? "badge badge--live" : "badge"}>{live ? "Live" : "Draft"}</span>
          </h3>
          <div className="site__meta">
            {live ? (
              <a href={site.url} target="_blank" rel="noopener noreferrer" className="site__url" title={site.url}>
                <span className="site__url-text">{site.url}</span>
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            ) : (
              <span className="site__address" title={hostOf(site.url)}>{hostOf(site.url)}</span>
            )}
          </div>
          <p className="site__status">
            {live ? (
              <>
                Published <RelativeTime ms={site.publishedAt!} />
              </>
            ) : (
              "Not published yet"
            )}
          </p>
        </div>
        <div className="site__actions">
          {!uploaded && (
            <button type="button" className="btn" onClick={onPublish} disabled={busy}>
              <Upload size={14} aria-hidden="true" />
              {publishing ? "Publishing…" : "Publish"}
            </button>
          )}
          {!uploaded && (
            <Link
              to={`/sites/${encodeURIComponent(site.id)}/messages`}
              className="btn"
              aria-label={`Messages, ${site.messageCount}`}
            >
              <Mail size={14} aria-hidden="true" />
              Messages
              <span className="count">{site.messageCount}</span>
            </Link>
          )}
          {isDemo && (
            <button ref={deleteBtn} type="button" className="btn btn--danger-outline" onClick={() => setDeleting(true)}>
              <Trash2 size={14} aria-hidden="true" />
              Delete site
            </button>
          )}
          {!isDemo && (
            <button ref={settingsBtn} type="button" className="btn" aria-expanded={settingsOpen} onClick={() => setSettingsOpen((o) => !o)}>
              <Settings size={14} aria-hidden="true" />
              Settings
            </button>
          )}
          {uploaded ? (
            <Link to={`/sites/${encodeURIComponent(site.id)}/upload`} className="btn btn--primary">
              <FolderUp size={14} aria-hidden="true" />
              Upload new version
            </Link>
          ) : (
            <Link to={`/sites/${encodeURIComponent(site.id)}/edit`} className="btn btn--primary">
              <Pencil size={14} aria-hidden="true" />
              Edit
            </Link>
          )}
        </div>
      </div>
      {!isDemo && settingsOpen && (
        <SiteSettings
          site={site}
          onSaved={(updated) => {
            if (updated.slug !== site.slug && site.publishedAt !== null) setAddressMoved(true);
            onChange({ ...site, ...updated });
          }}
          onClose={() => {
            setSettingsOpen(false);
            settingsBtn.current?.focus();
          }}
          onDelete={() => setDeleting(true)}
          onUnauthorized={onUnauthorized}
        />
      )}
      {deleting && (
        <DeleteSiteDialog
          site={site}
          isDemo={isDemo}
          onDeleted={onDelete}
          onCancel={() => {
            setDeleting(false);
            (isDemo ? deleteBtn : settingsBtn).current?.focus();
          }}
          onUnauthorized={onUnauthorized}
        />
      )}
      {addressMoved && (
        <p role="status" className="site__note">
          Publish again so search engines and shared links use the new address.
        </p>
      )}
      {problem && (
        <div role="alert" className="site__problem">
          <p>{problem.message}</p>
          {problem.issues.length > 0 && (
            <ul>
              {problem.issues.map((i, n) => (
                <li key={n}>{`${i.path}: ${i.message}`}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      <details
        className="versions"
        onToggle={(e) => {
          if ((e.currentTarget as HTMLDetailsElement).open && deploys === null) void loadVersions();
        }}
      >
        <summary>
          <ChevronRight size={14} className="versions__chevron" aria-hidden="true" />
          Versions
        </summary>
        {versionsError ? (
          <p className="versions__note versions__note--error">{errorMessage("unknown")}</p>
        ) : deploys === null ? (
          <p className="versions__note">Loading…</p>
        ) : deploys.length === 0 ? (
          <p className="versions__note">
            {uploaded ? "Upload a version to publish this site." : "Publish to create the first version."}
          </p>
        ) : (
          <ul className="versions__list" aria-label="Versions">
            {deploys.map((d) => (
              <li key={d.id} className={d.active ? "version version--active" : "version"}>
                <span className="version__dot" aria-hidden="true" />
                <RelativeTime ms={d.createdAt} />
                {d.active ? (
                  <span className="badge badge--live">Live</span>
                ) : (
                  <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => onRestore(d.id)}>
                    <RotateCcw size={13} aria-hidden="true" />
                    {restoring === d.id ? "Restoring…" : "Restore"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </details>
    </li>
  );
}
