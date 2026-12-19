import { MEDIA_FILE_RE, RESERVED_SLUGS } from "@webfy/schema";
import type { Env } from "./env";
import { handleForm } from "./forms";
import { securityHeaders } from "./headers";
import { serveUpload } from "./upload";



const TYPES: Record<string, string> = {
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  avif: "image/avif",
  woff2: "font/woff2",
  webp: "image/webp",
  ico: "image/x-icon",
  txt: "text/plain; charset=utf-8",
  xml: "application/xml; charset=utf-8",
  json: "application/json; charset=utf-8",
};

const NOT_PUBLISHED =
  "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><title>Not published</title></head><body><p>This site hasn't been published yet.</p></body></html>";

function plain(status: number, body: string, extra: Record<string, string> = {}) {
  return new Response(body, {
    status,
    headers: securityHeaders({ "content-type": "text/plain; charset=utf-8", ...extra }),
  });
}

function slugFromHost(hostHeader: string, rootDomain: string): string | null {
  const host = hostHeader.toLowerCase().replace(/:\d+$/, "");
  const suffix = "." + rootDomain.toLowerCase();
  if (!host.endsWith(suffix)) return null;
  const label = host.slice(0, -suffix.length);
  if (!label || label.includes(".")) return null;
  return label;
}

const hasBody = (o: R2Object | R2ObjectBody): o is R2ObjectBody => "body" in o;

function contentType(key: string, obj: R2Object): string {
  const meta = obj.httpMetadata?.contentType;
  if (meta) return meta;
  const last = key.split("/").pop() ?? "";
  const ext = last.includes(".") ? last.split(".").pop()!.toLowerCase() : "";
  return TYPES[ext] ?? "application/octet-stream";
}

const IMMUTABLE = "public, max-age=31536000, immutable";

function deployHeaders(path: string, isDemo: boolean): Headers {
  const h = securityHeaders();
  h.set(
    "Cache-Control",
    path.startsWith("assets/") || path.startsWith("media/")
      ? IMMUTABLE
      : "public, max-age=0, must-revalidate",
  );
  if (isDemo) h.set("X-Robots-Tag", "noindex");
  return h;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();
    const root = env.ROOT_DOMAIN.toLowerCase();
    if (host === root || host === `www.${root}`) {
      return new Response(null, {
        status: 308,
        headers: securityHeaders({ Location: `${env.APP_URL}/` }),
      });
    }
    const slug = slugFromHost(url.hostname, env.ROOT_DOMAIN);
    if (!slug || RESERVED_SLUGS.includes(slug)) return plain(404, "Not found");

    const isForm = request.method === "POST" && url.pathname === "/_webfy/forms";
    const site = await env.DB.prepare(
      "SELECT s.id AS id, s.active_deploy_id AS deployId, u.is_demo AS isDemo, s.kind AS kind, d.spa AS spa FROM sites s JOIN users u ON u.id = s.owner_id LEFT JOIN deploys d ON d.id = s.active_deploy_id WHERE s.slug = ? AND (u.is_demo = 0 OR u.expires_at > ?)",
    )
      .bind(slug, Date.now())
      .first<{ id: string; deployId: string | null; isDemo: number; kind: string; spa: number | null }>();
    if (!isForm && request.method !== "GET" && request.method !== "HEAD") {
      if (site?.kind === "upload" && site.deployId) {
        return serveUpload(request, env, { id: site.id, deployId: site.deployId, spa: site.spa === 1 });
      }
      return plain(405, "Method not allowed", { Allow: "GET, HEAD" });
    }
    if (!site || !site.deployId) {
      return new Response(request.method === "HEAD" ? null : NOT_PUBLISHED, {
        status: 404,
        headers: securityHeaders({
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
        }),
      });
    }

    if (site.kind === "upload") {
      return serveUpload(request, env, { id: site.id, deployId: site.deployId, spa: site.spa === 1 });
    }

    if (isForm) return handleForm(request, env, { id: site.id, isDemo: site.isDemo === 1 }, Date.now());

    let pathname: string;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      return plain(400, "Bad request");
    }
    if (pathname.includes("\0") || pathname.split("/").includes("..")) {
      return plain(400, "Bad request");
    }

    const lower = pathname.toLowerCase();
    const segments = lower.split("/").filter((s) => s !== "");
    const last = segments[segments.length - 1] ?? "";
    const trailing = lower.endsWith("/");
    const needsSlash = !trailing && segments.length > 0 && !last.includes(".");
    // Redirect targets are absolute same-origin URLs built from re-encoded
    // segments, so a leading "//" can never become a protocol-relative URL.
    const redirect = (forceSlash = false) =>
      new Response(null, {
        status: 301,
        headers: securityHeaders({
          Location:
            url.origin +
            "/" +
            segments.map(encodeURIComponent).join("/") +
            (segments.length > 0 && (trailing || needsSlash || forceSlash) ? "/" : "") +
            url.search,
        }),
      });
    if (lower !== pathname || needsSlash) return redirect();

    let path: string;
    if (trailing || segments.length === 0) {
      path = [...segments, "index.html"].join("/");
    } else {
      path = segments.join("/");
    }

    const prefix = `sites/${site.id}/deploys/${site.deployId}/`;
    const isDemo = site.isDemo === 1;
    let status = 200;
    let key = prefix + path;
    const isHead = request.method === "HEAD";
    // HEAD only needs metadata: head() never opens a body stream.
    const load = (k: string): Promise<R2Object | R2ObjectBody | null> => (isHead ? env.SITES.head(k) : env.SITES.get(k));
    // Media lives outside deploys; any /media/... path that is not a valid
    // file name falls through to the 404 page.
    let obj: R2Object | R2ObjectBody | null = null;
    if (segments[0] === "media") {
      if (!trailing && segments.length === 2 && MEDIA_FILE_RE.test(last)) {
        key = `sites/${site.id}/media/${last}`;
        obj = await load(key);
      }
    } else if (path !== "404.html") {
      obj = await load(key);
      if (!obj && !trailing && last.includes(".") && (await env.SITES.head(`${key}/index.html`))) {
        return redirect(true);
      }
    }
    if (!obj) {
      status = 404;
      path = "404.html";
      key = prefix + path;
      obj = await load(key);
      if (!obj) {
        return new Response(request.method === "HEAD" ? null : "Not found", {
          status: 404,
          headers: deployHeaders(path, isDemo),
        });
      }
    }

    const headers = deployHeaders(status === 200 && segments[0] === "media" ? "media/" : path, isDemo);
    headers.set("Content-Type", contentType(key, obj));
    headers.set("ETag", obj.httpEtag);

    if (status === 200) {
      const inm = request.headers.get("If-None-Match");
      if (inm && inm.split(",").some((t) => t.trim() === obj.httpEtag || t.trim() === `W/${obj.httpEtag}`)) {
        if (hasBody(obj)) obj.body.cancel();
        return new Response(null, { status: 304, headers });
      }
    }
    return new Response(hasBody(obj) && !isHead ? obj.body : null, {
      status,
      headers,
    });
  },
} satisfies ExportedHandler<Env>;
