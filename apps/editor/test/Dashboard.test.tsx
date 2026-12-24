import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
      deleteSite: vi.fn(),
    },
  };
});

import { ApiError, api } from "../src/lib/api";
import Dashboard from "../src/pages/Dashboard";
import Login from "../src/pages/Login";
import TryDemo from "../src/pages/TryDemo";
import { formatAbsolute } from "../src/lib/time";
import { markDemoSession, wasDemoSession } from "../src/lib/demo";

// Text split across elements (e.g. "Published <time>3 days ago</time>"): match the element whose full text is `text`.
const fullText = (text: string) => (_: string, el: Element | null) =>
  el?.textContent === text && Array.from(el.children).every((c) => c.textContent !== text);

function renderApp() {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/login" element={<Login />} />
        <Route path="/try" element={<TryDemo />} />
        <Route path="/sites/:id/edit" element={<h1>Editor route</h1>} />
        <Route path="/sites/:id/upload" element={<h1>Upload route</h1>} />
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
  afterEach(() => localStorage.clear());

  it("on a first-load 401 after a demo session, goes to /try with 'Your demo has ended.' and clears the marker", async () => {
    markDemoSession();
    vi.mocked(api.me).mockRejectedValue(new ApiError(401, "unauthorized"));
    renderApp();
    expect(await screen.findByRole("heading", { name: "Try the editor" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Your demo has ended.");
    expect(wasDemoSession()).toBe(false);
  });

  it("on a first-load 401 without the demo marker, goes to /login", async () => {
    vi.mocked(api.me).mockRejectedValue(new ApiError(401, "unauthorized"));
    renderApp();
    expect(await screen.findByRole("heading", { name: "Log in" })).toBeInTheDocument();
  });

  it("Log out clears the demo marker", async () => {
    markDemoSession();
    vi.mocked(api.me).mockResolvedValue({ user: demo });
    vi.mocked(api.logout).mockResolvedValue(undefined);
    renderApp();
    await userEvent.click(await screen.findByRole("button", { name: "Log out" }));
    expect(await screen.findByRole("heading", { name: "Log in" })).toBeInTheDocument();
    expect(wasDemoSession()).toBe(false);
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

  describe("template picker", () => {
    const created = { id: "new1", slug: "cafe", name: "Site", updatedAt: 1, url: "http://cafe.x", publishedAt: null, messageCount: 0, kind: "builder" as const };

    it("offers five templates as radios with Starter selected", async () => {
      vi.mocked(api.me).mockResolvedValue({ user: real });
      renderApp();
      const group = await screen.findByRole("group", { name: "Start from" });
      const radios = within(group).getAllByRole("radio");
      expect(radios.map((r) => r.closest("label")?.textContent)).toEqual([
        expect.stringContaining("Blank"),
        expect.stringContaining("Starter"),
        expect.stringContaining("Portfolio"),
        expect.stringContaining("Business"),
        expect.stringContaining("Landing page"),
      ]);
      expect(within(group).getByRole("radio", { name: /Starter/ })).toBeChecked();
    });

    it("sends the chosen template and opens the editor", async () => {
      vi.mocked(api.me).mockResolvedValue({ user: real });
      vi.mocked(api.createSite).mockResolvedValue({ site: created });
      renderApp();
      await userEvent.type(await screen.findByLabelText("Name"), "Site");
      await userEvent.type(screen.getByLabelText("Address"), "cafe");
      await userEvent.click(screen.getByRole("radio", { name: /Portfolio/ }));
      await userEvent.click(screen.getByRole("button", { name: "Create site" }));
      expect(api.createSite).toHaveBeenCalledWith("Site", "cafe", "portfolio");
      expect(await screen.findByRole("heading", { name: "Editor route" })).toBeInTheDocument();
    });

    it("lets demo users choose a template too", async () => {
      vi.mocked(api.me).mockResolvedValue({ user: demo });
      vi.mocked(api.createSite).mockResolvedValue({ site: created });
      renderApp();
      await userEvent.type(await screen.findByLabelText("Name"), "Site");
      await userEvent.click(screen.getByRole("radio", { name: /Landing page/ }));
      await userEvent.click(screen.getByRole("button", { name: "Create site" }));
      expect(api.createSite).toHaveBeenCalledWith("Site", undefined, "landing");
    });
  });

  describe("messages link", () => {
    it("links to the messages page with the count", async () => {
      vi.mocked(api.me).mockResolvedValue({ user: real });
      vi.mocked(api.listSites).mockResolvedValue({
        sites: [{ id: "s1", slug: "cafe", name: "Cafe", updatedAt: 1, url: "http://cafe.x", publishedAt: null, messageCount: 3, kind: "builder" as const }],
      });
      renderApp();
      const link = await screen.findByRole("link", { name: "Messages, 3" });
      expect(link).toHaveAttribute("href", "/sites/s1/messages");
      expect(link).toHaveTextContent("3");
    });
  });

  describe("publishing", () => {
    const unpublished = { id: "s1", slug: "cafe", name: "Cafe", updatedAt: 1, url: "http://cafe.webfy.localhost:8788", publishedAt: null, messageCount: 0, kind: "builder" as const };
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
      expect(screen.getByText(fullText("Published just now"))).toBeInTheDocument();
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
      const versions = screen.getByRole("list", { name: "Versions" });
      expect(await within(versions).findByText("Live")).toBeInTheDocument();
      expect(within(versions).getAllByText("Live")).toHaveLength(1);
      expect(within(versions).getAllByRole("listitem")[1]).toHaveTextContent("Live");
      expect(within(versions).getAllByRole("button", { name: "Restore" })).toHaveLength(1);
      // and the row's "Published X" follows the restored deploy
      expect(screen.getByText(fullText("Published 3 days ago"))).toBeInTheDocument();
      expect(screen.queryByText(fullText("Published 2 hours ago"))).not.toBeInTheDocument();
    });

    it("shows the dedicated copy when Restore fails", async () => {
      vi.mocked(api.listSites).mockResolvedValue({ sites: [published] });
      vi.mocked(api.listDeploys).mockResolvedValue({ deploys: [deploy("d2", true), deploy("d1", false)] });
      vi.mocked(api.activateDeploy).mockRejectedValue(new ApiError(404, "not_found"));
      renderApp();
      await userEvent.click(await screen.findByText("Versions"));
      await userEvent.click(await screen.findByRole("button", { name: "Restore" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't restore that version. Your live site wasn't changed.");
    });

    it("each site has a primary Edit link to /sites/{id}/edit", async () => {
      vi.mocked(api.listSites).mockResolvedValue({ sites: [unpublished] });
      renderApp();
      const edit = await screen.findByRole("link", { name: "Edit" });
      expect(edit).toHaveAttribute("href", "/sites/s1/edit");
      await userEvent.click(edit);
      expect(await screen.findByRole("heading", { name: "Editor route" })).toBeInTheDocument();
    });

    it("disables Restore while Publish is pending", async () => {
      vi.mocked(api.listSites).mockResolvedValue({ sites: [published] });
      vi.mocked(api.listDeploys).mockResolvedValue({ deploys: [deploy("d3", true), deploy("d2", false), deploy("d1", false)] });
      let resolve!: (v: Awaited<ReturnType<typeof api.publish>>) => void;
      vi.mocked(api.publish).mockReturnValue(new Promise((r) => (resolve = r)));
      renderApp();
      await userEvent.click(await screen.findByText("Versions"));
      const restores = await screen.findAllByRole("button", { name: "Restore" });
      restores.forEach((b) => expect(b).toBeEnabled());
      await userEvent.click(screen.getByRole("button", { name: "Publish" }));
      screen.getAllByRole("button", { name: "Restore" }).forEach((b) => expect(b).toBeDisabled());
      resolve({ deploy: deploy("d4", true, Date.now()), url: published.url });
      await vi.waitFor(() => screen.getAllByRole("button", { name: "Restore" }).forEach((b) => expect(b).toBeEnabled()));
    });

    it("disables Publish while a Restore is pending", async () => {
      vi.mocked(api.listSites).mockResolvedValue({ sites: [published] });
      vi.mocked(api.listDeploys).mockResolvedValue({ deploys: [deploy("d2", true), deploy("d1", false)] });
      let resolve!: (v: Awaited<ReturnType<typeof api.activateDeploy>>) => void;
      vi.mocked(api.activateDeploy).mockReturnValue(new Promise((r) => (resolve = r)));
      renderApp();
      await userEvent.click(await screen.findByText("Versions"));
      await userEvent.click(await screen.findByRole("button", { name: "Restore" }));
      expect(screen.getByRole("button", { name: "Publish" })).toBeDisabled();
      resolve({ deploy: deploy("d1", true) });
      expect(await screen.findByRole("button", { name: "Publish" })).toBeEnabled();
    });

    it("trims a loaded version list to 10 after a publish", async () => {
      vi.mocked(api.listSites).mockResolvedValue({ sites: [published] });
      const many = Array.from({ length: 13 }, (_, i) => deploy(`d${13 - i}`, i === 0, Date.now() - (i + 1) * 60_000));
      vi.mocked(api.listDeploys).mockResolvedValue({ deploys: many });
      vi.mocked(api.publish).mockResolvedValue({ deploy: deploy("d14", true, Date.now()), url: published.url });
      renderApp();
      await userEvent.click(await screen.findByText("Versions"));
      const list = await screen.findByRole("list", { name: "Versions" });
      expect(within(list).getAllByRole("listitem")).toHaveLength(13);
      await userEvent.click(screen.getByRole("button", { name: "Publish" }));
      await vi.waitFor(() => expect(within(list).getAllByRole("listitem")).toHaveLength(10));
      expect(within(list).getAllByText("Live")).toHaveLength(1);
    });

    it("renders relative times as <time> with the absolute time in title", async () => {
      vi.mocked(api.listSites).mockResolvedValue({ sites: [published] });
      renderApp();
      const t = await screen.findByText("2 hours ago");
      expect(t.tagName).toBe("TIME");
      expect(t).toHaveAttribute("title", formatAbsolute(published.publishedAt));
      expect(t).toHaveAttribute("dateTime", new Date(published.publishedAt).toISOString());
    });
  });

  describe("deleting a site", () => {
    const sites = [
      { id: "s1", slug: "cafe", name: "Corner Cafe", updatedAt: 1, url: "https://cafe.webfy.page", publishedAt: 1, messageCount: 0, kind: "builder" as const },
      { id: "s2", slug: "bar", name: "Night Bar", updatedAt: 1, url: "https://bar.webfy.page", publishedAt: null, messageCount: 0, kind: "builder" as const },
    ];

    it("removes the row, updates the count and focuses the Sites heading", async () => {
      vi.mocked(api.me).mockResolvedValue({ user: real });
      vi.mocked(api.listSites).mockResolvedValue({ sites });
      vi.mocked(api.deleteSite).mockResolvedValue(undefined);
      renderApp();
      const row = (await screen.findByText("Corner Cafe")).closest("li")!;
      await userEvent.click(within(row).getByRole("button", { name: "Settings" }));
      await userEvent.click(within(row).getByRole("button", { name: "Delete site" }));
      const dlg = screen.getByRole("dialog", { name: "Delete Corner Cafe?" });
      await userEvent.type(within(dlg).getByLabelText("Type cafe to confirm"), "cafe");
      await userEvent.click(within(dlg).getByRole("button", { name: "Delete site" }));
      expect(api.deleteSite).toHaveBeenCalledWith("s1");
      await vi.waitFor(() => expect(screen.queryByText("Corner Cafe")).not.toBeInTheDocument());
      expect(screen.getByText("Night Bar")).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "Sites" })).toHaveFocus();
      expect(screen.getByRole("heading", { name: "Sites" }).parentElement).toHaveTextContent("1");
    });

    it("a demo user deletes from a row button, without typing", async () => {
      vi.mocked(api.me).mockResolvedValue({ user: demo });
      vi.mocked(api.listSites).mockResolvedValue({ sites: [sites[0]!] });
      vi.mocked(api.deleteSite).mockResolvedValue(undefined);
      renderApp();
      await userEvent.click(await screen.findByRole("button", { name: "Delete site" }));
      const dlg = screen.getByRole("dialog", { name: "Delete Corner Cafe?" });
      await userEvent.click(within(dlg).getByRole("button", { name: "Delete site" }));
      expect(await screen.findByText("No sites yet")).toBeInTheDocument();
    });
  });

  describe("uploaded sites", () => {
    const created = { id: "up1", slug: "atlas", name: "Atlas", updatedAt: 1, url: "http://atlas.x", publishedAt: null, messageCount: 0, kind: "upload" as const };
    const deploy = (id: string, active: boolean) => ({ id, createdAt: Date.now() - 60_000, fileCount: 3, bytes: 100, active });

    it("choosing Upload a site hides the template picker, shows the hint and creates with kind upload", async () => {
      vi.mocked(api.me).mockResolvedValue({ user: real });
      vi.mocked(api.createSite).mockResolvedValue({ site: created });
      renderApp();
      const kind = await screen.findByRole("group", { name: "Site type" });
      expect(within(kind).getByRole("radio", { name: "Build in the editor" })).toBeChecked();
      expect(screen.getByRole("group", { name: "Start from" })).toBeInTheDocument();
      await userEvent.click(within(kind).getByRole("radio", { name: "Upload a site" }));
      expect(screen.queryByRole("group", { name: "Start from" })).not.toBeInTheDocument();
      expect(
        screen.getByText(
          "Upload a .zip or a folder with an index.html at the top. HTML, CSS, JavaScript, images, fonts, audio and video; up to 2,000 files and 50 MB.",
        ),
      ).toBeInTheDocument();
      await userEvent.type(screen.getByLabelText("Name"), "Atlas");
      await userEvent.type(screen.getByLabelText("Address"), "atlas");
      await userEvent.click(screen.getByRole("button", { name: "Create and upload" }));
      expect(api.createSite).toHaveBeenCalledWith("Atlas", "atlas", undefined, "upload");
      expect(await screen.findByRole("heading", { name: "Upload route" })).toBeInTheDocument();
    });

    it("shows upload_site_limit copy", async () => {
      vi.mocked(api.me).mockResolvedValue({ user: real });
      vi.mocked(api.createSite).mockRejectedValue(new ApiError(403, "upload_site_limit"));
      renderApp();
      await userEvent.click(await screen.findByRole("radio", { name: "Upload a site" }));
      await userEvent.type(screen.getByLabelText("Name"), "Atlas");
      await userEvent.type(screen.getByLabelText("Address"), "atlas");
      await userEvent.click(screen.getByRole("button", { name: "Create and upload" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("You can have up to 10 uploaded sites.");
    });

    it("demo users see no site type choice", async () => {
      vi.mocked(api.me).mockResolvedValue({ user: demo });
      renderApp();
      await screen.findByLabelText("Name");
      expect(screen.queryByRole("group", { name: "Site type" })).not.toBeInTheDocument();
      expect(screen.queryByRole("radio", { name: "Upload a site" })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Create site" })).toBeInTheDocument();
    });

    it("an upload row links to Upload new version and has no Publish, Messages or Edit", async () => {
      vi.mocked(api.me).mockResolvedValue({ user: real });
      vi.mocked(api.listSites).mockResolvedValue({ sites: [created] });
      renderApp();
      const link = await screen.findByRole("link", { name: "Upload new version" });
      expect(link).toHaveAttribute("href", "/sites/up1/upload");
      expect(screen.queryByRole("button", { name: "Publish" })).not.toBeInTheDocument();
      expect(screen.queryByRole("link", { name: /Messages/ })).not.toBeInTheDocument();
      expect(screen.queryByRole("link", { name: "Edit" })).not.toBeInTheDocument();
    });

    it("an upload row trims its versions to 5 and Restore still works", async () => {
      vi.mocked(api.me).mockResolvedValue({ user: real });
      vi.mocked(api.listSites).mockResolvedValue({ sites: [{ ...created, publishedAt: Date.now() - 60_000 }] });
      vi.mocked(api.listDeploys).mockResolvedValue({
        deploys: [deploy("d1", true), ...Array.from({ length: 6 }, (_, i) => deploy(`d${i + 2}`, false))],
      });
      vi.mocked(api.activateDeploy).mockResolvedValue({ deploy: deploy("d2", true) });
      renderApp();
      await userEvent.click(await screen.findByText("Versions"));
      const list = await screen.findByRole("list", { name: "Versions" });
      expect(within(list).getAllByRole("listitem")).toHaveLength(5);
      await userEvent.click(within(list).getAllByRole("button", { name: "Restore" })[0]!);
      expect(api.activateDeploy).toHaveBeenCalledWith("up1", "d2");
    });
  });
});
