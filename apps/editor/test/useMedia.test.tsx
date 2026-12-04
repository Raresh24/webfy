import { act, renderHook } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useMedia } from "../src/editor/media/useMedia";
import { ApiError, deleteMedia, uploadMedia } from "../src/lib/api";
import { prepareImage, type PreparedImage } from "../src/lib/images";
import { flush, item } from "./mediaFixtures";

vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return { ...actual, listMedia: vi.fn(), uploadMedia: vi.fn(), deleteMedia: vi.fn() };
});
vi.mock("../src/lib/images", async (orig) => {
  const actual = await orig<typeof import("../src/lib/images")>();
  return { ...actual, prepareImage: vi.fn() };
});

const PREPARED: PreparedImage = { width: 960, height: 720, ext: "webp", variants: [{ width: 960, blob: new Blob(["x"]) }] };
const file = (name: string) => new File(["x"], name, { type: "image/png" });

beforeEach(() => {
  vi.mocked(uploadMedia).mockReset();
  vi.mocked(deleteMedia).mockReset();
  vi.mocked(prepareImage).mockReset().mockResolvedValue(PREPARED);
});

describe("useMedia", () => {
  it("maps a server invalid_upload to a specific message", async () => {
    vi.mocked(uploadMedia).mockRejectedValue(new ApiError(400, "invalid_upload"));
    const { result } = renderHook(() => useMedia("s1"));
    await act(async () => {
      await result.current.upload([file("a.png")]);
    });
    expect(result.current.uploads[0]!.message).toBe("This image couldn't be uploaded. Try a smaller or differently shaped image.");
  });

  it("remove during a save conflict says to reload, not to save", async () => {
    const { result } = renderHook(() => useMedia("s1", { flush: async () => false, saveStatus: "conflict" }));
    await expect(result.current.remove(item(1).id)).rejects.toThrow("This site was changed elsewhere. Reload the editor before deleting images.");
    expect(deleteMedia).not.toHaveBeenCalled();
  });

  it("a new batch replaces the finished batch's progress, even when React defers the update", async () => {
    vi.mocked(uploadMedia).mockResolvedValueOnce(item(1)).mockReturnValueOnce(new Promise(() => {})); // b stays in flight
    const { result } = renderHook(() => {
      const [, setOther] = useState(0);
      return { media: useMedia("s1"), bump: () => setOther((n) => n + 1) };
    });
    await act(async () => {
      await result.current.media.upload([file("a.png")]);
    });
    expect(result.current.media.uploads.map((u) => u.name)).toEqual(["a.png"]);
    // Another update on the same component first, so React queues the uploads updater instead of running it at once.
    await act(async () => {
      result.current.bump();
      void result.current.media.upload([file("b.png")]);
      await flush();
    });
    expect(result.current.media.uploads.map((u) => u.name)).toEqual(["b.png"]);
  });

  it("remove saves pending edits first, so the server checks the live document", async () => {
    const order: string[] = [];
    const save = vi.fn(async () => {
      order.push("flush");
      return true;
    });
    vi.mocked(deleteMedia).mockImplementation(async () => {
      order.push("delete");
    });
    const { result } = renderHook(() => useMedia("s1", { flush: save }));
    await act(() => result.current.remove(item(1).id));
    expect(order).toEqual(["flush", "delete"]);
    expect(deleteMedia).toHaveBeenCalledWith("s1", item(1).id);
  });

  it("remove does not delete when the pending edits could not be saved", async () => {
    const save = vi.fn(async () => false);
    const { result } = renderHook(() => useMedia("s1", { flush: save }));
    await act(async () => {
      await expect(result.current.remove(item(1).id)).rejects.toThrow("Save your changes before deleting images.");
    });
    expect(save).toHaveBeenCalled();
    expect(deleteMedia).not.toHaveBeenCalled();
  });
});
