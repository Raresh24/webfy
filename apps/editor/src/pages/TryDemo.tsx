import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ApiError, api } from "../lib/api";
import { errorMessage } from "../lib/errors";

const SITE_KEY: string = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? "1x00000000000000000000AA";
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

interface TurnstileApi {
  render(
    el: HTMLElement,
    opts: { sitekey: string; callback: (token: string) => void; "error-callback"?: () => void; "expired-callback"?: () => void },
  ): string;
  remove(widgetId: string): void;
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
  const container = useRef<HTMLDivElement>(null);
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let widgetId: string | undefined;
    let cancelled = false;
    loadTurnstile()
      .then((ts) => {
        if (cancelled || !container.current) return;
        widgetId = ts.render(container.current, {
          sitekey: SITE_KEY,
          callback: (t) => setToken(t),
          "expired-callback": () => setToken(null),
          "error-callback": () => setError("Could not verify you are human. Please reload the page."),
        });
      })
      .catch(() => setError("Could not load the verification widget. Please reload the page."));
    return () => {
      cancelled = true;
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, []);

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
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="card">
      <h1>Try the editor</h1>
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
