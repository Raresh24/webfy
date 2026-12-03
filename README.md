# Webfy

Webfy is a website-builder platform: people sign up, describe the site they want, and get a live site on their own subdomain of the platform. The monorepo holds the API (Cloudflare Workers), the browser-based editor (React), and the shared packages they both use. The root domain is configured through the `ROOT_DOMAIN` environment variable, and it is `webfy.localhost` until the real domain is bought.
