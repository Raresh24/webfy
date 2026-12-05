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
  // With `before`: the id of the last row of the previous page, to break ties on created_at.
  beforeId: z.string().min(1).max(100).optional(),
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
  const { before, beforeId, limit } = listQuery.parse(c.req.query());
  // Keyset paging on (created_at, id): rows sharing a created_at across a page boundary are not skipped.
  // Without `beforeId` (or without `before`) the cursor is just `created_at < before`.
  const where =
    before === undefined
      ? { sql: "", args: [] as (string | number)[] }
      : beforeId === undefined
        ? { sql: " AND created_at < ?", args: [before] }
        : { sql: " AND (created_at < ? OR (created_at = ? AND id < ?))", args: [before, before, beforeId] };
  const { results } = await c.env.DB.prepare(
    `SELECT id, page, name, email, message, created_at FROM form_submissions
     WHERE site_id = ?${where.sql}
     ORDER BY created_at DESC, id DESC LIMIT ?`,
  )
    .bind(siteId, ...where.args, limit)
    .all<SubmissionRow>();
  const submissions = results.map(toSubmission);
  const last = submissions.length === limit ? submissions[submissions.length - 1]! : null;
  return c.json({ submissions, nextBefore: last?.createdAt ?? null, nextBeforeId: last?.id ?? null });
});

forms.delete("/:id/submissions/:submissionId", async (c) => {
  const siteId = await ownedSiteId(c.env, c.req.param("id"), c.var.user!.id);
  const res = await c.env.DB.prepare("DELETE FROM form_submissions WHERE site_id = ? AND id = ?")
    .bind(siteId, c.req.param("submissionId"))
    .run();
  if (res.meta.changes === 0) throw new HttpError(404, "not_found");
  return c.body(null, 204);
});
