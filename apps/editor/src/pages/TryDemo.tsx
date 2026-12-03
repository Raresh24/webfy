import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ApiError, api, type User } from "../lib/api";
import { errorMessage } from "../lib/errors";

const SITE_KEY: string = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? "1x00000000000000000000AA";
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

interface TurnstileApi {
  render(
    el: HTMLElement,
    opts: { sitekey: string; callback: (token: string) => void; "error-callback"?: () => void; "expired-callback"?: () => void },
  ): string;
  remove(widgetId: string): void;
  reset(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

function loadTurnstile(): Promise<TurnstileApi> {
  return new Promise((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`);
    const script = existing ?? Object.assign(document.createElement("script"), { src: SCRIPT_SRC, async: true });
    script.addEventListener("load", () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile missing"))));
    script.addEventListener("error", () => reject(new Error("turnstile failed to load")));
    if (!existing) document.head.appendChild(script);
  });
}

export default function TryDemo() {
  const navigate = useNavigate();
  const notice = (useLocation().state as { message?: string } | null)?.message;
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const [existing, setExisting] = useState<User | null>(null);
  const [checked, setChecked] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .me()
      .then(({ user }) => !cancelled && setExisting(user))
      .catch(() => undefined) // not signed in: show the widget
      .finally(() => !cancelled && setChecked(true));
    return () => {
      cancelled = true;
    };
  }, []);

  const showWidget = checked && !existing;
  useEffect(() => {
    if (!showWidget) return;
    let cancelled = false;
    loadTurnstile()
      .then((ts) => {
        if (cancelled || !container.current) return;
        widgetId.current = ts.render(container.current, {
          sitekey: SITE_KEY,
          callback: (t) => setToken(t),
          "expired-callback": () => setToken(null),
          "error-callback": () => setError("Could not verify you are human. Please reload the page."),
        });
      })
      .catch(() => setError("Could not load the verification widget. Please reload the page."));
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = undefined;
    };
  }, [showWidget]);

  async function start() {
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      await api.startDemo(token);
      navigate("/");
    } catch (err) {
      setError(errorMessage(err instanceof ApiError ? err.code : "unknown"));
      setToken(null);
      // A Turnstile token is single-use: get a fresh challenge for the retry.
      if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
    } finally {
      setBusy(false);
    }
  }

  if (existing) {
    return (
      <main className="card">
        <h1>Try the editor</h1>
        {existing.isDemo ? (
          <p>
            <Link to="/">Continue to your demo</Link>
          </p>
        ) : (
          <>
            <p>You're signed in as {existing.email}.</p>
            <p>
              <Link to="/">Back to dashboard</Link>
            </p>
          </>
        )}
      </main>
    );
  }

  return (
    <main className="card">
      <h1>Try the editor</h1>
      {notice && <p role="status" className="muted">{notice}</p>}
      <p className="muted">No account needed. Your demo and its site are deleted after 24 hours.</p>
      <div ref={container} />
      {error && <p role="alert" className="error">{error}</p>}
      <button type="button" onClick={start} disabled={!token || busy}>Start demo</button>
      <p className="muted">
        <Link to="/login">Back to log in</Link>
      </p>
    </main>
  );
}
