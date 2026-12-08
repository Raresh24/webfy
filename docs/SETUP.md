# Webfy setup guide

This guide gets Webfy running on your Mac, then on your own free Cloudflare account. Every step says what to type or click, and what you should see. Take it one step at a time. If something looks different, stop and ask Claude. Check the Troubleshooting section at the bottom first.

You will use the **Terminal** app (press Cmd+Space, type `Terminal`, press Enter). Lines that look like code are typed there, then you press Enter.

> **Known limitation until the domain is bought: do not register on the deployed editor yet.** In production the editor lives on `*.pages.dev` and the API on `*.workers.dev`. Those are different sites, so the browser will not keep the login cookie between them. If you register there anyway, the account is created and the invite code is used up, but you are never logged in, and logging in afterwards loops back to the login page. The real fix comes with the bought domain (`app.` and `api.` of the same domain). Until then, deploying only proves two things: the API answers on `/health`, and the editor page loads. Everything (including login) works fully on your own Mac in Part 1.

---

## Part 1: Run it on your Mac

### 1. Install Node 22

1. Go to https://nodejs.org and download the installer for **version 22** (the LTS one is fine, as long as it starts with 22 or higher). Open it and click through.
2. Close Terminal and open it again. Type:
   ```
   node --version
   ```
   You should see something like `v22.x.x` (or higher).

Prefer Homebrew? `brew install node@22` works too.

### 2. Turn on pnpm

pnpm is the tool that installs the project's pieces. It comes with Node.

```
corepack enable
pnpm --version
```
You should see a version number like `10.28.0`. If `corepack enable` says "permission denied", type `sudo corepack enable` and enter your Mac password (you will not see it as you type).

### 3. Get the code and install

If you do not have the project folder yet:
```
git clone <the repository address Claude gives you> webfy
cd webfy
```
If you already have it, just `cd` into the folder. Then:
```
pnpm install
```
You should see a progress list ending with "Done". It takes a minute.

### 4. Create your local settings

These two files hold fake local secrets. They are ignored by git.

```
cp apps/api/.dev.vars.example apps/api/.dev.vars
cp apps/editor/.env.example apps/editor/.env
```
Nothing is printed. That is normal. The admin password for local use is `dev-admin`. The Turnstile values are Cloudflare's official test keys, which always pass.

### 5. Create the local database

```
pnpm --filter api exec wrangler d1 migrations apply DB --local --persist-to ../../.wrangler/state
```
The `--persist-to` part makes the API and the sites server (which shows your published sites) share one local database and file store. Always include it. It asks "About to apply 5 migration(s). Ok to proceed?" (when you are upgrading from an earlier version, it applies only the new ones, so the number is smaller). Type `y` and press Enter. You should see a table with the migration files and a green check mark.

### 6. Start everything

```
pnpm dev
```
You should see three things start: the API on `http://localhost:8787`, the sites server on `http://localhost:8788` and the editor on `http://localhost:5173`. Leave this Terminal window open. Open http://localhost:5173 in your browser. You should see the Webfy editor.

Check the API: open http://localhost:8787/health. You should see `{"ok":true}`.

### 7. Make an invite code

Registration needs an invite code. Open a **second** Terminal window (Cmd+N) and type:
```
curl -X POST http://localhost:8787/admin/invites -H "Authorization: Bearer dev-admin"
```
You should see something like `{"codes":["K7P3XQ9M2D"]}`. That code is your invite. For several at once, add `-H "Content-Type: application/json" -d '{"count":5}'` (up to 20).

Now go to http://localhost:5173, choose to register, and use the code.

### 8. Publish your first site

1. In the editor, create a site (for example name `Cafe`, address `cafe`).
2. Click **Publish** on the site. After a moment a link appears under the site name.
3. Open `http://cafe.webfy.localhost:8788` (replace `cafe` with your address) in **Chrome**. You should see the starter site with its menu bar and the big top section. Chrome opens `*.localhost` addresses on your own Mac automatically. Safari and Firefox may not, so use Chrome.
4. Change nothing and click **Publish** again, then open **Versions** under the site. You should see two entries (the newest marked **Live**); click **Restore** on the older one to go back to it.

Stop the servers any time with Ctrl+C in the first window.

For local development use Chrome (the browser this was tested in: register, create a site, reload, log out all work on `http://localhost`). Safari has not been tested; if login does not stick in Safari, switch to Chrome or Firefox rather than changing any code.

---

## Part 2: Deploy to Cloudflare

Everything here is free (Cloudflare free plan). No card is needed.

### 1. Create a Cloudflare account

