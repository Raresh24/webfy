import { describe, it, expect } from "vitest";
import { validateSlug, RESERVED_SLUGS } from "../src/slug";

describe("validateSlug", () => {
  it("accepts a normal slug", () => {
    expect(validateSlug("my-site", { isDemo: false })).toEqual({ ok: true });
  });
  it("rejects too short", () => {
    const r = validateSlug("ab", { isDemo: false });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain("3");
  });
  it("rejects 33 chars", () => {
    expect(validateSlug("a".repeat(33), { isDemo: false }).ok).toBe(false);
    expect(validateSlug("a".repeat(32), { isDemo: false }).ok).toBe(true);
  });
  it.each(["My-Site", "-abc", "abc-", "ăbc"])("rejects %s", (s) => {
    expect(validateSlug(s, { isDemo: false }).ok).toBe(false);
  });
  it("rejects reserved slugs", () => {
    const r = validateSlug("api", { isDemo: false });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain("reserved");
    for (const s of ["app", "www", "admin", "mail"]) {
      expect(RESERVED_SLUGS).toContain(s);
    }
  });
  it("demo- prefix only for demo users", () => {
    expect(validateSlug("demo-x1y2", { isDemo: false }).ok).toBe(false);
    expect(validateSlug("demo-x1y2", { isDemo: true })).toEqual({ ok: true });
  });
});
