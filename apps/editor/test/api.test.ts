import { afterEach, describe, expect, it, vi } from "vitest";
import { api, ApiError, deleteMedia, listMedia, mediaBase, putUploadFile, uploadMedia, uploadSite } from "../src/lib/api";
import { errorMessage } from "../src/lib/errors";

function mockFetch(status: number, body: unknown) {
  const fn = vi.fn().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("api", () => {
  it("login throws ApiError with the server's error code on 401", async () => {
    mockFetch(401, { error: "invalid_credentials" });
    const err = await api.login("a@b.co", "pw").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 401, code: "invalid_credentials" });
  });

  it("sends credentials: include and JSON body", async () => {
    const fn = mockFetch(200, { user: { id: "1", email: "a@b.co", isDemo: false } });
    await api.login("a@b.co", "pw");
    const [url, init] = fn.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:8787/auth/login");
    expect(init.credentials).toBe("include");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual({ email: "a@b.co", password: "pw" });
  });

  it("logout handles 204 without a body", async () => {
    mockFetch(204, undefined);
    await expect(api.logout()).resolves.toBeUndefined();
  });

  it("falls back to an unknown code when the error body is not JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("oops", { status: 500 })));
    await expect(api.me()).rejects.toMatchObject({ status: 500, code: "unknown" });
  });

  it("createSite omits slug when not given", async () => {
    const fn = mockFetch(201, { site: { id: "s", slug: "x", name: "N", updatedAt: 1 } });
    await api.createSite("N");
    const init = fn.mock.calls[0]![1] as RequestInit;
    expect(JSON.parse(init.body as string)).toEqual({ name: "N" });
  });
});

describe("errorMessage", () => {
  it.each([
    ["invalid_credentials", "Wrong email or password."],
    ["invalid_invite", "This invite code is not valid or was already used."],
    ["email_taken", "An account with this email already exists."],
    ["slug_taken", "That address is taken."],
    ["too_many_demos", "Too many demos from your network. Try again in an hour."],
    ["captcha_failed", "Verification failed. Please try again."],
    ["whatever", "Something went wrong. Please try again."],
  ])("%s", (code, msg) => {
    expect(errorMessage(code)).toBe(msg);
  });
});

describe("errorMessage overrides", () => {
  it("uses a per-form override for invalid_request and falls back otherwise", () => {
    const o = { invalid_request: "Enter your email and password." };
    expect(errorMessage("invalid_request", o)).toBe("Enter your email and password.");
    expect(errorMessage("invalid_credentials", o)).toBe("Wrong email or password.");
    expect(errorMessage("invalid_request")).toBe("Something went wrong. Please try again.");
  });
});

describe("api publishing", () => {
  it("publish sends a body-less POST with no Content-Type", async () => {
    const fn = mockFetch(201, { deploy: { id: "d1" }, url: "http://x.webfy.localhost:8788" });
    await api.publish("s1");
    const [url, init] = fn.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:8787/sites/s1/publish");
    expect(init.method).toBe("POST");
    expect(init.body).toBeUndefined();
    expect(init.headers).toBeUndefined();
    expect(init.credentials).toBe("include");
  });

  it("activateDeploy posts to the activate path", async () => {
    const fn = mockFetch(200, { deploy: { id: "d1" } });
    await api.activateDeploy("s1", "d1");
    expect((fn.mock.calls[0] as [string])[0]).toBe("http://localhost:8787/sites/s1/deploys/d1/activate");
  });

  it("keeps the invalid_site error list on ApiError.details", async () => {
    mockFetch(422, { error: "invalid_site", errors: [{ path: "pages.0.slug", message: "Slug is taken" }] });
    const err = await api.publish("s1").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).details).toEqual([{ path: "pages.0.slug", message: "Slug is taken" }]);
  });

  it("maps publish errors to friendly copy", () => {
    expect(errorMessage("too_many_publishes")).toBe("You've published a lot in the last hour. Try again a bit later.");
    expect(errorMessage("publish_failed")).toBe("Publishing failed. Your live site wasn't changed. Please try again.");
    expect(errorMessage("invalid_site")).toBe("This site has problems that block publishing.");
  });
});

