# Webfy

Webfy is a website-builder platform: people build multi-page sites in a visual, section-based editor and publish them with one click on their own subdomain of the platform. The monorepo holds the API (Cloudflare Workers), the browser-based editor (React), and the shared packages they both use. The root domain is configured through the `ROOT_DOMAIN` environment variable, and it is `webfy.localhost` until the real domain is bought.
