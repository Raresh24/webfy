import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createEmptySite, createStarterSite } from "@webfy/schema";
import PreviewFrame from "../src/editor/canvas/PreviewFrame";

const site = createStarterSite("Cafe");
const home = site.pages[0]!;

function renderFrame(doc = site, pageId = home.id, extra: Partial<Parameters<typeof PreviewFrame>[0]> = {}) {
  return render(
    <PreviewFrame
      doc={doc}
      pageId={pageId}
      device="desktop"
      selectedSectionId={null}
      onSelect={vi.fn()}
      onInlineEdit={vi.fn()}
      {...extra}
    />,
  );
}

describe("PreviewFrame", () => {
  it("renders a sandboxed iframe (no scripts) whose srcdoc holds the page's sections", () => {
    renderFrame();
    const frame = screen.getByTitle("Site preview");
    expect(frame.tagName).toBe("IFRAME");
    expect(frame.getAttribute("sandbox")).toBe("allow-same-origin");
    const srcdoc = frame.getAttribute("srcdoc") ?? "";
    expect(srcdoc).toContain(`data-wf-section="${home.sections[0]!.id}"`);
    expect(srcdoc).toContain("script-src 'none'");
  });

  it("shows the empty-page overlay with an Add a section button", () => {
    const empty = createEmptySite("Empty");
    const onAddSection = vi.fn();
    renderFrame(empty, empty.pages[0]!.id, { onAddSection });
    expect(screen.getByText("This page is empty")).toBeInTheDocument();
    screen.getByRole("button", { name: "Add a section" }).click();
    expect(onAddSection).toHaveBeenCalled();
  });
});
