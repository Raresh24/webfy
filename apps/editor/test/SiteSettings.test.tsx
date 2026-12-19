import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return { ...actual, api: { changeSlug: vi.fn(), publish: vi.fn() } };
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
  kind: "builder",
} as SiteSummary;

function setup(isDemo = false) {
  const onChange = vi.fn();
  render(
    <MemoryRouter>
      <ul>
        <SiteRow site={site} onChange={onChange} onDelete={vi.fn()} onUnauthorized={vi.fn()} isDemo={isDemo} />
      </ul>
    </MemoryRouter>,
  );
  return { onChange, user: userEvent.setup() };
}

function Stateful({ initial }: { initial: SiteSummary }) {
  const [s, setS] = useState(initial);
  return (
    <MemoryRouter>
      <ul>
        <SiteRow site={s} onChange={setS} onDelete={vi.fn()} onUnauthorized={vi.fn()} />
      </ul>
    </MemoryRouter>
  );
}

const NOTE = "Publish again so search engines and shared links use the new address.";

beforeEach(() => {
  vi.mocked(api.changeSlug).mockReset();
});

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

  it.each([
    ["", "Slug must be between 3 and 32 characters."],
    ["My Site", "Slug may only contain lowercase letters, digits and hyphens"],
    ["api", '"api" is reserved.'],
  ])("rejects %j before the confirm, with no API call", async (value, message) => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Settings" }));
    const input = screen.getByRole("textbox", { name: "Site address" });
    await user.clear(input);
    if (value) await user.type(input, value);
    await user.click(screen.getByRole("button", { name: "Save" }));
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(message);
    expect(input).toHaveAccessibleDescription(expect.stringContaining(message));
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByRole("button", { name: "Move site" })).not.toBeInTheDocument();
    expect(api.changeSlug).not.toHaveBeenCalled();
  });

  it("shows the server's reason on invalid_slug", async () => {
    vi.mocked(api.changeSlug).mockRejectedValue(new ApiError(400, "invalid_slug", undefined, "Server says no."));
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Settings" }));
    const input = screen.getByRole("textbox", { name: "Site address" });
    await user.clear(input);
    await user.type(input, "new-cafe");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(screen.getByRole("button", { name: "Move site" }));
    expect(await screen.findByText("Server says no.")).toBeInTheDocument();
  });

  it("falls back to the generic message on invalid_slug without a reason", async () => {
    vi.mocked(api.changeSlug).mockRejectedValue(new ApiError(400, "invalid_slug"));
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Settings" }));
    const input = screen.getByRole("textbox", { name: "Site address" });
    await user.clear(input);
    await user.type(input, "new-cafe");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(screen.getByRole("button", { name: "Move site" }));
    expect(await screen.findByText(/Address must be 3-32 characters/)).toBeInTheDocument();
  });

  describe("focus", () => {
    async function toConfirm(user: ReturnType<typeof userEvent.setup>) {
      await user.click(screen.getByRole("button", { name: "Settings" }));
      const input = screen.getByRole("textbox", { name: "Site address" });
      await user.clear(input);
      await user.type(input, "new-cafe");
      await user.click(screen.getByRole("button", { name: "Save" }));
      return input;
    }

    it("moves to Move site on confirm, back to the input on Cancel", async () => {
      const { user } = setup();
      const input = await toConfirm(user);
      expect(screen.getByRole("button", { name: "Move site" })).toHaveFocus();
      await user.click(screen.getByRole("button", { name: "Cancel" }));
      expect(input).toHaveFocus();
    });

    it("returns to the input after a server error", async () => {
      vi.mocked(api.changeSlug).mockRejectedValue(new ApiError(409, "slug_taken"));
      const { user } = setup();
      const input = await toConfirm(user);
      await user.click(screen.getByRole("button", { name: "Move site" }));
      await screen.findByText("That address is taken.");
      expect(input).toHaveFocus();
    });

    it("returns to the Settings button when the form is cancelled", async () => {
      const { user } = setup();
      await user.click(screen.getByRole("button", { name: "Settings" }));
      await user.click(screen.getByRole("button", { name: "Cancel" }));
      expect(screen.getByRole("button", { name: "Settings" })).toHaveFocus();
    });

    it("returns to the Settings button after a successful move", async () => {
      vi.mocked(api.changeSlug).mockResolvedValue({ site: { ...site, slug: "new-cafe", url: "https://new-cafe.webfy.site" } });
      const { user } = setup();
      await toConfirm(user);
      await user.click(screen.getByRole("button", { name: "Move site" }));
      expect(await screen.findByRole("button", { name: "Settings" })).toHaveFocus();
      expect(screen.queryByRole("form", { name: "Site settings" })).not.toBeInTheDocument();
    });
  });

  it("starts from the site's slug, not the first label of its URL", async () => {
    render(
      <MemoryRouter>
        <ul>
          <SiteRow site={{ ...site, url: "https://www.example.org" }} onChange={vi.fn()} onDelete={vi.fn()} onUnauthorized={vi.fn()} />
        </ul>
      </MemoryRouter>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Settings" }));
    expect(screen.getByRole("textbox", { name: "Site address" })).toHaveValue("corner-cafe");
  });

  async function moveSite(initial: SiteSummary) {
    vi.mocked(api.changeSlug).mockResolvedValue({ site: { ...initial, slug: "new-cafe", url: "https://new-cafe.webfy.site" } });
    const user = userEvent.setup();
    render(<Stateful initial={initial} />);
    await user.click(screen.getByRole("button", { name: "Settings" }));
    const input = screen.getByRole("textbox", { name: "Site address" });
    await user.clear(input);
    await user.type(input, "new-cafe");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(screen.getByRole("button", { name: "Move site" }));
    return user;
  }

  it("asks to publish again after moving a published site, until it is published", async () => {
    const user = await moveSite({ ...site, publishedAt: 1000 });
    expect(await screen.findByRole("status")).toHaveTextContent(NOTE);
    vi.mocked(api.publish).mockResolvedValue({
      deploy: { id: "d1", createdAt: 2000, active: true },
      url: "https://new-cafe.webfy.site",
    } as never);
    await user.click(screen.getByRole("button", { name: "Publish" }));
    await vi.waitFor(() => expect(screen.queryByText(NOTE)).not.toBeInTheDocument());
  });

  it("shows no such note for a site that was never published", async () => {
    await moveSite(site);
    await vi.waitFor(() => expect(screen.queryByRole("button", { name: "Move site" })).not.toBeInTheDocument());
    expect(screen.queryByText(NOTE)).not.toBeInTheDocument();
  });
});
