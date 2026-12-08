import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return {
    ...actual,
    api: {
      getSite: vi.fn(),
      listSubmissions: vi.fn(),
      deleteSubmission: vi.fn(),
    },
  };
});

import { ApiError, api, type Submission } from "../src/lib/api";
import Messages from "../src/pages/Messages";
import Login from "../src/pages/Login";

const site = { id: "s1", slug: "cafe", name: "Corner Cafe", updatedAt: 1, url: "https://x", publishedAt: null, messageCount: 2, document: {} };
const sub = (n: number, over: Partial<Submission> = {}): Submission => ({
  id: `m${n}`,
  page: "/contact",
  name: `Person ${n}`,
  email: `p${n}@example.com`,
  message: `Hello ${n}`,
  createdAt: Date.now() - n * 60_000,
  ...over,
});

function renderPage() {
  render(
    <MemoryRouter initialEntries={["/sites/s1/messages"]}>
      <Routes>
        <Route path="/" element={<h1>Sites home</h1>} />
        <Route path="/login" element={<Login />} />
        <Route path="/sites/:id/messages" element={<Messages />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Messages page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(api.getSite).mockResolvedValue({ site } as never);
  });

  it("shows the title with the site name, the back link and each message", async () => {
    vi.mocked(api.listSubmissions).mockResolvedValue({ submissions: [sub(1, { message: "line one\nline two" })], nextBefore: null, nextBeforeId: null });
    renderPage();
    expect(await screen.findByRole("heading", { name: "Messages" })).toBeInTheDocument();
    expect(screen.getByText("Corner Cafe")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All sites" })).toHaveAttribute("href", "/");
    expect(await screen.findByText("Person 1")).toBeInTheDocument();
    expect(screen.getByText("From /contact")).toBeInTheDocument();
    const body = screen.getByText((_, el) => el?.textContent === "line one\nline two" && el.tagName === "P");
    expect(body.className).toContain("message__body");
  });

  it("renders hostile text as text, never as elements", async () => {
    vi.mocked(api.listSubmissions).mockResolvedValue({
      submissions: [sub(1, { name: "<script>alert(1)</script>", message: "<img src=x onerror=alert(1)>" })],
      nextBefore: null,
      nextBeforeId: null,
    });
    renderPage();
    expect(await screen.findByText("<script>alert(1)</script>")).toBeInTheDocument();
    expect(document.querySelector("script")).toBeNull();
    expect(document.querySelector("img")).toBeNull();
  });

  it("encodes the address in the mailto link", async () => {
    vi.mocked(api.listSubmissions).mockResolvedValue({ submissions: [sub(1, { email: "a+b@example.com?subject=x" })], nextBefore: null, nextBeforeId: null });
    renderPage();
    const link = await screen.findByRole("link", { name: "a+b@example.com?subject=x" });
    expect(link).toHaveAttribute("href", `mailto:${encodeURIComponent("a+b@example.com?subject=x")}`);
  });

  it("asks to confirm in place, deletes, removes the row and focuses the next row", async () => {
    vi.mocked(api.listSubmissions).mockResolvedValue({ submissions: [sub(1), sub(2)], nextBefore: null, nextBeforeId: null });
    vi.mocked(api.deleteSubmission).mockResolvedValue(undefined);
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: "Delete message from Person 1" }));
    expect(api.deleteSubmission).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(api.deleteSubmission).toHaveBeenCalledWith("s1", "m1");
    await waitFor(() => expect(screen.queryByText("Person 1")).not.toBeInTheDocument());
    const next = screen.getByText("Person 2").closest("li")!;
    expect(next).toHaveFocus();
  });

  it("Cancel and Escape leave the message in place", async () => {
    vi.mocked(api.listSubmissions).mockResolvedValue({ submissions: [sub(1)], nextBefore: null, nextBeforeId: null });
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: "Delete message from Person 1" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("button", { name: "Delete message from Person 1" })).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Delete message from Person 1" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Delete message from Person 1" })).toHaveFocus();
    expect(api.deleteSubmission).not.toHaveBeenCalled();
  });

  it("moves focus to the heading after deleting the last message", async () => {
    vi.mocked(api.listSubmissions).mockResolvedValue({ submissions: [sub(1)], nextBefore: null, nextBeforeId: null });
    vi.mocked(api.deleteSubmission).mockResolvedValue(undefined);
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: "Delete message from Person 1" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(await screen.findByText("No messages yet")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Messages" })).toHaveFocus();
  });

  it("Load more appends the next page using the composite cursor", async () => {
    vi.mocked(api.listSubmissions)
      .mockResolvedValueOnce({ submissions: [sub(1)], nextBefore: 555, nextBeforeId: "m1" })
      .mockResolvedValueOnce({ submissions: [sub(2)], nextBefore: null, nextBeforeId: null });
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: "Load more" }));
    expect(api.listSubmissions).toHaveBeenLastCalledWith("s1", { before: 555, beforeId: "m1" });
    expect(await screen.findByText("Person 2")).toBeInTheDocument();
    expect(screen.getByText("Person 1")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
  });

  it("labels where a message was sent from", async () => {
    vi.mocked(api.listSubmissions).mockResolvedValue({
      submissions: [sub(1, { page: "/" }), sub(2, { page: "/contact/" })],
      nextBefore: null,
      nextBeforeId: null,
    });
    renderPage();
    expect(await screen.findByText("From home page")).toBeInTheDocument();
    expect(screen.getByText("From /contact/")).toBeInTheDocument();
  });

  it("shows the empty state", async () => {
    vi.mocked(api.listSubmissions).mockResolvedValue({ submissions: [], nextBefore: null, nextBeforeId: null });
    renderPage();
    expect(await screen.findByText("No messages yet")).toBeInTheDocument();
    expect(screen.getByText("Add a Contact form section to a page and publish it. Messages people send will appear here.")).toBeInTheDocument();
  });

  it("goes to /login on 401", async () => {
    vi.mocked(api.listSubmissions).mockRejectedValue(new ApiError(401, "unauthorized"));
    renderPage();
    expect(await screen.findByRole("heading", { name: "Log in" })).toBeInTheDocument();
  });

  it("shows an error when loading fails", async () => {
    vi.mocked(api.listSubmissions).mockRejectedValue(new ApiError(500, "boom"));
    renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent("Something went wrong");
    expect(within(screen.getByRole("alert")).queryByText("Corner Cafe")).toBeNull();
  });
});
