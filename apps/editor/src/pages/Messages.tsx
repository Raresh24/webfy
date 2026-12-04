import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft, Trash2 } from "lucide-react";
import { ApiError, api, type Submission } from "../lib/api";
import { clearDemoSession, wasDemoSession } from "../lib/demo";
import { errorMessage } from "../lib/errors";
import RelativeTime from "../components/RelativeTime";
import Wordmark from "../components/Wordmark";

const DEMO_ENDED = { message: "Your demo has ended." };

export default function Messages() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [siteName, setSiteName] = useState<string | null>(null);
  const [messages, setMessages] = useState<Submission[] | null>(null);
  const [nextBefore, setNextBefore] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const rowRefs = useRef(new Map<string, HTMLLIElement>());
  // After a delete, focus moves to this row (or the heading when null) once the list has re-rendered.
  const [focusTarget, setFocusTarget] = useState<{ id: string | null; trigger?: boolean } | null>(null);

  const onUnauthorized = useCallback(() => {
    // Same rules as the dashboard: an expired demo goes to /try, everyone else signs in again.
    if (wasDemoSession()) {
      clearDemoSession();
      navigate("/try", { replace: true, state: DEMO_ENDED });
    } else {
      navigate("/login", { replace: true, state: { message: "Your session ended. Please sign in again." } });
    }
  }, [navigate]);

  const fail = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) onUnauthorized();
      else setError(errorMessage(err instanceof ApiError ? err.code : "unknown"));
    },
    [onUnauthorized],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [{ site }, page] = await Promise.all([api.getSite(id), api.listSubmissions(id)]);
        if (cancelled) return;
        setSiteName(site.name);
        setMessages(page.submissions);
        setNextBefore(page.nextBefore);
      } catch (err) {
        if (!cancelled) fail(err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, fail]);

  useEffect(() => {
    if (!focusTarget) return;
    const row = focusTarget.id ? rowRefs.current.get(focusTarget.id) : null;
    // `trigger`: back to the row's own Delete button (after Cancel/Escape); otherwise the row itself, or the heading.
    const el = focusTarget.id
      ? focusTarget.trigger
        ? row?.querySelector<HTMLElement>("[data-delete-trigger]")
        : row
      : headingRef.current;
    el?.focus();
    setFocusTarget(null);
  }, [focusTarget]);

  async function onLoadMore() {
    if (nextBefore === null) return;
    setLoadingMore(true);
    setError(null);
    try {
      const page = await api.listSubmissions(id, nextBefore);
      setMessages((prev) => [...(prev ?? []), ...page.submissions]);
      setNextBefore(page.nextBefore);
    } catch (err) {
      fail(err);
    } finally {
      setLoadingMore(false);
    }
  }

  function cancelConfirm(messageId: string) {
    setConfirming(null);
    setFocusTarget({ id: messageId, trigger: true });
  }

  async function onDelete(m: Submission) {
    if (!messages) return;
    setDeleting(m.id);
    setError(null);
    try {
      await api.deleteSubmission(id, m.id);
      const i = messages.findIndex((x) => x.id === m.id);
      const neighbour = messages[i + 1] ?? messages[i - 1];
      setMessages((prev) => prev && prev.filter((x) => x.id !== m.id));
      setConfirming(null);
      setFocusTarget({ id: neighbour?.id ?? null });
    } catch (err) {
      // 404: already gone elsewhere; drop it from the list.
      if (err instanceof ApiError && err.status === 404) {
        setMessages((prev) => prev && prev.filter((x) => x.id !== m.id));
        setConfirming(null);
      } else fail(err);
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <Wordmark />
      </header>
      <main className="page messages">
        <Link to="/" className="back-link">
          <ArrowLeft size={14} aria-hidden="true" />
          All sites
        </Link>
        <div className="dashboard__head">
          <h1 className="page__title" ref={headingRef} tabIndex={-1}>
            Messages
          </h1>
          {siteName && <span className="messages__site">{siteName}</span>}
        </div>
        {error && <p role="alert" className="form-error">{error}</p>}
        {messages === null ? (
          !error && <p className="muted">Loading…</p>
        ) : messages.length === 0 ? (
          <div className="empty">
            <h2 className="empty__title">No messages yet</h2>
            <p className="muted">Add a Contact form section to a page and publish it. Messages people send will appear here.</p>
          </div>
        ) : (
          <>
            <ul className="sites messages__list">
              {messages.map((m) => (
                <li
                  key={m.id}
                  className="message"
                  tabIndex={-1}
                  ref={(el) => {
                    if (el) rowRefs.current.set(m.id, el);
                    else rowRefs.current.delete(m.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape" && confirming === m.id) cancelConfirm(m.id);
                  }}
                >
                  <div className="message__head">
                    <div className="message__who">
                      <span className="message__name">{m.name}</span>
                      <a href={`mailto:${encodeURIComponent(m.email)}`} className="site__url">
                        {m.email}
                      </a>
                    </div>
                    <div className="message__meta">
                      <span className="message__page">{m.page}</span>
                      <RelativeTime ms={m.createdAt} />
                    </div>
                  </div>
                  <p className="message__body">{m.message}</p>
                  <div className="message__actions">
                    {confirming === m.id ? (
                      <>
                        <button type="button" className="btn btn--danger btn--sm" disabled={deleting === m.id} onClick={() => onDelete(m)} autoFocus>
                          Delete
                        </button>
                        <button type="button" className="btn btn--sm" disabled={deleting === m.id} onClick={() => cancelConfirm(m.id)}>
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        data-delete-trigger
                        aria-label={`Delete message from ${m.name}`}
                        onClick={() => setConfirming(m.id)}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                        Delete
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {nextBefore !== null && (
              <div className="messages__more">
                <button type="button" className="btn" onClick={onLoadMore} disabled={loadingMore}>
                  {loadingMore ? "Loading…" : "Load more"}
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
