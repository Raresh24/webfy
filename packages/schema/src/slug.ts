export const RESERVED_SLUGS: readonly string[] = ["app", "api", "www", "admin", "mail"];

const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])$/;

export type SlugResult = { ok: true } | { ok: false; reason: string };

export function validateSlug(slug: string, opts: { isDemo: boolean }): SlugResult {
  if (slug.length < 3 || slug.length > 32) {
    return { ok: false, reason: "Slug must be between 3 and 32 characters." };
  }
  if (!SLUG_RE.test(slug)) {
    return {
      ok: false,
      reason:
        "Slug may only contain lowercase letters, digits and hyphens, and must start and end with a letter or digit.",
    };
  }
  if (RESERVED_SLUGS.includes(slug)) {
    return { ok: false, reason: `"${slug}" is reserved.` };
  }
  if (!opts.isDemo && slug.startsWith("demo-")) {
    return { ok: false, reason: 'Slugs starting with "demo-" are reserved.' };
  }
  return { ok: true };
}
