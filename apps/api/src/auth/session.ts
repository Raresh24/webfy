import { getCookie } from "hono/cookie";
import type { MiddlewareHandler } from "hono";
import type { AppEnv, Env } from "../env";
import { HttpError } from "../errors";

export type SessionUser = { id: string; email: string | null; isDemo: boolean };

export const REAL_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const DEMO_SESSION_TTL_MS = 24 * 60 * 60 * 1000;
export const DEMO_TTL_MS = DEMO_SESSION_TTL_MS;
export const SESSION_COOKIE = "__Host-webfy_session";

function base64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Lowercase hex SHA-256 of the cookie value; the database never holds a usable session id. */
export async function hashSessionId(raw: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw)));
  return Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function sessionCookie(id: string, ttlMs: number): string {
  return `${SESSION_COOKIE}=${id}; Max-Age=${Math.floor(ttlMs / 1000)}; Path=/; HttpOnly; Secure; SameSite=Lax`;
}

export async function createSession(
  env: Env,
  userId: string,
  ttlMs: number,
  now: number = Date.now(),
): Promise<{ id: string; cookie: string }> {
  const id = base64url(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)")
    .bind(await hashSessionId(id), userId, now + ttlMs)
    .run();
  return { id, cookie: sessionCookie(id, ttlMs) };
}

export function clearSessionCookie(): string {
  return sessionCookie("", 0);
}

export const requireUser: MiddlewareHandler<AppEnv> = async (c, next) => {
  const sid = getCookie(c, SESSION_COOKIE);
  if (!sid) throw new HttpError(401, "unauthorized");
  const row = await c.env.DB.prepare(
    `SELECT u.id AS id, u.email AS email, u.is_demo AS is_demo,
            s.expires_at AS session_expires, u.expires_at AS user_expires
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.id = ?`,
  )
    .bind(await hashSessionId(sid))
    .first<{
      id: string;
      email: string | null;
      is_demo: number;
      session_expires: number;
      user_expires: number | null;
    }>();
  const now = Date.now();
  if (!row || row.session_expires <= now || (row.user_expires !== null && row.user_expires <= now)) {
    throw new HttpError(401, "unauthorized");
  }
  c.set("user", { id: row.id, email: row.email, isDemo: row.is_demo === 1 });
  await next();
};
