# Webfy

Webfy is a website-builder platform: people build multi-page sites in a visual, section-based editor and publish them with one click on their own subdomain of the platform. The monorepo holds the API (Cloudflare Workers), the browser-based editor (React), and the shared packages they both use. The sites server reads the root domain from its `ROOT_DOMAIN` variable (`apps/sites/wrangler.toml`), and it is `webfy.localhost` until the real domain is bought.

## Run it locally

Short version: `pnpm install`, copy `apps/api/.dev.vars.example` to `apps/api/.dev.vars` and `apps/editor/.env.example` to `apps/editor/.env`, then `pnpm dev`. The full beginner-friendly walkthrough, including deploying to Cloudflare, is in [docs/SETUP.md](docs/SETUP.md).

## Editor

![Webfy editor](docs/images/editor.png)

The editor shows your site as it will be published, in a live preview you can switch between desktop, tablet and phone widths. Click a section to select it, then edit its text right in the preview or use the inspector on the right for buttons, links, variants, backgrounds, and the site's colours, fonts and corners. The left panel holds your pages and sections: add, duplicate or delete them, and drag sections into a new order. Every change is undoable, saves automatically (and flushes when you leave), and a site with a problem is never saved half-broken. **Publish** saves, then puts the site live on its subdomain.

### Sections and media

- **Image uploads.** Drop JPEG, PNG, WebP, AVIF or GIF files into the media library (up to 15 MB each). The browser resizes them into several sizes and stores them for you; published pages pick the right size for each screen.
- **Sections.** Navigation bar, hero, text, text with image, cards, testimonials, gallery, video, call to action and footer, each with a few variants.
- **Galleries.** Grid, masonry or carousel, with captions and a lightbox. Without JavaScript every picture is still a plain link to the full-size file.
- **Video.** Paste a YouTube or Vimeo link; the page embeds it privacy-friendly (no cookies until played).
- **Self-hosted fonts.** Inter, Source Serif 4 and JetBrains Mono are served from the site's own address, so there are no calls to Google Fonts. Only the fonts a site uses are included.
- **Limits.** 20 images for a demo site, 500 per real site.

The screenshot shows a gallery with uploaded images, and the browser smoke test that produces it is described in [apps/editor/e2e/README.md](apps/editor/e2e/README.md).
