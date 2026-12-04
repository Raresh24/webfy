import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return { ...actual, api: { me: vi.fn(), startDemo: vi.fn() } };
});

import { ApiError, api } from "../src/lib/api";
import TryDemo from "../src/pages/TryDemo";
import { wasDemoSession } from "../src/lib/demo";

type Opts = { callback: (t: string) => void };
let opts: Opts;
const turnstile = {
  render: vi.fn((_el: HTMLElement, o: Opts) => {
    opts = o;
    return "widget-1";
  }),
  remove: vi.fn(),
  reset: vi.fn(),
};

const view = () =>
  render(
    <MemoryRouter>
      <TryDemo />
    </MemoryRouter>,
  );

describe("TryDemo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("turnstile", turnstile);
    Object.defineProperty(window, "turnstile", { value: turnstile, configurable: true, writable: true });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete (window as { turnstile?: unknown }).turnstile;
    localStorage.clear();
  });

  it("marks the demo session after a successful start", async () => {
    vi.mocked(api.me).mockRejectedValue(new ApiError(401, "unauthorized"));
    vi.mocked(api.startDemo).mockResolvedValue({ user: { id: "u", email: null, isDemo: true }, expiresAt: Date.now() + 1000 });
    view();
    await vi.waitFor(() => expect(turnstile.render).toHaveBeenCalled());
    opts.callback("tok");
    expect(wasDemoSession()).toBe(false);
    await userEvent.click(await screen.findByRole("button", { name: "Start demo" }));
    await vi.waitFor(() => expect(wasDemoSession()).toBe(true));
  });

  it("does not mark the demo session when start fails", async () => {
    vi.mocked(api.me).mockRejectedValue(new ApiError(401, "unauthorized"));
    vi.mocked(api.startDemo).mockRejectedValue(new ApiError(403, "captcha_failed"));
    view();
    await vi.waitFor(() => expect(turnstile.render).toHaveBeenCalled());
    opts.callback("tok");
    await userEvent.click(await screen.findByRole("button", { name: "Start demo" }));
    await screen.findByRole("alert");
    expect(wasDemoSession()).toBe(false);
  });

  it("resets the widget and shows the captcha message when startDemo fails", async () => {
    vi.mocked(api.me).mockRejectedValue(new ApiError(401, "unauthorized"));
    vi.mocked(api.startDemo).mockRejectedValue(new ApiError(403, "captcha_failed"));
    view();
    await vi.waitFor(() => expect(turnstile.render).toHaveBeenCalled());
    opts.callback("tok");
    await userEvent.click(await screen.findByRole("button", { name: "Start demo" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Verification failed. Please try again.");
    expect(turnstile.reset).toHaveBeenCalledWith("widget-1");
  });

  it("shows who is signed in and a dashboard link instead of the widget", async () => {
    vi.mocked(api.me).mockResolvedValue({ user: { id: "u", email: "a@b.co", isDemo: false } });
    view();
    expect(await screen.findByText("You're signed in as a@b.co.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to dashboard" })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("button", { name: "Start demo" })).not.toBeInTheDocument();
    expect(turnstile.render).not.toHaveBeenCalled();
  });

  it("links a signed-in demo user to the dashboard", async () => {
    vi.mocked(api.me).mockResolvedValue({ user: { id: "u", email: null, isDemo: true } });
    view();
    expect(await screen.findByRole("link", { name: "Continue to your demo" })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("button", { name: "Start demo" })).not.toBeInTheDocument();
  });
});
