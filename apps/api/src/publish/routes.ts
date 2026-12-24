import { Hono } from "hono";
import { renderSite, validateForPublish } from "@webfy/renderer";
import type { SiteKind } from "@webfy/schema";
import type { AppEnv, Env } from "../env";
import { HttpError } from "../errors";
import { assertBuilder } from "../sites/kind";
import { loadFonts } from "./fonts";
import { deletePrefix, deployPrefix, putDeployFiles, siteUrl } from "./storage";

const KEEP_DEPLOYS = 10;
const DEMO_PUBLISH_LIMIT = 10;
const HOUR_MS = 60 * 60 * 1000;
const encoder = new TextEncoder();

type DeployRow = { id: string; created_at: number; file_count: number; bytes: number };
type SiteRow = { id: string; slug: string; document: string; active_deploy_id: string | null; kind: SiteKind };

const deployJson = (d: DeployRow, activeId: string | null) => ({
  id: d.id,
  createdAt: d.created_at,
  fileCount: d.file_count,
  bytes: d.bytes,
  active: d.id === activeId,
});

async function ownedSite(env: Env, id: string, userId: string): Promise<SiteRow> {
  const row = await env.DB.prepare(
    "SELECT id, slug, document, active_deploy_id, kind FROM sites WHERE id = ? AND owner_id = ?",
  )
    .bind(id, userId)
    .first<SiteRow>();
  if (!row) throw new HttpError(404, "not_found");
  return row;
}

/** Keep the newest `keep` deploys plus whichever deploy is active right now. Never throws. */
export async function prune(env: Env, siteId: string, keep: number): Promise<void> {
  try {
    const { results } = await env.DB.prepare(
      "SELECT id FROM deploys WHERE site_id = ? ORDER BY created_at DESC, id DESC",
    )
      .bind(siteId)
      .all<{ id: string }>();
    for (const { id } of results.slice(keep)) {
      try {
        // The row goes first, and the guard reads the active deploy in the same statement, so a
        // Restore that lands mid-prune cannot lose its files. Orphaned objects are harmless; a row
        // pointing at no files is not.
        const del = await env.DB.prepare(
          `DELETE FROM deploys WHERE id = ? AND site_id = ?
             AND id NOT IN (SELECT active_deploy_id FROM sites WHERE id = ? AND active_deploy_id IS NOT NULL)`,
        )
          .bind(id, siteId, siteId)
          .run();
        if ((del.meta.changes ?? 0) === 0) continue;
        await deletePrefix(env.SITES, deployPrefix(siteId, id));
      } catch (e) {
        console.error("prune failed", siteId, id, e);
      }
    }
  } catch (e) {
    console.error("prune failed", siteId, e);
  }
}

/** Mounted inside `sites` (src/sites/routes.ts), which already applies `requireUser` once per request. */
export const publish = new Hono<AppEnv>();

/**
 * Render, upload, record and activate a deploy, then prune old ones. Callers own authorization and
 * rate limiting: `guard` runs after validation and before any work (the demo limit uses it), and
 * `logUserId` adds the publish_log row to the same batch as the deploy.
 */
