import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import BottomBar from "../src/editor/BottomBar";
import SheetHead from "../src/editor/SheetHead";

type Props = Parameters<typeof BottomBar>[0];
const setup = (props: Partial<Props> = {}) => {
  const onOpen = vi.fn();
  const onDevice = vi.fn();
  render(<BottomBar sheet={null} tab="selection" onOpen={onOpen} device="phone" onDevice={onDevice} {...props} />);
  return { onOpen, onDevice };
};
const expanded = () =>
  within(screen.getByRole("navigation", { name: "Editor" }))
    .getAllByRole("button", { expanded: true })
    .map((b) => b.textContent);

describe("BottomBar", () => {
  it("asks for the sheet, and the tab, that each button stands for", () => {
    const { onOpen } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Sections", expanded: false }));
    fireEvent.click(screen.getByRole("button", { name: "Edit", expanded: false }));
    fireEvent.click(screen.getByRole("button", { name: "Theme", expanded: false }));
    expect(onOpen.mock.calls).toEqual([["structure"], ["settings", "selection"], ["settings", "theme"]]);
  });

  it.each([
    [{ sheet: "structure" }, "Sections"],
    [{ sheet: "settings", tab: "selection" }, "Edit"],
    [{ sheet: "settings", tab: "site" }, "Edit"],
    [{ sheet: "settings", tab: "theme" }, "Theme"],
  ] as [Partial<Props>, string][])("marks the open one: %o", (props, name) => {
    setup(props);
    expect(expanded()).toEqual([name]);
  });

  it("a tap on the open one closes it", () => {
    const { onOpen } = setup({ sheet: "settings", tab: "theme" });
    fireEvent.click(screen.getByRole("button", { name: "Theme" }));
    expect(onOpen).toHaveBeenCalledWith(null);
  });

  // iOS leaves the focus in a field when a button is tapped, and the field would be hidden with it.
  it("takes the focus when it is tapped", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(screen.getByRole("button", { name: "Edit" })).toHaveFocus();
  });

  it("holds the preview size", () => {
    const { onDevice } = setup();
    expect(screen.getByRole("button", { name: "Phone", pressed: true })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Desktop" }));
    expect(onDevice).toHaveBeenCalledWith("desktop");
  });
});

describe("SheetHead", () => {
  it("names the sheet, makes it taller or shorter, and closes it", () => {
    const onTall = vi.fn();
    const onClose = vi.fn();
    const { rerender } = render(<SheetHead title="Theme" tall={false} onTall={onTall} onClose={onClose} />);
    expect(screen.getByText("Theme")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Make taller", pressed: false }));
    expect(onTall).toHaveBeenCalledWith(true);
    rerender(<SheetHead title="Theme" tall onTall={onTall} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Make shorter", pressed: true }));
    expect(onTall).toHaveBeenLastCalledWith(false);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalled();
  });
});
