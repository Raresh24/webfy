import { env } from "cloudflare:workers";
import { describe, expect, it, vi } from "vitest";
import worker from "../src/index";

const call = (path: string, init?: RequestInit) =>
  worker.fetch(new Request(`http://localhost${path}`, init), env, {} as ExecutionContext);

const post = (token: string | null, body: unknown) =>
  call("/admin/invites", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });

describe("POST /admin/invites", () => {
  it("rejects a missing token", async () => {
    const res = await post(null, { count: 1 });
    expect(res.status).toBe(401);
  });

  it("rejects a wrong token", async () => {
    const res = await post("nope", { count: 1 });
    expect(res.status).toBe(401);
  });

  it("creates the requested number of codes", async () => {
    const res = await post("test-admin", { count: 3 });
    expect(res.status).toBe(201);
    const { codes } = (await res.json()) as { codes: string[] };
    expect(codes).toHaveLength(3);
    for (const c of codes) expect(c).toMatch(/^[A-HJ-NP-Z2-9]{10}$/);
    const row = await env.DB.prepare("SELECT code FROM invites WHERE code = ?").bind(codes[0]).first();
    expect(row).not.toBeNull();
  });

  it("defaults to one code and validates the count", async () => {
    const one = await post("test-admin", {});
    expect(one.status).toBe(201);
    expect(((await one.json()) as { codes: string[] }).codes).toHaveLength(1);
    expect((await post("test-admin", { count: 0 })).status).toBe(400);
    expect((await post("test-admin", { count: 21 })).status).toBe(400);
  });
});

const adminPost = (path: string, token: string | null, body: unknown) =>
  call(path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });

let n = 0;
async function user(demo: boolean): Promise<string> {
  let res: Response;
  if (demo) {
    vi.spyOn(globalThis, "fetch").mockImplementation(
      async () => new Response(JSON.stringify({ success: true }), { status: 200 }),
    );
    res = await call("/auth/demo", {
      method: "POST",
      headers: { "content-type": "application/json", "CF-Connecting-IP": `10.9.0.${++n}` },
      body: JSON.stringify({ turnstileToken: "tok" }),
    });
    vi.restoreAllMocks();
  } else {
    const inv = await adminPost("/admin/invites", "test-admin", {});
    const code = ((await inv.json()) as { codes: string[] }).codes[0]!;
    res = await call("/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: `rep${++n}@x.com`, password: "password1", inviteCode: code }),
    });
  }
  const sid = /__Host-webfy_session=([^;]+)/.exec(res.headers.get("set-cookie")!)![1]!;
  return `__Host-webfy_session=${sid}`;
}

async function site(cookie: string, slug: string, publish: boolean): Promise<string> {
  const headers = { cookie, "content-type": "application/json" };
  const res = await call("/sites", { method: "POST", headers, body: JSON.stringify({ name: "Rep", slug }) });
  const id = ((await res.json()) as { site: { id: string } }).site.id;
  if (publish) expect((await call(`/sites/${id}/publish`, { method: "POST", headers })).status).toBe(201);
  return id;
}

const activeDeploy = async (id: string) =>
  (await env.DB.prepare("SELECT active_deploy_id AS a FROM sites WHERE id = ?").bind(id).first<{ a: string | null }>())!.a;

type Republish = { republished: number; failed: { id: string; error: string }[]; next: string | null };

describe("POST /admin/republish", () => {
  it("requires the admin token", async () => {
    expect((await adminPost("/admin/republish", null, {})).status).toBe(401);
    expect((await adminPost("/admin/republish", "nope", {})).status).toBe(401);
  });

  it("validates limit", async () => {
    expect((await adminPost("/admin/republish", "test-admin", { limit: 11 })).status).toBe(400);
    expect((await adminPost("/admin/republish", "test-admin", { limit: 0 })).status).toBe(400);
  });

  it("republishes published real sites page by page and skips demo and unpublished ones", async () => {
    await env.DB.exec("DELETE FROM sites");
    const real = await user(false);
    const demo = await user(true);
    const a = [await site(real, "rep-a", true), await site(real, "rep-b", true), await site(real, "rep-c", true)].sort();
    const demoId = await site(demo, "rep-demo", true);
    const draftId = await site(real, "rep-draft", false);
    const before = new Map<string, string | null>();
    for (const id of [...a, demoId, draftId]) before.set(id, await activeDeploy(id));

    const r1 = (await (await adminPost("/admin/republish", "test-admin", { limit: 2 })).json()) as Republish;
    expect(r1).toEqual({ republished: 2, failed: [], next: a[1] });
    const r2 = (await (await adminPost("/admin/republish", "test-admin", { cursor: r1.next, limit: 2 })).json()) as Republish;
    expect(r2).toEqual({ republished: 1, failed: [], next: null });

    for (const id of a) {
      const now = await activeDeploy(id);
      expect(now).not.toBe(before.get(id));
      expect(await env.SITES.head(`sites/${id}/deploys/${now}/index.html`)).not.toBeNull();
    }
    expect(await activeDeploy(demoId)).toBe(before.get(demoId));
    expect(await activeDeploy(draftId)).toBeNull();
  });

  it("reports an invalid site and keeps going", async () => {
    await env.DB.exec("DELETE FROM sites");
    const real = await user(false);
    const bad = await site(real, "rep-bad", true);
    const good = await site(real, "rep-good", true);
    await env.DB.prepare("UPDATE sites SET document = '{}' WHERE id = ?").bind(bad).run();
    const goodBefore = await activeDeploy(good);
    const badBefore = await activeDeploy(bad);
    const r = (await (await adminPost("/admin/republish", "test-admin", {})).json()) as Republish;
    expect(r.republished).toBe(1);
    expect(r.failed).toEqual([{ id: bad, error: "invalid_site" }]);
    expect(r.next).toBeNull();
    expect(await activeDeploy(good)).not.toBe(goodBefore);
    expect(await activeDeploy(bad)).toBe(badBefore);
  });
});
