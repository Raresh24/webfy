import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { ApiError, api, type SiteSummary, type User } from "../lib/api";
import { errorMessage } from "../lib/errors";
import SiteRow from "../components/SiteRow";

const FORM_MESSAGES = { invalid_request: "Enter a name and an address." };

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [sites, setSites] = useState<SiteSummary[]>([]);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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
        if (err instanceof ApiError && err.status === 401) navigate("/login", { replace: true });
        else setError(errorMessage("unknown"));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  function onUnauthorized() {
    if (user?.isDemo) navigate("/try", { replace: true, state: { message: "Your demo has ended." } });
    else navigate("/login", { replace: true, state: { message: "Your session ended. Please sign in again." } });
  }

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setError(null);
    try {
      const { site } = await api.createSite(name, user.isDemo ? undefined : slug || undefined);
      setSites((prev) => [site, ...prev]);
      setName("");
      setSlug("");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized();
        return;
      }
      if (err instanceof ApiError && err.code === "demo_limit") {
        setError("Demo accounts can have one site. Create an account to build more.");
      } else if (err instanceof ApiError && err.code === "invalid_slug") {
        setError("Address must be 3-32 characters: lowercase letters, digits and inner hyphens.");
      } else {
        setError(errorMessage(err instanceof ApiError ? err.code : "unknown", FORM_MESSAGES));
      }
    } finally {
      setBusy(false);
    }
  }

  async function onLogout() {
    await api.logout().catch(() => undefined);
    navigate("/login");
  }

  if (!user) return <main className="card">{error ? <p role="alert" className="error">{error}</p> : <p className="muted">Loading…</p>}</main>;

  return (
    <main className="dashboard">
      <header>
        <h1>Your sites</h1>
        <span className="muted">{user.email ?? "Demo guest"}</span>
        <button type="button" className="link" onClick={onLogout}>Log out</button>
      </header>
      {user.isDemo && <p className="banner">Demo — deleted after 24 hours</p>}
      {sites.length === 0 ? (
        <p className="muted">No sites yet.</p>
      ) : (
        <ul className="sites">
          {sites.map((s) => (
            <SiteRow
              key={s.id}
              site={s}
              onChange={(next) => setSites((prev) => prev.map((x) => (x.id === next.id ? next : x)))}
              onUnauthorized={onUnauthorized}
            />
          ))}
        </ul>
      )}
      <form onSubmit={onCreate} className="new-site">
        <h2>New site</h2>
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        {!user.isDemo && (
          <label>
            Address
            <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="my-site" required />
          </label>
        )}
        {error && <p role="alert" className="error">{error}</p>}
        <button type="submit" disabled={busy}>Create site</button>
      </form>
    </main>
  );
}
