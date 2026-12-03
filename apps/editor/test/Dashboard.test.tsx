import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return {
    ...actual,
    api: {
      me: vi.fn(),
      listSites: vi.fn(),
      createSite: vi.fn(),
      logout: vi.fn(),
      login: vi.fn(),
      startDemo: vi.fn(),
      publish: vi.fn(),
      listDeploys: vi.fn(),
      activateDeploy: vi.fn(),
    },
  };
});

import { ApiError, api } from "../src/lib/api";
import Dashboard from "../src/pages/Dashboard";
import Login from "../src/pages/Login";
import TryDemo from "../src/pages/TryDemo";

function renderApp() {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/login" element={<Login />} />
        <Route path="/try" element={<TryDemo />} />
      </Routes>
    </MemoryRouter>,
  );
}

const real = { id: "u1", email: "a@b.co", isDemo: false };
const demo = { id: "u2", email: null, isDemo: true };

describe("Dashboard", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(api.listSites).mockResolvedValue({ sites: [] });
  });

  it("redirects a real user to /login with a message when createSite returns 401", async () => {
    vi.mocked(api.me).mockResolvedValue({ user: real });
    vi.mocked(api.createSite).mockRejectedValue(new ApiError(401, "unauthorized"));
    renderApp();
    await userEvent.type(await screen.findByLabelText("Name"), "Site");
    await userEvent.type(screen.getByLabelText("Address"), "my-site");
    await userEvent.click(screen.getByRole("button", { name: "Create site" }));
    expect(await screen.findByRole("heading", { name: "Log in" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Your session ended. Please sign in again.");
  });

  it("redirects a demo user to /try with a demo-ended message on 401", async () => {
    // first call loads the dashboard; afterwards the demo is gone (TryDemo's me() gets 401)
    vi.mocked(api.me).mockResolvedValueOnce({ user: demo }).mockRejectedValue(new ApiError(401, "unauthorized"));
    vi.mocked(api.createSite).mockRejectedValue(new ApiError(401, "unauthorized"));
    renderApp();
    await userEvent.type(await screen.findByLabelText("Name"), "Site");
    await userEvent.click(screen.getByRole("button", { name: "Create site" }));
    expect(await screen.findByRole("heading", { name: "Try the editor" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Your demo has ended.");
  });

  it("shows 'Demo guest' for a demo user without an email", async () => {
    vi.mocked(api.me).mockResolvedValue({ user: demo });
    renderApp();
    expect(await screen.findByText("Demo guest")).toBeInTheDocument();
  });

  it("requires the address field for real users", async () => {
    vi.mocked(api.me).mockResolvedValue({ user: real });
    renderApp();
    expect(await screen.findByLabelText("Address")).toBeRequired();
  });

  it("maps invalid_request on create to a form-specific message", async () => {
    vi.mocked(api.me).mockResolvedValue({ user: real });
    vi.mocked(api.createSite).mockRejectedValue(new ApiError(400, "invalid_request"));
    renderApp();
    await userEvent.type(await screen.findByLabelText("Name"), "Site");
    await userEvent.type(screen.getByLabelText("Address"), "my-site");
    await userEvent.click(screen.getByRole("button", { name: "Create site" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Enter a name and an address.");
  });

  describe("publishing", () => {
    const unpublished = { id: "s1", slug: "cafe", name: "Cafe", updatedAt: 1, url: "http://cafe.webfy.localhost:8788", publishedAt: null };
    const published = { ...unpublished, publishedAt: Date.now() - 2 * 60 * 60 * 1000 };
    const deploy = (id: string, active: boolean, createdAt = Date.now() - 60_000) => ({ id, createdAt, fileCount: 3, bytes: 100, active });

    beforeEach(() => {
      vi.mocked(api.me).mockResolvedValue({ user: real });
    });

    it("shows 'Not published yet' and no link before publishing", async () => {
      vi.mocked(api.listSites).mockResolvedValue({ sites: [unpublished] });
      renderApp();
      expect(await screen.findByText("Not published yet")).toBeInTheDocument();
      expect(screen.queryByRole("link", { name: /webfy\.localhost/ })).not.toBeInTheDocument();
    });

    it("Publish calls api.publish and then shows the live link opening in a new tab", async () => {
      vi.mocked(api.listSites).mockResolvedValue({ sites: [unpublished] });
      vi.mocked(api.publish).mockResolvedValue({ deploy: deploy("d1", true, Date.now()), url: unpublished.url });
      renderApp();
      await userEvent.click(await screen.findByRole("button", { name: "Publish" }));
      expect(api.publish).toHaveBeenCalledWith("s1");
      const link = await screen.findByRole("link", { name: unpublished.url });
      expect(link).toHaveAttribute("href", unpublished.url);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
      expect(screen.getByText("Published just now")).toBeInTheDocument();
    });

    it("disables Publish while publishing", async () => {
      vi.mocked(api.listSites).mockResolvedValue({ sites: [unpublished] });
      let resolve!: (v: Awaited<ReturnType<typeof api.publish>>) => void;
      vi.mocked(api.publish).mockReturnValue(new Promise((r) => (resolve = r)));
      renderApp();
      await userEvent.click(await screen.findByRole("button", { name: "Publish" }));
      expect(screen.getByRole("button", { name: "Publishing…" })).toBeDisabled();
      resolve({ deploy: deploy("d1", true), url: unpublished.url });
      expect(await screen.findByRole("button", { name: "Publish" })).toBeEnabled();
    });

    it("shows the too_many_publishes message", async () => {
      vi.mocked(api.listSites).mockResolvedValue({ sites: [unpublished] });
      vi.mocked(api.publish).mockRejectedValue(new ApiError(429, "too_many_publishes"));
      renderApp();
      await userEvent.click(await screen.findByRole("button", { name: "Publish" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("You've published a lot in the last hour. Try again a bit later.");
    });

    it("shows publish_failed copy", async () => {
      vi.mocked(api.listSites).mockResolvedValue({ sites: [unpublished] });
      vi.mocked(api.publish).mockRejectedValue(new ApiError(500, "publish_failed"));
      renderApp();
      await userEvent.click(await screen.findByRole("button", { name: "Publish" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("Publishing failed. Your live site wasn't changed. Please try again.");
    });

    it("shows invalid_site with a path: message list", async () => {
      vi.mocked(api.listSites).mockResolvedValue({ sites: [unpublished] });
      vi.mocked(api.publish).mockRejectedValue(
        new ApiError(422, "invalid_site", [{ path: "pages.1.slug", message: "Slug is taken" }]),
      );
      renderApp();
      await userEvent.click(await screen.findByRole("button", { name: "Publish" }));
      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent("This site has problems that block publishing.");
      expect(within(alert).getByText("pages.1.slug: Slug is taken")).toBeInTheDocument();
    });

    it("redirects to /login when publish returns 401", async () => {
      vi.mocked(api.listSites).mockResolvedValue({ sites: [unpublished] });
      vi.mocked(api.publish).mockRejectedValue(new ApiError(401, "unauthorized"));
      renderApp();
      await userEvent.click(await screen.findByRole("button", { name: "Publish" }));
      expect(await screen.findByRole("heading", { name: "Log in" })).toBeInTheDocument();
    });

    it("lists versions in a disclosure and Restore calls activateDeploy with the right ids", async () => {
      vi.mocked(api.listSites).mockResolvedValue({ sites: [published] });
      vi.mocked(api.listDeploys).mockResolvedValue({ deploys: [deploy("d2", true), deploy("d1", false, Date.now() - 3 * 24 * 3600_000)] });
      vi.mocked(api.activateDeploy).mockResolvedValue({ deploy: deploy("d1", true, Date.now() - 3 * 24 * 3600_000) });
      renderApp();
      await userEvent.click(await screen.findByText("Versions"));
      expect(api.listDeploys).toHaveBeenCalledWith("s1");
      expect(await screen.findByText("3 days ago")).toBeInTheDocument();
      expect(screen.getAllByRole("button", { name: "Restore" })).toHaveLength(1);
      await userEvent.click(screen.getByRole("button", { name: "Restore" }));
      expect(api.activateDeploy).toHaveBeenCalledWith("s1", "d1");
      // after restoring, d1 is active and d2 is restorable
      expect(await screen.findByText("Live")).toBeInTheDocument();
      // and the row's "Published X" follows the restored deploy
      expect(screen.getByText("Published 3 days ago")).toBeInTheDocument();
      expect(screen.queryByText("Published 2 hours ago")).not.toBeInTheDocument();
    });

    it("shows a restore error", async () => {
      vi.mocked(api.listSites).mockResolvedValue({ sites: [published] });
      vi.mocked(api.listDeploys).mockResolvedValue({ deploys: [deploy("d2", true), deploy("d1", false)] });
      vi.mocked(api.activateDeploy).mockRejectedValue(new ApiError(404, "not_found"));
      renderApp();
      await userEvent.click(await screen.findByText("Versions"));
      await userEvent.click(await screen.findByRole("button", { name: "Restore" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("Something went wrong");
    });
  });
});
