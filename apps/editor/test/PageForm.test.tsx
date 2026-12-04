import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createStarterSite } from "@webfy/schema";
import PageForm from "../src/editor/inspector/PageForm";
vi.mock("../src/lib/api", async (orig) => {
  const actual = await orig<typeof import("../src/lib/api")>();
  return { ...actual, listMedia: vi.fn(), uploadMedia: vi.fn(), deleteMedia: vi.fn() };
});
import { setupEditor } from "./inspectorHarness";

function setupPage(index: number) {
  const initial = createStarterSite("Cafe");
  const pageId = initial.pages[index]!.id;
  const env = setupEditor((ed) => <PageForm doc={ed.doc} pageId={pageId} apply={ed.apply} />, initial);
  const page = () => env.ed().doc.pages.find((p) => p.id === pageId)!;
  return { ...env, page, pageId };
}

describe("PageForm", () => {
  it("the home page address is disabled and labelled Home page", () => {
    setupPage(0);
    expect(screen.getByRole("textbox", { name: "Address" })).toBeDisabled();
    expect(screen.getByText("Home page")).toBeInTheDocument();
  });

  it("an invalid address shows the error and is not applied", async () => {
    const { user, page, ed, initial } = setupPage(1);
    const address = screen.getByRole("textbox", { name: "Address" });
    await user.clear(address);
    await user.type(address, "About Us");
    expect(address).toHaveValue("About Us");
    expect(screen.getByText("Invalid page address")).toBeInTheDocument();
    expect(address).toHaveAttribute("aria-invalid", "true");
    expect(page().slug).toBe("about");
    expect(ed().doc).toEqual(initial);
  });

  it("a duplicate address shows Duplicate page address; a valid one applies", async () => {
    const initial = createStarterSite("Cafe");
    const { pages } = initial;
    pages.push({ ...pages[1]!, id: "p3", slug: "team", title: "Team", sections: [] });
    const env = setupEditor((ed) => <PageForm doc={ed.doc} pageId="p3" apply={ed.apply} />, initial);
    const address = screen.getByRole("textbox", { name: "Address" });
    await env.user.clear(address);
    await env.user.type(address, "about");
    expect(screen.getByText("Duplicate page address")).toBeInTheDocument();
    expect(env.ed().doc.pages[2]!.slug).toBe("team"); // nothing is applied while typing
    await env.user.type(address, "-us");
    expect(screen.queryByText("Duplicate page address")).not.toBeInTheDocument();
    expect(env.ed().doc.pages[2]!.slug).toBe("team");
    await env.user.tab();
    expect(env.ed().doc.pages[2]!.slug).toBe("about-us");
  });

  it("typing a new address and blurring never leaves a half-typed prefix behind", async () => {
    const { user, page } = setupPage(1);
    const address = screen.getByRole("textbox", { name: "Address" });
    await user.clear(address);
    await user.type(address, "our team"); // "our team" is invalid
    expect(page().slug).toBe("about");
    await user.tab();
    expect(page().slug).toBe("about");
    expect(address).toHaveValue("about");
  });

  it("Enter commits a valid address in one apply", async () => {
    const { user, page, ed } = setupPage(1);
    const address = screen.getByRole("textbox", { name: "Address" });
    await user.clear(address);
    await user.type(address, "our-team{Enter}");
    expect(page().slug).toBe("our-team");
    expect(ed().canUndo).toBe(true);
    await user.tab();
    expect(page().slug).toBe("our-team");
  });

  it("title: an empty title is kept locally with an error, never applied", async () => {
    const { user, page } = setupPage(1);
    const title = screen.getByRole("textbox", { name: "Title" });
    await user.clear(title);
    expect(title).toHaveValue("");
    expect(screen.getByText("Add a page title")).toBeInTheDocument();
    expect(page().title).toBe("About");
    await user.type(title, "Our story");
    expect(page().title).toBe("Our story");
  });

  it("SEO description has a 160 counter and applies", async () => {
    const { user, page, keys, pageId } = setupPage(1);
    const desc = screen.getByRole("textbox", { name: "SEO description" });
    await user.clear(desc);
    expect("description" in page().seo).toBe(false);
    keys.length = 0;
    await user.type(desc, "Hi");
    expect(page().seo.description).toBe("Hi");
    expect(screen.getByText("2 / 160")).toBeInTheDocument();
    expect(new Set(keys)).toEqual(new Set([`page:${pageId}:description`]));
  });
});

describe("PageForm social image", () => {
  it("choosing an image sets seo.image; removing clears it", async () => {
    const { listMedia } = await import("../src/lib/api");
    const { within } = await import("@testing-library/react");
    const { item } = await import("./mediaFixtures");
    const pic = item(4);
    vi.mocked(listMedia).mockResolvedValue([pic]);
    const { user, page } = setupPage(1);
    expect(screen.getByText("Shown when this page is shared. 1200 × 630 works best.")).toBeInTheDocument();
    const group = () => screen.getByRole("group", { name: "Social image" });
    await user.click(within(group()).getByRole("button", { name: "Choose image" }));
    const lib = screen.getByRole("dialog", { name: "Media library" });
    await user.click((await within(lib).findAllByRole("button", { name: /^Image \d+,/ }))[0]!);
    await user.click(within(lib).getByRole("button", { name: "Use image" }));
    expect(page().seo.image).toBe(pic.src);
    await user.click(within(group()).getByRole("button", { name: "Remove" }));
    expect("image" in page().seo).toBe(false);
  });
});
