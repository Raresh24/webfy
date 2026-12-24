# Webfy setup guide

This guide gets Webfy running on your Mac (Part 1), then on the internet through Cloudflare and GitHub (Part 2). Every step says what to type or click, and what you should see. Take it one step at a time. If something looks different, stop and ask Claude. Check the Troubleshooting section at the bottom first.

In Part 1 you use the **Terminal** app (press Cmd+Space, type `Terminal`, press Enter). Lines that look like code are typed there, then you press Enter.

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

## Part 2: Production (Cloudflare + GitHub)

In production Webfy runs on Cloudflare and is deployed by **GitHub Actions**: you click a button on GitHub and a robot tests, migrates, deploys and checks everything, always in the same safe order. You do this almost entirely in the browser. The only Terminal commands are one to make a password and one to create your first invite.

### Two domains, and why

Webfy uses two domains:

- the **app domain** (`APP_DOMAIN` below) hosts the editor at `app.APP_DOMAIN` and the API at `api.APP_DOMAIN`;
- the **sites domain** (`SITES_DOMAIN` below) hosts the published sites at `<slug>.SITES_DOMAIN`.

For example `usewebfy.dev` as the app domain and `webfy.page` as the sites domain. They are separate because anonymous demo visitors can publish public pages; if one of those pages is abused, only the sites domain can end up on a blocklist, not the domain the app runs on. A single domain is possible but untested, and it gives up the isolation described above; ask Claude before choosing it. Wherever this guide says `APP_DOMAIN` or `SITES_DOMAIN`, type your real domain.

What it costs: the domains (about 10 to 15 dollars a year each) and nothing else. Cloudflare's free plan covers the rest, except one possible upgrade in step 12.

### 1. Create a Cloudflare account

1. Go to https://dash.cloudflare.com/sign-up, enter your email and a password, click **Sign up**.
2. Open the confirmation email and click the link.

You should land on the Cloudflare dashboard.

### 2. Turn on R2 (file storage)

Published sites and uploaded images are stored in Cloudflare R2.

1. In the left menu click **R2 Object Storage** (under Storage & databases).
2. Click through the activation. Cloudflare may ask for a card. The free tier is enough and you are not charged within it.

You should see the R2 page with an empty bucket list. Do not create a bucket yourself; the bootstrap workflow does it.

### 3. Buy the domains

1. In the dashboard click **Domain Registration**, then **Register Domains**.
2. Search for your app domain, add it to the cart and pay. Do the same for the sites domain (skip this if you use one domain for both).

You should see both domains under **Manage Domains** (Domain Registration). They are now also in your account's website list, which is what the next steps need.

### 4. Create the Turnstile widget (the bot check)

1. In the left menu click **Turnstile**, then **Add widget**.
2. Name: `webfy`. Under **Hostname** add `app.APP_DOMAIN` (your real app domain).
3. Widget mode: **Managed**. Click **Create**.
4. You get a **Site Key** (public) and a **Secret Key** (private). Keep both in a password manager or a private note, never in an issue, pull request, public chat or a file in the repository. You need them again in step 7.

### 5. Create an API token

The token is what lets GitHub deploy for you. It is shown only once.

1. Click your profile icon in the top right, then **My Profile**, then **API Tokens** in the left list.
2. Click **Create Token**. Next to the template **Edit Cloudflare Workers** click **Use template**.
3. Add more permissions with **Add more**:
   - **Account** → **D1** → **Edit**
   - **Zone** → **Zone** → **Read**
   - **Zone** → **DNS** → **Edit**
   - **Zone** → **SSL and Certificates** → **Edit**
   - **Zone** → **Zone Settings** → **Edit**
4. Under **Account Resources** choose **Include** → your account. Under **Zone Resources** choose **Include** → **All zones from an account** and select your account.
5. Click **Continue to summary**, then **Create Token**.
6. Copy the token now. It is shown only once. Keep it in a password manager or a private note, never in an issue, pull request, public chat or a file in the repository, until step 7. If you lose it, create a new one.

### 6. Copy your Account ID

On the dashboard home page, click the three dots next to your account name and choose **Copy account ID**. (It is also on the right side of the **Workers & Pages** overview page.) Keep it with the token.

### 7. Put the secrets into GitHub

1. Make the admin password. In Terminal type:
   ```
   openssl rand -hex 24
   ```
   You should see a line of 48 letters and digits. That is your `ADMIN_TOKEN`. Save it in a password manager; you need it again for invites.
