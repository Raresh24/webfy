import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return { ...actual, api: { register: vi.fn() } };
});

import { ApiError, api } from "../src/lib/api";
import { markDemoSession, wasDemoSession } from "../src/lib/demo";
import Register from "../src/pages/Register";

describe("Register page", () => {
  beforeEach(() => vi.clearAllMocks());

  it("a successful sign-up clears the demo marker", async () => {
    markDemoSession();
    vi.mocked(api.register).mockResolvedValue(undefined as never);
    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );
    await userEvent.type(screen.getByLabelText("Email"), "a@b.co");
    await userEvent.type(screen.getByLabelText("Password"), "password1");
    await userEvent.type(screen.getByLabelText("Invite code"), "ABC");
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(api.register).toHaveBeenCalledWith("a@b.co", "password1", "ABC");
    expect(wasDemoSession()).toBe(false);
  });

  it("maps invalid_request to a form-specific message", async () => {
    vi.mocked(api.register).mockRejectedValue(new ApiError(400, "invalid_request"));
    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );
    await userEvent.type(screen.getByLabelText("Email"), "a@b.co");
    await userEvent.type(screen.getByLabelText("Password"), "password1");
    await userEvent.type(screen.getByLabelText("Invite code"), "ABC");
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Check your email, and use a password of at least 8 characters.",
    );
  });
});
