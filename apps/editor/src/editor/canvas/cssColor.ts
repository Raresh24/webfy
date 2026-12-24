export type Rgba = [r: number, g: number, b: number, a: number];

/** A computed colour, 0-255 with alpha 0-1: `rgb()`, `rgba()`, or `color(srgb …)` as `color-mix()` computes to; else null. */
export function parseColor(css: string): Rgba | null {
  const [, space, body = ""] = /^(rgba?\(|color\(srgb )(.+)\)$/.exec(css.trim()) ?? [];
  if (!space) return null;
  const [r, g, b, a = 1] = body.split(/[\s,/]+/).filter(Boolean).map((n) => (n === "none" ? 0 : n.endsWith("%") ? parseFloat(n) / 100 : Number(n)));
  if (r === undefined || g === undefined || b === undefined || [r, g, b, a].some(Number.isNaN)) return null;
  const k = space.startsWith("color") ? 255 : 1;
  return [r * k, g * k, b * k, a];
}

const byte = (n: number) => Math.max(0, Math.min(255, Math.round(n)));

/** `#rrggbb` of a computed colour or a hex; null for anything else. */
export function toHex(css: string | null | undefined): string | null {
  if (!css) return null;
  if (/^#[0-9a-f]{6}$/i.test(css)) return css.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(css)) return `#${[...css.slice(1)].map((c) => c + c).join("")}`.toLowerCase();
  const rgb = parseColor(css);
  return rgb && `#${rgb.slice(0, 3).map((n) => byte(n).toString(16).padStart(2, "0")).join("")}`;
}

/** The colour that shows behind the letters of an element: its background over those around it, on white paper. */
export function backgroundBehind(el: Element): string {
  const view = el.ownerDocument.defaultView;
  let mix = [0, 0, 0];
  let left = 1; // how much still shines through
  for (let at: Element | null = el; at && view && left > 0; at = at.parentElement) {
    const s = view.getComputedStyle(at);
    const layer = (s.webkitBackgroundClip || s.backgroundClip) === "text" ? null : parseColor(s.backgroundColor);
    if (!layer) continue;
    mix = mix.map((n, i) => n + layer[i]! * layer[3] * left);
    left *= 1 - layer[3];
  }
  return `rgb(${mix.map((n) => byte(n + 255 * left)).join(", ")})`;
}
