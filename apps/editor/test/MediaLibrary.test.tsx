import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MediaLibrary from "../src/editor/media/MediaLibrary";
import { MediaProvider } from "../src/editor/media/useMedia";
import { ApiError, deleteMedia, listMedia, uploadMedia, type MediaItem } from "../src/lib/api";
import { prepareImage, type PreparedImage } from "../src/lib/images";
import { deferred, flush, item, thumbOf } from "./mediaFixtures";

vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return { ...actual, listMedia: vi.fn(), uploadMedia: vi.fn(), deleteMedia: vi.fn() };
});
vi.mock("../src/lib/images", async (orig) => {
  const actual = await orig<typeof import("../src/lib/images")>();
  return { ...actual, prepareImage: vi.fn(actual.prepareImage) };
});

const actualImages = await vi.importActual<typeof import("../src/lib/images")>("../src/lib/images");

const PREPARED: PreparedImage = { width: 960, height: 720, ext: "webp", variants: [{ width: 960, blob: new Blob(["x"]) }] };

function setup(opts: { mode?: "single" | "multiple"; limit?: number; isDemo?: boolean; flush?: () => Promise<boolean> } = {}) {
  const onPick = vi.fn<(items: MediaItem[]) => void>();
  const onClose = vi.fn();
  function Host() {
    const [open, setOpen] = useState(true);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open
        </button>
        <MediaLibrary
          open={open}
          mode={opts.mode ?? "single"}
          limit={opts.limit}
          onPick={onPick}
          onClose={() => {
            onClose();
            setOpen(false);
          }}
        />
      </>
    );
  }
  render(
    <MediaProvider siteId="s1" isDemo={opts.isDemo ?? false} flush={opts.flush}>
      <Host />
    </MediaProvider>,
  );
  return { onPick, onClose, user: userEvent.setup() };
}

const dialog = () => screen.getByRole("dialog", { name: "Media library" });
const tiles = () => within(dialog()).queryAllByRole("button", { name: /^Image \d+,/ });
const tileImg = (tile: HTMLElement) => tile.querySelector("img")!;

beforeEach(() => {
  vi.mocked(listMedia).mockReset();
  vi.mocked(uploadMedia).mockReset();
  vi.mocked(deleteMedia).mockReset();
  vi.mocked(prepareImage).mockReset().mockImplementation(actualImages.prepareImage);
});

