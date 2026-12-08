# Webfy — Plan 6: Production Deploy and Domains Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Webfy runs in production on its own domains: the editor on `app.APP_DOMAIN`, the API on `api.APP_DOMAIN`, published sites on `{slug}.SITES_DOMAIN`, deployed from GitHub Actions with migrations always applied before the API, checked by an automatic post-deploy smoke test, and with a way to re-publish every site after a renderer change.

**Architecture:** All three apps become plain Workers with declarative routes in `wrangler.toml`: the API and the editor use Workers Custom Domains (`custom_domain = true`, DNS and certificates created by Wrangler), the sites worker uses zone routes `*.SITES_DOMAIN/*` and `SITES_DOMAIN/*` over a proxied wildcard DNS record. The editor moves from Pages to a Worker with static assets (SPA fallback), so no dashboard clicks are needed for its domain. A new node-only workspace package `@webfy/tools` holds two tested scripts: a production-config checker that the deploy workflow runs first, and a smoke test it runs last. GitHub Actions does everything that needs the Cloudflare token (bootstrap once, deploy, republish), so the person never types a production command.

**Tech Stack:** Existing stack (Hono, D1, R2, Vite, Vitest 4, Wrangler 4). New: `smol-toml` (dev dependency of `@webfy/tools`), GitHub Actions (`actions/checkout@v4`, `pnpm/action-setup@v4`, `actions/setup-node@v4`).

**Spec:** `docs/superpowers/specs/2026-12-03-platforma-site-builder-design.md` §3 and §11 ("Un singur domeniu", now refined below) and `docs/superpowers/notes/carryover.md` ("Still open" under Plan 1, "Existing sites need a re-publish" under Plan 5, "Domain").

## Domain values

Filled from the person's decision before Task 6 starts. Every later reference to `APP_DOMAIN` / `SITES_DOMAIN` means these literal values.

| Name | Value |
|---|---|
| `APP_DOMAIN` | `usewebfy.dev` (pending decision) |
| `SITES_DOMAIN` | `webfy.page` (pending decision) |

If the person picks a single domain, `APP_DOMAIN == SITES_DOMAIN`; nothing else in the plan changes (Custom Domains take precedence over the wildcard route).

## Global Constraints

- All Plan 1–5 Global Constraints still hold. Product copy, code, docs and workflow names are in **English**.
- **Decision (refines spec §11 "Un singur domeniu"):** user sites live on `SITES_DOMAIN`, separate from `APP_DOMAIN`, because anonymous demo users can publish public pages; an abusive page must not get the app's domain blocked. Hostnames: `app.APP_DOMAIN` (editor), `api.APP_DOMAIN` (API), `{slug}.SITES_DOMAIN` (sites). The apex `SITES_DOMAIN` and `www.SITES_DOMAIN` answer `308` to `https://app.APP_DOMAIN/`.
- Production values: `APP_ORIGIN = "https://app.APP_DOMAIN"`, `SITES_URL_TEMPLATE = "https://{slug}.SITES_DOMAIN"`, sites `ROOT_DOMAIN = "SITES_DOMAIN"`, sites `APP_URL = "https://app.APP_DOMAIN"`, editor build `VITE_API_URL = "https://api.APP_DOMAIN"`.
- `ENABLE_TEST_ROUTES` never appears in any `[env.production…]` section. `[env.production.observability] enabled = true` on the API and sites workers (Workers Logs, used to read login CPU time).
- Order of a production deploy, always: tests → config check → D1 migrations (`--remote --env production`) → API → API secrets → sites worker → editor → smoke test. A failing step stops everything after it.
- The repository is **public**: no workflow may print a secret, an invite code or a session cookie. Secrets reach Wrangler only through stdin or a file under `$RUNNER_TEMP` that is deleted in the same step.
- Secrets live in GitHub repository secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `ADMIN_TOKEN`, `TURNSTILE_SECRET`. The public Turnstile site key is the repository variable `TURNSTILE_SITE_KEY`.
- PBKDF2 stays at 100,000 iterations. If production login hits error 1102, the answer is Workers Paid, never fewer iterations.
- Workflows deploy only from `main` (`if: github.ref == 'refs/heads/main'`) and only on `workflow_dispatch` (a button), never automatically on push.

## Review Focus

