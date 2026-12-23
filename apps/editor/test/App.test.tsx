import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import App from "../src/App";

describe("App", () => {
  it("shows Page not found with a way home for an unknown address", () => {
    render(
      <MemoryRouter initialEntries={["/no/such/page"]}>
        <App />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to your sites" })).toHaveAttribute("href", "/");
  });
});
