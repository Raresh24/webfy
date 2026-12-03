import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../env";
import { HttpError } from "../errors";
import { hashPassword } from "./password";
import { createSession, REAL_SESSION_TTL_MS } from "./session";

const registerSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8).max(200),
  inviteCode: z.string().min(1).max(64),
});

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
