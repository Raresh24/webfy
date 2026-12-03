import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return {
    ...actual,
    api: { me: vi.fn(), listSites: vi.fn(), createSite: vi.fn(), logout: vi.fn(), login: vi.fn(), startDemo: vi.fn() },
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
});
