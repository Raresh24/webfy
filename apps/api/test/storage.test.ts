import { env } from "cloudflare:workers";
import { describe, expect, it, vi } from "vitest";
import { deletePrefix, putDeployFiles } from "../src/publish/storage";

describe("deletePrefix", () => {
  it("refuses a prefix that does not end with a slash", async () => {
    await env.SITES.put("sites/abc/deploys/d1/index.html", "x");
    await expect(deletePrefix(env.SITES, "sites/abc")).rejects.toThrow(/end with/);
    expect(await env.SITES.get("sites/abc/deploys/d1/index.html")).not.toBeNull();
  });

  it("stops when a page has no objects, even if it claims to be truncated", async () => {
    const list = vi.fn(async () => ({ objects: [], truncated: true }));
    const bucket = { list, delete: vi.fn() } as unknown as R2Bucket;
    await deletePrefix(bucket, "sites/x/");
    expect(list).toHaveBeenCalledTimes(1);
  });

  it("deletes everything under the prefix", async () => {
    await env.SITES.put("sites/del/a", "1");
    await env.SITES.put("sites/del/b/c", "2");
    await env.SITES.put("sites/delx/keep", "3");
    await deletePrefix(env.SITES, "sites/del/");
    expect((await env.SITES.list({ prefix: "sites/del/" })).objects).toEqual([]);
    expect(await env.SITES.get("sites/delx/keep")).not.toBeNull();
  });
});

describe("putDeployFiles", () => {
  it("writes new keys and refuses to overwrite an existing one", async () => {
    const files = [{ path: "index.html", body: "<p>a</p>", contentType: "text/html" }];
    await putDeployFiles(env.SITES, "stor1", "d1", files);
    const obj = await env.SITES.get("sites/stor1/deploys/d1/index.html");
    expect(await obj!.text()).toBe("<p>a</p>");
    await expect(
      putDeployFiles(env.SITES, "stor1", "d1", [{ ...files[0]!, body: "<p>b</p>" }]),
    ).rejects.toThrow("deploy key exists");
    expect(await (await env.SITES.get("sites/stor1/deploys/d1/index.html"))!.text()).toBe("<p>a</p>");
  });
});
