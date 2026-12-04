import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStarterSite, type SiteDocument } from "@webfy/schema";

vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return { ...actual, api: { saveSite: vi.fn() } };
});

import { ApiError, api } from "../src/lib/api";
import { useAutosave } from "../src/editor/useAutosave";

const saveSite = vi.mocked(api.saveSite);
const base = createStarterSite("Test");
const edit = (n: number): SiteDocument => ({ ...base, name: `Edit ${n}` });

const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

function setup(onUnauthorized = vi.fn()) {
  const hook = renderHook(
    ({ doc }) => useAutosave({ siteId: "s1", doc, baseUpdatedAt: 100, onUnauthorized }),
    { initialProps: { doc: base } },
  );
  return { ...hook, onUnauthorized, change: (doc: SiteDocument) => hook.rerender({ doc }) };
}

beforeEach(() => {
  vi.useFakeTimers();
  saveSite.mockReset();
});
afterEach(() => vi.useRealTimers());

describe("useAutosave", () => {
  it("starts saved and does not save the initial doc", async () => {
    const h = setup();
    expect(h.result.current.status).toBe("saved");
    await advance(5000);
    expect(saveSite).not.toHaveBeenCalled();
  });

  it("debounces three changes into one save with the latest doc, then chains updatedAt", async () => {
    saveSite.mockResolvedValueOnce({ updatedAt: 200 }).mockResolvedValueOnce({ updatedAt: 300 });
    const h = setup();
    h.change(edit(1));
    await advance(400);
    h.change(edit(2));
    await advance(400);
    h.change(edit(3));
    expect(h.result.current.status).toBe("pending");
    await advance(900);
    expect(saveSite).not.toHaveBeenCalled();
    await advance(100);
    expect(saveSite).toHaveBeenCalledTimes(1);
    expect(saveSite).toHaveBeenLastCalledWith("s1", expect.objectContaining({ name: "Edit 3" }), 100);
    expect(h.result.current.status).toBe("saved");

    h.change(edit(4));
    await advance(1000);
    expect(saveSite).toHaveBeenCalledTimes(2);
    expect(saveSite.mock.calls[1]![2]).toBe(200);
    expect(h.result.current.status).toBe("saved");
  });

  it("reports invalid documents with string paths and never calls the API", async () => {
    const h = setup();
    const bad: SiteDocument = { ...base, pages: [{ ...base.pages[0]!, title: "" }, ...base.pages.slice(1)] };
    h.change(bad);
    await advance(3000);
    expect(h.result.current.status).toBe("invalid");
    expect(h.result.current.issues.length).toBeGreaterThan(0);
    expect(h.result.current.issues[0]!.path).toMatch(/^pages\.0\.title/);
    expect(saveSite).not.toHaveBeenCalled();
    h.change(edit(1));
    expect(h.result.current.issues).toEqual([]);
  });

  it("stops for good after a 409 conflict", async () => {
    saveSite.mockRejectedValueOnce(new ApiError(409, "conflict"));
    const h = setup();
    h.change(edit(1));
    await advance(1000);
    expect(h.result.current.status).toBe("conflict");
    h.change(edit(2));
    await advance(60000);
    expect(saveSite).toHaveBeenCalledTimes(1);
    expect(h.result.current.status).toBe("conflict");
    await expect(h.result.current.flush()).resolves.toBe(false);
  });

  it("keeps reporting conflict after undoing to the last saved doc, and flush stays false", async () => {
    saveSite.mockResolvedValueOnce({ updatedAt: 200 }).mockRejectedValueOnce(new ApiError(409, "conflict"));
    const h = setup();
    h.change(edit(1));
    await advance(1000);
    expect(h.result.current.status).toBe("saved");
    h.change(edit(2));
    await advance(1000);
    expect(h.result.current.status).toBe("conflict");
    h.change(edit(1)); // not the same reference: use the exact saved object below
    const saved = saveSite.mock.calls[0]![1];
    h.change(saved);
    expect(h.result.current.status).toBe("conflict");
    await expect(h.result.current.flush()).resolves.toBe(false);
    expect(h.result.current.status).toBe("conflict");
  });

  it("uses a normal fetch (no keepalive) for a large doc on hidden-tab flush", async () => {
    saveSite.mockResolvedValue({ updatedAt: 200 });
    const h = setup();
    const page = base.pages[0]!;
    const section = { ...page.sections[0]!, props: { ...page.sections[0]!.props, pad: "x".repeat(70 * 1024) } };
    h.change({ ...base, pages: [{ ...page, sections: [section, ...page.sections.slice(1)] }, ...base.pages.slice(1)] });
    await act(async () => {
      await h.result.current.flush({ keepalive: true });
    });
    expect(saveSite).toHaveBeenCalledTimes(1);
    expect(saveSite.mock.calls[0]).toHaveLength(3);
  });

  it("retries after a network failure with backoff 2s, 5s, 10s, then 30s", async () => {
    saveSite.mockRejectedValue(new TypeError("Failed to fetch"));
    const h = setup();
    h.change(edit(1));
    await advance(1000);
    expect(saveSite).toHaveBeenCalledTimes(1);
    expect(h.result.current.status).toBe("retrying");
    await advance(1999);
    expect(saveSite).toHaveBeenCalledTimes(1);
    await advance(1);
    expect(saveSite).toHaveBeenCalledTimes(2);
    await advance(5000);
    expect(saveSite).toHaveBeenCalledTimes(3);
    await advance(10000);
    expect(saveSite).toHaveBeenCalledTimes(4);
    await advance(29999);
    expect(saveSite).toHaveBeenCalledTimes(4);
    await advance(1);
    expect(saveSite).toHaveBeenCalledTimes(5);
    saveSite.mockResolvedValue({ updatedAt: 500 });
    await advance(30000);
    expect(saveSite).toHaveBeenCalledTimes(6);
    expect(h.result.current.status).toBe("saved");
  });

  it("treats 5xx as retrying", async () => {
    saveSite.mockRejectedValueOnce(new ApiError(503, "unknown")).mockResolvedValueOnce({ updatedAt: 200 });
    const h = setup();
    h.change(edit(1));
    await advance(1000);
    expect(h.result.current.status).toBe("retrying");
    await advance(2000);
    expect(h.result.current.status).toBe("saved");
  });

  it("reports too_large on 413 and retries on the next edit", async () => {
    saveSite.mockRejectedValueOnce(new ApiError(413, "document_too_large"));
    const h = setup();
    h.change(edit(1));
    await advance(1000);
    expect(h.result.current.status).toBe("too_large");
    await advance(60000);
    expect(saveSite).toHaveBeenCalledTimes(1);
    saveSite.mockRejectedValueOnce(new ApiError(413, "document_too_large"));
    await act(async () => {
      await expect(h.result.current.flush()).resolves.toBe(false);
    });
    expect(saveSite).toHaveBeenCalledTimes(2);
    saveSite.mockResolvedValueOnce({ updatedAt: 200 });
    h.change(edit(2));
    await advance(1000);
    expect(saveSite).toHaveBeenCalledTimes(3);
    expect(h.result.current.status).toBe("saved");
  });

  it("calls onUnauthorized on 401 and stops saving", async () => {
    saveSite.mockRejectedValueOnce(new ApiError(401, "unauthorized"));
    const h = setup();
    h.change(edit(1));
    await advance(1000);
    expect(h.onUnauthorized).toHaveBeenCalledTimes(1);
    h.change(edit(2));
    await advance(60000);
    expect(saveSite).toHaveBeenCalledTimes(1);
    expect(h.result.current.status).not.toBe("saved");
  });

  it("flushes immediately with keepalive when the page becomes hidden", async () => {
    saveSite.mockResolvedValue({ updatedAt: 200 });
    const h = setup();
    h.change(edit(1));
    const spy = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    spy.mockRestore();
    expect(saveSite).toHaveBeenCalledTimes(1);
    expect(saveSite).toHaveBeenCalledWith("s1", expect.objectContaining({ name: "Edit 1" }), 100, { keepalive: true });
    await advance(5000);
    expect(saveSite).toHaveBeenCalledTimes(1);
    expect(h.result.current.status).toBe("saved");
  });

  it("queues exactly one follow-up save for changes made while a save is in flight", async () => {
    let resolveFirst!: (v: { updatedAt: number }) => void;
    saveSite
      .mockImplementationOnce(() => new Promise((r) => { resolveFirst = r; }))
      .mockResolvedValueOnce({ updatedAt: 300 });
    const h = setup();
    h.change(edit(1));
    await advance(1000);
    expect(h.result.current.status).toBe("saving");
    h.change(edit(2));
    await advance(500);
    h.change(edit(3));
    await advance(2000);
    expect(saveSite).toHaveBeenCalledTimes(1);
    await act(async () => { resolveFirst({ updatedAt: 200 }); });
    await advance(0);
    expect(saveSite).toHaveBeenCalledTimes(2);
    expect(saveSite.mock.calls[1]![1]).toMatchObject({ name: "Edit 3" });
    expect(saveSite.mock.calls[1]![2]).toBe(200);
    await advance(10000);
    expect(saveSite).toHaveBeenCalledTimes(2);
    expect(h.result.current.status).toBe("saved");
  });

  it("flush saves immediately, waits for an in-flight save and its follow-up, resolves true", async () => {
    let resolveFirst!: (v: { updatedAt: number }) => void;
    saveSite
      .mockImplementationOnce(() => new Promise((r) => { resolveFirst = r; }))
      .mockResolvedValueOnce({ updatedAt: 300 });
    const h = setup();
    h.change(edit(1));
    await advance(1000);
    h.change(edit(2));
    let result: boolean | undefined;
    act(() => { void h.result.current.flush().then((v) => { result = v; }); });
    await advance(0);
    expect(result).toBeUndefined();
    await act(async () => { resolveFirst({ updatedAt: 200 }); });
    await advance(0);
    expect(result).toBe(true);
    expect(saveSite).toHaveBeenCalledTimes(2);
    expect(h.result.current.status).toBe("saved");
  });

  it("flush resolves false for invalid documents and network failure", async () => {
    const h = setup();
    h.change({ ...base, pages: [{ ...base.pages[0]!, title: "" }, ...base.pages.slice(1)] });
    await expect(h.result.current.flush()).resolves.toBe(false);
    expect(saveSite).not.toHaveBeenCalled();
    saveSite.mockRejectedValueOnce(new TypeError("offline"));
    h.change(edit(1));
    await act(async () => {
      await expect(h.result.current.flush()).resolves.toBe(false);
    });
    expect(h.result.current.status).toBe("retrying");
  });

  it("flush resolves true when nothing is pending", async () => {
    const h = setup();
    await expect(h.result.current.flush()).resolves.toBe(true);
  });

  it("prevents unload while unsaved and not afterwards", async () => {
    saveSite.mockResolvedValue({ updatedAt: 200 });
    const h = setup();
    const fire = () => {
      const e = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(e);
      return e.defaultPrevented;
    };
    expect(fire()).toBe(false);
    h.change(edit(1));
    expect(fire()).toBe(true);
    await advance(1000);
    expect(fire()).toBe(false);
  });

  it("saves a pending edit with keepalive when the hook unmounts inside the debounce window", async () => {
    saveSite.mockResolvedValue({ updatedAt: 200 });
    const h = setup();
    h.change(edit(1));
    await advance(300);
    expect(saveSite).not.toHaveBeenCalled();
    h.unmount();
    expect(saveSite).toHaveBeenCalledTimes(1);
    expect(saveSite).toHaveBeenLastCalledWith("s1", expect.objectContaining({ name: "Edit 1" }), 100, { keepalive: true });
  });

  it("does not save on unmount when nothing changed or the document is invalid", async () => {
    const a = setup();
    a.unmount();
    const b = setup();
    b.change({ ...base, pages: [{ ...base.pages[0]!, title: "" }, ...base.pages.slice(1)] });
    b.unmount();
    expect(saveSite).not.toHaveBeenCalled();
  });

  it("stops retrying after unmount (no zombie retry loop)", async () => {
    saveSite.mockRejectedValue(new Error("offline"));
    const h = setup();
    h.change(edit(1));
    await advance(1000);
    expect(saveSite).toHaveBeenCalledTimes(1);
    expect(h.result.current.status).toBe("retrying");
    h.unmount();
    const afterUnmount = saveSite.mock.calls.length; // the unmount flush itself
    await advance(120_000);
    expect(saveSite.mock.calls.length).toBe(afterUnmount);
  });

  it("a 401 on a save that finishes after unmount does not call onUnauthorized", async () => {
    let reject!: (e: unknown) => void;
    saveSite.mockImplementationOnce(() => new Promise((_, r) => { reject = r; }));
    const h = setup();
    h.change(edit(1));
    await advance(1000);
    h.unmount();
    await act(async () => { reject(new ApiError(401, "unauthorized")); });
    expect(h.onUnauthorized).not.toHaveBeenCalled();
  });

  it("a save in flight that fails after unmount schedules no further saves", async () => {
    let reject!: (e: unknown) => void;
    saveSite.mockImplementationOnce(() => new Promise((_, r) => { reject = r; }));
    const h = setup();
    h.change(edit(1));
    await advance(1000);
    expect(saveSite).toHaveBeenCalledTimes(1);
    h.unmount();
    await act(async () => { reject(new Error("offline")); });
    await advance(120_000);
    expect(saveSite).toHaveBeenCalledTimes(1);
  });
});
