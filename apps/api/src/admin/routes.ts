import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../env";
import { HttpError } from "../errors";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 10;

function generateCode(): string {
  // 256 % 32 === 0, so a byte modulo 32 is unbiased.
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  let out = "";
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}

function tokenMatches(given: string, expected: string): boolean {
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(expected);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

const bodySchema = z.object({ count: z.number().int().min(1).max(20).default(1) });

export const admin = new Hono<AppEnv>();

admin.post("/invites", async (c) => {
  const header = c.req.header("authorization") ?? "";
  const match = /^Bearer (.+)$/.exec(header);
  if (!c.env.ADMIN_TOKEN || !match || !tokenMatches(match[1]!, c.env.ADMIN_TOKEN)) {
    throw new HttpError(401, "unauthorized");
  }
  const { count } = bodySchema.parse(await c.req.json().catch(() => ({})));
  const now = Date.now();
  const codes = Array.from({ length: count }, generateCode);
  await c.env.DB.batch(
    codes.map((code) =>
      c.env.DB.prepare("INSERT INTO invites (code, created_at) VALUES (?, ?)").bind(code, now),
    ),
  );
  return c.json({ codes }, 201);
});
