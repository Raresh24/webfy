# Webfy — Plan 1: Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A working monorepo where, locally, you can register with an invite code, log in, start a 24-hour demo session without an account, and create/list/save sites through a tested API, with a minimal React app on top.

**Architecture:** pnpm monorepo. `packages/schema` holds the site document types (Zod) shared by everything. `apps/api` is a Cloudflare Worker (Hono) backed by D1, with cookie sessions, invite-only registration, guest demo sessions protected by Turnstile and cleaned up by a cron trigger. `apps/editor` is a Vite + React shell (auth screens + dashboard list) that later plans grow into the editor.

**Tech Stack:** Node 22, pnpm 10, TypeScript 5 (strict), Zod 4, Hono 4, Wrangler 4, D1, Vitest 3 + `@cloudflare/vitest-pool-workers`, Vite + React 19, React Router, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-03-platforma-site-builder-design.md` (copied into the repo in Task 1).

Plans that follow: 2 Renderer + publishing · 3 Editor · 4 Sections, images, multi-page, themes · 5 Forms, history/rollback, templates, polish.

## Global Constraints

- All user-facing copy in **English**.
- TypeScript `strict: true` in every package; no `any` in exported signatures.
- Root domain comes from env var `ROOT_DOMAIN` (placeholder `webfy.localhost` until the real domain is bought). Never hard-code it.
- Reserved slugs: `app`, `api`, `www`, `admin`, `mail`, plus any slug starting with `demo-` for non-demo users.
- Slug rule: `^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])$` (3–32 chars, lowercase, digits, inner hyphens).
- Session cookie: name `webfy_session`, `HttpOnly; Secure; SameSite=Lax; Path=/`, **no `Domain` attribute** (host-only), max-age 30 days for real users, 24 h for demo.
- Passwords: PBKDF2-SHA256, 100 000 iterations, 16-byte random salt, stored as `pbkdf2$100000$<saltB64>$<hashB64>`. Minimum length 8.
- Demo limits: 1 site per demo user; demo user and everything they own deleted 24 h after creation; max 3 demo starts per IP per hour; Turnstile required on demo start.
- No paid services. Cloudflare free plan only.
- Site document carries `version: 1`.

## Review Focus

1. Email with different case/spaces (`" Rares@X.com"` vs `"rares@x.com"`) must be the same account → normalized (trim + lowercase) on register and login. *Test in Task 5 and Task 6.*
2. The same invite code used twice, including two simultaneous requests → only one succeeds (single atomic `UPDATE … WHERE used_at IS NULL`). *Test in Task 5.*
3. Expired or garbage session cookie → `401 {"error":"unauthorized"}`, never 500. *Test in Task 6.*
4. Malformed JSON or missing fields on any POST/PUT → `400` with a readable `error`, never 500. *Test in Task 3 (global handler) and Task 8.*
5. A demo user whose 24 h passed → their requests get 401, their sites are gone after the cron run. *Test in Task 7.*

---

## File Structure

```
webfy/
  package.json                 # root scripts: dev, test, typecheck
  pnpm-workspace.yaml
  tsconfig.base.json
  .gitignore
  README.md                    # stub; real one in Plan 5
  docs/superpowers/specs/…     # the design
  docs/SETUP.md                # Cloudflare setup for Rares (Task 10)
  packages/schema/
    src/site.ts                # Zod schemas + types for the site document
    src/slug.ts                # slug validation
    src/index.ts
    test/site.test.ts, test/slug.test.ts
  apps/api/
    wrangler.toml
    migrations/0001_init.sql
    src/index.ts               # Hono app + scheduled handler export
    src/env.ts                 # Env bindings type
    src/errors.ts              # HttpError + global error handler
    src/auth/password.ts       # hash/verify
    src/auth/session.ts        # create/read/destroy sessions, cookie helpers, requireUser middleware
    src/auth/routes.ts         # /auth/*
    src/auth/turnstile.ts
    src/admin/routes.ts        # /admin/invites
    src/sites/routes.ts        # /sites/*
    src/cron/cleanup.ts
    test/*.test.ts
    vitest.config.ts
  apps/editor/
    index.html, vite.config.ts
    src/main.tsx, src/App.tsx
    src/lib/api.ts
    src/pages/Login.tsx, Register.tsx, TryDemo.tsx, Dashboard.tsx
    test/*.test.tsx
```

---

### Task 1: Monorepo scaffold

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.gitignore`, `README.md`, `docs/superpowers/specs/2026-12-03-platforma-site-builder-design.md` (copy of the spec)

**Interfaces:**
- Produces: root scripts `pnpm test` (`pnpm -r test`), `pnpm typecheck` (`pnpm -r typecheck`), `pnpm dev` (runs api + editor in parallel). Every package defines `test` and `typecheck` scripts.

- [ ] **Step 1:** `git init`, create the files. `pnpm-workspace.yaml` lists `apps/*` and `packages/*`. `tsconfig.base.json`: `strict`, `target ES2022`, `module ESNext`, `moduleResolution Bundler`, `noUncheckedIndexedAccess`.
- [ ] **Step 2:** Run `pnpm install && pnpm typecheck`. Expected: exits 0 (no packages yet).
- [ ] **Step 3:** Commit `chore: scaffold webfy monorepo` (include the spec).

### Task 2: Site document schema + slug rules

**Files:**
- Create: `packages/schema/{package.json,tsconfig.json,src/site.ts,src/slug.ts,src/index.ts}`
- Test: `packages/schema/test/site.test.ts`, `packages/schema/test/slug.test.ts`

**Interfaces:**
- Produces (package name `@webfy/schema`):
  - `ThemeSchema`, `SectionSchema`, `PageSchema`, `SiteDocumentSchema` and inferred types `Theme`, `Section`, `Page`, `SiteDocument`.
  - `Section = { id: string; type: string; variant: string; props: Record<string, unknown>; style?: Record<string, unknown> }`
  - `Page = { id: string; slug: string; title: string; seo: { description?: string }; sections: Section[] }` — home page slug is `""`.
  - `Theme = { palette: string; fontPair: string; radius: "none"|"sm"|"md"|"lg"; spacing: "compact"|"normal"|"relaxed" }`
  - `SiteDocument = { version: 1; name: string; theme: Theme; pages: Page[] }` (min 1 page, max 20).
  - `createEmptySite(name: string): SiteDocument` — one home page titled `"Home"`, no sections, theme `{palette:"neutral",fontPair:"inter",radius:"md",spacing:"normal"}`.
  - `validateSlug(slug: string, opts: { isDemo: boolean }): { ok: true } | { ok: false; reason: string }`
  - `RESERVED_SLUGS: readonly string[]`

- [ ] **Step 1: Write failing tests**
  - `slug.test.ts`: `"my-site"` ok; `"ab"` → reason contains `"3"`; `"My-Site"` fails; `"-abc"`, `"abc-"`, `"ăbc"` fail; `"api"` fails with reason containing `"reserved"`; `"demo-x1y2"` fails when `isDemo:false`, ok when `isDemo:true`; a 33-char slug fails.
  - `site.test.ts`: `SiteDocumentSchema.parse(createEmptySite("Test"))` succeeds and has 1 page with slug `""`; a document with `version: 2` fails; with `pages: []` fails; unknown section `type` string is **accepted** (section registry is validated by the renderer in Plan 2).
- [ ] **Step 2:** `pnpm --filter @webfy/schema test` → FAIL (modules missing).
- [ ] **Step 3:** Implement per the interfaces above.
- [ ] **Step 4:** Tests → PASS; `pnpm typecheck` → 0.
- [ ] **Step 5:** Commit `feat(schema): site document and slug rules`.

### Task 3: API worker skeleton, D1 migration, error handling

**Files:**
- Create: `apps/api/{package.json,tsconfig.json,wrangler.toml,vitest.config.ts,migrations/0001_init.sql,src/index.ts,src/env.ts,src/errors.ts}`
- Test: `apps/api/test/health.test.ts`

**Interfaces:**
- Produces:
  - `Env = { DB: D1Database; ROOT_DOMAIN: string; ADMIN_TOKEN: string; TURNSTILE_SECRET: string; APP_ORIGIN: string }`
  - `class HttpError extends Error { constructor(status: number, code: string) }` — handler returns `{ "error": code }` with that status; `SyntaxError` from JSON parsing and `ZodError` → 400 `{"error":"invalid_request"}`; anything else → 500 `{"error":"internal"}` (logged).
  - `app: Hono<{ Bindings: Env; Variables: { user?: SessionUser } }>` exported default as `{ fetch: app.fetch, scheduled }`.
  - CORS: allow `APP_ORIGIN` with credentials on all routes.
- Migration `0001_init.sql` tables:
  - `users(id TEXT PK, email TEXT UNIQUE NULL, password_hash TEXT NULL, is_demo INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, expires_at INTEGER NULL)`
  - `invites(code TEXT PK, created_at INTEGER NOT NULL, used_at INTEGER NULL, used_by TEXT NULL REFERENCES users(id))`
  - `sessions(id TEXT PK, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL)`
  - `sites(id TEXT PK, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, document TEXT NOT NULL, updated_at INTEGER NOT NULL, created_at INTEGER NOT NULL)`
  - `demo_starts(ip TEXT NOT NULL, at INTEGER NOT NULL)` + index on `(ip, at)`.
  - All timestamps are Unix ms. IDs are `crypto.randomUUID()`.
- vitest config uses `@cloudflare/vitest-pool-workers`, applies migrations before each test file, test bindings: `ADMIN_TOKEN="test-admin"`, `TURNSTILE_SECRET="1x0000000000000000000000000000000AA"` (Cloudflare's always-pass test secret), `ROOT_DOMAIN="webfy.localhost"`, `APP_ORIGIN="http://localhost:5173"`.

- [ ] **Step 1: Failing tests** — `GET /health` → 200 `{"ok":true}`; `POST /health/echo` (test-only route registered when `env.ROOT_DOMAIN === "webfy.localhost"`) with body `{not json` → 400 `{"error":"invalid_request"}`; unknown route → 404 `{"error":"not_found"}`.
- [ ] **Step 2:** `pnpm --filter api test` → FAIL.
- [ ] **Step 3:** Implement skeleton, migration, error handler.
- [ ] **Step 4:** Tests PASS. `pnpm --filter api exec wrangler dev --local` starts and `curl localhost:8787/health` returns `{"ok":true}`.
- [ ] **Step 5:** Commit `feat(api): worker skeleton, D1 schema, error handling`.

### Task 4: Password hashing

**Files:** Create `apps/api/src/auth/password.ts`; Test `apps/api/test/password.test.ts`

**Interfaces:**
- Produces: `hashPassword(password: string): Promise<string>`, `verifyPassword(password: string, stored: string): Promise<boolean>` — format and parameters from Global Constraints; comparison in constant time.

- [ ] **Step 1: Failing tests** — hash starts with `"pbkdf2$100000$"`; two hashes of the same password differ; verify correct → true; wrong → false; malformed stored string → false (no throw).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement with `crypto.subtle` (`importKey` + `deriveBits`, 256 bits). **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(api): PBKDF2 password hashing`.

### Task 5: Invites + registration

**Files:** Create `apps/api/src/admin/routes.ts`, `apps/api/src/auth/session.ts`, `apps/api/src/auth/routes.ts`; Test `apps/api/test/register.test.ts`, `apps/api/test/admin.test.ts`

**Interfaces:**
- Consumes: `hashPassword` (Task 4), `HttpError` (Task 3).
- Produces:
  - `POST /admin/invites` with header `Authorization: Bearer <ADMIN_TOKEN>`, body `{ "count"?: number }` (1–20, default 1) → 201 `{ "codes": string[] }`. Codes: 10 chars from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`. Wrong/missing token → 401.
  - `createSession(env: Env, userId: string, ttlMs: number): Promise<{ id: string; cookie: string }>` — `cookie` is the full `Set-Cookie` value per Global Constraints.
  - `POST /auth/register` body `{ email, password, inviteCode }` → 201 `{ "user": { "id", "email", "isDemo": false } }` + `Set-Cookie`. Errors: invalid email or password < 8 → 400 `invalid_request`; unknown or used invite → 403 `invalid_invite`; email taken → 409 `email_taken`.
  - Invite consumption is a single `UPDATE invites SET used_at=?, used_by=? WHERE code=? AND used_at IS NULL` whose `meta.changes === 1` decides success, done in a `DB.batch` with the user insert.

- [ ] **Step 1: Failing tests**
  - admin: no token → 401; valid → 201 with 3 codes when `count:3`, each matching `/^[A-HJ-NP-Z2-9]{10}$/`.
  - register: valid → 201 + cookie containing `webfy_session=` and `HttpOnly` and **not** `Domain=`; same invite again with other email → 403 `invalid_invite`; two concurrent `Promise.all` registrations with the same code → exactly one 201; `" Rares@X.com "` registers as `rares@x.com`, then `"rares@x.com"` with a fresh code → 409; short password → 400.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(api): invite codes and registration`.

### Task 6: Login, logout, me, session middleware

**Files:** Modify `apps/api/src/auth/session.ts`, `apps/api/src/auth/routes.ts`; Test `apps/api/test/login.test.ts`

**Interfaces:**
- Produces:
  - `type SessionUser = { id: string; email: string | null; isDemo: boolean }`
  - `requireUser: MiddlewareHandler` — reads `webfy_session`, loads the session joined with the user, rejects with 401 `unauthorized` if missing, unknown, expired (`sessions.expires_at` or `users.expires_at` < now). Sets `c.var.user`.
  - `POST /auth/login` `{ email, password }` → 200 `{ user }` + cookie; wrong email or password → 401 `invalid_credentials` (same response for both).
  - `POST /auth/logout` → 204, deletes the session row, `Set-Cookie` with `Max-Age=0`.
  - `GET /auth/me` (requireUser) → 200 `{ user }`.

- [ ] **Step 1: Failing tests** — login after register works with `"  RARES@x.com"`; wrong password → 401 `invalid_credentials`; `/auth/me` with the cookie → user; after logout the same cookie → 401; cookie `webfy_session=garbage` → 401 (not 500); session row with `expires_at` in the past → 401.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(api): login, logout, session middleware`.

### Task 7: Demo guest sessions + cleanup cron

**Files:** Create `apps/api/src/auth/turnstile.ts`, `apps/api/src/cron/cleanup.ts`; Modify `apps/api/src/auth/routes.ts`, `apps/api/src/index.ts`, `apps/api/wrangler.toml` (add `[triggers] crons = ["17 * * * *"]`); Test `apps/api/test/demo.test.ts`

**Interfaces:**
- Produces:
  - `verifyTurnstile(secret: string, token: string, ip: string | null): Promise<boolean>` — POSTs to `https://challenges.cloudflare.com/turnstile/v0/siteverify`.
  - `POST /auth/demo` `{ turnstileToken }` → 201 `{ user: { id, email: null, isDemo: true }, expiresAt }` + 24 h cookie. Creates a user with `is_demo=1`, `expires_at=now+24h`. Turnstile failure → 403 `captcha_failed`. 4th start from the same `CF-Connecting-IP` within 60 min → 429 `too_many_demos`.
  - `cleanupExpiredDemos(env: Env, now: number): Promise<{ deletedUsers: number }>` — deletes demo users with `expires_at < now` (cascades sessions and sites), and `demo_starts` older than 1 h. Exported `scheduled` handler calls it.

- [ ] **Step 1: Failing tests** (mock `fetch` for siteverify via `fetchMock` from `cloudflare:test`; success JSON `{"success":true}`, failure `{"success":false}`)
  - valid token → 201, cookie Max-Age `86400`, `/auth/me` returns `isDemo: true`.
  - failed captcha → 403 `captcha_failed`.
  - 3 starts from IP `1.2.3.4` succeed, 4th → 429; a start from `5.6.7.8` still succeeds.
  - demo user whose `expires_at` is set to the past → `/auth/me` 401; after `cleanupExpiredDemos(env, Date.now())` the user row and their site rows are gone and `deletedUsers === 1`; a real user is untouched.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(api): demo guest sessions and 24h cleanup`.

### Task 8: Sites CRUD

**Files:** Create `apps/api/src/sites/routes.ts`; Test `apps/api/test/sites.test.ts`

**Interfaces:**
- Consumes: `requireUser` (Task 6), `createEmptySite`, `SiteDocumentSchema`, `validateSlug` (Task 2).
- Produces (all behind `requireUser`, only the owner's sites visible; another user's site id → 404 `not_found`):
  - `type SiteSummary = { id: string; slug: string; name: string; updatedAt: number }`
  - `POST /sites` `{ name, slug? }` → 201 `{ site: SiteSummary & { document: SiteDocument } }`. Real users: `slug` required, checked with `validateSlug(…, { isDemo:false })` → 400 `{"error":"invalid_slug","reason":…}`; taken → 409 `slug_taken`. Demo users: `slug` ignored, set to `demo-` + first 8 hex chars of the user id; second site → 403 `demo_limit`.
  - `GET /sites` → `{ sites: SiteSummary[] }` sorted by `updatedAt` desc.
  - `GET /sites/:id` → `{ site: SiteSummary & { document } }`.
  - `PUT /sites/:id` `{ document, baseUpdatedAt }` → 200 `{ updatedAt }`; document validated with `SiteDocumentSchema` → 400 `invalid_request`; `baseUpdatedAt` ≠ stored `updated_at` → 409 `conflict` (prevents two tabs overwriting each other).
  - `DELETE /sites/:id` → 204.

- [ ] **Step 1: Failing tests** — create/list/get round-trip; `slug:"API"` → 400 `invalid_slug`; duplicate slug → 409; demo user's slug starts with `demo-` and second create → 403 `demo_limit`; user B gets 404 on user A's site; PUT with `version: 2` document → 400; PUT with stale `baseUpdatedAt` → 409; PUT body `"hello"` → 400 (not 500); delete then get → 404.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(api): sites CRUD with optimistic concurrency`.

### Task 9: Editor app shell

**Files:** Create `apps/editor/{package.json,tsconfig.json,vite.config.ts,index.html,src/main.tsx,src/App.tsx,src/lib/api.ts,src/pages/{Login,Register,TryDemo,Dashboard}.tsx}`; Test `apps/editor/test/api.test.ts`, `apps/editor/test/Login.test.tsx`

**Interfaces:**
- Consumes: the HTTP API from Tasks 5–8; types from `@webfy/schema`.
- Produces:
  - `api` object in `src/lib/api.ts`: `register(email, password, inviteCode)`, `login(email, password)`, `logout()`, `me()`, `startDemo(turnstileToken)`, `listSites()`, `createSite(name, slug?)` — all `fetch` with `credentials: "include"` against `import.meta.env.VITE_API_URL` (dev: `http://localhost:8787`), throw `ApiError { status: number; code: string }` on non-2xx.
  - Routes: `/login`, `/register`, `/try` (renders Turnstile widget with site key `import.meta.env.VITE_TURNSTILE_SITE_KEY`, dev value `1x00000000000000000000AA` = always pass), `/` → Dashboard (redirects to `/login` when `me()` is 401). Dashboard lists sites and has a "New site" form.
  - Error copy: `invalid_credentials` → "Wrong email or password."; `invalid_invite` → "This invite code is not valid or was already used."; `email_taken` → "An account with this email already exists."; `slug_taken` → "That address is taken."; `too_many_demos` → "Too many demos from your network. Try again in an hour."; anything else → "Something went wrong. Please try again."
  - Styling: plain CSS, clean and neutral; real visual design comes in Plan 3.

- [ ] **Step 1: Failing tests** — `api.login` throws `ApiError` with `code:"invalid_credentials"` on a mocked 401; Login page shows "Wrong email or password." after a failed submit (Testing Library, mocked `api`).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Manual end-to-end** — `pnpm dev`; create an invite with `curl -X POST localhost:8787/admin/invites -H "Authorization: Bearer dev-admin"`; register in the browser, create a site, log out, log in, see the site; open `/try` in a private window, start a demo, create one site, second create shows the demo limit.
- [ ] **Step 6:** Commit `feat(editor): auth screens and dashboard shell`.

### Task 10: Cloudflare setup guide (done together with Rares)

**Files:** Create `docs/SETUP.md`, `apps/api/.dev.vars.example`, `apps/editor/.env.example`

- [ ] **Step 1:** Write `SETUP.md` for a beginner on macOS: create a free Cloudflare account; `pnpm --filter api exec wrangler login`; `wrangler d1 create webfy` and paste the id into `wrangler.toml`; `wrangler d1 migrations apply webfy --remote`; set secrets `ADMIN_TOKEN` and `TURNSTILE_SECRET` with `wrangler secret put`; create a Turnstile widget in the dashboard; deploy the API to its `workers.dev` URL; deploy the editor to Cloudflare Pages; how to create invite codes. Each step: what to click/type and what you should see. A section "When the domain is bought" stays as a placeholder for Plan 2.
- [ ] **Step 2:** Rares follows it with Claude guiding; verify `https://<api>.workers.dev/health` returns `{"ok":true}` and registration works on the deployed editor.
- [ ] **Step 3:** Commit `docs: Cloudflare setup guide`.
