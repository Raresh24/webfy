function rgb(hex: string): [number, number, number] {
  let h = hex.trim().replace(/^#/, "");
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  const n = parseInt(h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const toHex = (c: [number, number, number]): string =>
  "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("").toUpperCase();

/** WCAG relative luminance, 0 (black) to 1 (white). */
export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio of two hex colors (#RGB or #RRGGBB). */
export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** sRGB mix of two hex colors; `weightA` is the share of `a` (0..1). Returns #RRGGBB. */
export function mix(a: string, b: string, weightA: number): string {
  const ca = rgb(a);
  const cb = rgb(b);
  return toHex([0, 1, 2].map((i) => ca[i]! * weightA + cb[i]! * (1 - weightA)) as [number, number, number]);
}

/** Moves `fg` toward `toward` in steps of 5% until it reaches `min` contrast on every background. */
export function ensureContrast(fg: string, bgs: string[], toward: string, min = 4.5): string {
  const ok = (c: string) => bgs.every((bg) => contrast(c, bg) >= min);
  if (ok(fg)) return fg;
  for (let i = 1; i <= 20; i++) {
    const c = mix(toward, fg, i * 0.05);
    if (ok(c)) return c;
  }
  return toward;
}
