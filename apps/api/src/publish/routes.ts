import { Hono } from "hono";
import { renderSite, validateForPublish } from "@webfy/renderer";
import type { AppEnv, Env } from "../env";
import { HttpError } from "../errors";
import { requireUser } from "../auth/session";
import { deletePrefix, deployPrefix, putDeployFiles, siteUrl } from "./storage";

const KEEP_DEPLOYS = 10;
const DEMO_PUBLISH_LIMIT = 10;
const HOUR_MS = 60 * 60 * 1000;
const encoder = new TextEncoder();

type DeployRow = { id: string; created_at: number; file_count: number; bytes: number };
type SiteRow = { id: string; slug: string; document: string; active_deploy_id: string | null };

const deployJson = (d: DeployRow, activeId: string | null) => ({
  id: d.id,
  createdAt: d.created_at,
  fileCount: d.file_count,
  bytes: d.bytes,
  active: d.id === activeId,
});

async function ownedSite(env: Env, id: string, userId: string): Promise<SiteRow> {
  const row = await env.DB.prepare(
    "SELECT id, slug, document, active_deploy_id FROM sites WHERE id = ? AND owner_id = ?",
  )
    .bind(id, userId)
    .first<SiteRow>();
  if (!row) throw new HttpError(404, "not_found");
  return row;
}

/** Keep the newest KEEP_DEPLOYS deploys plus the active one. Never throws. */
async function prune(env: Env, siteId: string, activeId: string): Promise<void> {
  try {
    const { results } = await env.DB.prepare(
      "SELECT id FROM deploys WHERE site_id = ? ORDER BY created_at DESC, id DESC",
    )
      .bind(siteId)
      .all<{ id: string }>();
    const stale = results.slice(KEEP_DEPLOYS).filter((r) => r.id !== activeId);
    for (const { id } of stale) {
      try {
        await deletePrefix(env.SITES, deployPrefix(siteId, id));
        await env.DB.prepare("DELETE FROM deploys WHERE id = ? AND site_id = ?").bind(id, siteId).run();
      } catch (e) {
        console.error("prune failed", siteId, id, e);
      }
    }
  } catch (e) {
    console.error("prune failed", siteId, e);
  }
}

export const publish = new Hono<AppEnv>();
publish.use("*", requireUser);

publish.post("/:id/publish", async (c) => {
  const user = c.var.user!;
  const site = await ownedSite(c.env, c.req.param("id"), user.id);

  const valid = validateForPublish(JSON.parse(site.document));
  if (!valid.ok) throw new HttpError(422, "invalid_site", { errors: valid.errors });

  if (user.isDemo) {
    const recent = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM publish_log WHERE user_id = ? AND at > ?")
      .bind(user.id, Date.now() - HOUR_MS)
      .first<{ n: number }>();
    if ((recent?.n ?? 0) >= DEMO_PUBLISH_LIMIT) throw new HttpError(429, "too_many_publishes");
  }

  const files = renderSite(valid.doc, { isDemo: user.isDemo });
  const deployId = crypto.randomUUID();
  const bytes = files.reduce((n, f) => n + encoder.encode(f.body).byteLength, 0);

  try {
    await putDeployFiles(c.env.SITES, site.id, deployId, files);
  } catch (e) {
    console.error("upload failed", site.id, deployId, e);
    await deletePrefix(c.env.SITES, deployPrefix(site.id, deployId)).catch((e2) =>
      console.error("cleanup failed", e2),
    );
    throw new HttpError(500, "publish_failed");
  }

  // Strictly increasing per site so "newest first" is well-defined within one millisecond.
  const last = await c.env.DB.prepare("SELECT MAX(created_at) AS m FROM deploys WHERE site_id = ?")
    .bind(site.id)
    .first<{ m: number | null }>();
  const now = Date.now();
  const createdAt = Math.max(now, (last?.m ?? 0) + 1);
  const db = c.env.DB;
  try {
    await db.batch([
      db
        .prepare("INSERT INTO deploys (id, site_id, created_at, file_count, bytes) VALUES (?, ?, ?, ?, ?)")
        .bind(deployId, site.id, createdAt, files.length, bytes),
      db
        .prepare("UPDATE sites SET active_deploy_id = ? WHERE id = ? AND owner_id = ?")
        .bind(deployId, site.id, user.id),
      db.prepare("INSERT INTO publish_log (user_id, at) VALUES (?, ?)").bind(user.id, now),
    ]);
  } catch (e) {
    console.error("publish batch failed", site.id, deployId, e);
    await deletePrefix(c.env.SITES, deployPrefix(site.id, deployId)).catch((e2) =>
      console.error("cleanup failed", e2),
    );
    throw new HttpError(500, "publish_failed");
  }

  await prune(c.env, site.id, deployId);

  return c.json(
    {
      deploy: deployJson(
        { id: deployId, created_at: createdAt, file_count: files.length, bytes },
        deployId,
      ),
      url: siteUrl(c.env, site.slug),
    },
    201,
  );
});

publish.get("/:id/deploys", async (c) => {
  const site = await ownedSite(c.env, c.req.param("id"), c.var.user!.id);
  const { results } = await c.env.DB.prepare(
    "SELECT id, created_at, file_count, bytes FROM deploys WHERE site_id = ? ORDER BY created_at DESC, id DESC",
  )
    .bind(site.id)
    .all<DeployRow>();
  return c.json({ deploys: results.map((d) => deployJson(d, site.active_deploy_id)) });
});

publish.post("/:id/deploys/:deployId/activate", async (c) => {
  const user = c.var.user!;
  const site = await ownedSite(c.env, c.req.param("id"), user.id);
  const deploy = await c.env.DB.prepare(
    "SELECT id, created_at, file_count, bytes FROM deploys WHERE id = ? AND site_id = ?",
  )
    .bind(c.req.param("deployId"), site.id)
    .first<DeployRow>();
  if (!deploy) throw new HttpError(404, "not_found");
  await c.env.DB.prepare("UPDATE sites SET active_deploy_id = ? WHERE id = ? AND owner_id = ?")
    .bind(deploy.id, site.id, user.id)
    .run();
  return c.json({ deploy: deployJson(deploy, deploy.id) });
});
