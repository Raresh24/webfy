import { afterEach, describe, expect, it, vi } from "vitest";
import { api, ApiError } from "../src/lib/api";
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