1. A deploy is started while `wrangler.toml` still holds a placeholder (`PASTE-YOUR-D1-ID-HERE`, `YOUR-DOMAIN`, `webfy.example.com`) or the sites and API point at different D1 ids → the workflow stops at the config check, before any migration or upload, with a message naming the field. *Test in Task 2.*
2. A visitor opens `https://SITES_DOMAIN/`, `https://www.SITES_DOMAIN/pricing`, `https://app.SITES_DOMAIN/` or `https://a.b.SITES_DOMAIN/` → apex and `www` redirect to the app, `app`/`api`/`admin`/`mail` and nested labels get the plain 404 with the CSP. *Test in Task 3.*
3. Republish meets a site whose document no longer validates, a demo site, a site never published, or a site deleted mid-run → invalid ones are counted in `failed` with their id and skipped, demo and never-published ones are not touched, and the cursor still advances. *Test in Task 4.*
4. A deep link like `https://app.APP_DOMAIN/sites/abc/edit` is opened directly or reloaded → the editor's `index.html` is served (200), while a missing asset like `/assets/nope.js` gets a 404, not HTML. *Test in Task 5 (config) and Task 7 (smoke).*
5. The smoke test runs right after a deploy while a certificate is still being issued → it retries for up to 3 minutes before failing, and its failure output names the URL and what was expected, never a header value that could hold a secret. *Test in Task 7.*

---

### Task 1: CI on pull requests

**Files:**
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1: Write `ci.yml`**: name `CI`, on `pull_request` and `push` to `main`; one job `test` on `ubuntu-latest`: checkout, `pnpm/action-setup@v4` (version from `packageManager`), `actions/setup-node@v4` with `node-version: 22` and `cache: pnpm`, `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm test`. `permissions: contents: read`.
- [ ] **Step 2: Lint it**: `pipx run actionlint .github/workflows/ci.yml` (or `pip install actionlint-py` in a venv). Expected: no output. If neither installs, check it with `python3 -c "import yaml,sys; yaml.safe_load(open(sys.argv[1]))" .github/workflows/ci.yml` and say so in the report.
- [ ] **Step 3: Commit** `ci: run typecheck and tests on pull requests`.

### Task 2: `@webfy/tools` and the production-config checker

**Files:**
- Modify: `pnpm-workspace.yaml` (add `"tools"`)
- Create: `tools/package.json` (`name: "@webfy/tools"`, `type: module`, scripts `test: vitest run`, `typecheck: tsc --noEmit`, `check-prod: tsx src/check-prod-cli.ts`, `smoke: tsx src/smoke-cli.ts`; devDependencies `smol-toml`, `tsx`, `typescript`, `vitest`, `@types/node`), `tools/tsconfig.json` (node, ESNext, strict, same base as other packages)
- Create: `tools/src/prod-config.ts`, `tools/src/check-prod-cli.ts`
- Test: `tools/test/prod-config.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface ProdConfig { appDomain: string; sitesDomain: string; appUrl: string; apiUrl: string; d1Id: string }
  export function checkProdConfig(files: { api: string; sites: string; editor: string }): { ok: true; config: ProdConfig } | { ok: false; errors: string[] }
  ```
  `check-prod-cli.ts` reads the three `wrangler.toml` files relative to the repo root, prints each error on its own line and exits 1, or, on success, prints `APP_URL=…`, `API_URL=…`, `SITES_DOMAIN=…` lines (meant for `>> "$GITHUB_ENV"`) and exits 0.

Rules (each failure is one error string naming file and field):
- api `env.production.vars.APP_ORIGIN` is `https://app.<A>` with `<A>` a hostname of at least two labels; api `env.production.routes` contains `{ pattern: "api.<A>", custom_domain: true }`.
- api `SITES_URL_TEMPLATE` is `https://{slug}.<S>`; sites `env.production.vars.ROOT_DOMAIN === <S>`; sites `APP_URL === "https://app.<A>"`; sites `env.production.routes` contain `{ pattern: "*.<S>/*", zone_name: <S> }` and `{ pattern: "<S>/*", zone_name: <S> }`.
- editor `env.production.routes` contains `{ pattern: "app.<A>", custom_domain: true }` and `assets.not_found_handling === "single-page-application"`.
- api and sites `env.production.d1_databases[0].database_id` are equal and match `/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/` and are not all zeros.
- No `ENABLE_TEST_ROUTES` under api `env.production.vars`; api `env.production.triggers.crons` non-empty; api and sites `env.production.observability.enabled === true`.
- None of the three files contains `YOUR-DOMAIN`, `example.com` or `PASTE-YOUR` anywhere.

