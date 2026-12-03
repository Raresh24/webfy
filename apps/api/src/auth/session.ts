import type { Env } from "../env";

export const REAL_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const DEMO_SESSION_TTL_MS = 24 * 60 * 60 * 1000;
export const SESSION_COOKIE = "webfy_session";

function base64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function sessionCookie(id: string, ttlMs: number): string {
  return `${SESSION_COOKIE}=${id}; Max-Age=${Math.floor(ttlMs / 1000)}; Path=/; HttpOnly; Secure; SameSite=Lax`;
}

export async function createSession(
  env: Env,
  userId: string,
  ttlMs: number,
): Promise<{ id: string; cookie: string }> {
  const id = base64url(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)")
    .bind(id, userId, Date.now() + ttlMs)
    .run();
  return { id, cookie: sessionCookie(id, ttlMs) };
}
