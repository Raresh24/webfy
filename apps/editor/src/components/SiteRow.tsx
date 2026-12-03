import { useState } from "react";
import { ApiError, api, type Deploy, type SiteSummary, type ValidationIssue } from "../lib/api";
import { errorMessage } from "../lib/errors";
import { formatRelative } from "../lib/time";

interface Props {
  site: SiteSummary;
  onChange: (site: SiteSummary) => void;
  onUnauthorized: () => void;
}

interface Problem {
  message: string;
  issues: ValidationIssue[];
}

function toProblem(err: unknown): Problem {
  if (err instanceof ApiError) return { message: errorMessage(err.code), issues: err.details ?? [] };
  return { message: errorMessage("unknown"), issues: [] };
}

export default function SiteRow({ site, onChange, onUnauthorized }: Props) {
  const [publishing, setPublishing] = useState(false);
  const [restoring, setRestoring] = useState<string | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [deploys, setDeploys] = useState<Deploy[] | null>(null);
  const [versionsError, setVersionsError] = useState(false);

  function fail(err: unknown) {
    if (err instanceof ApiError && err.status === 401) onUnauthorized();
    else setProblem(toProblem(err));
  }

  async function onPublish() {
    setPublishing(true);
    setProblem(null);
    try {
      const { deploy, url } = await api.publish(site.id);
      onChange({ ...site, url, publishedAt: deploy.createdAt });
      // Keep an already-loaded version list in step.
      setDeploys((prev) => (prev ? [deploy, ...prev.map((d) => ({ ...d, active: false }))] : prev));
    } catch (err) {
      fail(err);
    } finally {
      setPublishing(false);
    }
  }

  async function loadVersions() {
    setVersionsError(false);
    try {
      const { deploys } = await api.listDeploys(site.id);
      setDeploys(deploys);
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
      fail(err);
    } finally {
      setRestoring(null);
    }
  }

  return (
    <li className="site-row">
      <div className="site-main">
        <div className="site-title">
          <strong>{site.name}</strong> <span className="muted">{site.slug}</span>
        </div>
        {site.publishedAt !== null && (
          <a href={site.url} target="_blank" rel="noopener noreferrer" className="site-url">
            {site.url}
          </a>
        )}
        <div className="muted">
          {site.publishedAt !== null ? `Published ${formatRelative(site.publishedAt)}` : "Not published yet"}
        </div>
      </div>
      <button type="button" onClick={onPublish} disabled={publishing}>
        {publishing ? "Publishing…" : "Publish"}
      </button>
      {problem && (
        <div role="alert" className="error site-error">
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
        <summary>Versions</summary>
        {versionsError ? (
          <p className="error">{errorMessage("unknown")}</p>
        ) : deploys === null ? (
          <p className="muted">Loading…</p>
        ) : deploys.length === 0 ? (
          <p className="muted">No versions yet.</p>
        ) : (
          <ul>
            {deploys.map((d) => (
              <li key={d.id}>
                <span>{formatRelative(d.createdAt)}</span>
                {d.active ? (
                  <span className="badge">Live</span>
                ) : (
                  <button type="button" className="secondary" disabled={restoring !== null} onClick={() => onRestore(d.id)}>
                    Restore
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
