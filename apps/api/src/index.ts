import { Hono } from "hono";
import { cors } from "hono/cors";
import type { AppEnv, Env } from "./env";
import { admin } from "./admin/routes";
import { auth } from "./auth/routes";
import { cleanupExpiredDemos } from "./cron/cleanup";
import { sites } from "./sites/routes";
import { onError, onNotFound } from "./errors";

export const app = new Hono<AppEnv>();

app.use("*", (c, next) =>
  cors({ origin: c.env.APP_ORIGIN, credentials: true })(c, next),
);

app.onError(onError);
app.notFound(onNotFound);

app.route("/admin", admin);
app.route("/auth", auth);
app.route("/sites", sites);

app.get("/health", (c) => c.json({ ok: true }));

// Test-only route, available only in the local/test environment.
app.post("/health/echo", async (c) => {
  if (c.env.ROOT_DOMAIN !== "webfy.localhost") return c.notFound();
  return c.json(await c.req.json());
});

function scheduled(
  _controller: ScheduledController,
  env: Env,
  ctx: ExecutionContext,
): void {
  ctx.waitUntil(cleanupExpiredDemos(env, Date.now()));
}

export default { fetch: app.fetch, scheduled };
