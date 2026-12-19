import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { mediaFileName } from "@webfy/schema";
import type { MediaExt, SiteKind } from "@webfy/schema";
import type { AppEnv, Env } from "../env";
import { HttpError } from "../errors";
import { assertBuilder } from "../sites/kind";
import { MAX_UPLOAD_BYTES, mediaId, parseUpload } from "./upload";

const DEMO_MEDIA_LIMIT = 20;
const SITE_MEDIA_LIMIT = 500;
export const MEDIA_CACHE_CONTROL = "public, max-age=31536000, immutable";
const MEDIA_ID_RE = /^[a-f0-9]{24}$/;

export type MediaItem = {
  id: string;
  ext: MediaExt;
  width: number;
  height: number;
  widths: number[];
  bytes: number;
  createdAt: number;
  src: string;
};

type MediaRow = {
  id: string;
  ext: MediaExt;
  width: number;
  height: number;
  widths: string;
  bytes: number;
  created_at: number;
};

const COLUMNS = "id, ext, width, height, widths, bytes, created_at";

const mediaKey = (siteId: string, id: string, width: number, ext: MediaExt) =>
  `sites/${siteId}/media/${mediaFileName(id, width, ext)}`;

function toItem(r: MediaRow): MediaItem {
  const widths = JSON.parse(r.widths) as number[];
  return {
    id: r.id,
    ext: r.ext,
    width: r.width,
    height: r.height,
    widths,
    bytes: r.bytes,
    createdAt: r.created_at,
    src: `/media/${mediaFileName(r.id, widths[widths.length - 1]!, r.ext)}`,
  };
}

async function ownedSite(env: Env, id: string, userId: string): Promise<{ id: string; document: string; kind: SiteKind }> {
  const row = await env.DB.prepare("SELECT id, document, kind FROM sites WHERE id = ? AND owner_id = ?")
    .bind(id, userId)
    .first<{ id: string; document: string; kind: SiteKind }>();
  if (!row) throw new HttpError(404, "not_found");
  return row;
}

const findMedia = (env: Env, siteId: string, id: string) =>
  env.DB.prepare(`SELECT ${COLUMNS} FROM media WHERE site_id = ? AND id = ?`).bind(siteId, id).first<MediaRow>();

const uploadLimit = bodyLimit({
  maxSize: MAX_UPLOAD_BYTES,
  onError: () => {
    throw new HttpError(413, "media_too_large");
  },
});

export const media = new Hono<AppEnv>();

