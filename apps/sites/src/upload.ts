import { uploadContentType } from "@webfy/schema";
import type { Env } from "./env";
import { parseRange } from "./range";
import { UPLOAD_CSP, securityHeaders } from "./headers";

const REVALIDATE = "public, max-age=0, must-revalidate";

const hasBody = (o: R2Object | R2ObjectBody): o is R2ObjectBody => "body" in o;

function headers(extra: Record<string, string> = {}): Headers {
  return securityHeaders({ "Cache-Control": REVALIDATE, ...extra }, UPLOAD_CSP);
}

function plain(status: number, body: string, extra: Record<string, string> = {}, isHead = false) {
  return new Response(isHead ? null : body, {
    status,
    headers: headers({ "content-type": "text/plain; charset=utf-8", ...extra }),
  });
}

function typeOf(path: string, obj: R2Object): string {
  return obj.httpMetadata?.contentType ?? uploadContentType(path) ?? "application/octet-stream";
}

export async function serveUpload(
  request: Request,
  env: Env,
  site: { id: string; deployId: string; spa: boolean },
): Promise<Response> {
  const url = new URL(request.url);
  const isHead = request.method === "HEAD";
  if (request.method !== "GET" && !isHead) {
    return plain(405, "Method not allowed", { Allow: "GET, HEAD" });
  }

  let p: string;
  try {
    p = decodeURIComponent(url.pathname);
  } catch {
    return plain(400, "Bad request", {}, isHead);
  }
  if (p.includes("\0") || p.split("/").includes("..")) return plain(400, "Bad request", {}, isHead);
  // Stored names are NFC; a page made on macOS may link to the decomposed form.
  p = p.replace(/^\/+/, "").normalize("NFC");

  const prefix = `sites/${site.id}/deploys/${site.deployId}/`;
  // Audio and video players ask for slices, and Safari plays nothing without them.
  const range = isHead ? null : request.headers.get("Range");
  // HEAD only needs metadata, and a slice needs the size first: head() never opens a body stream.
  const load = (path: string): Promise<R2Object | R2ObjectBody | null> =>
    isHead || range !== null ? env.SITES.head(prefix + path) : env.SITES.get(prefix + path);

  let path: string;
  let status = 200;
  let obj: R2Object | R2ObjectBody | null = null;

  if (p === "" || p.endsWith("/")) {
    path = p + "index.html";
    obj = await load(path);
  } else {
    path = p;
    obj = await load(path);
    if (!obj) {
      if (await env.SITES.head(`${prefix}${p}/index.html`)) {
        return new Response(null, {
          status: 301,
          headers: headers({
            Location: url.origin + "/" + p.split("/").map(encodeURIComponent).join("/") + "/" + url.search,
          }),
        });
      }
      path = p + ".html";
      obj = await load(path);
      if (!obj && site.spa && !(p.split("/").pop() ?? "").includes(".")) {
        path = "index.html";
        obj = await load(path);
      }
    }
  }

  if (!obj) {
    status = 404;
    path = "404.html";
    obj = await load(path);
    if (!obj) return plain(404, "Not found", {}, isHead);
  }

  const { size, httpEtag: etag } = obj;
  const h = headers({ "Content-Type": typeOf(path, obj), ETag: etag });
  if (status === 200) {
    h.set("Accept-Ranges", "bytes");
    const inm = request.headers.get("If-None-Match");
    if (inm && inm.split(",").some((t) => t.trim() === etag || t.trim() === `W/${etag}`)) {
      if (hasBody(obj)) obj.body.cancel();
      return new Response(null, { status: 304, headers: h });
    }
  }

  if (range !== null) {
    // If-Range: a slice only makes sense next to the bytes the client already has.
    const ifRange = request.headers.get("If-Range");
    const slice =
      status === 200 && (ifRange === null || ifRange === etag) ? parseRange(range, size) : null;
    if (slice === "unsatisfiable") {
      return plain(416, "Range not satisfiable", { "Content-Range": `bytes */${size}` });
    }
    obj = await env.SITES.get(prefix + path, slice ? { range: slice } : {});
    // Pruned between the two reads (a new version just went live).
    if (!obj) return plain(404, "Not found");
    if (slice) {
      status = 206;
      h.set("Content-Length", String(slice.length));
      h.set("Content-Range", `bytes ${slice.offset}-${slice.offset + slice.length - 1}/${size}`);
    }
  }
  return new Response(hasBody(obj) && !isHead ? obj.body : null, { status, headers: h });
}
