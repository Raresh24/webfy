import { Hono } from "hono";
import { z } from "zod";
import { SiteDocumentSchema, SiteNameSchema, createEmptySite, validateSlug } from "@webfy/schema";
import type { SiteDocument } from "@webfy/schema";
import type { AppEnv } from "../env";
import { HttpError } from "../errors";
import { requireUser } from "../auth/session";

export type SiteSummary = { id: string; slug: string; name: string; updatedAt: number };

type SiteRow = {
  id: string;
  slug: string;
  name: string;
  document: string;
  updated_at: number;
};

const createSchema = z.object({
  name: SiteNameSchema,
  slug: z.string().optional(),
});

const updateSchema = z.object({
  document: SiteDocumentSchema,
  baseUpdatedAt: z.number().int(),
});

const summary = (r: SiteRow): SiteSummary => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  updatedAt: r.updated_at,
});

const isUniqueViolation = (e: unknown): boolean =>
  e instanceof Error && /UNIQUE constraint failed/i.test(`${e.message} ${String(e.cause ?? "")}`);

export const sites = new Hono<AppEnv>();
sites.use("*", requireUser);

sites.post("/", async (c) => {
  const user = c.var.user!;
  const { name, slug: given } = createSchema.parse(await c.req.json());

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
  const document = createEmptySite(name);
  try {
    await c.env.DB.prepare(
      "INSERT INTO sites (id, owner_id, slug, name, document, updated_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
      .bind(id, user.id, slug, name, JSON.stringify(document), now, now)
      .run();
  } catch (e) {
    if (isUniqueViolation(e)) throw new HttpError(409, "slug_taken");
    throw e;
  }
  return c.json({ site: { id, slug, name, updatedAt: now, document } }, 201);
});

sites.get("/", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT id, slug, name, updated_at FROM sites WHERE owner_id = ? ORDER BY updated_at DESC, created_at DESC, id",
  )
    .bind(c.var.user!.id)
    .all<SiteRow>();
  return c.json({ sites: results.map(summary) });
});

sites.get("/:id", async (c) => {
  const row = await c.env.DB.prepare(
    "SELECT id, slug, name, document, updated_at FROM sites WHERE id = ? AND owner_id = ?",
  )
    .bind(c.req.param("id"), c.var.user!.id)
    .first<SiteRow>();
  if (!row) throw new HttpError(404, "not_found");
  const document = JSON.parse(row.document) as SiteDocument;
  return c.json({ site: { ...summary(row), document } });
});

sites.put("/:id", async (c) => {
  const userId = c.var.user!.id;
  const id = c.req.param("id");
  const { document, baseUpdatedAt } = updateSchema.parse(await c.req.json());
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
  const res = await c.env.DB.prepare("DELETE FROM sites WHERE id = ? AND owner_id = ?")
    .bind(c.req.param("id"), c.var.user!.id)
    .run();
  if (res.meta.changes === 0) throw new HttpError(404, "not_found");
  return c.body(null, 204);
});