describe("api sites", () => {
  it("getSite GETs /sites/:id", async () => {
    const fn = mockFetch(200, { site: { id: "s 1" } });
    await api.getSite("s 1");
    const [url, init] = fn.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:8787/sites/s%201");
    expect(init.method).toBe("GET");
  });

  it("saveSite PUTs the document with baseUpdatedAt and optional keepalive", async () => {
    const fn = mockFetch(200, { updatedAt: 5 });
    const doc = { name: "x" } as never;
    await expect(api.saveSite("s1", doc, 3, { keepalive: true })).resolves.toEqual({ updatedAt: 5 });
    const [url, init] = fn.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:8787/sites/s1");
    expect(init.method).toBe("PUT");
    expect(init.keepalive).toBe(true);
    expect(JSON.parse(init.body as string)).toEqual({ document: { name: "x" }, baseUpdatedAt: 3 });
    fn.mockResolvedValue(new Response(JSON.stringify({ updatedAt: 6 }), { status: 200 }));
    await api.saveSite("s1", doc, 3);
    expect((fn.mock.calls[1] as [string, RequestInit])[1].keepalive).toBeUndefined();
  });

  it("has copy for document_too_large and conflict", () => {
    expect(errorMessage("document_too_large")).toBe("This site is too big to save. Remove some content and try again.");
    expect(errorMessage("conflict")).toBe("This site was changed in another tab or on another device.");
  });

  it("uploadMedia posts FormData with sizes and w{width} files and no JSON content type", async () => {
    const item = { id: "a".repeat(24), ext: "webp", width: 960, height: 640, widths: [480, 960], bytes: 2, createdAt: 1, src: "/media/x" };
    const fn = mockFetch(201, { media: item });
    const out = await uploadMedia("s1", {
      width: 960,
      height: 640,
      ext: "webp",
      variants: [
        { width: 480, blob: new Blob(["a"], { type: "image/webp" }) },
        { width: 960, blob: new Blob(["b"], { type: "image/webp" }) },
      ],
    });
    expect(out).toEqual(item);
    const [url, init] = fn.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:8787/sites/s1/media");
    expect(init.method).toBe("POST");
    expect(init.credentials).toBe("include");
    expect(init.headers).toBeUndefined();
    const form = init.body as FormData;
    expect(form).toBeInstanceOf(FormData);
    expect(form.get("width")).toBe("960");
    expect(form.get("height")).toBe("640");
    expect(form.get("w480")).toBeInstanceOf(Blob);
    expect(form.get("w960")).toBeInstanceOf(Blob);
  });

  it("listMedia unwraps the media array", async () => {
    mockFetch(200, { media: [] });
    await expect(listMedia("s1")).resolves.toEqual([]);
  });

  it("deleteMedia rejects with media_in_use on 409", async () => {
    mockFetch(409, { error: "media_in_use" });
    const err = await deleteMedia("s1", "m1").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 409, code: "media_in_use" });
  });

  it("mediaBase points at the API media route", () => {
    expect(mediaBase("s1")).toBe("http://localhost:8787/media/s1");
  });
});

