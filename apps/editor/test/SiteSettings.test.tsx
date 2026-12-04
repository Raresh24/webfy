import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return { ...actual, api: { changeSlug: vi.fn() } };
});
import { ApiError, api, type SiteSummary } from "../src/lib/api";
import SiteRow from "../src/components/SiteRow";

const site: SiteSummary = {
  id: "s1",
  name: "Cafe",
  slug: "corner-cafe",
  url: "https://corner-cafe.webfy.site",
  publishedAt: null,
  messageCount: 0,
} as SiteSummary;

function setup(isDemo = false) {
  const onChange = vi.fn();
  render(
    <MemoryRouter>
      <ul>
        <SiteRow site={site} onChange={onChange} onUnauthorized={vi.fn()} isDemo={isDemo} />
      </ul>
    </MemoryRouter>,
  );
  return { onChange, user: userEvent.setup() };
}

beforeEach(() => vi.resetAllMocks());

describe("SiteSettings", () => {
  it("is not offered to demo users", () => {
    setup(true);
    expect(screen.queryByRole("button", { name: "Settings" })).not.toBeInTheDocument();
  });

  it("confirms before calling the API, then updates the row", async () => {
    vi.mocked(api.changeSlug).mockResolvedValue({ site: { ...site, slug: "new-cafe", url: "https://new-cafe.webfy.site" } });
    const { user, onChange } = setup();
    await user.click(screen.getByRole("button", { name: "Settings" }));
    const input = screen.getByRole("textbox", { name: "Site address" });
    expect(input).toHaveValue("corner-cafe");
    await user.clear(input);
    await user.type(input, "new-cafe");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByText("Your site will move to new-cafe.webfy.site. The old address stops working right away.")).toBeInTheDocument();
    expect(api.changeSlug).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Move site" }));
    expect(api.changeSlug).toHaveBeenCalledWith("s1", "new-cafe");
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ url: "https://new-cafe.webfy.site" }));
  });

  it("shows That address is taken. on 409", async () => {
    vi.mocked(api.changeSlug).mockRejectedValue(new ApiError(409, "slug_taken"));
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Settings" }));
    const input = screen.getByRole("textbox", { name: "Site address" });
    await user.clear(input);
    await user.type(input, "taken");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(screen.getByRole("button", { name: "Move site" }));
    expect(await screen.findByText("That address is taken.")).toBeInTheDocument();
  });
});
