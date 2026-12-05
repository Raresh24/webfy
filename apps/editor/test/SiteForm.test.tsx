import { act, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SiteForm from "../src/editor/inspector/SiteForm";
import Inspector from "../src/editor/inspector/Inspector";
import { listMedia } from "../src/lib/api";
import { setupEditor } from "./inspectorHarness";
import { item } from "./mediaFixtures";

vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return { ...actual, listMedia: vi.fn(), uploadMedia: vi.fn(), deleteMedia: vi.fn() };
});
beforeEach(() => vi.mocked(listMedia).mockReset());

const setup = () => setupEditor((ed) => <SiteForm doc={ed.doc} apply={ed.apply} />);

describe("SiteForm", () => {
  it("the Site tab is reachable with arrow keys", async () => {
    const { user } = setupEditor((e) => <Inspector doc={e.doc} selection={e.selection} apply={e.apply} />);
    screen.getByRole("tab", { name: "Selection" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Site" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("textbox", { name: "Site name" })).toBeInTheDocument();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Theme" })).toHaveAttribute("aria-selected", "true");
  });

  it("renaming applies on blur as one undo step", async () => {
    const { user, ed } = setup();
    const name = screen.getByRole("textbox", { name: "Site name" });
    await user.clear(name);
    await user.type(name, "Corner");
    expect(ed().doc.name).toBe("Cafe");
    await user.tab();
    expect(ed().doc.name).toBe("Corner");
    act(() => ed().undo());
    expect(ed().doc.name).toBe("Cafe");
  });

  it("Enter commits; an empty name shows Enter a name. and is not applied", async () => {
    const { user, ed } = setup();
    const name = screen.getByRole("textbox", { name: "Site name" });
    await user.clear(name);
    expect(screen.getByText("Enter a name.")).toBeInTheDocument();
    await user.keyboard("{Enter}");
    await user.tab();
    expect(ed().doc.name).toBe("Cafe");
    await user.clear(name);
    await user.type(name, "Bistro{Enter}");
    expect(ed().doc.name).toBe("Bistro");
  });

  it("choosing a favicon stores the media src; removing clears the key", async () => {
    const pic = item(3);
    vi.mocked(listMedia).mockResolvedValue([pic]);
    const { user, ed } = setup();
    expect(screen.getByText("Uses the first letter of your site name")).toBeInTheDocument();
    const group = screen.getByRole("group", { name: "Favicon" });
    await user.click(within(group).getByRole("button", { name: "Choose image" }));
    const lib = screen.getByRole("dialog", { name: "Media library" });
    await user.click((await within(lib).findAllByRole("button", { name: /^Image \d+,/ }))[0]!);
    await user.click(within(lib).getByRole("button", { name: "Use image" }));
    expect(ed().doc.favicon).toBe(pic.src);
    expect(within(screen.getByRole("group", { name: "Favicon" })).getByRole("button", { name: "Replace" })).toHaveFocus();
    await user.click(within(screen.getByRole("group", { name: "Favicon" })).getByRole("button", { name: "Remove" }));
    expect("favicon" in ed().doc).toBe(false);
    expect(within(screen.getByRole("group", { name: "Favicon" })).getByRole("button", { name: "Choose image" })).toHaveFocus();
  });
});
