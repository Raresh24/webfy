import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import { SiteDocumentSchema, SiteNameSchema, UPLOAD_SITES_PER_USER, validateSlug } from "@webfy/schema";
import { TEMPLATE_IDS, createSiteFromTemplate } from "@webfy/renderer";
import type { SiteDocument, SiteKind } from "@webfy/schema";
import type { AppEnv, Env } from "../env";
import { HttpError } from "../errors";
import { requireUser } from "../auth/session";
import { assertBuilder } from "./kind";
import { forms } from "../forms/routes";
import { media } from "../media/routes";
import { publish } from "../publish/routes";
import { uploads } from "../uploads/routes";
import { deletePrefix, siteUrl } from "../publish/storage";

export type SiteSummary = {
  id: string;
  slug: string;
  name: string;
  updatedAt: number;
  url: string;
  publishedAt: number | null;
  messageCount: number;
  kind: SiteKind;
};

type SiteRow = {
  id: string;
  slug: string;
  name: string;
  document: string;
  updated_at: number;
  published_at?: number | null;
  message_count?: number;
  kind?: SiteKind;
};

const createSchema = z.object({
  name: SiteNameSchema,
  slug: z.string().optional(),
  template: z.enum(TEMPLATE_IDS).default("starter"),
  kind: z.enum(["builder", "upload"]).default("builder"),
});

const slugSchema = z.object({ slug: z.string() });

const updateSchema = z.object({
  document: SiteDocumentSchema,
  baseUpdatedAt: z.number().int(),
});

const summary = (env: Env, r: SiteRow): SiteSummary => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  updatedAt: r.updated_at,
  url: siteUrl(env, r.slug),
  publishedAt: r.published_at ?? null,
  messageCount: r.message_count ?? 0,
  kind: r.kind ?? "builder",
});

const isUniqueViolation = (e: unknown): boolean =>
  e instanceof Error && /UNIQUE constraint failed/i.test(`${e.message} ${String(e.cause ?? "")}`);

export const sites = new Hono<AppEnv>();
sites.use("*", requireUser);

sites.post("/", async (c) => {
  const user = c.var.user!;
  const { name, slug: given, template, kind } = createSchema.parse(await c.req.json());

  if (kind === "upload") {
    if (user.isDemo) throw new HttpError(403, "demo_limit");
    const n = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM sites WHERE owner_id = ? AND kind = 'upload'")
      .bind(user.id)
      .first<{ n: number }>();
    if ((n?.n ?? 0) >= UPLOAD_SITES_PER_USER) throw new HttpError(403, "upload_site_limit");
  }

  let slug: string;
  if (user.isDemo) {
    const existing = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM sites WHERE owner_id = ?")
      .bind(user.id)
      .first<{ n: number }>();
    if ((existing?.n ?? 0) >= 1) throw new HttpError(403, "demo_limit");
    slug = `demo-${user.id.replace(/-/g, "").slice(0, 8)}`;
  } else {
    if (given === undefined) throw new HttpError(400, "invalid_request");
    const v = validateSlug(given, { isDemo: false });
    if (!v.ok) throw new HttpError(400, "invalid_slug", { reason: v.reason });
    slug = given;
  }

  const id = crypto.randomUUID();
  const now = Date.now();
  // Upload sites keep a parseable blank document so nothing that reads sites.document breaks.
  const document = createSiteFromTemplate(kind === "upload" ? "blank" : template, name);
  try {
    await c.env.DB.prepare(
      "INSERT INTO sites (id, owner_id, slug, name, document, updated_at, created_at, kind) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    )
      .bind(id, user.id, slug, name, JSON.stringify(document), now, now, kind)
      .run();
  } catch (e) {
    if (isUniqueViolation(e)) throw new HttpError(409, "slug_taken");
    throw e;
  }
  return c.json({ site: { ...summary(c.env, { id, slug, name, document: "", updated_at: now, kind }), document } }, 201);
});

sites.get("/", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT s.id, s.slug, s.name, s.kind, s.updated_at, d.created_at AS published_at, (SELECT COUNT(*) FROM form_submissions f WHERE f.site_id = s.id) AS message_count FROM sites s LEFT JOIN deploys d ON d.id = s.active_deploy_id WHERE s.owner_id = ? ORDER BY s.updated_at DESC, s.created_at DESC, s.id",
  )
    .bind(c.var.user!.id)
    .all<SiteRow>();
  return c.json({ sites: results.map((r) => summary(c.env, r)) });
});

