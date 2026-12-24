import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import PublishButton from "../src/editor/PublishButton";
import { ApiError, api } from "../src/lib/api";
import type { SaveStatus } from "../src/editor/useAutosave";

const DEPLOY = { id: "d1", createdAt: Date.now(), fileCount: 3, bytes: 100, active: true };
const URL_ = "https://corner-cafe.webfy.site";

afterEach(() => vi.restoreAllMocks());

function setup(opts: { flush?: () => Promise<boolean>; status?: SaveStatus; onUnauthorized?: () => void; isUnauthorized?: () => boolean } = {}) {
  const flush = vi.fn(opts.flush ?? (async () => true));
  const onPublished = vi.fn();
  const utils = render(
    <PublishButton
      siteId="s1"
      flush={flush}
      status={opts.status ?? "saved"}
      onPublished={onPublished}
      onUnauthorized={opts.onUnauthorized}
      isUnauthorized={opts.isUnauthorized}
    />,
  );
  return { flush, onPublished, user: userEvent.setup(), ...utils };
}

describe("PublishButton", () => {
  it("saves with flush before it publishes", async () => {
    const order: string[] = [];
    vi.spyOn(api, "publish").mockImplementation(async () => {
      order.push("publish");
      return { deploy: DEPLOY, url: URL_ };
    });
    const { user, onPublished } = setup({ flush: async () => (order.push("flush"), true) });
    await user.click(screen.getByRole("button", { name: "Publish" }));
    expect(order).toEqual(["flush", "publish"]);
    expect(api.publish).toHaveBeenCalledWith("s1");
    expect(onPublished).toHaveBeenCalledOnce();
  });

  it("shows the live URL in a link that opens in a new tab", async () => {
    vi.spyOn(api, "publish").mockResolvedValue({ deploy: DEPLOY, url: URL_ });
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Publish" }));
    expect(await screen.findByText("Your site is live")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /corner-cafe\.webfy\.site/ });
    expect(link).toHaveAttribute("href", URL_);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
    expect(screen.getByText("Published just now")).toBeInTheDocument();
  });

  it("does not publish when flush fails, and says why", async () => {
    const publish = vi.spyOn(api, "publish");
    const { user } = setup({ flush: async () => false, status: "invalid" });
    await user.click(screen.getByRole("button", { name: "Publish" }));
    expect(publish).not.toHaveBeenCalled();
    expect(await screen.findByRole("alert")).toHaveTextContent(/Fix the problems/);
  });

  it.each([
    ["conflict", /changed in another tab/i],
    ["too_large", /too big to save/i],
    ["retrying", /couldn't be saved/i],
  ] as const)("explains a %s save", async (status, text) => {
    const publish = vi.spyOn(api, "publish");
    const { user } = setup({ flush: async () => false, status });
    await user.click(screen.getByRole("button", { name: "Publish" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(text);
    expect(publish).not.toHaveBeenCalled();
  });

  it("shows the busy label while publishing", async () => {
    let resolve!: (v: { deploy: typeof DEPLOY; url: string }) => void;
    vi.spyOn(api, "publish").mockReturnValue(new Promise((r) => (resolve = r)));
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Publish" }));
    const busy = await screen.findByRole("button", { name: "Publishing…" });
    expect(busy).toBeDisabled();
    resolve({ deploy: DEPLOY, url: URL_ });
    expect(await screen.findByText("Your site is live")).toBeInTheDocument();
  });

  it("lists the problems of an invalid_site error", async () => {
    vi.spyOn(api, "publish").mockRejectedValue(
      new ApiError(422, "invalid_site", [{ path: "pages[0].sections[1].props.title", message: "Required" }]),
    );
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Publish" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("This site has problems that block publishing.");
    expect(alert).toHaveTextContent("pages[0].sections[1].props.title: Required");
  });

  it("uses the shared message for other errors", async () => {
    vi.spyOn(api, "publish").mockRejectedValue(new ApiError(429, "too_many_publishes"));
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Publish" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("You've published a lot in the last hour.");
  });

  it("shows no connection popover when the flush failed because of a 401", async () => {
    vi.spyOn(api, "publish");
    const { user } = setup({ flush: async () => false, isUnauthorized: () => true });
    await user.click(screen.getByRole("button", { name: "Publish" }));
    expect(api.publish).not.toHaveBeenCalled();
    expect(screen.queryByText(/check your connection/i)).not.toBeInTheDocument();
  });

  it("hands a 401 to onUnauthorized", async () => {
    vi.spyOn(api, "publish").mockRejectedValue(new ApiError(401, "unauthorized"));
    const onUnauthorized = vi.fn();
    const { user } = setup({ onUnauthorized });
    await user.click(screen.getByRole("button", { name: "Publish" }));
    await vi.waitFor(() => expect(onUnauthorized).toHaveBeenCalledOnce());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  // iOS sends no mouse events for a tap on plain ground, only pointer events.
  it("closes the popover on a press outside", async () => {
    vi.spyOn(api, "publish").mockResolvedValue({ deploy: DEPLOY, url: URL_ });
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Publish" }));
    await screen.findByText("Your site is live");
    fireEvent.pointerDown(document.body);
    expect(screen.queryByText("Your site is live")).not.toBeInTheDocument();
  });

  it("closes the popover on Escape", async () => {
    vi.spyOn(api, "publish").mockResolvedValue({ deploy: DEPLOY, url: URL_ });
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Publish" }));
    await screen.findByText("Your site is live");
    await user.keyboard("{Escape}");
    expect(screen.queryByText("Your site is live")).not.toBeInTheDocument();
  });
});
