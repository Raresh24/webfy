import { Hono } from "hono";
import { cors } from "hono/cors";
import type { AppEnv, Env } from "./env";
import { admin } from "./admin/routes";
import { auth } from "./auth/routes";
import { onError, onNotFound } from "./errors";

export const app = new Hono<AppEnv>();

app.use("*", (c, next) =>
  cors({ origin: c.env.APP_ORIGIN, credentials: true })(c, next),
);

app.onError(onError);
app.notFound(onNotFound);

app.route("/admin", admin);
app.route("/auth", auth);

app.get("/health", (c) => c.json({ ok: true }));

// Test-only route, available only in the local/test environment.
app.post("/health/echo", async (c) => {
  if (c.env.ROOT_DOMAIN !== "webfy.localhost") return c.notFound();
  return c.json(await c.req.json());
});

async function scheduled(
  _controller: ScheduledController,
  _env: Env,
  _ctx: ExecutionContext,
): Promise<void> {
  // Filled in by the demo cleanup task.
}

export default { fetch: app.fetch, scheduled };