1. Go to https://dash.cloudflare.com/sign-up, enter your email and a password, click **Sign up**.
2. Open the confirmation email and click the link.

You should land on the Cloudflare dashboard.

### 2. Log in from the Terminal

In the project folder:
```
pnpm --filter api exec wrangler login
```
A browser tab opens. Click **Allow**. Back in Terminal you should see "Successfully logged in".

### 3. Create the production database

```
pnpm --filter api exec wrangler d1 create webfy
```
You should see a block ending with a `database_id = "xxxxxxxx-xxxx-..."` line. Copy that long id.

Open `apps/api/wrangler.toml` in any editor (for example TextEdit, or ask Claude to do it). Find the line `database_id = "PASTE-YOUR-D1-ID-HERE"` (inside the `[[env.production.d1_databases]]` part, near the bottom) and replace the text in quotes with your id. Leave the other `database_id` (all zeros) alone. Save.

If Wrangler asks to add the database to your config automatically, say **no**.

### 4. Create the tables in production

```
pnpm --filter api exec wrangler d1 migrations apply DB --remote --env production
```
Type `y` when asked. You should see `0001_init.sql`, `0002_deploys.sql`, `0003_media.sql` and `0004_forms_sessions.sql` with green check marks. (If you set things up earlier and only the newer files are new, see the "Upgrading from ..." sections below.)

### 4b. Create the file storage for published sites

Published sites are stored in a Cloudflare R2 bucket. Create it once:
```
pnpm --filter api exec wrangler r2 bucket create webfy-sites
```
You should see "Created bucket 'webfy-sites'". If Cloudflare asks you to enable R2 first, follow the link, click through (the free plan is enough; a card may be requested for verification but you are not charged within the free limits).

### 5. Create the Turnstile widget (the bot check)

1. In the dashboard, click **Turnstile** in the left menu, then **Add widget**.
2. Name: `webfy`. Under **Hostnames** add `webfy-editor.pages.dev` (if you later find the Pages name was taken, use the real one). You can also add `localhost`.
3. Widget mode: **Managed**. Click **Create**.
4. You get a **Site Key** (public) and a **Secret Key** (private). Copy both somewhere.

Keep both keys handy. You will paste the **Secret Key** in step 6 and use the **Site Key** in step 9.

### 6. Set the secrets

**ADMIN_TOKEN** is your admin password for creating invites. Make up a long random one (you can generate one with `openssl rand -hex 24`) and keep it somewhere safe, such as a password manager.

```
pnpm --filter api exec wrangler secret put ADMIN_TOKEN --env production
```
Paste the value when asked (nothing shows as you paste) and press Enter. If it asks "There doesn't seem to be a Worker called webfy-api. Do you want to create one?", answer `y`. You should see "Success! Uploaded secret ADMIN_TOKEN".

**TURNSTILE_SECRET** is the Secret Key from the Turnstile widget you just created in step 5:
```
pnpm --filter api exec wrangler secret put TURNSTILE_SECRET --env production
```

### 7. Deploy the API

```
pnpm --filter api exec wrangler deploy --env production
```
The first time, Wrangler may ask you to pick a `workers.dev` subdomain name. Choose one. At the end you should see a line like:
```
https://webfy-api.YOURNAME.workers.dev
```
Copy that address. You will need it in step 9 as `VITE_API_URL`.

Important: `ENABLE_TEST_ROUTES` must never be set in production. It turns on a test-only route (the production section of the file leaves it out). Deploying with `--env production` always uses the safe production values from the file.

Check it: open `https://webfy-api.YOURNAME.workers.dev/health`. You should see `{"ok":true}`.

### 8. Create the Pages project for the editor

```
pnpm --filter api exec wrangler pages project create webfy-editor --production-branch main
```
You should see "Successfully created the 'webfy-editor' project" and an address like `https://webfy-editor.pages.dev`. If the address differs (a name was taken), make sure `APP_ORIGIN` in `wrangler.toml` and the Turnstile hostname match it, then redeploy the API (step 7).

### 9. Build and deploy the editor

The editor needs to know where the API is and the Turnstile Site Key. Type this as one block, replacing the two placeholders:

```
VITE_API_URL=https://webfy-api.YOURNAME.workers.dev \
VITE_TURNSTILE_SITE_KEY=YOUR_SITE_KEY \
pnpm --filter editor build
pnpm --filter api exec wrangler pages deploy ../editor/dist --project-name webfy-editor --branch main
```
The build should end with "built in ...s". The deploy should end with a `https://....pages.dev` address. Open it. You should see the Webfy editor.

### 9b. Deploy the sites server