sites.get("/:id", async (c) => {
  const row = await c.env.DB.prepare(
    "SELECT s.id, s.slug, s.name, s.kind, s.document, s.updated_at, d.created_at AS published_at, (SELECT COUNT(*) FROM form_submissions f WHERE f.site_id = s.id) AS message_count FROM sites s LEFT JOIN deploys d ON d.id = s.active_deploy_id WHERE s.id = ? AND s.owner_id = ?",
  )
    .bind(c.req.param("id"), c.var.user!.id)
    .first<SiteRow>();
  if (!row) throw new HttpError(404, "not_found");
  const document = JSON.parse(row.document) as SiteDocument;
  return c.json({ site: { ...summary(c.env, row), document } });
});

sites.patch("/:id/slug", async (c) => {
  const user = c.var.user!;
  if (user.isDemo) throw new HttpError(403, "demo_limit");
  const { slug } = slugSchema.parse(await c.req.json());
  const v = validateSlug(slug, { isDemo: false });
  if (!v.ok) throw new HttpError(400, "invalid_slug", { reason: v.reason });
  const id = c.req.param("id");
  const row = await c.env.DB.prepare(
    "SELECT s.id, s.slug, s.name, s.kind, s.updated_at, d.created_at AS published_at, (SELECT COUNT(*) FROM form_submissions f WHERE f.site_id = s.id) AS message_count FROM sites s LEFT JOIN deploys d ON d.id = s.active_deploy_id WHERE s.id = ? AND s.owner_id = ?",
  )
    .bind(id, user.id)
    .first<SiteRow>();
  if (!row) throw new HttpError(404, "not_found");
  if (row.slug === slug) return c.json({ site: summary(c.env, row) });
  try {
    await c.env.DB.prepare("UPDATE sites SET slug = ? WHERE id = ? AND owner_id = ?").bind(slug, id, user.id).run();
  } catch (e) {
    if (isUniqueViolation(e)) throw new HttpError(409, "slug_taken");
    throw e;
  }
  return c.json({ site: summary(c.env, { ...row, slug }) });
});

const documentLimit = bodyLimit({
  maxSize: 512 * 1024,
  onError: () => {
    throw new HttpError(413, "document_too_large");
  },
});

sites.put("/:id", documentLimit, async (c) => {
  const userId = c.var.user!.id;
  const id = c.req.param("id");
  const { document, baseUpdatedAt } = updateSchema.parse(await c.req.json());
  const k = await c.env.DB.prepare("SELECT kind FROM sites WHERE id = ? AND owner_id = ?")
    .bind(id, userId)
    .first<{ kind: SiteKind }>();
  if (!k) throw new HttpError(404, "not_found");
  assertBuilder(k.kind);
  const updatedAt = Math.max(Date.now(), baseUpdatedAt + 1);
  const res = await c.env.DB.prepare(
    "UPDATE sites SET document = ?, name = ?, updated_at = ? WHERE id = ? AND owner_id = ? AND updated_at = ?",
  )
    .bind(JSON.stringify(document), document.name, updatedAt, id, userId, baseUpdatedAt)
    .run();
  if (res.meta.changes === 0) {
    const exists = await c.env.DB.prepare("SELECT 1 AS x FROM sites WHERE id = ? AND owner_id = ?")
      .bind(id, userId)
      .first();
    throw new HttpError(exists ? 409 : 404, exists ? "conflict" : "not_found");
  }
  return c.json({ updatedAt });
});

sites.delete("/:id", async (c) => {
  const id = c.req.param("id");
  const userId = c.var.user!.id;
  const owned = await c.env.DB.prepare("SELECT 1 AS x FROM sites WHERE id = ? AND owner_id = ?")
    .bind(id, userId)
    .first();
  if (!owned) throw new HttpError(404, "not_found");
  // Objects first: if this fails the site row remains and the delete can be retried.
  await deletePrefix(c.env.SITES, `sites/${id}/`);
  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM deploys WHERE site_id = ?").bind(id),
    c.env.DB.prepare("DELETE FROM uploads WHERE site_id = ?").bind(id),
    c.env.DB.prepare("DELETE FROM media WHERE site_id = ?").bind(id),
    c.env.DB.prepare("DELETE FROM form_submissions WHERE site_id = ?").bind(id),
    c.env.DB.prepare("DELETE FROM sites WHERE id = ? AND owner_id = ?").bind(id, userId),
  ]);
  return c.body(null, 204);
});

// Publish, deploy, media, upload and form submission routes share this router so the session lookup runs once per request.
sites.route("/", publish);
sites.route("/", media);
sites.route("/", forms);
sites.route("/", uploads);
