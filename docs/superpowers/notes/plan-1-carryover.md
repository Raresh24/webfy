# Carried over from Plan 1 (Foundation)

Decisions and open items the later plans must pick up.

## Must land in Plan 2 (before the first publish)
- Session cookie → `__Host-webfy_session` (attributes already comply). Origin + JSON content-type guard on mutating routes is already in place.
- Public forms route (`/forms/{siteId}`) must be mounted outside the global Origin/JSON guard, with its own CORS.
- Demo cleanup must also delete deploy rows and R2 objects under `sites/{siteId}/`, and the sites worker must stop serving deleted demo slugs.
- Page-slug rules: unique slugs per site, exactly one home page (`""`).
- Gate the test-only `/health/echo` route with a dedicated `ENABLE_TEST_ROUTES` var instead of `ROOT_DOMAIN`.
- Buy the domain (Webfy) and move editor/API to `app.`/`api.` on it: until then, login on the deployed editor does not work (cross-site cookie).
- Align vitest versions; `@cloudflare/vitest-pool-workers` was renamed to `@cloudflare/vitest-plugin`.

## At first production deploy
- Measure login CPU time with `wrangler tail --env production`; on error 1102 switch to Workers Paid ($5/month). Don't lower PBKDF2 iterations.
- Verify the cookie flow in Safari (only Chrome was tested).

## Later
- Plan 3: map Hono `HTTPException` in the error handler (needed once `bodyLimit` is added); cap the site document size; an expired demo user on the dashboard's first load should be sent to `/try`.
- Plan 5: store SHA-256 of session ids instead of the raw id; make the demo rate limit atomic.
