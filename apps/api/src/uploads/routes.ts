import { Hono } from "hono";
import { z } from "zod";
import {
  UPLOAD_KEEP_DEPLOYS,
  UPLOAD_MAX_BYTES,
  UPLOAD_MAX_FILE_BYTES,
  UPLOAD_MAX_FILES,
  UPLOAD_PENDING_TTL_MS,
  uploadContentType,
  validateUploadPath,
} from "@webfy/schema";
import type { SiteKind } from "@webfy/schema";
import type { AppEnv, Env } from "../env";
import { HttpError } from "../errors";
import { prune } from "../publish/routes";
import { deletePrefix, deployPrefix, siteUrl } from "../publish/storage";

type SiteRow = { id: string; slug: string; kind: SiteKind };
type DeployRow = { id: string; created_at: number; file_count: number; bytes: number };

const finishSchema = z.object({ spa: z.boolean().optional() });

/** Auth is applied by the parent router; then: demo → owned site → upload kind. */
async function uploadSite(env: Env, user: { id: string; isDemo: boolean }, siteId: string): Promise<SiteRow> {
  if (user.isDemo) throw new HttpError(403, "demo_limit");
  const row = await env.DB.prepare("SELECT id, slug, kind FROM sites WHERE id = ? AND owner_id = ?")
    .bind(siteId, user.id)
    .first<SiteRow>();
  if (!row) throw new HttpError(404, "not_found");
  if (row.kind !== "upload") throw new HttpError(409, "not_upload_site");
  return row;
}

/** Mounted inside `sites` (src/sites/routes.ts), which already applies `requireUser`. */
export const uploads = new Hono<AppEnv>();

uploads.post("/:id/uploads", async (c) => {
  const site = await uploadSite(c.env, c.var.user!, c.req.param("id"));
  // A new upload replaces any unfinished one (a second tab or a reload mid-upload).
  const { results: old } = await c.env.DB.prepare("SELECT id FROM uploads WHERE site_id = ?")
    .bind(site.id)
    .all<{ id: string }>();
  for (const { id } of old) {
    // Row first: once it is gone no PUT can reserve into it and finish answers 404.
    const del = await c.env.DB.prepare("DELETE FROM uploads WHERE id = ? AND site_id = ?").bind(id, site.id).run();
    if ((del.meta.changes ?? 0) > 0) await deletePrefix(c.env.SITES, deployPrefix(site.id, id));
  }
  const id = crypto.randomUUID();
  await c.env.DB.prepare("INSERT INTO uploads (id, site_id, created_at) VALUES (?, ?, ?)")
    .bind(id, site.id, Date.now())
    .run();
  return c.json({ upload: { id } }, 201);
});

uploads.put("/:id/uploads/:uploadId/file", async (c) => {
  const site = await uploadSite(c.env, c.var.user!, c.req.param("id"));
  const uploadId = c.req.param("uploadId");

  const type = (c.req.header("Content-Type") ?? "").toLowerCase();
  if (!type.startsWith("application/octet-stream")) throw new HttpError(415, "unsupported_media_type");

  const path = c.req.query("path") ?? "";
  const valid = validateUploadPath(path);
  if (!valid.ok) throw new HttpError(400, "invalid_path", { reason: valid.reason });
  const contentType = uploadContentType(path)!;

  const lengthHeader = c.req.header("Content-Length");
  if (lengthHeader === undefined || !/^\d+$/.test(lengthHeader)) throw new HttpError(411, "length_required");
  const length = Number(lengthHeader);
  if (length > UPLOAD_MAX_FILE_BYTES) throw new HttpError(413, "file_too_large");

  const now = Date.now();
  const reserve = await c.env.DB.prepare(
    `UPDATE uploads SET file_count = file_count + 1, bytes = bytes + ?1
       WHERE id = ?2 AND site_id = ?3 AND created_at > ?4 AND file_count < ?5 AND bytes + ?1 <= ?6`,
  )
    .bind(length, uploadId, site.id, now - UPLOAD_PENDING_TTL_MS, UPLOAD_MAX_FILES, UPLOAD_MAX_BYTES)
    .run();
  if ((reserve.meta.changes ?? 0) === 0) {
    const row = await c.env.DB.prepare("SELECT file_count, created_at FROM uploads WHERE id = ? AND site_id = ?")
      .bind(uploadId, site.id)
      .first<{ file_count: number; created_at: number }>();
    if (!row || row.created_at <= now - UPLOAD_PENDING_TTL_MS) throw new HttpError(404, "not_found");
    if (row.file_count >= UPLOAD_MAX_FILES) throw new HttpError(413, "too_many_files");
    throw new HttpError(413, "upload_too_large");
  }

  const release = () =>
    c.env.DB.prepare("UPDATE uploads SET file_count = file_count - 1, bytes = bytes - ? WHERE id = ? AND site_id = ?")
      .bind(length, uploadId, site.id)
      .run()
      .catch((e) => console.error("upload release failed", site.id, uploadId, e));

  // The stream is cut to exactly the declared length: a body that is shorter or longer fails the
  // put, so the reserved bytes always match what is stored.
  let body: ReadableStream | string = "";
  const raw = c.req.raw.body;
  if (length > 0) {
    if (raw === null) {
      await release();
      throw new HttpError(411, "length_required");
    }
    const fixed = new FixedLengthStream(length);
    // Not awaited alongside the put: a pipe error also errors the readable side, which fails the
    // put; awaiting both could hang or double-report. The pipe's own rejection is only logged.
    raw.pipeTo(fixed.writable).catch((e) => console.warn("upload pipe failed", site.id, uploadId, path, e));
    body = fixed.readable;
  }

  let stored: R2Object | null;
  try {
    stored = await c.env.SITES.put(deployPrefix(site.id, uploadId) + path, body, {
      httpMetadata: { contentType },
      onlyIf: new Headers({ "If-None-Match": "*" }),
    });
  } catch (e) {
    console.error("upload put failed", site.id, uploadId, path, e);
    await release();
    throw new HttpError(500, "upload_failed");
  }
  if (stored === null) {
    await release();
    throw new HttpError(409, "duplicate_path");
  }
  return c.body(null, 204);
});