- [ ] **Step 1: Write failing tests** in `tools/test/prod-config.test.ts` with a `valid()` fixture builder (three TOML strings for `APP_DOMAIN=usewebfy.dev`, `SITES_DOMAIN=webfy.page`, a real-looking UUID) and cases: valid → `ok: true` and `config` equals `{ appDomain: "usewebfy.dev", sitesDomain: "webfy.page", appUrl: "https://app.usewebfy.dev", apiUrl: "https://api.usewebfy.dev", d1Id }`; single-domain fixture (`A === S`) → ok; placeholder D1 id → error containing `database_id`; all-zeros id → error; different ids in api and sites → error containing `same D1`; `ENABLE_TEST_ROUTES = "1"` in production vars → error; ROOT_DOMAIN mismatch → error containing `ROOT_DOMAIN`; missing apex route → error containing `SITES_DOMAIN/*`; editor without SPA handling → error; `YOUR-DOMAIN` anywhere → error; invalid TOML → one error naming the file, no throw.
- [ ] **Step 2: Run** `pnpm install && pnpm --filter @webfy/tools test` → FAIL (module missing).
- [ ] **Step 3: Implement** `checkProdConfig` (parse with `smol-toml`'s `parse`, collect all errors, never throw) and the CLI.
- [ ] **Step 4: Run** `pnpm --filter @webfy/tools test` and `pnpm --filter @webfy/tools typecheck` → PASS. `pnpm --filter @webfy/tools check-prod` on the current repo → exits 1 listing the placeholders (expected until Task 6).
- [ ] **Step 5: Commit** `feat(tools): production config checker`.

### Task 3: Sites worker sends apex and `www` to the app

**Files:**
- Modify: `apps/sites/src/env.ts` (add `APP_URL: string`), `apps/sites/src/index.ts` (`slugFromHost` callers), `apps/sites/wrangler.toml` (`[vars] APP_URL = "http://localhost:5173"`), `apps/sites/vitest.config.ts` (binding `APP_URL: "http://localhost:5173"`)
- Test: `apps/sites/test/serve.test.ts`

**Interfaces:**
- Produces: env var `APP_URL` (absolute, no trailing slash) on the sites worker; Task 6 sets it for production.

- [ ] **Step 1: Write failing tests** (`describe("apex and www")`): `GET http://webfy.localhost/` → 308, `Location: http://localhost:5173/`, CSP header present; `GET http://www.webfy.localhost/pricing?x=1` → 308 to `http://localhost:5173/` (path and query dropped); `HEAD` same status; `POST http://webfy.localhost/_webfy/forms` → 308 too; `GET http://app.webfy.localhost/` and `http://a.b.webfy.localhost/` → 404 `Not found` with CSP (unchanged behaviour); `http://WWW.WEBFY.LOCALHOST:8788/` → 308.
- [ ] **Step 2: Run** `pnpm --filter sites test` → the new tests FAIL.
- [ ] **Step 3: Implement**: before the slug lookup, if the lower-cased host without port equals `ROOT_DOMAIN` or `www.` + `ROOT_DOMAIN`, return `308` with `Location: APP_URL + "/"` and `securityHeaders()`.
- [ ] **Step 4: Run** `pnpm --filter sites test && pnpm --filter sites typecheck` → PASS.
- [ ] **Step 5: Commit** `feat(sites): redirect apex and www to the app`.

### Task 4: Republish every site (`POST /admin/republish`)

**Files:**
- Modify: `apps/api/src/publish/routes.ts` (extract the publish body into an exported function), `apps/api/src/admin/routes.ts` (new route; reuse `tokenMatches` through a small `requireAdmin` middleware used by both admin routes)
- Test: `apps/api/test/admin.test.ts`

**Interfaces:**
- Produces:
  ```ts
  // apps/api/src/publish/routes.ts
  export async function publishSite(env: Env, site: { id: string; slug: string; document: string }, opts: { isDemo: boolean }): Promise<{ deployId: string }>
  // throws HttpError(422, "invalid_site", …) for an invalid document; the demo rate limit stays in the route, not here
  ```
  `POST /admin/republish` — `Authorization: Bearer ADMIN_TOKEN` (401 otherwise); JSON body `{ cursor?: string; limit?: number }`, `limit` int 1–10, default 5. Selects non-demo sites with `active_deploy_id IS NOT NULL AND id > cursor` ordered by `id`, `LIMIT limit`. Response 200 `{ republished: number, failed: { id: string, error: string }[], next: string | null }` where `next` is the last processed id when the page was full, else `null`.

- [ ] **Step 1: Write failing tests**: 401 without/with wrong token; three published real sites + one demo published site + one never-published site → first call `{limit: 2}` gives `republished: 2`, `next` = second id; second call with that cursor gives `republished: 1`, `next: null`; each republished site now has a new `active_deploy_id` and its new deploy has `index.html` in R2; demo and unpublished sites unchanged; a published site whose document is `{}` → listed in `failed` with `error: "invalid_site"` and the run continues; `{limit: 11}` → 400.
- [ ] **Step 2: Run** `pnpm --filter api test -- admin` → FAIL.
- [ ] **Step 3: Implement** `publishSite` (move the render/put/insert/activate/prune code unchanged; the existing publish route calls it) and the route.
- [ ] **Step 4: Run** `pnpm --filter api test && pnpm --filter api typecheck` → PASS (all existing publish tests unchanged).
- [ ] **Step 5: Commit** `feat(api): admin republish for all published sites`.

### Task 5: Editor as a Worker with static assets

**Files:**
- Create: `apps/editor/wrangler.toml`, `apps/editor/public/_headers`
- Modify: `apps/editor/package.json` (devDependency `wrangler` same range as the API), `apps/editor/src/lib/config.ts` (error text: "…Set them in the deploy workflow and rebuild."), its test if it asserts the text

`wrangler.toml`: `name = "webfy-editor-dev"`, `compatibility_date = "2026-08-01"`, `[assets] directory = "./dist"`, `not_found_handling = "single-page-application"`; `[env.production] name = "webfy-editor"` with the same `[env.production.assets]` block and `routes = [{ pattern = "app.APP_DOMAIN", custom_domain = true }]` written with the placeholder `app.YOUR-DOMAIN` until Task 6. No `main` (assets only).

`_headers` for `/*`: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`; for `/assets/*`: `Cache-Control: public, max-age=31536000, immutable`. No CSP in this plan (carry-over).

- [ ] **Step 1: Build** `VITE_API_URL=https://api.example.test VITE_TURNSTILE_SITE_KEY=x pnpm --filter editor build` → `dist/_headers` exists.
- [ ] **Step 2: Dry run** `pnpm --filter editor exec wrangler deploy --dry-run` and `… --dry-run --env production` → both list the assets and exit 0 without credentials.
- [ ] **Step 3: Local check** `pnpm --filter editor exec wrangler dev --port 8799` in the background, then `curl -si localhost:8799/sites/abc/edit` → 200 `text/html` containing `<div id="root">`; `curl -si localhost:8799/assets/nope.js` → 404; `curl -si localhost:8799/` has `X-Frame-Options: DENY`. Stop the server.
- [ ] **Step 4: Run** `pnpm --filter editor test && pnpm --filter editor typecheck` and the smoke test (`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers pnpm --filter editor e2e`, restore `docs/images/*.png` afterwards) → PASS.
- [ ] **Step 5: Commit** `feat(editor): serve the editor from a Worker with static assets`.

### Task 6: Production configuration with the real domains

**Files:**
- Modify: `apps/api/wrangler.toml`, `apps/sites/wrangler.toml`, `apps/editor/wrangler.toml` (production sections only)

Set every value from Global Constraints with the literal domains from "Domain values": API `routes = [{ pattern = "api.APP_DOMAIN", custom_domain = true }]`, vars `APP_ORIGIN`, `SITES_URL_TEMPLATE`, `[env.production.observability] enabled = true`; sites `routes = [{ pattern = "*.SITES_DOMAIN/*", zone_name = "SITES_DOMAIN" }, { pattern = "SITES_DOMAIN/*", zone_name = "SITES_DOMAIN" }]`, vars `ROOT_DOMAIN`, `APP_URL`, observability; editor route `app.APP_DOMAIN`. The D1 `database_id` stays `PASTE-YOUR-D1-ID-HERE` (filled after bootstrap, outside this plan's code), and comments above it say so.

- [ ] **Step 1: Edit** the three files.
- [ ] **Step 2: Run** `pnpm --filter @webfy/tools check-prod` → exits 1 with exactly the two `database_id` errors (and the `PASTE-YOUR` one) and nothing else.
- [ ] **Step 3: Run** `pnpm test && pnpm typecheck` → PASS (dev sections untouched).
- [ ] **Step 4: Commit** `chore: production domains in wrangler config`.

### Task 7: Post-deploy smoke test

**Files:**
- Create: `tools/src/smoke.ts`, `tools/src/smoke-cli.ts`
- Test: `tools/test/smoke.test.ts`

**Interfaces:**
- Consumes: `ProdConfig` from Task 2.
- Produces:
  ```ts
  export interface Check { name: string; url: string; ok: boolean; detail: string }
  export async function runSmoke(cfg: ProdConfig, fetchImpl: typeof fetch, opts?: { retries?: number; delayMs?: number }): Promise<Check[]>
  ```
  `smoke-cli.ts` runs `checkProdConfig` on the repo files, then `runSmoke` with global `fetch`, `retries: 18`, `delayMs: 10_000` (3 minutes), prints one line per check (`✓`/`✗`, name, url, detail) and exits 1 if any failed.

Checks (all with `redirect: "manual"`; a check is retried while it fails with a network error or a 5xx/525/526):
1. `GET {apiUrl}/health` → 200, JSON `{ ok: true }`.
2. `OPTIONS {apiUrl}/auth/me` with `Origin: {appUrl}` and `Access-Control-Request-Method: GET` → `access-control-allow-origin === appUrl` and `access-control-allow-credentials === "true"`.
3. `GET {appUrl}/` → 200, `content-type` starts with `text/html`, body contains `<div id="root">`, header `x-frame-options` is `DENY`.
4. `GET {appUrl}/sites/smoke-check/edit` → 200 HTML (SPA fallback).
5. `GET https://{sitesDomain}/` → 308, `location === appUrl + "/"`.
6. `GET https://admin.{sitesDomain}/` (reserved slug, never a real site) → 404 with a `content-security-policy` header.

`detail` reports status and the expected value, never response header values other than `location`.

- [ ] **Step 1: Write failing tests** with a fake `fetch` keyed by URL: all good → six `ok` checks; API 503 twice then 200 with `retries: 3, delayMs: 0` → check 1 ok after 3 calls; wrong `access-control-allow-origin` → check 2 not ok and its `detail` does not contain the wrong origin's value; SPA path returning 404 → check 4 not ok; apex returning 200 → check 5 not ok; fetch throwing on every try → not ok with `detail` containing "network".
- [ ] **Step 2: Run** `pnpm --filter @webfy/tools test` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `pnpm --filter @webfy/tools test && pnpm --filter @webfy/tools typecheck` → PASS.
- [ ] **Step 5: Commit** `feat(tools): post-deploy smoke test`.

### Task 8: Bootstrap, deploy and republish workflows

**Files:**
- Create: `.github/workflows/bootstrap.yml`, `.github/workflows/deploy.yml`, `.github/workflows/republish.yml`

All three: `on: workflow_dispatch`, job-level `if: github.ref == 'refs/heads/main'`, `permissions: contents: read`, `concurrency: { group: production, cancel-in-progress: false }`, env `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` from secrets, the same setup steps as CI (checkout, pnpm, node 22, `pnpm install --frozen-lockfile`).

**bootstrap.yml** (`Bootstrap production (run once)`), idempotent — every step checks before it creates:
1. D1: if `wrangler d1 list --json` has no database named `webfy`, `wrangler d1 create webfy`; then print `D1 database id: <uuid>` (ids are not secret).
2. R2: if `wrangler r2 bucket list` lacks `webfy-sites`, create it.
3. DNS for `SITES_DOMAIN` (from `pnpm --filter @webfy/tools check-prod`'s output is not available yet because the id is a placeholder, so read the zone name from a workflow input `sites_domain`, required, default the literal value): look up the zone id with `GET /client/v4/zones?name=…`, then for names `*` and `@` create, if missing, a proxied `AAAA` record with content `100::` and comment `webfy sites worker`. Use `curl --fail-with-body -sS` with the token in a header; print only record names and `created`/`exists`.
4. A summary step writing the D1 id and next steps to `$GITHUB_STEP_SUMMARY`.

**deploy.yml** (`Deploy to production`), steps in exactly this order:
1. `pnpm typecheck` and `pnpm test`.
2. `pnpm --filter @webfy/tools check-prod >> "$GITHUB_ENV"` (stops here on any error).
3. `pnpm --filter api exec wrangler d1 migrations apply DB --remote --env production` (non-interactive in CI).
4. `pnpm --filter api exec wrangler deploy --env production`.
5. API secrets: write `{"ADMIN_TOKEN": …, "TURNSTILE_SECRET": …}` to `$RUNNER_TEMP/secrets.json` with `jq -n --arg` from env vars mapped from secrets, run `wrangler secret bulk "$RUNNER_TEMP/secrets.json" --env production`, `rm` the file in the same step (also on failure: `trap`).
6. `pnpm --filter sites exec wrangler deploy --env production`.
7. `VITE_API_URL="$API_URL" VITE_TURNSTILE_SITE_KEY="${{ vars.TURNSTILE_SITE_KEY }}" pnpm --filter editor build`, then `pnpm --filter editor exec wrangler deploy --env production`.
8. `pnpm --filter @webfy/tools smoke`.

**republish.yml** (`Republish all sites`): loop `POST $API_URL/admin/republish` with `{"limit":5,"cursor":…}` until `next` is null (at most 200 calls), using `curl --fail-with-body` with the admin token from secrets; print only per-page counts and failed site ids; exit 1 if any site failed (after finishing the loop). `API_URL` comes from the check-prod step as in deploy.

- [ ] **Step 1: Write the three files.**
- [ ] **Step 2: Lint** with actionlint as in Task 1 → no output.
- [ ] **Step 3: Review the secret handling by reading**: grep the three files for `echo`, `set -x`, `cat` and `${{ secrets.` inside `run:` blocks; secrets may only appear in `env:` mappings. Fix any hit.
- [ ] **Step 4: Commit** `ci: bootstrap, deploy and republish workflows`.

### Task 9: Docs and carry-over

**Files:**
- Modify: `docs/SETUP.md`, `README.md`, `docs/superpowers/notes/carryover.md`, `apps/api/wrangler.toml` comments if they point to Pages

- [ ] **Step 1: SETUP.md**: remove the "Known limitation until the domain is bought" banner and the "When the domain is bought" section. Replace Part 2 with "Part 2: Production (Cloudflare + GitHub)", written for someone new to the terminal, browser-only: 1) Cloudflare account; 2) enable R2 (card may be asked, free tier); 3) buy `APP_DOMAIN` and `SITES_DOMAIN` in Cloudflare Registrar (Domain Registration → Register Domains); 4) create the Turnstile widget with hostname `app.APP_DOMAIN`; 5) create an API token (Custom token) with exactly: Account — Workers Scripts Edit, D1 Edit, Workers R2 Storage Edit, Account Settings Read; Zone (both zones) — Workers Routes Edit, DNS Edit, Zone Read; 6) copy the Account ID; 7) GitHub → Settings → Secrets and variables → Actions: the four secrets and the `TURNSTILE_SITE_KEY` variable (with how to make `ADMIN_TOKEN`); 8) Actions → "Bootstrap production" → Run workflow, send the D1 id to Claude (or paste it into both `wrangler.toml` files); 9) Actions → "Deploy to production" → Run workflow; 10) create the first invite with one `curl` line against `https://api.APP_DOMAIN`; 11) first login and the CPU check (Workers → webfy-api → Logs; on error 1102 upgrade to Workers Paid, 5 $/month). Keep the manual Wrangler commands as "Deploying from your own computer (optional)" with the new editor command (`wrangler deploy --env production` in `apps/editor`, no Pages). In the Upgrading sections, note that the deploy workflow already applies migrations before the API, and add "After a renderer change: Actions → Republish all sites".
- [ ] **Step 2: README.md**: status line → the live addresses (`https://app.APP_DOMAIN`, example site pattern), a "Deployment" bullet (GitHub Actions, migrations-first, smoke test).
- [ ] **Step 3: carryover.md**: add "Done in Plan 6" (CI, tools checker, apex redirect, republish, editor Worker, production config, workflows, separate sites domain) and "From Plan 6 (open)": editor CSP not set; Safari check still pending (moved from Plan 3/4 lists, now possible against production); consider adding `SITES_DOMAIN` to the Public Suffix List once there are outside users; the smoke test does not log in (no test account in production).
- [ ] **Step 4: Run** `pnpm test && pnpm typecheck` → PASS.
- [ ] **Step 5: Commit** `docs: production setup through GitHub Actions`.

---

## After the plan (operations, not code)

Done in the thread after the PR is merged, in this order: the person does SETUP Part 2 steps 1–7 → Claude runs "Bootstrap production" through the GitHub API → a one-commit PR sets the D1 id in both `wrangler.toml` files → Claude runs "Deploy to production" and reads its result → the person creates an invite, registers and logs in (CPU check) → if any site existed in an earlier production, "Republish all sites". Then the context file is updated. Safari testing is the next separate step.