2. On GitHub open the repository, then **Settings** → **Secrets and variables** → **Actions**.
3. On the **Secrets** tab click **New repository secret** four times, once for each (name on the left, value on the right):

   | Name | Value |
   | --- | --- |
   | `CLOUDFLARE_API_TOKEN` | the token from step 5 |
   | `CLOUDFLARE_ACCOUNT_ID` | the Account ID from step 6 |
   | `ADMIN_TOKEN` | the line from `openssl rand` |
   | `TURNSTILE_SECRET` | the Turnstile Secret Key from step 4 |

4. Open the **Variables** tab, click **New repository variable**, name `TURNSTILE_SITE_KEY`, value the Turnstile Site Key from step 4.

You should see four secrets and one variable listed. Secrets are hidden after saving; that is normal.

### How to run a workflow, and how to read a failure

Steps 8, 10 and the optional republish use the same click path:

1. On GitHub open the repository and click the **Actions** tab.
2. In the left list click the workflow named in the step.
3. Click **Run workflow** (right side), keep the branch on **main**, fill in any input the step mentions, and click the green **Run workflow** button.
4. After a few seconds a new run appears at the top. Click it, then click the job name. Steps get a green check as they finish. Wait until the whole run is green or red.

If a run ends with a red ✗, click it, then the job; the step that failed is the red one, with its output below. Copy that step's name and its last lines and send them to Claude in the project chat. Never post them in a GitHub issue: the repository is public. The lines normally contain no secrets, but if anything looks like a key or token, black it out first.

### 8. Bootstrap production (once)

Run the workflow **Bootstrap production (run once)**. In its `sites_domain` box type your sites domain (for example `webfy.page`, no `https://`), and in `app_domain` your app domain (for example `usewebfy.dev`). If you use one domain for both, type it twice.

It creates the D1 database and the R2 bucket (if missing), adds the DNS records for the sites domain and turns on **Always Use HTTPS** for both domains. When it is green, click the run and read its log or the summary at the bottom. You should see these lines:
```
D1 database id: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```
The id is not secret. Running it again is safe: it says "exists" instead of creating things twice.

If it fails with "No Cloudflare zone found", the domain is not in your Cloudflare account yet (step 3), or the token lacks **Zone** → **Zone** → **Read** (step 5). If it fails with an authentication error, check the token permissions (step 5).

### 9. Fill in the domains and the D1 id

Three files need your real values: `apps/api/wrangler.toml`, `apps/sites/wrangler.toml` and `apps/editor/wrangler.toml`. They contain placeholders (`YOUR-DOMAIN`, `webfy.example.com`, `PASTE-YOUR-D1-ID-HERE`) that the deploy refuses to run with.

The simplest way: send Claude your **app domain**, your **sites domain** and the **D1 id** from step 8. Claude opens a small pull request with the D1 id and your domains and merges it after checking; there is nothing for you to click unless Claude asks. The workflows deploy only from the `main` branch, so the change must be merged before step 10.

### 10. Deploy to production

Run the workflow **Deploy to production** (no inputs). It takes a few minutes. If it is not green, or gives no answer after 15 minutes, send Claude the name of the failed step. It always works in this order and stops at the first failure:

1. install, type-check and run all tests;
2. check the configuration files;
3. update the database tables (D1 migrations);
4. deploy the API and set its secrets;
5. deploy the sites worker;
6. build and deploy the editor;
7. a smoke test that visits the live addresses.

You should see every step green. Then open `https://api.APP_DOMAIN/health`: it shows `{"ok":true}`. Open `https://app.APP_DOMAIN`: you should see the Webfy editor. The first time, a new address can take a minute or two before it answers.

If the config check step fails, its output lists exactly which file and which value is wrong. Send it to Claude.

### 11. Create your first invite

Registration needs an invite code. In Terminal (replace the two placeholders):
```
curl -X POST https://api.APP_DOMAIN/admin/invites -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```
You should see something like `{"codes":["K7P3XQ9M2D"]}`. That code is your invite. Keep it private. Do not paste this command or its output anywhere public.

### 12. First login and the CPU check

1. Open `https://app.APP_DOMAIN`, choose to register and use the invite code. You should land on your dashboard and stay logged in after a reload.
2. Create a site and click **Publish**. The link under the site name should open your site at `https://<slug>.SITES_DOMAIN`.
3. Check that logging in was not too heavy for the free plan. Passwords are hashed with PBKDF2 (100,000 rounds), which uses CPU, and the free Workers plan has a small CPU limit per request. In Cloudflare open **Workers & Pages** → **webfy-api** → **Logs**, look for `POST /auth/login` and read its CPU time. It can take a minute to show up.

