import type { Env } from "../env";

const DEMO_STARTS_RETENTION_MS = 60 * 60 * 1000;

export async function cleanupExpiredDemos(
  env: Env,
  now: number,
): Promise<{ deletedUsers: number }> {
  const db = env.DB;
  const expired = "SELECT id FROM users WHERE is_demo = 1 AND expires_at < ?";
  // Explicit deletes (children first) so cleanup does not depend on FK cascade being enabled.
  const results = await db.batch([
    db.prepare(`DELETE FROM sites WHERE owner_id IN (${expired})`).bind(now),
    db.prepare(`DELETE FROM sessions WHERE user_id IN (${expired})`).bind(now),
    db.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now),
    db.prepare("DELETE FROM users WHERE is_demo = 1 AND expires_at < ?").bind(now),
    db.prepare("DELETE FROM demo_starts WHERE at < ?").bind(now - DEMO_STARTS_RETENTION_MS),
  ]);
  return { deletedUsers: results[3]!.meta.changes };
}
