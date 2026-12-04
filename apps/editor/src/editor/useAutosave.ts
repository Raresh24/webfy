import { useCallback, useEffect, useRef, useState } from "react";
import { SiteDocumentSchema, type SiteDocument } from "@webfy/schema";
import { ApiError, api } from "../lib/api";

export type SaveStatus = "saved" | "pending" | "saving" | "retrying" | "invalid" | "conflict" | "too_large";
export type SaveIssue = { path: string; message: string };

const DEBOUNCE_MS = 1000;
const KEEPALIVE_MAX_BYTES = 60 * 1024;
const RETRY_MS = [2000, 5000, 10000, 30000];

type Options = {
  siteId: string;
  doc: SiteDocument;
  baseUpdatedAt: number;
  onUnauthorized: () => void;
};

export function useAutosave({ siteId, doc, baseUpdatedAt, onUnauthorized }: Options): {
  status: SaveStatus;
  issues: SaveIssue[];
  flush: (opts?: { keepalive?: boolean }) => Promise<boolean>;
} {
  const [status, setStatusRaw] = useState<SaveStatus>("saved");
  const [issues, setIssuesRaw] = useState<SaveIssue[]>([]);

  const docRef = useRef(doc);
  const savedRef = useRef(doc); // last saved document, by reference
  const baseRef = useRef(baseUpdatedAt);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlightRef = useRef<Promise<void> | null>(null);
  const retryRef = useRef(0);
  const failedRef = useRef(false); // last attempt failed; a retry timer owns the next attempt
  const invalidRef = useRef(false);
  const stopRef = useRef<"conflict" | "unauthorized" | null>(null);
  const disposedRef = useRef(false);
  const siteIdRef = useRef(siteId);
  const unauthorizedRef = useRef(onUnauthorized);
  siteIdRef.current = siteId;
  unauthorizedRef.current = onUnauthorized;

  // Nothing may touch React state or schedule timers once the hook is unmounted.
  const setStatus = (v: SaveStatus) => {
    if (!disposedRef.current) setStatusRaw(v);
  };
  const setIssues = (v: SaveIssue[]) => {
    if (!disposedRef.current) setIssuesRaw(v);
  };

  const clearTimer = () => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = null;
  };

  // Status to show when no request is running.
  const settle = (): void => {
    if (stopRef.current === "conflict") setStatus("conflict");
    else if (docRef.current === savedRef.current) setStatus("saved");
    else if (invalidRef.current) setStatus("invalid");
    else setStatus("pending");
  };

  // Runs forever-looping until the latest document is saved or something stops it.
  const saveNow = useCallback(async (explicit: boolean, keepalive?: boolean): Promise<boolean> => {
    for (;;) {
      while (inFlightRef.current) {
        await inFlightRef.current;
        if (failedRef.current && (!explicit || disposedRef.current)) return false; // backoff (or unmount) owns the next attempt
      }
      const current = docRef.current;
      if (stopRef.current) return false;
      if (current === savedRef.current) return true;
      const parsed = SiteDocumentSchema.safeParse(current);
      if (!parsed.success) {
        invalidRef.current = true;
        setIssues(parsed.error.issues.map((i) => ({ path: i.path.map(String).join("."), message: i.message })));
        setStatus("invalid");
        return false;
      }

      let ok = false;
      const run = (async () => {
        setStatus("saving");
        try {
          // Browsers reject keepalive fetches with a body over 64 KiB (TypeError), which would look
          // like a network failure. The server accepts 512 KiB, so only use keepalive for small bodies.
          const useKeepalive =
            keepalive === true &&
            new TextEncoder().encode(JSON.stringify({ document: current, baseUpdatedAt: baseRef.current })).length <
              KEEPALIVE_MAX_BYTES;
          const res = await (useKeepalive
            ? api.saveSite(siteIdRef.current, current, baseRef.current, { keepalive: true })
            : api.saveSite(siteIdRef.current, current, baseRef.current));
          baseRef.current = res.updatedAt;
          savedRef.current = current;
          retryRef.current = 0;
          failedRef.current = false;
          ok = true;
          settle();
        } catch (e) {
          if (e instanceof ApiError && e.status === 409) {
            stopRef.current = "conflict";
            setStatus("conflict");
          } else if (e instanceof ApiError && e.status === 413) {
            failedRef.current = true;
            setStatus("too_large");
          } else if (e instanceof ApiError && e.status === 401) {
            stopRef.current = "unauthorized";
            setStatus("pending");
            // After unmount the user has already moved on; a late 401 must not navigate them again.
            if (!disposedRef.current) unauthorizedRef.current();
          } else {
            // network failure, 5xx and other errors: back off and try again
            failedRef.current = true;
            setStatus("retrying");
            const delay = RETRY_MS[Math.min(retryRef.current, RETRY_MS.length - 1)]!;
            retryRef.current += 1;
            clearTimer();
            if (!disposedRef.current) {
              timerRef.current = setTimeout(() => {
                timerRef.current = null;
                void saveNow(false);
              }, delay);
            }
          }
        }
      })();
      inFlightRef.current = run;
      await run;
      inFlightRef.current = null;
      if (!ok) return false;
    }
  }, []);

  useEffect(() => {
    docRef.current = doc;
    failedRef.current = false;
    clearTimer();
    if (stopRef.current === "conflict") {
      // Sticky: undoing back to the last saved doc must not hide the conflict.
      setStatus("conflict");
      return;
    }
    if (doc === savedRef.current) {
      invalidRef.current = false;
      setIssues([]);
      if (!inFlightRef.current) setStatus("saved");
      return;
    }
    if (stopRef.current) return;
    const parsed = SiteDocumentSchema.safeParse(doc);
    if (!parsed.success) {
      invalidRef.current = true;
      setIssues(parsed.error.issues.map((i) => ({ path: i.path.map(String).join("."), message: i.message })));
      setStatus("invalid");
      return;
    }
    invalidRef.current = false;
    setIssues([]);
    if (!inFlightRef.current) setStatus("pending");
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void saveNow(false);
    }, DEBOUNCE_MS);
  }, [doc, saveNow]);

  // Leaving the editor (browser Back, swipe, route change) within the debounce window or while a
  // retry is pending must not lose the edit: fire one last keepalive save, then go quiet.
  useEffect(() => {
    disposedRef.current = false;
    return () => {
      clearTimer();
      disposedRef.current = true;
      if (stopRef.current === null && docRef.current !== savedRef.current) {
        if (SiteDocumentSchema.safeParse(docRef.current).success) void saveNow(true, true);
      }
    };
  }, [saveNow]);

  const flush = useCallback(
    (opts?: { keepalive?: boolean }) => {
      clearTimer();
      return saveNow(true, opts?.keepalive);
    },
    [saveNow],
  );

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") void flush({ keepalive: true });
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [flush]);

  const unsaved = status !== "saved";
  useEffect(() => {
    if (!unsaved) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [unsaved]);

  return { status, issues, flush };
}