This is the small Worker that serves the published sites from the bucket:
```
pnpm --filter sites exec wrangler deploy --env production
```
You should see a line ending in `workers.dev`. Make sure `database_id` in the `[env.production]` part of `apps/sites/wrangler.toml` is your real D1 id (the same one as for the API).

The sites Worker reads `ROOT_DOMAIN` from `[env.production.vars]` in `apps/sites/wrangler.toml`. It must be your real root domain without `https://` (for example `webfy.app`; the placeholder is `webfy.example.com`). A site is served only when its address is `{slug}.ROOT_DOMAIN`, so until you set it, nothing is served in production. Deploy the sites Worker again after changing it.

Then tell the API how published addresses look. In `apps/api/wrangler.toml`, under `[env.production.vars]`, set `SITES_URL_TEMPLATE` (for example `https://{slug}.YOUR-DOMAIN`) and deploy the API again (step 7).

Note: serving sites on `https://{slug}.YOUR-DOMAIN` needs the domain you buy later. Until then published sites can only be viewed on your Mac (Part 1). The domain step, including the wildcard route `*.YOUR-DOMAIN/*` for the sites Worker, happens with Claude once the domain exists.

### 10. Create an invite in production

```
curl -X POST https://webfy-api.YOURNAME.workers.dev/admin/invites -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```
You should see `{"codes":["..."]}`. Do not use the code to register on the deployed editor yet (see the known limitation at the top).

**You are done with Part 2 when:** `https://webfy-api.YOURNAME.workers.dev/health` returns `{"ok":true}` and the editor page on `pages.dev` loads.

### Before going live: check CPU time

Passwords are hashed with PBKDF2 (100,000 rounds), which is CPU-heavy, and the free Workers plan has a small CPU limit per request. When the domain exists and you do your first real login in production, watch it live:
```
pnpm --filter api exec wrangler tail --env production
```
Log in once and look at the CPU time shown for the request. If requests fail with **error 1102 (Worker exceeded CPU time limit)**, the fix is the Workers Paid plan ($5/month). Do **not** lower the number of PBKDF2 rounds to make it fit.

---

## Upgrading from Plan 1

Do this if you already ran Webfy from the Plan 1 code and now pull Plan 2.

**Production.** Order matters:
1. Apply the new migration **first**:
   ```
   pnpm --filter api exec wrangler d1 migrations apply DB --remote --env production
   ```
   It lists `0002_deploys.sql`. Type `y`.
2. Create the file storage if you have not (Part 2, step 4b).
3. **Only then** deploy the API (Part 2, step 7). If you deploy the API before the migration, the dashboard returns a 500 error because the new code reads tables that do not exist yet.
4. Deploy the sites Worker (Part 2, step 9b).

**Local.** The commands in Part 1 now store the local database in `.wrangler/state` at the project root (`--persist-to ../../.wrangler/state`) so the API and the sites server share it. That is a new, **empty** database, so your old local accounts and sites are not in it. Run the migration step again (Part 1, step 5), start `pnpm dev`, create a new invite (Part 1, step 7) and register again.

---

## Upgrading from Plan 3

Do this if you already ran Webfy from the Plan 3 code and now pull Plan 4 (image uploads, new sections, self-hosted fonts). Plan 4 adds one migration, `0003_media.sql`, which creates the table behind the media library.

**Production.** Order matters:
1. Apply the new migration **first**:
   ```
   pnpm --filter api exec wrangler d1 migrations apply DB --remote --env production
   ```
   It lists `0003_media.sql`. Type `y`.
2. **Only then** deploy the API (Part 2, step 7). If you deploy the API before the migration, opening the media library returns a 500 error because the new code reads a table that does not exist yet.
3. Deploy the sites Worker (Part 2, step 9b) and the editor.

Uploaded images are stored in the same R2 bucket as published sites (`webfy-sites`, under `sites/{siteId}/media/`), so there is nothing new to create.

**Local.** Run the migration step again (Part 1, step 5). It applies only `0003_media.sql` to your existing local database; your accounts and sites stay.

**Fonts need no setup.** The three font families (Inter, Source Serif 4 and JetBrains Mono) are committed to the repo as `.woff2` files in `packages/fonts/files` and bundled into the publish step. Published sites serve the ones their theme uses from their own address. There are no keys, accounts or settings. (Maintainers can re-create the bundled data with `pnpm --filter @webfy/fonts generate`; normal setups never need to.)

## Upgrading from Plan 4