describe("MediaLibrary", () => {
  it("shows the site's images as smallest-variant thumbnails; picking one calls onPick", async () => {
    const a = item(1);
    const b = item(2, { widths: [480, 960, 1600] });
    vi.mocked(listMedia).mockResolvedValue([a, b]);
    const { onPick, user } = setup();
    expect(await within(dialog()).findAllByRole("button", { name: /^Image \d+,/ })).toHaveLength(2);
    expect(listMedia).toHaveBeenCalledWith("s1");
    expect(tileImg(tiles()[1]!)).toHaveAttribute("src", thumbOf(b));
    expect(tileImg(tiles()[1]!)).toHaveAttribute("alt", "");
    const use = within(dialog()).getByRole("button", { name: "Use image" });
    expect(use).toBeDisabled();
    await user.click(tiles()[1]!);
    expect(tiles()[1]).toHaveAttribute("aria-pressed", "true");
    expect(tiles()[0]).toHaveAttribute("aria-pressed", "false");
    await user.click(use);
    expect(onPick).toHaveBeenCalledWith([b]);
  });

  it("fetches the list once per session, even when the library opens again", async () => {
    vi.mocked(listMedia).mockResolvedValue([item(1)]);
    const { user } = setup();
    await within(dialog()).findAllByRole("button", { name: /^Image \d+,/ });
    await user.click(within(dialog()).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Open" }));
    expect(tiles()).toHaveLength(1);
    expect(listMedia).toHaveBeenCalledTimes(1);
  });

  it("shows upload progress, then the new image first and selected", async () => {
    const old = item(1);
    const added = item(2);
    vi.mocked(listMedia).mockResolvedValue([old]);
    const prep = deferred<PreparedImage>();
    const up = deferred<MediaItem>();
    vi.mocked(prepareImage).mockReturnValueOnce(prep.promise);
    vi.mocked(uploadMedia).mockReturnValueOnce(up.promise);
    const { user } = setup();
    await within(dialog()).findAllByRole("button", { name: /^Image \d+,/ });
    const file = new File(["x"], "cafe.jpg", { type: "image/jpeg" });
    await user.upload(within(dialog()).getByLabelText("Upload images"), file);
    const status = within(dialog()).getByRole("status");
    expect(status).toHaveTextContent("cafe.jpg");
    expect(status).toHaveTextContent("Preparing…");
    await act(async () => {
      prep.resolve(PREPARED);
      await flush();
    });
    expect(status).toHaveTextContent("Uploading…");
    expect(uploadMedia).toHaveBeenCalledWith("s1", PREPARED);
    await act(async () => {
      up.resolve(added);
      await flush();
    });
    expect(tiles()).toHaveLength(2);
    expect(tileImg(tiles()[0]!)).toHaveAttribute("src", thumbOf(added));
    expect(tiles()[0]).toHaveAttribute("aria-pressed", "true");
    expect(status).not.toHaveTextContent("Uploading…");
  });

  it("uploads several files one at a time", async () => {
    vi.mocked(listMedia).mockResolvedValue([]);
    vi.mocked(prepareImage).mockResolvedValue(PREPARED);
    const first = deferred<MediaItem>();
    vi.mocked(uploadMedia).mockReturnValueOnce(first.promise).mockResolvedValueOnce(item(3));
    const { user } = setup({ mode: "multiple" });
    await act(flush);
    await user.upload(within(dialog()).getByLabelText("Upload images"), [
      new File(["a"], "a.png", { type: "image/png" }),
      new File(["b"], "b.png", { type: "image/png" }),
    ]);
    await act(flush);
    expect(uploadMedia).toHaveBeenCalledTimes(1);
    await act(async () => {
      first.resolve(item(2));
      await flush();
    });
    expect(uploadMedia).toHaveBeenCalledTimes(2);
    expect(tiles()).toHaveLength(2);
    expect(tileImg(tiles()[0]!)).toHaveAttribute("src", thumbOf(item(3)));
    expect(within(dialog()).getByRole("button", { name: "Add 2 images" })).toBeEnabled();
  });

  it("a HEIC file shows the unsupported-type message and calls no API", async () => {
    vi.mocked(listMedia).mockResolvedValue([]);
    setup();
    const user = userEvent.setup({ applyAccept: false }); // a browser lets "All files" through the picker
    await act(flush);
    const input = within(dialog()).getByLabelText("Upload images");
    expect(input).toHaveAttribute("accept", "image/jpeg,image/png,image/webp,image/avif,image/gif");
    expect(input).toHaveAttribute("multiple");
    await user.upload(input, new File(["x"], "IMG_0001.heic", { type: "image/heic" }));
    await act(flush);
    expect(within(dialog()).getByRole("status")).toHaveTextContent(
      "IMG_0001.heic This file type isn't supported. Use JPG, PNG, WebP, AVIF or GIF.",
    );
    expect(uploadMedia).not.toHaveBeenCalled();
  });

  it("files dropped on the drop zone are uploaded", async () => {
    vi.mocked(listMedia).mockResolvedValue([]);
    vi.mocked(prepareImage).mockResolvedValue(PREPARED);
    vi.mocked(uploadMedia).mockResolvedValue(item(4));
    setup();
    await act(flush);
    const zone = within(dialog())
      .getByText(/Drop images here/)
      .closest("[data-dropzone]")!;
    const file = new File(["x"], "drop.webp", { type: "image/webp" });
    await act(async () => {
      zone.dispatchEvent(
        Object.assign(new Event("drop", { bubbles: true, cancelable: true }), { dataTransfer: { files: [file], types: ["Files"] } }),
      );
      await flush();
    });
    expect(uploadMedia).toHaveBeenCalledTimes(1);
    expect(tiles()).toHaveLength(1);
  });

  it("files dropped anywhere in the library upload; drops on the backdrop never open the file", async () => {
    vi.mocked(listMedia).mockResolvedValue([]);
    vi.mocked(prepareImage).mockResolvedValue(PREPARED);
    vi.mocked(uploadMedia).mockResolvedValue(item(4));
    setup();
    await act(flush);
    const file = new File(["x"], "drop.webp", { type: "image/webp" });
    const fire = (target: Element, type: string, files: File[] = []) => {
      const e = Object.assign(new Event(type, { bubbles: true, cancelable: true }), { dataTransfer: { files, types: ["Files"] } });
      target.dispatchEvent(e);
      return e.defaultPrevented;
    };
    const title = within(dialog()).getByRole("heading", { name: "Media library" });
    const backdrop = dialog().parentElement!;
    expect(fire(backdrop, "dragover")).toBe(true);
    expect(fire(title, "dragover")).toBe(true);
    let prevented = false;
    await act(async () => {
      prevented = fire(title, "drop", [file]);
      await flush();
    });
    expect(prevented).toBe(true);
    expect(uploadMedia).toHaveBeenCalledTimes(1);
    expect(tiles()).toHaveLength(1);
  });

  it("the image limit shows its message; demo sites get the demo wording", async () => {
    vi.mocked(listMedia).mockResolvedValue([]);
    vi.mocked(prepareImage).mockResolvedValue(PREPARED);
    vi.mocked(uploadMedia).mockRejectedValue(new ApiError(403, "media_limit"));
    const { user } = setup();
    await act(flush);
    await user.upload(within(dialog()).getByLabelText("Upload images"), new File(["x"], "a.png", { type: "image/png" }));
    await act(flush);
    expect(within(dialog()).getByRole("status")).toHaveTextContent("You've reached the image limit for this site.");
  });

  it("demo: the image limit says demo sites hold up to 20 images", async () => {
    vi.mocked(listMedia).mockResolvedValue([]);
    vi.mocked(prepareImage).mockResolvedValue(PREPARED);
    vi.mocked(uploadMedia).mockRejectedValue(new ApiError(403, "media_limit"));
    const { user } = setup({ isDemo: true });
    await act(flush);
    await user.upload(within(dialog()).getByLabelText("Upload images"), new File(["x"], "a.png", { type: "image/png" }));
    await act(flush);
    expect(within(dialog()).getByRole("status")).toHaveTextContent("Demo sites can hold up to 20 images.");
  });

  it("delete asks first; a 409 shows the in-use message and keeps the thumbnail", async () => {
    vi.mocked(listMedia).mockResolvedValue([item(1), item(2)]);
    vi.mocked(deleteMedia).mockRejectedValue(new ApiError(409, "media_in_use"));
    const { user } = setup();
    await within(dialog()).findAllByRole("button", { name: /^Image \d+,/ });
    await user.click(within(dialog()).getByRole("button", { name: "Delete image 1" }));
    const confirm = within(dialog()).getByRole("group", { name: "Delete image 1" });
    expect(confirm).toHaveTextContent(
      "Delete this image? Pages that still use it will show nothing, and older published versions that use it lose it.",
    );
    expect(within(confirm).getByRole("button", { name: "Cancel" })).toHaveFocus();
    await user.click(within(confirm).getByRole("button", { name: "Delete" }));
    expect(deleteMedia).toHaveBeenCalledWith("s1", item(1).id);
    expect(await within(dialog()).findByRole("alert")).toHaveTextContent("This image is used on a page. Remove it there first.");
    expect(tiles()).toHaveLength(2);
  });

  it("delete is refused while the latest edits are unsaved; the thumbnail stays", async () => {
    vi.mocked(listMedia).mockResolvedValue([item(1), item(2)]);
    const { user } = setup({ flush: async () => false });
    await within(dialog()).findAllByRole("button", { name: /^Image \d+,/ });
    await user.click(within(dialog()).getByRole("button", { name: "Delete image 1" }));
    await user.click(within(within(dialog()).getByRole("group", { name: "Delete image 1" })).getByRole("button", { name: "Delete" }));
    expect(await within(dialog()).findByRole("alert")).toHaveTextContent("Save your changes before deleting images.");
    expect(deleteMedia).not.toHaveBeenCalled();
    expect(tiles()).toHaveLength(2);
  });

  it("a confirmed delete removes the thumbnail; cancel keeps it", async () => {
    vi.mocked(listMedia).mockResolvedValue([item(1), item(2)]);
    vi.mocked(deleteMedia).mockResolvedValue(undefined);
    const { user } = setup();
    await within(dialog()).findAllByRole("button", { name: /^Image \d+,/ });
    await user.click(within(dialog()).getByRole("button", { name: "Delete image 2" }));
    await user.click(within(dialog()).getByRole("button", { name: "Cancel" }));
    expect(deleteMedia).not.toHaveBeenCalled();
    await user.click(within(dialog()).getByRole("button", { name: "Delete image 2" }));
    await user.click(within(within(dialog()).getByRole("group", { name: "Delete image 2" })).getByRole("button", { name: "Delete" }));
    await act(flush);
    expect(tiles()).toHaveLength(1);
    expect(tileImg(tiles()[0]!)).toHaveAttribute("src", thumbOf(item(1)));
  });

  it("multiple mode: picks in selection order and stops at the limit", async () => {
    vi.mocked(listMedia).mockResolvedValue([item(1), item(2), item(3), item(4)]);
    const { onPick, user } = setup({ mode: "multiple", limit: 3 });
    await within(dialog()).findAllByRole("button", { name: /^Image \d+,/ });
    expect(within(dialog()).getByRole("button", { name: "Add images" })).toBeDisabled();
    await user.click(tiles()[2]!);
    await user.click(tiles()[0]!);
    await user.click(tiles()[3]!);
    expect(tiles()[1]).toBeDisabled();
    await user.click(tiles()[3]!); // toggles off
    expect(tiles()[1]).toBeEnabled();
    await user.click(tiles()[1]!);
    await user.click(within(dialog()).getByRole("button", { name: "Add 3 images" }));
    expect(onPick).toHaveBeenCalledWith([item(3), item(1), item(2)]);
  });

  it("Escape closes the library", async () => {
    vi.mocked(listMedia).mockResolvedValue([]);
    const { onClose, user } = setup();
    await act(flush);
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });

  it("a tap on the ground around the library closes it, at the click", async () => {
    vi.mocked(listMedia).mockResolvedValue([]);
    const { onClose } = setup();
    await act(flush);
    const ground = dialog().parentElement!;
    fireEvent.pointerDown(ground);
    fireEvent.mouseDown(ground);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(ground);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("a failed list load offers a retry", async () => {
    vi.mocked(listMedia)
      .mockRejectedValueOnce(new ApiError(500, "unknown"))
      .mockResolvedValueOnce([item(1)]);
    const { user } = setup();
    expect(await within(dialog()).findByText("Your images couldn't be loaded.")).toBeInTheDocument();
    await user.click(within(dialog()).getByRole("button", { name: "Try again" }));
    expect(await within(dialog()).findAllByRole("button", { name: /^Image \d+,/ })).toHaveLength(1);
  });
});