If login fails with **error 1102 (Worker exceeded CPU time limit)**, upgrade: **Workers & Pages** → **Plans** → **Workers Paid** ($5/month). Do **not** lower the number of PBKDF2 rounds to make it fit.

**You are done when** the deploy run is green, you can log in at `https://app.APP_DOMAIN` and a published site opens on the sites domain. Visiting the bare sites domain (or `www.`) sends people to the app.

### After a renderer change: republish all sites

Published sites are static files. When the way sites are rendered changes (a new release with design or SEO changes), existing sites keep their old files until published again. Run the workflow **Republish all sites** (no inputs). It rebuilds every site from the content of its last publish and prints one line per batch. Sites published before migration 0005 have no stored content; they are listed as skipped until their owner publishes them once more. Each republish adds a version to a site, and the Versions list keeps the newest 10. If a run stops early it prints the cursor to resume from; start the workflow again and paste it into the `cursor` box (`limit` is how many sites go in one call, 1 to 10).

### Deploying from your own computer (optional)

You normally never need this; the workflows do it. It is here in case GitHub is unavailable or you want to understand what the robot does. You need the project from Part 1, and the real values already filled into the three `wrangler.toml` files (step 9). Log in once:
```
pnpm --filter api exec wrangler login
```
A browser tab opens. Click **Allow**. In Terminal you should see "Successfully logged in".

Then run these in this order (the order matters; the database must be updated before the new API goes live):

1. **Apply migrations.**
   ```
   pnpm --filter api exec wrangler d1 migrations apply DB --remote --env production
   ```
   Type `y` when asked.
2. **Deploy the API.**
   ```
   pnpm --filter api exec wrangler deploy --env production
   ```
3. **Set the API secrets** (paste each value when asked; nothing shows as you paste):
   ```
   pnpm --filter api exec wrangler secret put ADMIN_TOKEN --env production
   pnpm --filter api exec wrangler secret put TURNSTILE_SECRET --env production
   ```
4. **Deploy the sites worker.**
   ```
   pnpm --filter sites exec wrangler deploy --env production
   ```
5. **Build and deploy the editor.** The editor is a Worker that serves its own files (there is no Pages project). Replace the two placeholders:
   ```
   VITE_API_URL=https://api.APP_DOMAIN \
   VITE_TURNSTILE_SITE_KEY=YOUR_SITE_KEY \
   pnpm --filter editor build
   pnpm --filter editor exec wrangler deploy --env production
   ```

`ENABLE_TEST_ROUTES` must never be set in production; the production section of `apps/api/wrangler.toml` leaves it out, and the deploy workflow checks it.

---

## Upgrading from Plan 1

Do this if you already ran Webfy from the Plan 1 code and now pull Plan 2.

**Production.** The **Deploy to production** workflow (Part 2, step 10) already applies migrations before it deploys the API, so running it does all of this in the right order. The steps below matter only for a manual deploy ("Deploying from your own computer"). Order matters:
1. Apply the new migration **first**:
   ```
   pnpm --filter api exec wrangler d1 migrations apply DB --remote --env production
   ```
   It lists `0002_deploys.sql`. Type `y`.
2. Make sure the R2 bucket exists (the bootstrap workflow creates it, Part 2, step 8).
3. **Only then** deploy the API (manual step 2). If you deploy the API before the migration, the dashboard returns a 500 error because the new code reads tables that do not exist yet.
4. Deploy the sites Worker (manual step 4).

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
2. **Only then** deploy the API (manual step 2). If you deploy the API before the migration, opening the media library returns a 500 error because the new code reads a table that does not exist yet.
3. Deploy the sites Worker (manual step 4) and the editor (manual step 5).

The deploy workflow does all of this for you.

Uploaded images are stored in the same R2 bucket as published sites (`webfy-sites`, under `sites/{siteId}/media/`), so there is nothing new to create.

**Local.** Run the migration step again (Part 1, step 5). It applies only `0003_media.sql` to your existing local database; your accounts and sites stay.

**Fonts need no setup.** The 65 font families (Inter, Source Serif 4, JetBrains Mono and the ones the style packs use) are committed to the repo as `.woff2` files in `packages/fonts/files` and uploaded with the API as private assets (the `FONTS` binding in `apps/api/wrangler.toml`), which it reads when a site is published. Published sites serve the ones their theme uses from their own address. There are no keys, accounts or settings. (Maintainers can re-create the list of font faces with `pnpm --filter @webfy/fonts generate`; normal setups never need to.)

