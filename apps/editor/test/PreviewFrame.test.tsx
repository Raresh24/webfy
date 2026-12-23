import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { fontFacesFor } from "@webfy/renderer";
import { createEmptySite, createStarterSite, type SiteDocument } from "@webfy/schema";
import PreviewFrame from "../src/editor/canvas/PreviewFrame";
import { addSection, moveSection, removeSection, updateSectionProp } from "../src/editor/ops";
import { mediaBase } from "../src/lib/api";
import { previewFontUrl } from "../src/lib/fonts";

const site = createStarterSite("Cafe");
const home = site.pages[0]!;

function renderFrame(doc = site, pageId = home.id, extra: Partial<Parameters<typeof PreviewFrame>[0]> = {}) {
  return render(
    <PreviewFrame
      siteId="site-1"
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
  it("renders a sandboxed iframe whose srcdoc holds the page's sections", () => {
    renderFrame();
    const frame = screen.getByTitle("Site preview");
    expect(frame.tagName).toBe("IFRAME");
    expect(frame.getAttribute("sandbox")).toBe("allow-same-origin allow-scripts");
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

  it("serves media images from the site's media base", () => {
    const file = `${"a".repeat(24)}-960.webp`;
    const doc = updateSectionProp(site, home.id, home.sections[1]!.id, "image", { src: `/media/${file}`, alt: "Shop" });
    renderFrame(doc);
    const srcdoc = screen.getByTitle("Site preview").getAttribute("srcdoc") ?? "";
    const img = new DOMParser().parseFromString(srcdoc, "text/html").querySelector("img");
    expect(mediaBase("site-1")).toMatch(/^https?:/);
    expect(img?.getAttribute("src")).toBe(`${mediaBase("site-1")}/${file}`);
  });

  it("loads the theme's fonts from the editor's bundled font files", () => {
    renderFrame();
    const srcdoc = screen.getByTitle("Site preview").getAttribute("srcdoc") ?? "";
    const faces = fontFacesFor(site.theme);
    expect(faces.length).toBeGreaterThan(0);
    for (const face of faces) {
      const url = previewFontUrl(face);
      expect(url).toContain(face.file.replace(/\.woff2$/, ""));
      expect(srcdoc).toContain(`url("${url}")`);
    }
    expect(srcdoc).not.toContain("assets/fonts/");
  });

  describe("self repair", () => {
    const heroId = home.sections[1]!.id;
    const props = () => ({ siteId: "site-1", pageId: home.id, device: "desktop" as const, selectedSectionId: null, onSelect: vi.fn(), onInlineEdit: vi.fn() });
    const edited = (title: string) => updateSectionProp(site, home.id, heroId, "title", title);
    const write = (iframe: HTMLIFrameElement, html: string) => {
      const d = iframe.contentDocument!;
      d.open();
      d.write(html);
      d.close();
      return d;
    };
    const setup = () => {
      const p = props();
      const r = render(<PreviewFrame doc={site} {...p} />);
      const iframe = screen.getByTitle("Site preview") as HTMLIFrameElement;
      const spy = vi.spyOn(iframe, "setAttribute");
      const writes = () => spy.mock.calls.filter(([name]) => name === "srcdoc").length;
      const rerender = (next: SiteDocument) => r.rerender(<PreviewFrame doc={next} {...p} />);
      return { iframe, writes, rerender };
    };

    it("writes srcdoc again from the latest document when the loaded frame has no preview", () => {
      const { iframe, writes, rerender } = setup();
      write(iframe, iframe.getAttribute("srcdoc")!);
      fireEvent.load(iframe);
      expect(writes()).toBe(0);
      rerender(edited("Latest title"));
      write(iframe, "<!doctype html><p>somewhere else</p>");
      fireEvent.load(iframe);
      expect(writes()).toBe(1);
      expect(iframe.getAttribute("srcdoc")).toContain("Latest title");
      const d = write(iframe, iframe.getAttribute("srcdoc")!);
      fireEvent.load(iframe);
      rerender(edited("Patched afterwards"));
      expect(d.querySelector(`[data-wf-section="${heroId}"]`)).toHaveTextContent("Patched afterwards");
    });

    it("gives up after 3 bad loads in a row, and a good load resets the count", () => {
      const { iframe, writes } = setup();
      const bad = () => {
        write(iframe, "<!doctype html><p>gone</p>");
        fireEvent.load(iframe);
      };
      bad();
      bad();
      write(iframe, iframe.getAttribute("srcdoc")!);
      fireEvent.load(iframe);
      for (let i = 0; i < 5; i++) bad();
      expect(writes()).toBe(5);
    });

    it("repairs a frame whose document is unreachable", () => {
      const { iframe, writes } = setup();
      Object.defineProperty(iframe, "contentDocument", { configurable: true, get: () => null });
      fireEvent.load(iframe);
      expect(writes()).toBe(1);
    });
  });

  describe("inline editing vs. panel edits", () => {
    // jsdom does not load srcdoc: write the preview into the frame and fire load by hand.
    function mount(doc: SiteDocument, selectedSectionId: string) {
      const props = { siteId: "site-1", pageId: home.id, device: "desktop" as const, onSelect: vi.fn(), onInlineEdit: vi.fn() };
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
      return { d, rerender, onInlineEdit: props.onInlineEdit };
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

    describe("list items and images", () => {
      const { doc: withCards, sectionId: cardsId } = addSection(site, home.id, "cards", 2);
      const cardField = (d: Document, path: string) =>
        d.querySelector(`[data-wf-section="${cardsId}"] [data-wf-field="${path}"]`) as HTMLElement;
      const typeInto = (el: HTMLElement, text: string) => {
        el.textContent = text;
        fireEvent.input(el);
      };

      it("inline-editing a card's text commits items.1.text with its newlines (textarea kind)", () => {
        const { d, onInlineEdit } = mount(withCards, cardsId);

        const text = cardField(d, "items.1.text");
        fireEvent.click(text);
        expect(text).toHaveAttribute("contenteditable", "plaintext-only");
        typeInto(text, "Line one\nLine two");
        expect(onInlineEdit).toHaveBeenLastCalledWith(cardsId, "items.1.text", "Line one\nLine two");

        fireEvent.blur(text); // ends editing; the section re-renders from the document
        fireEvent.click(cardField(d, "items.1.title"));
        const title = cardField(d, "items.1.title");
        expect(title).toHaveAttribute("contenteditable", "plaintext-only");
        typeInto(title, "Build\nfast");
        expect(onInlineEdit).toHaveBeenLastCalledWith(cardsId, "items.1.title", "Build fast");
      });

      it("clicking the hero image does not start inline editing", () => {
        const withImage = updateSectionProp(site, home.id, heroId, "image", { src: "https://example.com/a.jpg", alt: "Shop" });
        const { d } = mount(withImage, heroId);
        const img = d.querySelector(`[data-wf-section="${heroId}"] img`) as HTMLElement;
        expect(img).not.toHaveAttribute("data-wf-field");
        fireEvent.click(img);
        expect(img).not.toHaveAttribute("contenteditable");
        expect(d.querySelector("[contenteditable]")).toBeNull();
      });

      it("a link label inside a list item is editable as plain text", () => {
        const doc = updateSectionProp(withCards, home.id, cardsId, "items.0.link", { label: "Read more", href: "/more" });
        const { d } = mount(doc, cardsId);
        const label = cardField(d, "items.0.link.label");
        fireEvent.click(label);
        expect(label).toHaveAttribute("contenteditable", "plaintext-only");
      });
    });

    describe("collection sub-fields", () => {
      const typeInto = (el: HTMLElement, text: string) => {
        el.textContent = text;
        fireEvent.input(el);
      };

      it("inline-editing a footer link label commits links.0.label", () => {
        const { doc, sectionId } = addSection(site, home.id, "footer", 2);
        const { d, onInlineEdit } = mount(doc, sectionId);
        const label = d.querySelector(`[data-wf-section="${sectionId}"] [data-wf-field="links.0.label"]`) as HTMLElement;
        fireEvent.click(label);
        expect(label).toHaveAttribute("contenteditable", "plaintext-only");
        typeInto(label, "Start");
        expect(onInlineEdit).toHaveBeenLastCalledWith(sectionId, "links.0.label", "Start");
      });

      it("inline-editing a gallery caption commits images.0.caption", () => {
        const added = addSection(site, home.id, "gallery", 2);
        const doc = updateSectionProp(added.doc, home.id, added.sectionId, "images", [
          { src: "https://example.com/a.jpg", alt: "A", caption: "Old" },
        ]);
        const { d, onInlineEdit } = mount(doc, added.sectionId);
        const caption = d.querySelector(`[data-wf-section="${added.sectionId}"] [data-wf-field="images.0.caption"]`) as HTMLElement;
        fireEvent.click(caption);
        expect(caption).toHaveAttribute("contenteditable", "plaintext-only");
        typeInto(caption, "New");
        expect(onInlineEdit).toHaveBeenLastCalledWith(added.sectionId, "images.0.caption", "New");
      });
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
