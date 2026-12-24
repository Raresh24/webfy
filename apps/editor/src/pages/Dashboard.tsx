import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { LogOut, Plus } from "lucide-react";
import type { TemplateId } from "@webfy/renderer";
import type { SiteKind } from "@webfy/schema";
import { ApiError, api, type SiteSummary, type User } from "../lib/api";
import { clearDemoSession, markDemoSession } from "../lib/demo";
import { useOnUnauthorized } from "../lib/useUnauthorized";
import { errorMessage } from "../lib/errors";
import TemplatePicker from "../components/TemplatePicker";
import SiteRow from "../components/SiteRow";
import Wordmark from "../components/Wordmark";

const FORM_MESSAGES = { invalid_request: "Enter a name and an address." };
const UPLOAD_HINT =
  "Upload a .zip or a folder with an index.html at the top. HTML, CSS, JavaScript, images, fonts, audio and video; up to 2,000 files and 50 MB.";

export default function Dashboard() {
  const navigate = useNavigate();
  const onUnauthorizedNav = useOnUnauthorized();
  const [user, setUser] = useState<User | null>(null);
  const [sites, setSites] = useState<SiteSummary[]>([]);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [template, setTemplate] = useState<TemplateId>("starter");
  // Demo accounts only build in the editor.
  const [kind, setKind] = useState<SiteKind>("builder");
  const [busy, setBusy] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { user } = await api.me();
        const { sites } = await api.listSites();
        if (cancelled) return;
        setUser(user);
        setSites(sites);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          // A demo that expired while the tab was closed: say so instead of asking for a password.
          onUnauthorizedNav();
        } else setError(errorMessage("unknown"));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [onUnauthorizedNav]);

  function onUnauthorized() {
    // The page knows this is a demo even if the browser marker could not be stored.
    if (user?.isDemo) markDemoSession();
    onUnauthorizedNav({ midSession: true });
  }

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setError(null);
    try {
      const upload = !user.isDemo && kind === "upload";
      const { site } = upload
        ? await api.createSite(name, slug || undefined, undefined, "upload")
        : await api.createSite(name, user.isDemo ? undefined : slug || undefined, template);
      navigate(`/sites/${encodeURIComponent(site.id)}/${upload ? "upload" : "edit"}`);
      return;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized();
        return;
      }
      if (err instanceof ApiError && err.code === "demo_limit") {
        setError("Demo accounts can have one site. Create an account to build more.");
      } else {
        setError(errorMessage(err instanceof ApiError ? err.code : "unknown", FORM_MESSAGES));
      }
    } finally {
      setBusy(false);
    }
  }

  async function onLogout() {
    await api.logout().catch(() => undefined);
    clearDemoSession();
    navigate("/login");
  }

  if (!user) {
    return (
      <div className="app">
        <header className="topbar">
          <Wordmark />
        </header>
        <main className="page page--center">
          {error ? <p role="alert" className="form-error">{error}</p> : <p className="muted">Loading…</p>}
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="topbar">
        <Wordmark />
        <div className="topbar__end">
          <span className="topbar__user">{user.email ?? "Demo guest"}</span>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onLogout}>
            <LogOut size={14} aria-hidden="true" />
            Log out
          </button>
        </div>
      </header>
      {user.isDemo && (
        <p className="demo-bar">This is a demo. It and its site are deleted 24 hours after you started.</p>
      )}
      <main className="page dashboard">
        <div className="dashboard__head">
          <h1 ref={headingRef} tabIndex={-1} className="page__title">Sites</h1>
          {sites.length > 0 && <span className="count">{sites.length}</span>}
        </div>
        <div className="dashboard__grid">
          <section aria-label="Your sites">
            {sites.length === 0 ? (
              <div className="empty">
                <h2 className="empty__title">No sites yet</h2>
                <p className="muted">Name your first site to start building it.</p>
              </div>
            ) : (
              <ul className="sites">
                {sites.map((s) => (
                  <SiteRow
                    key={s.id}
                    site={s}
                    onChange={(next) => setSites((prev) => prev.map((x) => (x.id === next.id ? next : x)))}
                    onDelete={() => {
                      setSites((prev) => prev.filter((x) => x.id !== s.id));
                      headingRef.current?.focus();
                    }}
                    onUnauthorized={onUnauthorized}
                    isDemo={user.isDemo}
                  />
                ))}
              </ul>
            )}
          </section>
          <aside className="panel new-site">
            <h2 className="panel__title">New site</h2>
            <form onSubmit={onCreate} className="form">
              <label className="field">
                <span className="field__label">Name</span>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Corner Cafe" required />
              </label>
              {!user.isDemo && (
                <label className="field">
                  <span className="field__label">Address</span>
                  <input className="input" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="corner-cafe" required />
                </label>
              )}
              {!user.isDemo && (
                <fieldset className="kind-picker">
                  <legend className="field__label">Site type</legend>
                  <div className="kind-picker__options">
                    {(
                      [
                        ["builder", "Build in the editor"],
                        ["upload", "Upload a site"],
                      ] as const
                    ).map(([value, label]) => (
                      <label key={value} className="kind-picker__option">
                        <input
                          type="radio"
                          name="kind"
                          className="kind-picker__input"
                          value={value}
                          checked={kind === value}
                          onChange={() => setKind(value)}
                        />
                        <span className="kind-picker__label">{label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              {!user.isDemo && kind === "upload" ? (
                <p className="field__hint new-site__hint">{UPLOAD_HINT}</p>
              ) : (
                <TemplatePicker value={template} onChange={setTemplate} />
              )}
              {error && <p role="alert" className="form-error">{error}</p>}
              <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
                <Plus size={14} aria-hidden="true" />
                {!user.isDemo && kind === "upload" ? "Create and upload" : "Create site"}
              </button>
            </form>
          </aside>
        </div>
      </main>
    </div>
  );
}