Do this if you already ran Webfy from the Plan 4 code and now pull Plan 5 (contact forms, templates, messages, SEO tags, site settings). Plan 5 adds one migration, `0004_forms_sessions.sql`. It creates the tables for messages and **deletes every existing session**: session ids are now stored hashed, so **everyone has to sign in again once** (you too). Demo visitors simply start a new demo.

**Production.** Do these in this order, from the project folder. The order matters: if the API is deployed before the migration, the dashboard shows an error because the new code reads tables that do not exist yet.

1. Pull the new code and install:
   ```
   git pull
   pnpm install
   ```
2. Apply the migration:
   ```
   pnpm --filter api exec wrangler d1 migrations apply DB --remote --env production
   ```
   It asks "About to apply 1 migration(s). Ok to proceed?". Type `y` and press Enter. You should see `0004_forms_sessions.sql` with a green check mark.
3. Deploy the API:
   ```
   pnpm --filter api exec wrangler deploy --env production
   ```
   It ends with a `https://webfy-api.YOURNAME.workers.dev` line.
4. Deploy the sites server (it now serves contact form posts, `robots.txt` and `sitemap.xml`):
   ```
   pnpm --filter sites exec wrangler deploy --env production
   ```
5. Build and deploy the editor, with the same API address and Turnstile Site Key as in Part 2, step 9 (replace the two placeholders):
   ```
   VITE_API_URL=https://webfy-api.YOURNAME.workers.dev \
   VITE_TURNSTILE_SITE_KEY=YOUR_SITE_KEY \
   pnpm --filter editor build
   pnpm --filter api exec wrangler pages deploy ../editor/dist --project-name webfy-editor --branch main
   ```
6. Open the editor and sign in again.

Sites you published earlier keep working as they are. To give them the new SEO tags, `robots.txt` and `sitemap.xml`, open each one and click **Publish** again. A site only gets a working contact form once it has a Contact form section and has been published again.

**Local.** Apply the new migration (Part 1, step 5). It applies only `0004_forms_sessions.sql`, so the prompt says 1 migration. Your accounts and sites stay, but you sign in once more. Then run `pnpm dev`.

No new secrets, buckets or settings are needed.

## Upgrading from Plan 5

Plan 6 adds one migration, `0005_deploy_document.sql`. It adds a column to the `deploys` table that stores the exact content each publish was built from. Run it **before** deploying the API, in the same order as in the sections above:

```
pnpm --filter api exec wrangler d1 migrations apply DB --remote --env production
```

It asks "About to apply 1 migration(s). Ok to proceed?". Type `y`. Then deploy the API and the other parts as usual. Locally, apply it with the Part 1, step 5 command.

Sites published before this migration have no stored content, so a bulk republish skips them (they are listed under `skipped`) until their owner publishes them once more.

---

## When the domain is bought

The domain is not bought yet. When it is, Claude does these with you: connect `app.` and `api.` of the new domain (the login limitation at the top then goes away), set `APP_ORIGIN` and `SITES_URL_TEMPLATE` in `apps/api/wrangler.toml`, set `ROOT_DOMAIN` in `apps/sites/wrangler.toml`, and add the wildcard route `*.YOUR-DOMAIN/*` for the sites Worker.

---

## Troubleshooting

**`command not found: node` or `pnpm`.** Close Terminal and open it again after installing. Then redo steps 1 and 2 of Part 1.

**`Cannot find module` or odd errors after pulling new code.** Run `pnpm install` again.

**`Address already in use` on `pnpm dev`.** Something else uses port 8787 or 5173, often an earlier `pnpm dev` still running. Press Ctrl+C in that window or close it, then try again.

**Wrangler says you are not logged in, or "Authentication error".** Run `pnpm --filter api exec wrangler login` again.

**`D1_ERROR: no such table`.** The migration was not applied where you are looking. Locally, run the `--local --persist-to ../../.wrangler/state` command from Part 1 step 5. In production, run the `--remote --env production` command from Part 2 step 4 (see also "Upgrading from Plan 1").

**`/health` shows an error page on workers.dev.** Check that `database_id` in `[env.production]` is your real id and that you deployed with `--env production`. Run `pnpm --filter api exec wrangler tail --env production` to watch live errors, then reload the page.

**The deployed editor loads but registration or the bot check fails.** First see the known limitation at the top (cross-site cookies). If the bot check itself fails, make sure the Turnstile widget lists your exact Pages hostname and that `VITE_TURNSTILE_SITE_KEY` was set when you built (rebuild and redeploy the editor if you changed it).

**Browser error mentioning CORS.** `APP_ORIGIN` in `wrangler.toml` must exactly equal the editor address (`https://...pages.dev`, no trailing slash). Fix it, then redeploy the API.
