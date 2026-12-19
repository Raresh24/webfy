import { UPLOAD_PENDING_TTL_MS } from "@webfy/schema";
import type { Env } from "../env";
import { deletePrefix, deployPrefix } from "../publish/storage";

const DEMO_STARTS_RETENTION_MS = 60 * 60 * 1000;
const PUBLISH_LOG_RETENTION_MS = 60 * 60 * 1000;
const FORM_LOG_RETENTION_MS = 10 * 60 * 1000;
const MAX_SITES_PER_RUN = 200;

/** Placeholders for a SQL `IN (...)` list. */
const marks = (n: number) => Array.from({ length: n }, () => "?").join(",");

/**
 * Builds the delete batch. Every user-scoped statement re-asserts `is_demo = 1 AND expires_at < now`
 * in SQL, so a wrong id list can never delete a real or unexpired user's rows.
 * D1 caps bound parameters per statement (100), so ids are chunked.
 */
export function buildDeleteStatements(
  db: D1Database,
  ids: string[],
  now: number,
): { stmts: D1PreparedStatement[]; userStart: number } {
  const CHUNK = 90;
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += CHUNK) chunks.push(ids.slice(i, i + CHUNK));
  const guarded = (c: string[]) =>
    `SELECT id FROM users WHERE id IN (${marks(c.length)}) AND is_demo = 1 AND expires_at < ?`;

  const stmts: D1PreparedStatement[] = [];
  // Explicit deletes (children first) so cleanup does not depend on FK cascade being enabled.
  for (const c of chunks) {
    stmts.push(
      db.prepare(`DELETE FROM deploys WHERE site_id IN (SELECT id FROM sites WHERE owner_id IN (${guarded(c)}))`).bind(...c, now),
      db.prepare(`DELETE FROM publish_log WHERE user_id IN (${guarded(c)})`).bind(...c, now),
      db.prepare(`DELETE FROM media WHERE site_id IN (SELECT id FROM sites WHERE owner_id IN (${guarded(c)}))`).bind(...c, now),
      db.prepare(`DELETE FROM form_submissions WHERE site_id IN (SELECT id FROM sites WHERE owner_id IN (${guarded(c)}))`).bind(...c, now),
      db.prepare(`DELETE FROM sites WHERE owner_id IN (${guarded(c)})`).bind(...c, now),
      db.prepare(`DELETE FROM sessions WHERE user_id IN (${guarded(c)})`).bind(...c, now),
    );
  }
  stmts.push(
    db.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now),
    db.prepare("DELETE FROM publish_log WHERE at < ?").bind(now - PUBLISH_LOG_RETENTION_MS),
    db.prepare("DELETE FROM demo_starts WHERE at < ?").bind(now - DEMO_STARTS_RETENTION_MS),
    db.prepare("DELETE FROM form_log WHERE at < ?").bind(now - FORM_LOG_RETENTION_MS),
  );
  const userStart = stmts.length;
  for (const c of chunks) {
    stmts.push(
      db.prepare(`DELETE FROM users WHERE id IN (${marks(c.length)}) AND is_demo = 1 AND expires_at < ?`).bind(...c, now),
    );
  }
  return { stmts, userStart };
}

export async function cleanupExpiredDemos(
  env: Env,
  now: number,
): Promise<{ deletedUsers: number }> {
  const db = env.DB;

  const expiredUsers = await db
    .prepare("SELECT id FROM users WHERE is_demo = 1 AND expires_at < ?")
    .bind(now)
    .all<{ id: string }>();
  const sites: { siteId: string; userId: string }[] = [];
  for (let i = 0; i < expiredUsers.results.length; i += 90) {
    const chunk = expiredUsers.results.slice(i, i + 90).map((u) => u.id);
    const { results } = await db
      .prepare(`SELECT id, owner_id FROM sites WHERE owner_id IN (${marks(chunk.length)})`)
      .bind(...chunk)
      .all<{ id: string; owner_id: string }>();
    for (const r of results) sites.push({ siteId: r.id, userId: r.owner_id });
  }

  // Delete published files first. A user whose R2 cleanup fails keeps all rows so the
  // next run can retry (otherwise the objects would be orphaned with no row pointing at them).
  const failed = new Set<string>();
  const batchSites = sites.slice(0, MAX_SITES_PER_RUN);
  const deferred = sites.slice(MAX_SITES_PER_RUN);
  if (deferred.length > 0) {
    console.warn(`demo cleanup: ${deferred.length} sites deferred to the next run`);
    for (const { userId } of deferred) failed.add(userId);
  }
  for (const { siteId, userId } of batchSites) {
    try {
      await deletePrefix(env.SITES, `sites/${siteId}/`);
    } catch (err) {
      failed.add(userId);
      console.error(`demo cleanup: R2 delete failed for site ${siteId}`, err);
    }
  }
  const ids = expiredUsers.results.map((u) => u.id).filter((id) => !failed.has(id));

  const { stmts, userStart } = buildDeleteStatements(db, ids, now);
  const results = await db.batch(stmts);
  let deletedUsers = 0;
  for (let i = userStart; i < results.length; i++) deletedUsers += results[i]!.meta.changes;
  return { deletedUsers };
}

const STALE_UPLOADS_PER_RUN = 50;

/**
 * Removes pending uploads older than UPLOAD_PENDING_TTL_MS (abandoned tabs). Row first, so no PUT
 * or finish can use it any more, then its files. Logs and carries on; never throws.
 */
export async function cleanupStaleUploads(env: Env, now: number): Promise<void> {
  const cutoff = now - UPLOAD_PENDING_TTL_MS;
  let rows: { id: string; site_id: string }[];
  try {
    ({ results: rows } = await env.DB.prepare(
      "SELECT id, site_id FROM uploads WHERE created_at < ? ORDER BY created_at LIMIT ?",
    )
      .bind(cutoff, STALE_UPLOADS_PER_RUN)
      .all<{ id: string; site_id: string }>());
  } catch (e) {
    console.error("upload cleanup: list failed", e);
    return;
  }
  for (const { id, site_id } of rows) {
    try {
      const del = await env.DB.prepare("DELETE FROM uploads WHERE id = ? AND created_at < ?").bind(id, cutoff).run();
      if ((del.meta.changes ?? 0) === 0) continue;
      await deletePrefix(env.SITES, deployPrefix(site_id, id));
    } catch (e) {
      console.error("upload cleanup failed", site_id, id, e);
    }
  }
}
