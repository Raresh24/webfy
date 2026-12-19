import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return { ...actual, api: { deleteSite: vi.fn() } };
});

import { ApiError, api, type SiteSummary } from "../src/lib/api";
import DeleteSiteDialog from "../src/components/DeleteSiteDialog";

const site: SiteSummary = {
  id: "s1",
  slug: "cafe",
  name: "Corner Cafe",
  updatedAt: 1,
  url: "https://cafe.webfy.page",
  publishedAt: 1,
  messageCount: 0,
  kind: "builder",
};

function setup(over: Partial<{ isDemo: boolean }> = {}) {
  const onDeleted = vi.fn();
  const onCancel = vi.fn();
  const onUnauthorized = vi.fn();
  render(<DeleteSiteDialog site={site} onDeleted={onDeleted} onCancel={onCancel} onUnauthorized={onUnauthorized} {...over} />);
  return { onDeleted, onCancel, onUnauthorized };
}
const dialog = () => screen.getByRole("dialog", { name: "Delete Corner Cafe?" });
const del = () => within(dialog()).getByRole("button", { name: /^Delet/ });

describe("DeleteSiteDialog", () => {
  beforeEach(() => vi.resetAllMocks());

  it("shows the exact copy", () => {
    setup();
    expect(dialog()).toHaveTextContent(
      "This deletes the site, its published pages at cafe.webfy.page, all versions, images and messages. It can't be undone.",
    );
  });

  it("keeps Delete disabled until the slug is typed exactly", async () => {
    setup();
    expect(del()).toBeDisabled();
    const input = within(dialog()).getByLabelText("Type cafe to confirm");
    await userEvent.type(input, "caf");
    expect(del()).toBeDisabled();
    await userEvent.type(input, "e");
    expect(del()).toBeEnabled();
  });

  it("calls DELETE and reports success", async () => {
    vi.mocked(api.deleteSite).mockResolvedValue(undefined);
    const { onDeleted } = setup();
    await userEvent.type(within(dialog()).getByLabelText("Type cafe to confirm"), "cafe");
    await userEvent.click(del());
    expect(api.deleteSite).toHaveBeenCalledWith("s1");
    await vi.waitFor(() => expect(onDeleted).toHaveBeenCalled());
  });

  it("disables the button and reads Deleting… while the request runs", async () => {
    vi.mocked(api.deleteSite).mockReturnValue(new Promise(() => undefined));
    setup();
    await userEvent.type(within(dialog()).getByLabelText("Type cafe to confirm"), "cafe");
    await userEvent.click(del());
    expect(within(dialog()).getByRole("button", { name: "Deleting…" })).toBeDisabled();
  });

  it("shows an error on failure and does not report success", async () => {
    vi.mocked(api.deleteSite).mockRejectedValue(new ApiError(500, "internal"));
    const { onDeleted } = setup();
    await userEvent.type(within(dialog()).getByLabelText("Type cafe to confirm"), "cafe");
    await userEvent.click(del());
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't delete the site. Please try again.");
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it("calls onUnauthorized on 401", async () => {
    vi.mocked(api.deleteSite).mockRejectedValue(new ApiError(401, "unauthorized"));
    const { onUnauthorized } = setup();
    await userEvent.type(within(dialog()).getByLabelText("Type cafe to confirm"), "cafe");
    await userEvent.click(del());
    await vi.waitFor(() => expect(onUnauthorized).toHaveBeenCalled());
  });

  it("Cancel and Escape close without a request", async () => {
    const { onCancel } = setup();
    await userEvent.click(within(dialog()).getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    fireEvent(dialog(), new Event("cancel", { cancelable: true }));
    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(api.deleteSite).not.toHaveBeenCalled();
  });

  it("demo: no confirmation field, button enabled", () => {
    setup({ isDemo: true });
    expect(within(dialog()).queryByLabelText(/Type .* to confirm/)).not.toBeInTheDocument();
    expect(del()).toBeEnabled();
  });

  it("demo: focus starts on Cancel, not Delete", () => {
    setup({ isDemo: true });
    expect(within(dialog()).getByRole("button", { name: "Cancel" })).toHaveFocus();
    expect(del()).not.toHaveFocus();
  });

  it("a 404 counts as deleted", async () => {
    vi.mocked(api.deleteSite).mockRejectedValue(new ApiError(404, "not_found"));
    const { onDeleted } = setup({ isDemo: true });
    await userEvent.click(del());
    await vi.waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
