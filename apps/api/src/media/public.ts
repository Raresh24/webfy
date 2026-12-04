import { Hono } from "hono";
import { MEDIA_FILE_RE } from "@webfy/schema";
import type { AppEnv } from "../env";
import { MEDIA_CACHE_CONTROL } from "./routes";

/** Site ids are UUIDs (older test data uses short slugs); never dots or slashes, so the key stays under the site's media folder. */
const SITE_ID_RE = /^[A-Za-z0-9-]{1,64}$/;
const CONTENT_TYPES: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", gif: "image/gif" };

/** Public, unauthenticated reads of uploaded images for the editor and published sites. */
export const publicMedia = new Hono<AppEnv>();

publicMedia.on(["GET", "HEAD"], "/:siteId/:file", async (c) => {
  const siteId = c.req.param("siteId");
  const file = c.req.param("file");
  if (!SITE_ID_RE.test(siteId) || !MEDIA_FILE_RE.test(file)) return c.notFound();
  const key = `sites/${siteId}/media/${file}`;
  const isHead = c.req.method === "HEAD";
  const obj = isHead ? await c.env.SITES.head(key) : await c.env.SITES.get(key);
  if (!obj) return c.notFound();
  const headers = new Headers({
    // From the validated extension, never from stored metadata.
    "Content-Type": CONTENT_TYPES[file.slice(file.lastIndexOf(".") + 1)]!,
    "Content-Length": String(obj.size),
    ETag: obj.httpEtag,
    "Cache-Control": MEDIA_CACHE_CONTROL,
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "cross-origin",
  });
  const body = isHead ? null : (obj as R2ObjectBody).body;
  return new Response(body, { status: 200, headers });
});
