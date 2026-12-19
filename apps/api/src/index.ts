import { Hono } from "hono";
import { cors } from "hono/cors";
import type { AppEnv, Env } from "./env";
import { admin } from "./admin/routes";
import { auth } from "./auth/routes";
import { cleanupExpiredDemos, cleanupStaleUploads } from "./cron/cleanup";
import { publicMedia } from "./media/public";
import { sites } from "./sites/routes";
import { HttpError, onError, onNotFound } from "./errors";

export const app = new Hono<AppEnv>();

// Public media reads are credential-free and cross-origin by design (no CORS credentials).
app.use("*", (c, next) =>
  c.req.path.startsWith("/media/") ? next() : cors({ origin: c.env.APP_ORIGIN, credentials: true })(c, next),
);

// Cross-site protection for state-changing requests. Requests without an Origin
// header (curl, tests, same-origin non-browser clients) are allowed.
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const MEDIA_UPLOAD_PATH = /^\/sites\/[^/]+\/media$/;
const FILE_UPLOAD_PATH = /^\/sites\/[^/]+\/uploads\/[^/]+\/file$/;
app.use("*", async (c, next) => {
  if (SAFE_METHODS.has(c.req.method)) return next();
  const origin = c.req.header("Origin");
  if (origin !== undefined && origin !== c.env.APP_ORIGIN) {
    throw new HttpError(403, "forbidden_origin");
  }
  // Browsers send "Content-Length: 0" on empty POSTs (e.g. logout); that is not a body.
  const hasBody = c.req.raw.body !== null && c.req.header("Content-Length") !== "0";
  if (hasBody) {
    const type = (c.req.header("Content-Type") ?? "").toLowerCase();
    // The only non-JSON bodies accepted anywhere: image uploads and uploaded-site files.
    const isUpload =
      (c.req.method === "POST" && MEDIA_UPLOAD_PATH.test(c.req.path) && type.startsWith("multipart/form-data")) ||
      (c.req.method === "PUT" && FILE_UPLOAD_PATH.test(c.req.path) && type.startsWith("application/octet-stream"));
    if (!isUpload && !type.startsWith("application/json")) {
      throw new HttpError(415, "unsupported_media_type");
    }
  }
  return next();
});

app.onError(onError);
app.notFound(onNotFound);

app.route("/admin", admin);
app.route("/auth", auth);
app.route("/sites", sites);
app.route("/media", publicMedia);

app.get("/health", (c) => c.json({ ok: true }));

// Test-only route, available only in the local/test environment.
app.post("/health/echo", async (c) => {
  if (c.env.ENABLE_TEST_ROUTES !== "1") return c.notFound();
  return c.json(await c.req.json());
});

function scheduled(
  _controller: ScheduledController,
  env: Env,
  ctx: ExecutionContext,
): void {
  const now = Date.now();
  ctx.waitUntil(cleanupExpiredDemos(env, now));
  ctx.waitUntil(cleanupStaleUploads(env, now));
}

export default { fetch: app.fetch, scheduled };
