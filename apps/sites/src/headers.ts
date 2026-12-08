export const CSP =
  "default-src 'self'; img-src 'self' https: data:; font-src 'self'; style-src 'self'; script-src 'self'; frame-src https://www.youtube-nocookie.com https://player.vimeo.com; base-uri 'none'; form-action 'self'";

export function securityHeaders(extra: Record<string, string> = {}): Headers {
  const h = new Headers();
  h.set("Content-Security-Policy", CSP);
  h.set("X-Content-Type-Options", "nosniff");
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  for (const [k, v] of Object.entries(extra)) h.set(k, v);
  return h;
}
