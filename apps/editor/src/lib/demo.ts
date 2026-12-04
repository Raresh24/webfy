const KEY = "webfy:demo";

export function markDemoSession(): void {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    // storage unavailable (private mode, quota); the marker is best-effort
  }
}

export function clearDemoSession(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

export function wasDemoSession(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}
