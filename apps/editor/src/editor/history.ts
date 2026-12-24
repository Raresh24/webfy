export const MAX_UNDO_STEPS = 100;
export const COALESCE_MS = 1000;

export interface History<T> {
  past: T[];
  present: T;
  future: T[];
  lastKey: string | null;
  lastAt: number;
}

export function createHistory<T>(present: T): History<T> {
  return { past: [], present, future: [], lastKey: null, lastAt: 0 };
}

/**
 * Record `next` as the new present. Commits sharing `opts.key` within 1000 ms of the previous
 * commit are folded into one undo step; with `opts.hold` however long ago that was (the key then
 * stands for one gesture, and is never used again). A no-op when `next === present`.
 */
export function commit<T>(h: History<T>, next: T, opts: { key?: string; hold?: boolean; now?: number } = {}): History<T> {
  if (next === h.present) return h;
  const now = opts.now ?? Date.now();
  const key = opts.key ?? null;
  const coalesce = key !== null && key === h.lastKey && (opts.hold === true || now - h.lastAt <= COALESCE_MS);
  if (coalesce) {
    return { ...h, present: next, future: [], lastAt: now };
  }
  const past = [...h.past, h.present];
  if (past.length > MAX_UNDO_STEPS) past.splice(0, past.length - MAX_UNDO_STEPS);
  return { past, present: next, future: [], lastKey: key, lastAt: now };
}

export function canUndo<T>(h: History<T>): boolean {
  return h.past.length > 0;
}

export function canRedo<T>(h: History<T>): boolean {
  return h.future.length > 0;
}

export function undo<T>(h: History<T>): History<T> {
  const previous = h.past[h.past.length - 1];
  if (previous === undefined && h.past.length === 0) return h;
  return {
    past: h.past.slice(0, -1),
    present: previous as T,
    future: [h.present, ...h.future],
    lastKey: null,
    lastAt: 0,
  };
}

export function redo<T>(h: History<T>): History<T> {
  if (h.future.length === 0) return h;
  const [next, ...rest] = h.future;
  return { past: [...h.past, h.present], present: next as T, future: rest, lastKey: null, lastAt: 0 };
}
