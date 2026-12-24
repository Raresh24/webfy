import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStarterSite } from "@webfy/schema";

const broken = vi.hoisted(() => ({ child: false, canvas: false, inspector: false, pages: false, sections: false }));
vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return { ...actual, api: { getSite: vi.fn(), saveSite: vi.fn(), me: vi.fn() } };
});
vi.mock("../src/editor/canvas/PreviewFrame", async (orig) => {
  const actual = await orig<typeof import("../src/editor/canvas/PreviewFrame")>();
  return {
    ...actual,
    default: (p: Parameters<typeof actual.default>[0]) => {
      if (broken.canvas) throw new Error("canvas");
      return <actual.default {...p} />;
    },
  };
});
vi.mock("../src/editor/inspector/Inspector", () => ({
  default: () => {
    if (broken.inspector) throw new Error("inspector");
    return <p>inspector body</p>;
  },
}));
vi.mock("../src/editor/panels/PagesPanel", () => ({
  default: () => {
    if (broken.pages) throw new Error("pages");
    return <p>pages body</p>;
  },
}));
vi.mock("../src/editor/panels/SectionsPanel", () => ({
  default: () => {
    if (broken.sections) throw new Error("sections");
    return <p>sections body</p>;
  },
}));

import ErrorBoundary, { AppCrash } from "../src/components/ErrorBoundary";
import EditorPage from "../src/editor/EditorPage";
import { api } from "../src/lib/api";

function Child() {
  if (broken.child) throw new Error("boom");
  return <p>all good</p>;
}

beforeEach(() => {
  Object.assign(broken, { child: false, canvas: false, inspector: false, pages: false, sections: false });
  vi.spyOn(console, "error").mockImplementation(() => {}); // React reports every caught error
});
afterEach(() => vi.restoreAllMocks());

describe("ErrorBoundary", () => {
  it("shows Something went wrong, and Try again renders the children again", () => {
    broken.child = true;
    render(
      <ErrorBoundary>
        <Child />
      </ErrorBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
    broken.child = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByText("all good")).toBeInTheDocument();
  });

  it("resets when resetKey changes, and only then", () => {
    broken.child = true;
    const ui = (key: number) => (
      <ErrorBoundary resetKey={key}>
        <Child />
      </ErrorBoundary>
    );
    const r = render(ui(1));
    broken.child = false;
    r.rerender(ui(1));
    expect(screen.getByRole("alert")).toBeInTheDocument();
    r.rerender(ui(2));
    expect(screen.getByText("all good")).toBeInTheDocument();
  });

  it("offers Reload and a way to the dashboard when the whole app fails", () => {
    broken.child = true;
    render(
      <ErrorBoundary fallback={() => <AppCrash />}>
        <Child />
      </ErrorBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
    expect(screen.getByRole("button", { name: "Reload" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to your sites" })).toHaveAttribute("href", "/");
  });

  it.each(["canvas", "inspector", "pages", "sections"] as const)("keeps the top bar usable when the %s fails", async (part) => {
    const doc = createStarterSite("Corner Cafe");
    const site = { id: "s1", slug: "c", name: "Corner Cafe", updatedAt: 1, url: "https://x", publishedAt: null, messageCount: 0, kind: "builder" as const, document: doc };
    vi.mocked(api.getSite).mockResolvedValue({ site });
    broken[part] = true;
    render(
      <MemoryRouter initialEntries={["/sites/s1/edit"]}>
        <Routes>
          <Route path="/sites/:id/edit" element={<EditorPage />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("Something went wrong");
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Undo" })).toBeInTheDocument();
    broken[part] = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
