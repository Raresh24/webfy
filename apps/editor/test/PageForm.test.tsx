import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createStarterSite } from "@webfy/schema";
import PageForm from "../src/editor/inspector/PageForm";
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
    expect(env.ed().doc.pages[2]!.slug).toBe("abou"); // the last valid value; "about" was never applied
    await env.user.type(address, "-us");
    expect(screen.queryByText("Duplicate page address")).not.toBeInTheDocument();
    expect(env.ed().doc.pages[2]!.slug).toBe("about-us");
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