## Upgrading from Plan 4

Do this if you already ran Webfy from the Plan 4 code and now pull Plan 5 (contact forms, templates, messages, SEO tags, site settings). Plan 5 adds one migration, `0004_forms_sessions.sql`. It creates the tables for messages and **deletes every existing session**: session ids are now stored hashed, so **everyone has to sign in again once** (you too). Demo visitors simply start a new demo.

**Production.** Run the **Deploy to production** workflow (Part 2, step 10); it follows this order by itself. For a manual deploy, do these in this order, from the project folder. The order matters: if the API is deployed before the migration, the dashboard shows an error because the new code reads tables that do not exist yet.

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
   It ends with a line showing the API address.
4. Deploy the sites server (it now serves contact form posts, `robots.txt` and `sitemap.xml`):
   ```
   pnpm --filter sites exec wrangler deploy --env production
   ```
5. Build and deploy the editor (Part 2, "Deploying from your own computer", step 5).
6. Open the editor and sign in again.

Sites you published earlier keep working as they are. To give them the new SEO tags, `robots.txt` and `sitemap.xml`, open each one and click **Publish** again. A site only gets a working contact form once it has a Contact form section and has been published again.

**Local.** Apply the new migration (Part 1, step 5). It applies only `0004_forms_sessions.sql`, so the prompt says 1 migration. Your accounts and sites stay, but you sign in once more. Then run `pnpm dev`.

No new secrets, buckets or settings are needed.

## Upgrading from Plan 5

Plan 6 adds one migration, `0005_deploy_document.sql`. It adds a column to the `deploys` table that stores the exact content each publish was built from. Run it **before** deploying the API, in the same order as in the sections above:

```
pnpm --filter api exec wrangler d1 migrations apply DB --remote --env production
```

It asks "About to apply 1 migration(s). Ok to proceed?". Type `y`. Then deploy the API and the other parts as usual (or just run the **Deploy to production** workflow). Locally, apply it with the Part 1, step 5 command.

The **Deploy to production** workflow applies this migration for you, before the API. Sites published before it have no stored content; see "After a renderer change: republish all sites" in Part 2.

---

## Updating style packs from Forme

