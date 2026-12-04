import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createEmptySite, createStarterSite, type SiteDocument } from "@webfy/schema";
import PreviewFrame from "../src/editor/canvas/PreviewFrame";
import { moveSection, removeSection, updateSectionProp } from "../src/editor/ops";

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

  describe("inline editing vs. panel edits", () => {
    // jsdom does not load srcdoc: write the preview into the frame and fire load by hand.
    function mount(doc: SiteDocument, selectedSectionId: string) {
      const props = { pageId: home.id, device: "desktop" as const, onSelect: vi.fn(), onInlineEdit: vi.fn() };
      const r = render(<PreviewFrame doc={doc} selectedSectionId={selectedSectionId} {...props} />);
      const iframe = screen.getByTitle("Site preview") as HTMLIFrameElement;
      const d = iframe.contentDocument!;
      d.open();
      d.write(iframe.getAttribute("srcdoc") ?? "");
      d.close();
      const win = d.defaultView as (Window & { Element: typeof Element }) | null;
      if (win) win.Element.prototype.scrollIntoView = () => {}; // not in jsdom
      fireEvent.load(iframe);
      const rerender = (next: SiteDocument) => r.rerender(<PreviewFrame doc={next} selectedSectionId={selectedSectionId} {...props} />);
      return { d, rerender };
    }
    const heroId = home.sections[1]!.id;
    const heroTitle = (d: Document) => d.querySelector(`[data-wf-section="${heroId}"] [data-wf-field="title"]`) as HTMLElement | null;
    const withHeroTitle = (doc: SiteDocument, title: string): SiteDocument =>
      updateSectionProp(doc, home.id, heroId, "title", title);

    it("sets --wf-ed-scale on the preview root through the CSSOM (never in the srcdoc)", () => {
      const { d } = mount(site, heroId);
      expect(d.documentElement.style.getPropertyValue("--wf-ed-scale")).toBe("1");
      expect(screen.getByTitle("Site preview").getAttribute("srcdoc")).not.toMatch(/\sstyle=/); // no inline style attribute in the HTML
    });

    it("passes the fit-to-width scale so selection outlines keep their on-screen thickness", () => {
      class RO {
        constructor(private cb: (e: { contentRect: { width: number; height: number } }[]) => void) {}
        observe() {
          this.cb([{ contentRect: { width: 640, height: 500 } }]);
        }
        disconnect() {}
      }
      vi.stubGlobal("ResizeObserver", RO);
      try {
        const { d } = mount(site, heroId);
        expect(d.documentElement.style.getPropertyValue("--wf-ed-scale")).toBe("0.5");
      } finally {
        vi.unstubAllGlobals();
      }
    });

    it("ends editing when the edited section is deleted, so it re-renders normally once it is back", () => {
      const { d, rerender } = mount(site, heroId);
      fireEvent.click(heroTitle(d)!);
      expect(heroTitle(d)).toHaveAttribute("contenteditable", "plaintext-only");
      rerender(removeSection(site, home.id, heroId));
      expect(heroTitle(d)).toBeNull();
      expect(d.querySelector("[contenteditable]")).toBeNull();
      rerender(site); // undo
      rerender(withHeroTitle(site, "Changed from the inspector"));
      expect(heroTitle(d)).toHaveTextContent("Changed from the inspector");
      expect(d.querySelector("[contenteditable]")).toBeNull();
    });

    it("ends editing when the edited section is moved", () => {
      const { d, rerender } = mount(site, heroId);
      fireEvent.click(heroTitle(d)!);
      expect(heroTitle(d)).toHaveAttribute("contenteditable", "plaintext-only");
      const moved = moveSection(site, home.id, 1, 2);
      rerender(moved);
      expect(d.querySelector("[contenteditable]")).toBeNull();
      const order = Array.from(d.querySelectorAll("[data-wf-section]")).map((e) => e.getAttribute("data-wf-section"));
      expect(order).toEqual(moved.pages[0]!.sections.map((s) => s.id));
      rerender(withHeroTitle(moved, "Still live"));
      expect(heroTitle(d)).toHaveTextContent("Still live");
    });
  });
});