describe("uploads", () => {
  const file = (path: string) => ({ path, size: 1, blob: new Blob(["x"]) });

  it("createSite sends kind: upload without a template", async () => {
    const fn = mockFetch(201, { site: { id: "s" } });
    await api.createSite("N", "n", undefined, "upload");
    expect(JSON.parse((fn.mock.calls[0]![1] as RequestInit).body as string)).toEqual({ name: "N", slug: "n", kind: "upload" });
  });

  it("putUploadFile sends the raw blob as octet-stream and maps errors to ApiError", async () => {
    const fn = mockFetch(413, { error: "file_too_large" });
    const blob = new Blob(["abc"]);
    const err = await putUploadFile("s 1", "u1", "Images/Logo Final.PNG", blob).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 413, code: "file_too_large" });
    const [url, init] = fn.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`http://localhost:8787/sites/s%201/uploads/u1/file?path=${encodeURIComponent("Images/Logo Final.PNG")}`);
    expect(init.method).toBe("PUT");
    expect(init.credentials).toBe("include");
    expect(new Headers(init.headers).get("Content-Type")).toBe("application/octet-stream");
    expect(init.body).toBe(blob);
  });

  it("uploadSite keeps at most 4 PUTs in flight and reports progress", async () => {
    let inFlight = 0;
    let peak = 0;
    const fn = vi.fn(async (url: string, init: RequestInit) => {
      if (init.method === "PUT") {
        inFlight++;
        peak = Math.max(peak, inFlight);
        await new Promise((r) => setTimeout(r, 5));
        inFlight--;
        return new Response(null, { status: 204 });
      }
      if (url.endsWith("/finish")) return new Response(JSON.stringify({ deploy: { id: "u1" }, url: "https://x" }), { status: 201 });
      return new Response(JSON.stringify({ upload: { id: "u1" } }), { status: 201 });
    });
    vi.stubGlobal("fetch", fn);
    const files = Array.from({ length: 10 }, (_, i) => file(`f${i}.js`));
    const progress: [number, number][] = [];
    const out = await uploadSite("s1", { files, skipped: [], bytes: 10 }, false, (d, t) => progress.push([d, t]), new AbortController().signal);
    expect(out.url).toBe("https://x");
    expect(peak).toBe(4);
    expect(fn.mock.calls.filter(([, i]) => (i as RequestInit).method === "PUT")).toHaveLength(10);
    expect(progress[0]).toEqual([0, 10]);
    expect(progress[progress.length - 1]).toEqual([10, 10]);
    expect(JSON.parse((fn.mock.calls.at(-1)![1] as RequestInit).body as string)).toEqual({ spa: false });
  });

  it("uploadSite stops on the first error, aborts in-flight PUTs, cancels and rethrows", async () => {
    const signals: AbortSignal[] = [];
    let puts = 0;
    const fn = vi.fn((url: string, init: RequestInit) => {
      if (init.method === "PUT") {
        puts++;
        signals.push(init.signal!);
        if (puts === 2) return Promise.resolve(new Response(JSON.stringify({ error: "duplicate_path" }), { status: 409 }));
        return new Promise<Response>((_, reject) =>
          init.signal!.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError"))),
        );
      }
      if (init.method === "DELETE") return Promise.resolve(new Response(null, { status: 204 }));
      return Promise.resolve(new Response(JSON.stringify({ upload: { id: "u1" } }), { status: 201 }));
    });
    vi.stubGlobal("fetch", fn);
    const files = Array.from({ length: 10 }, (_, i) => file(`f${i}.js`));
    const err = await uploadSite("s1", { files, skipped: [], bytes: 10 }, false, () => {}, new AbortController().signal).catch((e: unknown) => e);
    expect(err).toMatchObject({ status: 409, code: "duplicate_path" });
    expect(puts).toBe(4);
    expect(signals.every((s) => s.aborted)).toBe(true);
    const del = fn.mock.calls.find(([, i]) => (i as RequestInit).method === "DELETE")!;
    expect(del[0]).toBe("http://localhost:8787/sites/s1/uploads/u1");
    expect(fn.mock.calls.some(([u]) => String(u).endsWith("/finish"))).toBe(false);
  });

  it("uploadSite cancels the upload when the caller aborts", async () => {
    const ctrl = new AbortController();
    const fn = vi.fn((url: string, init: RequestInit) => {
      if (init.method === "PUT") {
        ctrl.abort();
        return new Promise<Response>((_, reject) => {
          if (init.signal!.aborted) reject(new DOMException("aborted", "AbortError"));
          init.signal!.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
        });
      }
      if (init.method === "DELETE") return Promise.resolve(new Response(null, { status: 204 }));
      return Promise.resolve(new Response(JSON.stringify({ upload: { id: "u1" } }), { status: 201 }));
    });
    vi.stubGlobal("fetch", fn);
    const err = await uploadSite("s1", { files: [file("index.html")], skipped: [], bytes: 1 }, false, () => {}, ctrl.signal).catch((e: unknown) => e);
    expect((err as Error).name).toBe("AbortError");
    expect(fn.mock.calls.some(([, i]) => (i as RequestInit).method === "DELETE")).toBe(true);
  });
});
