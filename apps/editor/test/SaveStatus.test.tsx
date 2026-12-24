import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import SaveStatus from "../src/editor/SaveStatus";

describe("SaveStatus", () => {
  it("the live region is a visually hidden text span, not the visible status or its buttons", () => {
    render(<SaveStatus status="conflict" issues={[]} onReload={() => {}} />);
    const live = screen.getByRole("status");
    expect(live.tagName).toBe("SPAN");
    expect(live).toHaveClass("sr-only");
    expect(live).toHaveAttribute("aria-live", "polite");
    expect(live.querySelector("button")).toBeNull();
    expect(live).toHaveTextContent("Changed elsewhere. Reload to see the latest version.");
    expect(screen.getByRole("button", { name: "Reload" })).toBeInTheDocument();
  });

  it("does not announce routine saves", () => {
    const { rerender } = render(<SaveStatus status="saving" issues={[]} />);
    expect(screen.getByRole("status")).toHaveTextContent("");
    rerender(<SaveStatus status="saved" issues={[]} />);
    expect(screen.getByRole("status")).toHaveTextContent("");
    expect(screen.getByText("Saved")).toBeInTheDocument();
  });

  // iOS sends no mouse events for a tap on plain ground, only pointer events.
  it("closes the problem list on a press outside", () => {
    render(<SaveStatus status="invalid" issues={[{ path: "a", message: "Too long" }]} />);
    fireEvent.click(screen.getByRole("button", { name: /Fix 1 problem/ }));
    expect(screen.getByText("Too long")).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByText("Too long")).not.toBeInTheDocument();
  });

  it("announces problems", () => {
    const { rerender } = render(<SaveStatus status="retrying" issues={[]} />);
    expect(screen.getByRole("status")).toHaveTextContent("Couldn't save — retrying");
    rerender(<SaveStatus status="invalid" issues={[{ path: "a", message: "x" }, { path: "b", message: "y" }]} />);
    expect(screen.getByRole("status")).toHaveTextContent("Fix 2 problems to save");
    rerender(<SaveStatus status="too_large" issues={[]} />);
    expect(screen.getByRole("status")).toHaveTextContent("Too big to save");
  });
});