export async function publishSite(
  env: Env,
  site: { id: string; slug: string; document: string },
  opts: {
    isDemo: boolean;
    logUserId?: string;
    guard?: () => Promise<void>;
    /** Only activate if the site's active deploy is still this one; otherwise throw 409 "superseded". */
    expectActive?: string;
  },
): Promise<{ deployId: string; createdAt: number; fileCount: number; bytes: number }> {
  const valid = validateForPublish(JSON.parse(site.document));
  if (!valid.ok) throw new HttpError(422, "invalid_site", { errors: valid.errors });

  await opts.guard?.();

  let fontBytes: (file: string) => Uint8Array;
  try {
    fontBytes = await loadFonts(env, valid.doc);
  } catch (e) {
    console.error("fonts failed", site.id, e);
    throw new HttpError(500, "publish_failed");
  }

  const files = renderSite(valid.doc, { isDemo: opts.isDemo, fontBytes, siteUrl: siteUrl(env, site.slug) });
  const deployId = crypto.randomUUID();
  const bytes = files.reduce(
    (n, f) => n + (typeof f.body === "string" ? encoder.encode(f.body).byteLength : f.body.byteLength),
    0,
  );

  try {
    await putDeployFiles(env.SITES, site.id, deployId, files);
  } catch (e) {
    console.error("upload failed", site.id, deployId, e);
    await deletePrefix(env.SITES, deployPrefix(site.id, deployId)).catch((e2) =>
      console.error("cleanup failed", e2),
    );
    throw new HttpError(500, "publish_failed");
  }

  // Strictly increasing per site so "newest first" is well-defined within one millisecond.
  const last = await env.DB.prepare("SELECT MAX(created_at) AS m FROM deploys WHERE site_id = ?")
    .bind(site.id)
    .first<{ m: number | null }>();
  const now = Date.now();
  const createdAt = Math.max(now, (last?.m ?? 0) + 1);
  const db = env.DB;
  let results: D1Result[];
  try {
    results = await db.batch([
      db
        .prepare("INSERT INTO deploys (id, site_id, created_at, file_count, bytes, document) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(deployId, site.id, createdAt, files.length, bytes, site.document),
      // Callers of publishSite must have checked that they may publish this site.
      opts.expectActive !== undefined
        ? db
            .prepare("UPDATE sites SET active_deploy_id = ? WHERE id = ? AND active_deploy_id = ?")
            .bind(deployId, site.id, opts.expectActive)
        : db.prepare("UPDATE sites SET active_deploy_id = ? WHERE id = ?").bind(deployId, site.id),
      ...(opts.logUserId
        ? [db.prepare("INSERT INTO publish_log (user_id, at) VALUES (?, ?)").bind(opts.logUserId, now)]
        : []),
    ]);
  } catch (e) {
    console.error("publish batch failed", site.id, deployId, e);
    await deletePrefix(env.SITES, deployPrefix(site.id, deployId)).catch((e2) =>
      console.error("cleanup failed", e2),
    );
    throw new HttpError(500, "publish_failed");
  }

  if (opts.expectActive !== undefined && (results[1]?.meta.changes ?? 0) === 0) {
    // Someone published or restored since the caller read the active deploy; do not undo that.
    // Same guard as prune: never delete a row the site points at, and only remove files if the row went.
    try {
      const del = await db
        .prepare(
          `DELETE FROM deploys WHERE id = ? AND site_id = ?
             AND id NOT IN (SELECT active_deploy_id FROM sites WHERE id = ? AND active_deploy_id IS NOT NULL)`,
        )
        .bind(deployId, site.id, site.id)
        .run();
      if ((del.meta.changes ?? 0) > 0) {
        await deletePrefix(env.SITES, deployPrefix(site.id, deployId));
      }
    } catch (e2) {
      console.error("superseded cleanup failed", e2);
    }
    throw new HttpError(409, "superseded");
  }

  await prune(env, site.id, KEEP_DEPLOYS);
  return { deployId, createdAt, fileCount: files.length, bytes };
}

publish.post("/:id/publish", async (c) => {
  const user = c.var.user!;
  const site = await ownedSite(c.env, c.req.param("id"), user.id);
  assertBuilder(site.kind);

  const d = await publishSite(c.env, site, {
    isDemo: user.isDemo,
    logUserId: user.id,
    guard: async () => {
      if (!user.isDemo) return;
      const recent = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM publish_log WHERE user_id = ? AND at > ?")
        .bind(user.id, Date.now() - HOUR_MS)
        .first<{ n: number }>();
      if ((recent?.n ?? 0) >= DEMO_PUBLISH_LIMIT) throw new HttpError(429, "too_many_publishes");
    },
  });

  return c.json(
    {
      deploy: deployJson(
        { id: d.deployId, created_at: d.createdAt, file_count: d.fileCount, bytes: d.bytes },
        d.deployId,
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
  const deployId = c.req.param("deployId");
  // The existence check and the switch are one statement, so a deploy pruned in between cannot become active.
  const res = await c.env.DB.prepare(
    `UPDATE sites SET active_deploy_id = ? WHERE id = ? AND owner_id = ?
       AND EXISTS (SELECT 1 FROM deploys WHERE id = ? AND site_id = ?)`,
  )
    .bind(deployId, site.id, user.id, deployId, site.id)
    .run();
  if (res.meta.changes === 0) throw new HttpError(404, "not_found");
  const deploy = await c.env.DB.prepare(
    "SELECT id, created_at, file_count, bytes FROM deploys WHERE id = ? AND site_id = ?",
  )
    .bind(deployId, site.id)
    .first<DeployRow>();
  if (!deploy) throw new HttpError(404, "not_found");
  return c.json({ deploy: deployJson(deploy, deploy.id) });
});