The style packs take their design tokens from the [Forme](https://github.com/Raresh24/forme-atlas) atlas. To pull in a newer version:

1. Clone it: `git clone --depth 1 https://github.com/Raresh24/forme-atlas /tmp/forme-atlas`.
2. Regenerate the tokens: `pnpm --filter @webfy/tools import-forme -- --forme /tmp/forme-atlas`. This rewrites `packages/renderer/src/packs/forme.generated.ts` and records the commit.
3. Render the showcase (a site that uses every section and variant, once per pack): `pnpm --filter @webfy/tools showcase -- --out tools/showcase/out`. To render and shoot a single pack, add `--only <id>` (repeatable, or a comma list; `classic` is also an id) to both the showcase command and the `shoot.py` command in step 4.
4. Take the screenshots. One time, make a Python venv with Playwright 1.63.0 and its browser: `python3 -m venv ~/pwvenv && ~/pwvenv/bin/pip install playwright==1.63.0 && ~/pwvenv/bin/playwright install chromium`. Then run `~/pwvenv/bin/python -I tools/showcase/shoot.py --out tools/showcase/out --forme /tmp/forme-atlas`. Put `PLAYWRIGHT_BROWSERS_PATH=<folder>` in front only when the browsers live somewhere other than Playwright's default folder (for example `/opt/pw-browsers` on a shared machine). The `compare-<id>.png` files put the Forme cover next to the Webfy page; `<id>-404.png` and `<id>-sent.png` show the not-found and form-sent pages.
5. Review the diff and the screenshots by eye (there is no pixel test), copy the shots you want into `docs/images/styles/`, run `pnpm test && pnpm typecheck`, and open a pull request.

To add a pack: add its id to `PILOT_IDS` in `tools/src/import-forme.ts` and run `import-forme`; add its fonts with `packages/fonts/scripts/generate.mjs` (see the comment at the top of that file); write its stylesheet in `packages/renderer/src/packs/css/<id>.ts` and register it in `PACK_CSS` in `packages/renderer/src/packs/index.ts` (a pack whose stylesheet reads the pointer variables `--wf-px`, `--wf-mx`, `--wf-tx` also goes in `POINTER_PACKS`, and one that switches heroes and text blocks to the editorial layout also goes in `EDITORIAL_PACKS` there); add its id to the list in `packages/renderer/test/packs-css.test.ts`; say how it lays out cards and testimonials by adding its id to one side of each pair of lists in `packages/renderer/src/looks.ts` (`BOXED_GRID` or `PADDED_GRID`; `BOXED_NUMBERED`, `STACKED_NUMBERED` or `CORNER_NUMBERED`; `FLAT_TESTIMONIALS` or `BOXED_TESTIMONIALS`), so that a single card with its own look or background gets the right padding (a test fails until this is done); if a family has no `latin-ext` build in Fontsource, ship its latin subset only (`latinOnly()` in `generate.mjs`) and add its name to `LATIN_ONLY` in `packages/fonts/test/fonts.test.ts`; every family must still cover the Romanian letters ĂăȘșȚț, so if one lacks them, add a stand-in face under the same family name (`standIn(...)` in `generate.mjs`, a weight-matched font that has the letters; the stand-in is published only for sites that use the pack). Check coverage with fontTools, for example `python3 -c "from fontTools.ttLib import TTFont; c=TTFont('file.woff2').getBestCmap(); print(''.join(ch if ord(ch) in c else '-' for ch in 'ĂăȘșȚț'))"` (`-` marks a missing letter; `packages/fonts/test` fails when a family does not cover them); then run the showcase and compare. The Theme tab's Style picker has a filter field, so a longer list of packs needs no extra work there. To render or shoot one pack while you work, use `--only <id>` on the showcase and `shoot.py`. Merging does not change existing sites: a site only changes when its owner picks a pack and publishes. After a pack stylesheet change, run **Republish all sites**.

---

## Troubleshooting

**`command not found: node` or `pnpm`.** Close Terminal and open it again after installing. Then redo steps 1 and 2 of Part 1.

**`Cannot find module` or odd errors after pulling new code.** Run `pnpm install` again.

**`Address already in use` on `pnpm dev`.** Something else uses port 8787 or 5173, often an earlier `pnpm dev` still running. Press Ctrl+C in that window or close it, then try again.

**Wrangler says you are not logged in, or "Authentication error".** Run `pnpm --filter api exec wrangler login` again.

**`D1_ERROR: no such table`.** The migration was not applied where you are looking. Locally, run the `--local --persist-to ../../.wrangler/state` command from Part 1 step 5. In production, run the `--remote --env production` command from Part 2, "Deploying from your own computer", step 1 (see also "Upgrading from Plan 1").

**`https://api.APP_DOMAIN/health` shows an error page.** Check that `database_id` in `[env.production]` is your real id and that you deployed with `--env production`. Open `https://api.APP_DOMAIN/health` (not a workers.dev address) and, if it fails, look at **Workers & Pages** → **webfy-api** → **Logs** (see step 12).

**A workflow run is red.** Open the run on GitHub (Actions tab), click the job and find the red step. Send Claude the step name and its last lines. The deploy stops at the first failing step, so nothing after it ran.

**Deploy stops at "Apply D1 migrations".** The database update failed. Usually the API token lacks the D1 **Edit** permission (step 5), or `database_id` in `wrangler.toml` is wrong (step 9). Send Claude the step's last lines; do not re-run it repeatedly.

**Deploy stops at "Smoke test".** Everything was deployed, but a live address did not answer as expected. Often a new address needs a minute or two: wait, then re-run the workflow. If it fails again, send Claude the step's last lines; they say which address failed.

**Deploy stops at "Check production config".** A `wrangler.toml` file still has a placeholder or a wrong domain. The output names the file and the value (Part 2, step 9).

**Deploy stops at "Check required settings".** A GitHub secret or the `TURNSTILE_SITE_KEY` variable is missing or empty (Part 2, step 7).

**Login fails with error 1102.** The free Workers plan runs out of CPU time on password hashing. Upgrade to Workers Paid (Part 2, step 12). Never lower the PBKDF2 rounds.

**The deployed editor loads but registration or the bot check fails.** Make sure the Turnstile widget lists `app.APP_DOMAIN` as its hostname and that the `TURNSTILE_SITE_KEY` variable is the widget's Site Key; then run **Deploy to production** again (the editor is built with the key).

**Browser error mentioning CORS.** `APP_ORIGIN` in `apps/api/wrangler.toml` must exactly equal the editor address (`https://app.APP_DOMAIN`, no trailing slash). Fix it, then run **Deploy to production** again.
