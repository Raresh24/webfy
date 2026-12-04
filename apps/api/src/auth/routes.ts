import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../env";
import { HttpError } from "../errors";
import { getCookie } from "hono/cookie";
import { verifyTurnstile } from "./turnstile";
import { hashPassword, verifyPassword } from "./password";
import {
  clearSessionCookie,
  createSession,
  DEMO_TTL_MS,
  hashSessionId,
  REAL_SESSION_TTL_MS,
  requireUser,
  SESSION_COOKIE,
} from "./session";

const registerSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8).max(200),
  inviteCode: z.string().trim().toUpperCase().min(1).max(64),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase(),
  password: z.string().min(1).max(200),
});

const demoSchema = z.object({ turnstileToken: z.string().min(1).max(2048) });

const DEMO_STARTS_PER_HOUR = 3;
const HOUR_MS = 60 * 60 * 1000;

// Fixed hash (valid format, random salt/hash) so unknown emails still cost one PBKDF2 run.
const DUMMY_HASH =
  "pbkdf2$100000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";

export const auth = new Hono<AppEnv>();

auth.post("/register", async (c) => {
  const { email, password, inviteCode } = registerSchema.parse(await c.req.json());
  const db = c.env.DB;

  const invite = await db
    .prepare("SELECT code FROM invites WHERE code = ? AND used_at IS NULL")
    .bind(inviteCode)
    .first();
  if (!invite) throw new HttpError(403, "invalid_invite");

  const taken = await db.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
  if (taken) throw new HttpError(409, "email_taken");

  const id = crypto.randomUUID();
  const now = Date.now();
  const hash = await hashPassword(password);

  // Atomic: the user row is inserted only if the invite is still unused, and the
  // invite UPDATE (guarded by used_at IS NULL) decides who wins a race. D1 batches
  // run in one transaction, so a lost race inserts no user at all.
  let results;
  try {
    results = await db.batch([
      db
        .prepare(
          `INSERT INTO users (id, email, password_hash, is_demo, created_at, expires_at)
           SELECT ?, ?, ?, 0, ?, NULL
           WHERE EXISTS (SELECT 1 FROM invites WHERE code = ? AND used_at IS NULL)`,
        )
        .bind(id, email, hash, now, inviteCode),
      db
        .prepare("UPDATE invites SET used_at = ?, used_by = ? WHERE code = ? AND used_at IS NULL")
        .bind(now, id, inviteCode),
    ]);
  } catch (err) {
    if (err instanceof Error && /UNIQUE/i.test(err.message)) throw new HttpError(409, "email_taken");
    throw err;
  }
  if (results[1]!.meta.changes !== 1) throw new HttpError(403, "invalid_invite");

  const session = await createSession(c.env, id, REAL_SESSION_TTL_MS);
  c.header("Set-Cookie", session.cookie);
  return c.json({ user: { id, email, isDemo: false } }, 201);
});

auth.post("/login", async (c) => {
  const { email, password } = loginSchema.parse(await c.req.json());
  const row = await c.env.DB.prepare(
    "SELECT id, email, password_hash FROM users WHERE email = ? AND is_demo = 0 AND password_hash IS NOT NULL",
  )
    .bind(email)
    .first<{ id: string; email: string; password_hash: string }>();
  const ok = await verifyPassword(password, row?.password_hash ?? DUMMY_HASH);
  if (!row || !ok) throw new HttpError(401, "invalid_credentials");

  const session = await createSession(c.env, row.id, REAL_SESSION_TTL_MS);
  c.header("Set-Cookie", session.cookie);
  return c.json({ user: { id: row.id, email: row.email, isDemo: false } });
});

auth.post("/demo", async (c) => {
  const { turnstileToken } = demoSchema.parse(await c.req.json());
  const ip = c.req.header("CF-Connecting-IP") ?? null;
  const db = c.env.DB;

  // Captcha first: failed captchas must not count against the IP's quota.
  if (!(await verifyTurnstile(c.env.TURNSTILE_SECRET, turnstileToken, ip))) {
    throw new HttpError(403, "captcha_failed");
  }

  const key = ip ?? "unknown";
  const now = Date.now();
  // One conditional INSERT decides the quota, so parallel starts cannot all pass a stale count.
  const slot = await db
    .prepare(
      `INSERT INTO demo_starts (ip, at) SELECT ?, ?
       WHERE (SELECT COUNT(*) FROM demo_starts WHERE ip = ? AND at > ?) < ${DEMO_STARTS_PER_HOUR}`,
    )
    .bind(key, now, key, now - HOUR_MS)
    .run();
  if (slot.meta.changes === 0) throw new HttpError(429, "too_many_demos");

  const id = crypto.randomUUID();
  const expiresAt = now + DEMO_TTL_MS;
  await db
    .prepare(
      "INSERT INTO users (id, email, password_hash, is_demo, created_at, expires_at) VALUES (?, NULL, NULL, 1, ?, ?)",
    )
    .bind(id, now, expiresAt)
    .run();

  const session = await createSession(c.env, id, DEMO_TTL_MS, now);
  c.header("Set-Cookie", session.cookie);
  return c.json({ user: { id, email: null, isDemo: true }, expiresAt }, 201);
});

auth.post("/logout", async (c) => {
  const sid = getCookie(c, SESSION_COOKIE);
  if (sid) await c.env.DB.prepare("DELETE FROM sessions WHERE id = ?").bind(await hashSessionId(sid)).run();
  c.header("Set-Cookie", clearSessionCookie());
  return c.body(null, 204);
});

auth.get("/me", requireUser, (c) => c.json({ user: c.var.user }));
