import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv, Env } from "../env";
import { HttpError } from "../errors";

export type Submission = {
  id: string;
  page: string;
  name: string;
  email: string;
  message: string;
  createdAt: number;
};

type SubmissionRow = {
  id: string;
  page: string;
  name: string;
  email: string;
  message: string;
  created_at: number;
};

const DEFAULT_LIMIT = 50;

// ZodError is mapped to 400 invalid_request by the app error handler.
const listQuery = z.object({
  before: z.coerce.number().int().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(DEFAULT_LIMIT),
});

const toSubmission = (r: SubmissionRow): Submission => ({
  id: r.id,
  page: r.page,
  name: r.name,
  email: r.email,
  message: r.message,
  createdAt: r.created_at,
});

async function ownedSiteId(env: Env, id: string, userId: string): Promise<string> {
  const row = await env.DB.prepare("SELECT id FROM sites WHERE id = ? AND owner_id = ?")
    .bind(id, userId)
    .first<{ id: string }>();
  if (!row) throw new HttpError(404, "not_found");
  return row.id;
}

export const forms = new Hono<AppEnv>();

forms.get("/:id/submissions", async (c) => {
  const siteId = await ownedSiteId(c.env, c.req.param("id"), c.var.user!.id);
  const { before, limit } = listQuery.parse(c.req.query());
  // Pages by `created_at < before`, so rows sharing the exact boundary timestamp could be skipped.
  // Ids are random UUIDs and a same-millisecond collision across a page boundary is negligible; accepted.
  const { results } = await c.env.DB.prepare(
    `SELECT id, page, name, email, message, created_at FROM form_submissions
     WHERE site_id = ?${before === undefined ? "" : " AND created_at < ?"}
     ORDER BY created_at DESC, id DESC LIMIT ?`,
  )
    .bind(...(before === undefined ? [siteId, limit] : [siteId, before, limit]))
    .all<SubmissionRow>();
  const submissions = results.map(toSubmission);
  const nextBefore = submissions.length === limit ? submissions[submissions.length - 1]!.createdAt : null;
  return c.json({ submissions, nextBefore });
});

forms.delete("/:id/submissions/:submissionId", async (c) => {
  const siteId = await ownedSiteId(c.env, c.req.param("id"), c.var.user!.id);
  const res = await c.env.DB.prepare("DELETE FROM form_submissions WHERE site_id = ? AND id = ?")
    .bind(siteId, c.req.param("submissionId"))
    .run();
  if (res.meta.changes === 0) throw new HttpError(404, "not_found");
  return c.body(null, 204);
});
