import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return { ...actual, api: { login: vi.fn() } };
});

import { ApiError, api } from "../src/lib/api";
import Login from "../src/pages/Login";
import { markDemoSession, wasDemoSession } from "../src/lib/demo";

describe("Login page", () => {
  beforeEach(() => vi.clearAllMocks());

  it("clears the demo marker after a successful login", async () => {
    markDemoSession();
    vi.mocked(api.login).mockResolvedValue({ user: { id: "u", email: "a@b.co", isDemo: false } });
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    );
    await userEvent.type(screen.getByLabelText("Email"), "a@b.co");
    await userEvent.type(screen.getByLabelText("Password"), "password1");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));
    await vi.waitFor(() => expect(wasDemoSession()).toBe(false));
  });

  it("shows an error after a failed submit", async () => {
    vi.mocked(api.login).mockRejectedValue(new ApiError(401, "invalid_credentials"));
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    );
    await userEvent.type(screen.getByLabelText("Email"), "a@b.co");
    await userEvent.type(screen.getByLabelText("Password"), "wrongpass");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Wrong email or password.");
  });

  it("shows the redirect message and a form-specific invalid_request message", async () => {
    vi.mocked(api.login).mockRejectedValue(new ApiError(400, "invalid_request"));
    render(
      <MemoryRouter initialEntries={[{ pathname: "/login", state: { message: "Your session ended. Please sign in again." } }]}>
        <Login />
      </MemoryRouter>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Your session ended. Please sign in again.");
    await userEvent.type(screen.getByLabelText("Email"), "a@b.co");
    await userEvent.type(screen.getByLabelText("Password"), "x");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Enter your email and password.");
  });
});