uploads.post("/:id/uploads/:uploadId/finish", async (c) => {
  const site = await uploadSite(c.env, c.var.user!, c.req.param("id"));
  const uploadId = c.req.param("uploadId");
  const { spa = false } = finishSchema.parse(await c.req.json());
  const db = c.env.DB;

  const live = Date.now() - UPLOAD_PENDING_TTL_MS;
  const pending = await db.prepare("SELECT 1 AS x FROM uploads WHERE id = ? AND site_id = ? AND created_at > ?")
    .bind(uploadId, site.id, live)
    .first();
  if (!pending) throw new HttpError(404, "not_found");
  const prefix = deployPrefix(site.id, uploadId);
  if (!(await c.env.SITES.head(prefix + "index.html"))) throw new HttpError(422, "missing_index");

  // One transaction. Every write is conditional on the pending row still existing (and the site
  // still existing), so a discarded, cancelled or already-finished upload — or a deleted site —
  // changes nothing. The INSERT copies the counters from the pending row in the same statement and
  // computes a created_at strictly greater than the site's newest deploy.
  const now = Date.now();
  const results = await db.batch([
    db
      .prepare(
        `INSERT INTO deploys (id, site_id, created_at, file_count, bytes, document, spa)
           SELECT u.id, u.site_id,
                  MAX(?1, COALESCE((SELECT MAX(created_at) FROM deploys WHERE site_id = ?2), 0) + 1),
                  u.file_count, u.bytes, NULL, ?3
             FROM uploads u
            WHERE u.id = ?4 AND u.site_id = ?2 AND u.created_at > ?5
              AND EXISTS (SELECT 1 FROM sites WHERE id = ?2)`,
      )
      .bind(now, site.id, spa ? 1 : 0, uploadId, live),
    db
      .prepare(
        `UPDATE sites SET active_deploy_id = ?1, updated_at = ?2
           WHERE id = ?3 AND EXISTS (SELECT 1 FROM uploads WHERE id = ?1 AND site_id = ?3 AND created_at > ?4)`,
      )
      .bind(uploadId, now, site.id, live),
    // An expired row is left for the cleanup job, which also removes its files.
    db.prepare("DELETE FROM uploads WHERE id = ? AND site_id = ? AND created_at > ?").bind(uploadId, site.id, live),
    db
      .prepare("SELECT id, created_at, file_count, bytes FROM deploys WHERE id = ? AND site_id = ?")
      .bind(uploadId, site.id),
  ]);
  if ((results[0]!.meta.changes ?? 0) === 0) throw new HttpError(404, "not_found");
  const deploy = (results[3]!.results as DeployRow[])[0]!;

  await prune(c.env, site.id, UPLOAD_KEEP_DEPLOYS);
  return c.json(
    {
      deploy: {
        id: deploy.id,
        createdAt: deploy.created_at,
        fileCount: deploy.file_count,
        bytes: deploy.bytes,
        active: true,
      },
      url: siteUrl(c.env, site.slug),
    },
    201,
  );
});

uploads.delete("/:id/uploads/:uploadId", async (c) => {
  const site = await uploadSite(c.env, c.var.user!, c.req.param("id"));
  const uploadId = c.req.param("uploadId");
  // Only a pending upload's prefix is removed: an id that is not a pending upload (e.g. a deploy id) is 404.
  const del = await c.env.DB.prepare("DELETE FROM uploads WHERE id = ? AND site_id = ?").bind(uploadId, site.id).run();
  if ((del.meta.changes ?? 0) === 0) throw new HttpError(404, "not_found");
  await deletePrefix(c.env.SITES, deployPrefix(site.id, uploadId));
  return c.body(null, 204);
});
