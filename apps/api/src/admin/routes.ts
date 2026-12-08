import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { z } from "zod";
import type { AppEnv } from "../env";
import { HttpError } from "../errors";
import { publishSite } from "../publish/routes";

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

const invitesSchema = z.object({ count: z.number().int().min(1).max(20).default(1) });
const republishSchema = z.object({
  cursor: z.string().optional(),
  limit: z.number().int().min(1).max(10).default(5),
});

async function siteExists(env: AppEnv["Bindings"], id: string): Promise<boolean> {
  try {
    return (await env.DB.prepare("SELECT 1 AS x FROM sites WHERE id = ?").bind(id).first()) !== null;
  } catch {
    return true;
  }
}

const requireAdmin = createMiddleware<AppEnv>(async (c, next) => {
  const match = /^Bearer (.+)$/.exec(c.req.header("authorization") ?? "");
  if (!c.env.ADMIN_TOKEN || !match || !tokenMatches(match[1]!, c.env.ADMIN_TOKEN)) {
    throw new HttpError(401, "unauthorized");
  }
  await next();
});

export const admin = new Hono<AppEnv>();

admin.post("/invites", requireAdmin, async (c) => {
  const { count } = invitesSchema.parse(await c.req.json().catch(() => ({})));
  const now = Date.now();
  const codes = Array.from({ length: count }, generateCode);
  await c.env.DB.batch(
    codes.map((code) =>
      c.env.DB.prepare("INSERT INTO invites (code, created_at) VALUES (?, ?)").bind(code, now),
    ),
  );
  return c.json({ codes }, 201);
});

/**
 * Re-render every published non-demo site from its active deploy's stored snapshot (never the
 * draft), one page at a time; the caller loops on `next`. Sites published before migration 0005
 * have no snapshot, and sites changed or deleted mid-run, are listed in `skipped`.
 */
admin.post("/republish", requireAdmin, async (c) => {
  const { cursor, limit } = republishSchema.parse(await c.req.json().catch(() => ({})));
  const { results } = await c.env.DB.prepare(
    `SELECT s.id, s.slug, s.active_deploy_id AS active, d.document FROM sites s
       JOIN users u ON u.id = s.owner_id
       JOIN deploys d ON d.id = s.active_deploy_id
       WHERE u.is_demo = 0 AND s.id > ?
       ORDER BY s.id LIMIT ?`,
  )
    .bind(cursor ?? "", limit)
    .all<{ id: string; slug: string; active: string; document: string | null }>();
  let republished = 0;
  const failed: { id: string; error: string }[] = [];
  const skipped: string[] = [];
  for (const row of results) {
    if (row.document === null) {
      skipped.push(row.id);
      continue;
    }
    try {
      await publishSite(
        c.env,
        { id: row.id, slug: row.slug, document: row.document },
        { isDemo: false, expectActive: row.active },
      );
      republished++;
    } catch (e) {
      // A publish or restore landed mid-run, or the site was deleted: leave the site alone.
      if (e instanceof HttpError && e.code === "superseded") {
        skipped.push(row.id);
        continue;
      }
      if (!(await siteExists(c.env, row.id))) {
        skipped.push(row.id);
        continue;
      }
      failed.push({ id: row.id, error: e instanceof HttpError ? e.code : "publish_failed" });
      if (!(e instanceof HttpError)) console.error("republish failed", row.id, e);
    }
  }
  const next = results.length === limit ? results[results.length - 1]!.id : null;
  return c.json({ republished, failed, skipped, next });
});
