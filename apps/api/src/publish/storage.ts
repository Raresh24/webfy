import type { RenderedFile } from "@webfy/renderer";
import type { Env } from "../env";

export const siteUrl = (env: Pick<Env, "SITES_URL_TEMPLATE">, slug: string): string =>
  env.SITES_URL_TEMPLATE.replace("{slug}", slug);

export const deployPrefix = (siteId: string, deployId: string): string =>
  `sites/${siteId}/deploys/${deployId}/`;

/** Uploads every file in parallel; string bodies go up as UTF-8, binary bodies (fonts) as-is. Rejects if any upload fails (caller cleans up). */
export async function putDeployFiles(
  bucket: R2Bucket,
  siteId: string,
  deployId: string,
  files: RenderedFile[],
): Promise<void> {
  const prefix = deployPrefix(siteId, deployId);
  const results = await Promise.allSettled(
    files.map((f) =>
      bucket
        .put(prefix + f.path, f.body, {
          httpMetadata: { contentType: f.contentType },
          onlyIf: new Headers({ "If-None-Match": "*" }),
        })
        .then((obj) => {
          // null = precondition failed = the key already exists; deploy ids are unique, so this is a bug.
          if (obj === null) throw new Error("deploy key exists");
        }),
    ),
  );
  const failed = results.find((r) => r.status === "rejected");
  if (failed) throw (failed as PromiseRejectedResult).reason;
}

/** Deletes every object whose key starts with `prefix` (paginated list, batches of up to 1000). */
export async function deletePrefix(bucket: R2Bucket, prefix: string): Promise<void> {
  if (!prefix.endsWith("/")) throw new Error(`deletePrefix: prefix must end with "/": ${prefix}`);
  for (;;) {
    const page = await bucket.list({ prefix, limit: 1000 });
    if (page.objects.length === 0) return;
    await bucket.delete(page.objects.map((o) => o.key));
    if (!page.truncated) return;
  }
}
