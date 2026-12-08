import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import worker from "../src/index";

const call = (path: string, init?: RequestInit) =>
  worker.fetch(new Request(`http://localhost${path}`, init), env, {} as ExecutionContext);

let counter = 0;
async function realUser(): Promise<{ cookie: string; id: string }> {
  const inv = await call("/admin/invites", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer test-admin" },
    body: "{}",
  });
  const code = ((await inv.json()) as { codes: string[] }).codes[0]!;
  const res = await call("/auth/register", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: `forms${++counter}@x.com`, password: "password1", inviteCode: code }),
  });
  const sid = /__Host-webfy_session=([^;]+)/.exec(res.headers.get("set-cookie")!)![1]!;
  const { user } = (await res.json()) as { user: { id: string } };
  return { cookie: `__Host-webfy_session=${sid}`, id: user.id };
}

const api = (cookie: string, method: string, path: string) =>
  call(path, { method, headers: { cookie } });

async function newSite(u: { cookie: string }, slug: string): Promise<string> {
  const res = await call("/sites", {
    method: "POST",
    headers: { cookie: u.cookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "Forms", slug }),
  });
  expect(res.status).toBe(201);
  return ((await res.json()) as { site: { id: string } }).site.id;
}

async function seed(siteId: string, id: string, createdAt: number) {
  await env.DB.prepare(
    "INSERT INTO form_submissions (id, site_id, page, name, email, message, created_at) VALUES (?, ?, 'home', ?, ?, ?, ?)",
  )
    .bind(`${siteId}:${id}`, siteId, `Name ${id}`, `${id}@e.com`, `Hello ${id}`, createdAt)
    .run();
}

type Page = { submissions: { id: string; page: string; name: string; email: string; message: string; createdAt: number }[]; nextBefore: number | null; nextBeforeId: string | null };

describe("submissions API", () => {
  it("lists newest first", async () => {
    const u = await realUser();
    const id = await newSite(u, "forms-list");
    await seed(id, "a", 1000);
    await seed(id, "c", 3000);
    await seed(id, "b", 2000);
    const res = await api(u.cookie, "GET", `/sites/${id}/submissions`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as Page;
    expect(body.submissions.map((s) => s.id.split(":")[1])).toEqual(["c", "b", "a"]);
    expect(body.submissions[0]).toEqual({
      id: `${id}:c`, page: "home", name: "Name c", email: "c@e.com", message: "Hello c", createdAt: 3000,
    });
    expect(body.nextBefore).toBeNull();
    expect(body.nextBeforeId).toBeNull();
  });

  it("paginates with limit and nextBefore", async () => {
    const u = await realUser();
    const id = await newSite(u, "forms-page");
    await seed(id, "a", 1000);
    await seed(id, "b", 2000);
    await seed(id, "c", 3000);
    const first = (await (await api(u.cookie, "GET", `/sites/${id}/submissions?limit=2`)).json()) as Page;
    expect(first.submissions.map((s) => s.id.split(":")[1])).toEqual(["c", "b"]);
    expect(first.nextBefore).toBe(2000);
    expect(first.nextBeforeId).toBe(`${id}:b`);
    const second = (await (await api(u.cookie, "GET", `/sites/${id}/submissions?limit=2&before=${first.nextBefore}&beforeId=${encodeURIComponent(first.nextBeforeId!)}`)).json()) as Page;
    expect(second.submissions.map((s) => s.id.split(":")[1])).toEqual(["a"]);
    expect(second.nextBefore).toBeNull();
  });

  it("returns rows that share a created_at across a page boundary", async () => {
    const u = await realUser();
    const id = await newSite(u, "forms-tie");
    await seed(id, "a", 1000);
    await seed(id, "b", 2000);
    await seed(id, "c", 2000);
    await seed(id, "d", 3000);
    const ids: string[] = [];
    let q = "limit=2";
    for (let i = 0; i < 5; i++) {
      const page = (await (await api(u.cookie, "GET", `/sites/${id}/submissions?${q}`)).json()) as Page;
      ids.push(...page.submissions.map((s) => s.id.split(":")[1]!));
      if (page.nextBefore === null) break;
      q = `limit=2&before=${page.nextBefore}&beforeId=${encodeURIComponent(page.nextBeforeId!)}`;
    }
    // d first; b and c share 2000 and sit on either side of the first page boundary
    expect(ids).toEqual(["d", "c", "b", "a"]);
  });

  it("404s for another user and 401s when unauthenticated", async () => {
    const a = await realUser();
    const b = await realUser();
    const id = await newSite(a, "forms-owner");
    await seed(id, "a", 1000);
    expect((await api(b.cookie, "GET", `/sites/${id}/submissions`)).status).toBe(404);
    expect((await api(b.cookie, "DELETE", `/sites/${id}/submissions/${id}:a`)).status).toBe(404);
    expect((await call(`/sites/${id}/submissions`)).status).toBe(401);
  });

  it("deletes a submission", async () => {
    const u = await realUser();
    const id = await newSite(u, "forms-del");
    await seed(id, "a", 1000);
    await seed(id, "b", 2000);
    expect((await api(u.cookie, "DELETE", `/sites/${id}/submissions/${id}:a`)).status).toBe(204);
    const body = (await (await api(u.cookie, "GET", `/sites/${id}/submissions`)).json()) as Page;
    expect(body.submissions.map((s) => s.id.split(":")[1])).toEqual(["b"]);
    expect((await api(u.cookie, "DELETE", `/sites/${id}/submissions/${id}:a`)).status).toBe(404);
  });

  it("does not delete another site's submission", async () => {
    const u = await realUser();
    const s1 = await newSite(u, "forms-x1");
    const s2 = await newSite(u, "forms-x2");
    await seed(s2, "other", 1000);
    expect((await api(u.cookie, "DELETE", `/sites/${s1}/submissions/${s2}:other`)).status).toBe(404);
    expect(((await (await api(u.cookie, "GET", `/sites/${s2}/submissions`)).json()) as Page).submissions).toHaveLength(1);
  });

  it("rejects invalid query params", async () => {
    const u = await realUser();
    const id = await newSite(u, "forms-bad");
    for (const q of ["limit=0", "limit=101", "limit=abc", "before=abc", "before=1.5"]) {
      const res = await api(u.cookie, "GET", `/sites/${id}/submissions?${q}`);
      expect(res.status, q).toBe(400);
      expect(await res.json()).toEqual({ error: "invalid_request" });
    }
  });
});