media.post("/:id/media", uploadLimit, async (c) => {
  const user = c.var.user!;
  const site = await ownedSite(c.env, c.req.param("id"), user.id);
  assertBuilder(site.kind);

  let form: FormData;
  try {
    form = await c.req.formData();
  } catch {
    throw new HttpError(400, "invalid_request");
  }
  const upload = await parseUpload(form);
  const largest = upload.files[upload.files.length - 1]!;
  const id = await mediaId(largest.bytes);

  // Re-uploading identical bytes is not a new image, so it does not count against the quota.
  const existing = await findMedia(c.env, site.id, id);
  if (existing) return c.json({ media: toItem(existing) }, 200);

  // Fast path only: the conditional INSERT below is the authority on the quota.
  const limit = user.isDemo ? DEMO_MEDIA_LIMIT : SITE_MEDIA_LIMIT;
  const countSql = user.isDemo
    ? "SELECT COUNT(*) AS n FROM media WHERE site_id IN (SELECT id FROM sites WHERE owner_id = ?)"
    : "SELECT COUNT(*) AS n FROM media WHERE site_id = ?";
  const countBind = user.isDemo ? user.id : site.id;
  const count = await c.env.DB.prepare(countSql).bind(countBind).first<{ n: number }>();
  if ((count?.n ?? 0) >= limit) throw new HttpError(403, "media_limit");

  const keys = upload.files.map((f) => mediaKey(site.id, id, f.width, upload.ext));
  const removeWritten = () => c.env.SITES.delete(keys).catch((err) => console.error("media: cleanup failed", err));
  const puts = await Promise.allSettled(
    upload.files.map((f, i) =>
      c.env.SITES.put(keys[i]!, f.bytes, {
        httpMetadata: { contentType: upload.contentType, cacheControl: MEDIA_CACHE_CONTROL },
        // Content-addressed: an existing key holds the same bytes, so a null result (precondition failed) is fine.
        onlyIf: new Headers({ "If-None-Match": "*" }),
      }),
    ),
  );
  const failed = puts.find((r) => r.status === "rejected");
  if (failed) {
    await removeWritten();
    throw (failed as PromiseRejectedResult).reason;
  }

  const row: MediaRow = {
    id,
    ext: upload.ext,
    width: upload.width,
    height: upload.height,
    widths: JSON.stringify(upload.files.map((f) => f.width)),
    bytes: upload.files.reduce((n, f) => n + f.bytes.length, 0),
    created_at: Date.now(),
  };
  let inserted: boolean;
  try {
    const res = await c.env.DB.prepare(
      `INSERT INTO media (site_id, ${COLUMNS})
       SELECT ?, ?, ?, ?, ?, ?, ?, ?
       WHERE NOT EXISTS (SELECT 1 FROM media WHERE site_id = ? AND id = ?)
         AND (SELECT COUNT(*) FROM media WHERE ${user.isDemo ? "site_id IN (SELECT id FROM sites WHERE owner_id = ?)" : "site_id = ?"}) < ?`,
    )
      .bind(
        site.id, row.id, row.ext, row.width, row.height, row.widths, row.bytes, row.created_at,
        site.id, row.id,
        countBind, limit,
      )
      .run();
    inserted = res.meta.changes > 0;
  } catch (err) {
    await removeWritten();
    throw err;
  }
  if (!inserted) {
    // A concurrent upload of the same bytes won the insert; its objects are the ones just
    // (re)written with identical content, so they must stay.
    const winner = await findMedia(c.env, site.id, id);
    if (winner) return c.json({ media: toItem(winner) }, 200);
    // Quota filled by a parallel upload: nothing points at the objects just written.
    await removeWritten();
    throw new HttpError(403, "media_limit");
  }
  return c.json({ media: toItem(row) }, 201);
});

media.get("/:id/media", async (c) => {
  const site = await ownedSite(c.env, c.req.param("id"), c.var.user!.id);
  const { results } = await c.env.DB.prepare(
    `SELECT ${COLUMNS} FROM media WHERE site_id = ? ORDER BY created_at DESC, id`,
  )
    .bind(site.id)
    .all<MediaRow>();
  return c.json({ media: results.map(toItem) });
});

media.delete("/:id/media/:mediaId", async (c) => {
  const site = await ownedSite(c.env, c.req.param("id"), c.var.user!.id);
  const id = c.req.param("mediaId");
  if (!MEDIA_ID_RE.test(id)) throw new HttpError(404, "not_found");
  const row = await findMedia(c.env, site.id, id);
  if (!row) throw new HttpError(404, "not_found");
  // The in-use check reads the live document inside the DELETE, so a save between check and delete cannot slip through.
  const res = await c.env.DB.prepare(
    `DELETE FROM media WHERE site_id = ? AND id = ?
       AND NOT EXISTS (SELECT 1 FROM sites WHERE id = ? AND instr(document, ?) > 0)`,
  )
    .bind(site.id, id, site.id, `/media/${id}-`)
    .run();
  if (res.meta.changes === 0) {
    if (await findMedia(c.env, site.id, id)) throw new HttpError(409, "media_in_use");
    throw new HttpError(404, "not_found");
  }
  // Row first: orphaned objects are harmless, a row without objects is not.
  const widths = JSON.parse(row.widths) as number[];
  await c.env.SITES.delete(widths.map((w) => mediaKey(site.id, id, w, row.ext))).catch((err) =>
    console.error("media: object delete failed", err),
  );
  return c.body(null, 204);
});
