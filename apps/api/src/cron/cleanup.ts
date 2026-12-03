import type { Env } from "../env";
import { deletePrefix } from "../publish/storage";

const DEMO_STARTS_RETENTION_MS = 60 * 60 * 1000;
const PUBLISH_LOG_RETENTION_MS = 60 * 60 * 1000;

/** Placeholders for a SQL `IN (...)` list. */
const marks = (n: number) => Array.from({ length: n }, () => "?").join(",");

export async function cleanupExpiredDemos(
  env: Env,
  now: number,
): Promise<{ deletedUsers: number }> {
  const db = env.DB;

  const sites = await db
    .prepare(
      "SELECT s.id AS siteId, s.owner_id AS userId FROM sites s JOIN users u ON u.id = s.owner_id WHERE u.is_demo = 1 AND u.expires_at < ?",
    )
    .bind(now)
    .all<{ siteId: string; userId: string }>();
  const expiredUsers = await db
    .prepare("SELECT id FROM users WHERE is_demo = 1 AND expires_at < ?")
    .bind(now)
    .all<{ id: string }>();

  // Delete published files first. A user whose R2 cleanup fails keeps all rows so the
  // next run can retry (otherwise the objects would be orphaned with no row pointing at them).
  const failed = new Set<string>();
  for (const { siteId, userId } of sites.results) {
    try {
      await deletePrefix(env.SITES, `sites/${siteId}/`);
    } catch (err) {
      failed.add(userId);
      console.error(`demo cleanup: R2 delete failed for site ${siteId}`, err);
    }
  }
  const ids = expiredUsers.results.map((u) => u.id).filter((id) => !failed.has(id));

  // D1 caps bound parameters per statement (100), so work in chunks.
  const CHUNK = 90;
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += CHUNK) chunks.push(ids.slice(i, i + CHUNK));

  const stmts: D1PreparedStatement[] = [];
  // Explicit deletes (children first) so cleanup does not depend on FK cascade being enabled.
  for (const c of chunks) {
    const inIds = `(${marks(c.length)})`;
    const ownedSites = `SELECT id FROM sites WHERE owner_id IN ${inIds}`;
    stmts.push(
      db.prepare(`DELETE FROM deploys WHERE site_id IN (${ownedSites})`).bind(...c),
      db.prepare(`DELETE FROM publish_log WHERE user_id IN ${inIds}`).bind(...c),
      db.prepare(`DELETE FROM sites WHERE owner_id IN ${inIds}`).bind(...c),
      db.prepare(`DELETE FROM sessions WHERE user_id IN ${inIds}`).bind(...c),
    );
  }
  stmts.push(
    db.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now),
    db.prepare("DELETE FROM publish_log WHERE at < ?").bind(now - PUBLISH_LOG_RETENTION_MS),
    db.prepare("DELETE FROM demo_starts WHERE at < ?").bind(now - DEMO_STARTS_RETENTION_MS),
  );
  const userStart = stmts.length;
  for (const c of chunks) stmts.push(db.prepare(`DELETE FROM users WHERE id IN (${marks(c.length)})`).bind(...c));
  const results = await db.batch(stmts);
  let deletedUsers = 0;
  for (let i = userStart; i < results.length; i++) deletedUsers += results[i]!.meta.changes;
  return { deletedUsers };
}
