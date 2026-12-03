# Webfy

Webfy is a website-builder platform: people build multi-page sites in a visual, section-based editor and publish them with one click on their own subdomain of the platform. The monorepo holds the API (Cloudflare Workers), the browser-based editor (React), and the shared packages they both use. The sites server reads the root domain from its `ROOT_DOMAIN` variable (`apps/sites/wrangler.toml`), and it is `webfy.localhost` until the real domain is bought.

## Run it locally

Short version: `pnpm install`, copy `apps/api/.dev.vars.example` to `apps/api/.dev.vars` and `apps/editor/.env.example` to `apps/editor/.env`, then `pnpm dev`. The full beginner-friendly walkthrough, including deploying to Cloudflare, is in [docs/SETUP.md](docs/SETUP.md).
