import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fontFacesFor } from "@webfy/renderer";
import { createEmptySite, createStarterSite, type SiteDocument } from "@webfy/schema";
import PreviewFrame, { type CanvasApi } from "../src/editor/canvas/PreviewFrame";
import { addSection, moveSection, removeSection, setElementStyle, updateSectionProp } from "../src/editor/ops";
import { mediaBase } from "../src/lib/api";
import { previewFontUrl } from "../src/lib/fonts";
import { dragBy, frameCallbacks, layOut, loadFrame, moveTo, pointer, press, release, touch, type Box } from "./canvasHarness";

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
      selectedElement={null}
      {...frameCallbacks()}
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
    const props = () => ({ siteId: "site-1", pageId: home.id, device: "desktop" as const, selectedSectionId: null, selectedElement: null, ...frameCallbacks() });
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

    it("offers to reload the preview after giving up, and starts over", () => {
      const { iframe, writes } = setup();
      const bad = () => {
        write(iframe, "<!doctype html><p>gone</p>");
        fireEvent.load(iframe);
      };
      for (let i = 0; i < 3; i++) bad();
      expect(screen.queryByRole("button", { name: "Reload preview" })).toBeNull();
      bad();
      fireEvent.click(screen.getByRole("button", { name: "Reload preview" }));
      expect(writes()).toBe(4);
      expect(screen.queryByRole("button", { name: "Reload preview" })).toBeNull();
      bad(); // the count of repairs started over
      expect(writes()).toBe(5);
      write(iframe, iframe.getAttribute("srcdoc")!);
      fireEvent.load(iframe);
      expect(screen.queryByRole("button", { name: "Reload preview" })).toBeNull();
    });

    it("repairs a frame whose document is unreachable", () => {
      const { iframe, writes } = setup();
      Object.defineProperty(iframe, "contentDocument", { configurable: true, get: () => null });
      fireEvent.load(iframe);
      expect(writes()).toBe(1);
    });
  });

  describe("inline editing vs. panel edits", () => {
    function mount(doc: SiteDocument, selectedSectionId: string) {
      const props = { siteId: "site-1", pageId: home.id, device: "desktop" as const, selectedElement: null, ...frameCallbacks() };
      const r = render(<PreviewFrame doc={doc} selectedSectionId={selectedSectionId} {...props} />);
      const d = loadFrame();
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
      fireEvent.doubleClick(heroTitle(d)!);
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
        fireEvent.doubleClick(text);
        expect(text).toHaveAttribute("contenteditable", "plaintext-only");
        typeInto(text, "Line one\nLine two");
        expect(onInlineEdit).toHaveBeenLastCalledWith(cardsId, "items.1.text", "Line one\nLine two");

        fireEvent.blur(text); // ends editing; the section re-renders from the document
        fireEvent.doubleClick(cardField(d, "items.1.title"));
        const title = cardField(d, "items.1.title");
        expect(title).toHaveAttribute("contenteditable", "plaintext-only");
        typeInto(title, "Build\nfast");
        expect(onInlineEdit).toHaveBeenLastCalledWith(cardsId, "items.1.title", "Build fast");
      });

      it("double-clicking the hero image does not start inline editing", () => {
        const withImage = updateSectionProp(site, home.id, heroId, "image", { src: "https://example.com/a.jpg", alt: "Shop" });
        const { d } = mount(withImage, heroId);
        const img = d.querySelector(`[data-wf-section="${heroId}"] img`) as HTMLElement;
        expect(img).not.toHaveAttribute("data-wf-field");
        fireEvent.doubleClick(img);
        expect(img).not.toHaveAttribute("contenteditable");
        expect(d.querySelector("[contenteditable]")).toBeNull();
      });

      it("a link label inside a list item is editable as plain text", () => {
        const doc = updateSectionProp(withCards, home.id, cardsId, "items.0.link", { label: "Read more", href: "/more" });
        const { d } = mount(doc, cardsId);
        const label = cardField(d, "items.0.link.label");
        fireEvent.doubleClick(label);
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
        fireEvent.doubleClick(label);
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
        fireEvent.doubleClick(caption);
        expect(caption).toHaveAttribute("contenteditable", "plaintext-only");
        typeInto(caption, "New");
        expect(onInlineEdit).toHaveBeenLastCalledWith(added.sectionId, "images.0.caption", "New");
      });
    });

    it("keeps a loaded picture when its section is rendered again", () => {
      const withImage = updateSectionProp(site, home.id, heroId, "image", { src: "https://example.com/a.jpg", alt: "Shop" });
      const { d, rerender } = mount(withImage, heroId);
      const img = d.querySelector(`[data-wf-section="${heroId}"] img`);
      rerender(updateSectionProp(withHeroTitle(withImage, "New title"), home.id, heroId, "image.alt", "Front"));
      expect(heroTitle(d)).toHaveTextContent("New title");
      expect(d.querySelector(`[data-wf-section="${heroId}"] img`)).toBe(img);
      expect(img).toHaveAttribute("alt", "Front");
    });

    it("ends editing when undo or the inspector changes the text, not when its own typing comes back", () => {
      const { d, rerender } = mount(site, heroId);
      fireEvent.doubleClick(heroTitle(d)!);
      heroTitle(d)!.textContent = "Typed";
      fireEvent.input(heroTitle(d)!);
      rerender(withHeroTitle(site, "Typed"));
      expect(heroTitle(d)).toHaveAttribute("contenteditable");
      rerender(site); // undo
      expect(d.querySelector("[contenteditable]")).toBeNull();
      expect(heroTitle(d)).not.toHaveTextContent("Typed");
    });

    it("ends editing when the edited section is moved", () => {
      const { d, rerender } = mount(site, heroId);
      fireEvent.doubleClick(heroTitle(d)!);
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

  describe("select, write and drag", () => {
    const heroId = home.sections[1]!.id;
    const { doc: withCards, sectionId: cardsId } = addSection(site, home.id, "cards", 2);
    const sel = (id: string, path?: string, attr = "field") => `[data-wf-section="${id}"]${path ? ` [data-wf-${attr}="${path}"]` : ""}`;
    const boxes: Record<string, Box> = {
      [sel(heroId)]: [0, 100, 1280, 600],
      [sel(heroId, "title")]: [100, 200, 400, 100],
      [sel(heroId, "subtitle")]: [100, 320, 300, 50],
      [sel(cardsId)]: [0, 700, 1280, 400],
      [sel(cardsId, "items.0", "item")]: [100, 800, 300, 200],
      [sel(cardsId, "items.1", "item")]: [450, 800, 300, 200],
      [sel(cardsId, "items.2", "item")]: [800, 800, 300, 200],
      [sel(cardsId, "items.0.title")]: [100, 810, 300, 30],
    };

    function mount(extra: Partial<Parameters<typeof PreviewFrame>[0]> = {}) {
      const calls = frameCallbacks();
      const all = {
        siteId: "site-1",
        doc: withCards,
        pageId: home.id,
        device: "desktop" as const,
        selectedSectionId: null,
        selectedElement: null,
        ...calls,
        ...extra,
      };
      const r = render(<PreviewFrame {...all} />);
      const d = loadFrame();
      layOut(d, boxes);
      const get = (id: string, path?: string, attr?: string) => d.querySelector(sel(id, path, attr)) as HTMLElement;
      const rerender = (next: Partial<typeof all>) => r.rerender(<PreviewFrame {...Object.assign(all, next)} />);
      return { d, get, calls, rerender };
    }

    it("a click selects the section and the element, and never writes", () => {
      const { d, get, calls, rerender } = mount();
      const title = get(heroId, "title");
      press(title, 110, 210);
      release(title, 110, 210);
      fireEvent.click(title);
      expect(calls.onSelect).toHaveBeenLastCalledWith(heroId);
      expect(calls.onSelectElement).toHaveBeenLastCalledWith("title");
      rerender({ selectedSectionId: heroId, selectedElement: "title" });
      fireEvent.click(title);
      expect(d.querySelector("[contenteditable]")).toBeNull();
      expect(calls.onSelect).toHaveBeenCalledTimes(1);
      fireEvent.click(get(heroId)); // next to the elements
      expect(calls.onSelectElement).toHaveBeenLastCalledWith(null);
    });

    it("a press takes no focus and selects no text, except in the text being written", () => {
      const { get } = mount();
      const title = get(heroId, "title");
      expect(press(title, 110, 210)).toBe(false); // default prevented
      release(title, 110, 210);
      fireEvent.doubleClick(title);
      expect(press(title, 110, 210)).toBe(true);
    });

    it("a double click writes in a title, a button, a card text and paragraph text", () => {
      const { doc: withText, sectionId: textId } = addSection(withCards, home.id, "text", 2);
      const { get } = mount({ doc: withText });
      for (const [id, path, mode] of [
        [heroId, "title", "plaintext-only"],
        [heroId, "primary.label", "plaintext-only"],
        [cardsId, "items.1.text", "plaintext-only"],
        [textId, "body", "true"],
      ] as const) {
        const el = get(id, path);
        expect(fireEvent.doubleClick(path === "body" ? el.querySelector("strong")! : el), path).toBe(false);
        expect(get(id, path), path).toHaveAttribute("contenteditable", mode);
      }
    });

    it("leaves paragraph text alone when nothing was typed, and stores the source format when something was", () => {
      const { doc: withText, sectionId: textId } = addSection(site, home.id, "text", 2);
      const { get, calls } = mount({ doc: withText });
      fireEvent.doubleClick(get(textId, "body"));
      fireEvent.keyDown(get(textId, "body"), { key: "Escape" });
      expect(calls.onInlineEdit).not.toHaveBeenCalled();
      fireEvent.doubleClick(get(textId, "body"));
      const body = get(textId, "body");
      body.innerHTML = "<p>One <b>two</b></p><p>Three<br></p>";
      fireEvent.input(body);
      expect(calls.onInlineEdit).toHaveBeenLastCalledWith(textId, "body", "One **two**\n\nThree");
    });

    it("keeps link addresses as they were typed, also ones the site cannot use", () => {
      const { doc: added, sectionId: textId } = addSection(site, home.id, "text", 2);
      const source = "Visit [our shop](www.example.com), see [the menu](menu.html) or [write](mailto:a@b.co).";
      const { get, calls } = mount({ doc: updateSectionProp(added, home.id, textId, "body", source) });
      fireEvent.doubleClick(get(textId, "body"));
      const body = get(textId, "body");
      body.querySelector("p")!.append(" Bye");
      fireEvent.input(body);
      expect(calls.onInlineEdit).toHaveBeenLastCalledWith(textId, "body", `${source} Bye`);
    });

    it("stops text at its limit and says so", () => {
      const { doc: withText, sectionId: textId } = addSection(site, home.id, "text", 2);
      const { get, calls } = mount({ doc: withText });
      const body = get(textId, "body");
      fireEvent.doubleClick(body);
      const before = body.textContent;
      body.innerHTML = `<p>${"x".repeat(10_001)}</p>`;
      fireEvent.input(body);
      expect(calls.onNotice).toHaveBeenCalledWith("This text is at its 10,000 character limit.");
      expect(calls.onInlineEdit).not.toHaveBeenCalled();
      expect(body.textContent).toBe(before);
    });

    it("takes only text, paragraphs, bold, italic and history in paragraph text", () => {
      const { doc: withText, sectionId: textId } = addSection(site, home.id, "text", 2);
      const { d, get } = mount({ doc: withText });
      const body = get(textId, "body");
      fireEvent.doubleClick(body);
      const Input = (d.defaultView as unknown as { InputEvent: typeof InputEvent }).InputEvent;
      const allowed = (inputType: string) => body.dispatchEvent(new Input("beforeinput", { inputType, data: "x", bubbles: true, cancelable: true }));
      for (const t of ["insertText", "insertParagraph", "insertLineBreak", "deleteContentBackward", "formatBold", "formatItalic", "historyUndo"]) expect(allowed(t), t).toBe(true);
      for (const t of ["formatUnderline", "insertOrderedList", "insertFromDrop", "insertLink", "formatFontColor"]) expect(allowed(t), t).toBe(false);
    });

    it("Enter writes in the selected text, Escape restores it, then deselects the element, then the section", () => {
      const { d, get, calls, rerender } = mount({ selectedSectionId: heroId, selectedElement: "title" });
      const original = get(heroId, "title").textContent;
      fireEvent.keyDown(d.body, { key: "Enter" });
      const title = get(heroId, "title");
      expect(title).toHaveAttribute("contenteditable");
      title.textContent = "Something else";
      fireEvent.input(title);
      fireEvent.keyDown(title, { key: "Escape" });
      expect(calls.onInlineEdit).toHaveBeenLastCalledWith(heroId, "title", original);
      expect(d.querySelector("[contenteditable]")).toBeNull();
      fireEvent.keyDown(d.body, { key: "Escape" });
      expect(calls.onSelectElement).toHaveBeenLastCalledWith(null);
      expect(calls.onSelect).not.toHaveBeenCalled();
      rerender({ selectedElement: null });
      fireEvent.keyDown(d.body, { key: "Escape" });
      expect(calls.onSelect).toHaveBeenLastCalledWith(null);
    });

    it("says that an emptied optional text is gone", () => {
      const { get, calls, rerender } = mount({ selectedSectionId: heroId, selectedElement: "subtitle" });
      const empty = (id: string, path: string, base: SiteDocument) => {
        fireEvent.doubleClick(get(id, path));
        get(id, path).textContent = "";
        fireEvent.input(get(id, path));
        const next = updateSectionProp(base, home.id, id, path, "");
        rerender({ doc: next });
        expect(get(id, path)).not.toBeNull(); // still there while it is written in
        fireEvent.blur(get(id, path));
        return next;
      };
      empty(heroId, "subtitle", withCards);
      expect(get(heroId, "subtitle")).toBeNull();
      expect(calls.onNotice).toHaveBeenLastCalledWith("Empty text removed. Undo to bring it back.");
      expect(calls.onSelectElement).toHaveBeenLastCalledWith(null);
    });

    it("never hands over an empty text that cannot be empty, and puts the old one back", () => {
      const { doc: withForm, sectionId: formId } = addSection(site, home.id, "form", 2);
      const { d, get, calls } = mount({ doc: withForm });
      const clear = () => {
        fireEvent.doubleClick(get(formId, "submitLabel"));
        get(formId, "submitLabel").textContent = "";
        fireEvent.input(get(formId, "submitLabel"));
      };
      clear();
      fireEvent.blur(get(formId, "submitLabel"));
      expect(calls.onInlineEdit).not.toHaveBeenCalled();
      expect(calls.onNotice).toHaveBeenLastCalledWith("This text can't be empty, so it was put back.");
      expect(get(formId, "submitLabel").textContent).toBe("Send message");
      expect(d.querySelector("[data-wf-invalid]")).toBeNull();

      clear();
      get(formId, "submitLabel").textContent = "Go"; // empty only on the way to another text
      fireEvent.input(get(formId, "submitLabel"));
      fireEvent.blur(get(formId, "submitLabel"));
      expect(calls.onInlineEdit.mock.calls).toEqual([[formId, "submitLabel", "Go"]]);
      expect(calls.onNotice).toHaveBeenCalledTimes(1);
    });

    it("a drag of 60 px moves the element once, a drag of 3 px never", () => {
      const { get, calls } = mount();
      dragBy(get(heroId, "title"), [110, 210], [3, 0]);
      expect(calls.onMoveElement).not.toHaveBeenCalled();
      dragBy(get(heroId, "title"), [110, 210], [60, 30]);
      expect(calls.onMoveElement.mock.calls).toEqual([[heroId, "title", 60, 30]]);
      expect(calls.onSelectElement).toHaveBeenLastCalledWith("title");
      expect(get(heroId, "title").getAttribute("style") ?? "").toBe(""); // the live move is off the page
      fireEvent.click(get(heroId)); // the click that ends the drag
      expect(calls.onSelectElement).toHaveBeenCalledTimes(1);
    });

    it("counts from the element's own place, and keeps it inside its section", () => {
      const moved = setElementStyle(withCards, home.id, heroId, "title", { x: 40, y: 10 });
      const { get, calls } = mount({ doc: moved });
      dragBy(get(heroId, "title"), [110, 210], [60, 30]);
      expect(calls.onMoveElement).toHaveBeenLastCalledWith(heroId, "title", 100, 40);
      dragBy(get(heroId, "title"), [110, 210], [-900, -900]);
      expect(calls.onMoveElement).toHaveBeenLastCalledWith(heroId, "title", -60, -90);
      dragBy(get(heroId, "title"), [110, 210], [-38, -9]); // near its own place: snaps back
      expect(calls.onMoveElement).toHaveBeenLastCalledWith(heroId, "title", 0, 0);
    });

    it("tells about every drag that moved something, not about keys and buttons", () => {
      const onDragged = vi.fn();
      const { d, get, calls } = mount({ selectedSectionId: heroId, selectedElement: "title", onDragged });
      fireEvent.keyDown(d.body, { key: "ArrowRight" });
      fireEvent.click(screen.getByRole("button", { name: "Move section up", hidden: true }));
      expect(calls.onMoveElement).toHaveBeenCalledTimes(1);
      expect(onDragged).not.toHaveBeenCalled();
      dragBy(get(heroId, "title"), [110, 210], [60, 30]);
      expect(onDragged).toHaveBeenCalledTimes(1);
      dragBy(get(cardsId, "items.0.title"), [110, 820], [800, 20]);
      expect(onDragged).toHaveBeenCalledTimes(2);
      dragBy(screen.getByRole("button", { name: "Drag to reorder Hero", hidden: true }), [20, 150], [0, 900]);
      expect(onDragged).toHaveBeenCalledTimes(3);
    });

    it("on Tablet a free drag only gives a notice, and cards still swap", () => {
      const { get, calls } = mount({ device: "tablet" });
      dragBy(get(heroId, "title"), [110, 210], [60, 30]);
      expect(calls.onNotice.mock.calls).toEqual([["Switch to Desktop to move this freely"]]);
      expect(calls.onMoveElement).not.toHaveBeenCalled();
      dragBy(get(cardsId, "items.0.title"), [110, 820], [400, 0]);
      expect(calls.onMoveItem).toHaveBeenLastCalledWith(cardsId, "items", 0, 1);
    });

    it("dragging card 0 over card 2 swaps its place, by any of its texts", () => {
      const { get, calls } = mount();
      dragBy(get(cardsId, "items.0.title"), [110, 820], [800, 20]);
      expect(calls.onMoveItem.mock.calls).toEqual([[cardsId, "items", 0, 2]]);
      expect(calls.onSelectElement).toHaveBeenLastCalledWith("items.0");
      expect(calls.onMoveElement).not.toHaveBeenCalled();
    });

    it("Escape, a cancelled pointer and a lost frame drop the drag", () => {
      const { d, get, calls } = mount();
      const title = get(heroId, "title");
      for (const abort of [
        () => fireEvent.keyDown(d.body, { key: "Escape" }),
        () => pointer(title, "pointercancel", 200, 250),
        () => {
          d.querySelector("main")!.remove();
          fireEvent.load(screen.getByTitle("Site preview"));
        },
      ]) {
        press(title, 110, 210);
        moveTo(title, 200, 250);
        abort();
        release(title, 200, 250);
        expect(title).not.toHaveAttribute("style", expect.stringContaining("translate"));
      }
      expect(calls.onMoveElement).not.toHaveBeenCalled();
    });

    it("the first click after a drag that Escape ended selects again", async () => {
      const { d, get, calls } = mount();
      const title = get(heroId, "title");
      press(title, 110, 210);
      moveTo(title, 200, 250);
      fireEvent.keyDown(d.body, { key: "Escape" });
      release(title, 200, 250);
      fireEvent.click(title); // the click of that press: not a selection
      calls.onSelectElement.mockClear();
      await new Promise((r) => setTimeout(r, 5));
      fireEvent.click(get(heroId, "subtitle"));
      expect(calls.onSelectElement).toHaveBeenLastCalledWith("subtitle");
    });

    it("does not touch the page during a drag, and catches up after it", async () => {
      const { d, get, calls, rerender } = mount();
      const title = get(heroId, "title");
      press(title, 110, 210);
      moveTo(title, 200, 250);
      rerender({ doc: updateSectionProp(withCards, home.id, heroId, "title", "Changed meanwhile") });
      expect(get(heroId, "title")).toBe(title);
      fireEvent.keyDown(d.body, { key: "z", ctrlKey: true }); // no undo in the middle of it
      release(title, 200, 250);
      expect(calls.onMoveElement).toHaveBeenCalledTimes(1);
      await vi.waitFor(() => expect(get(heroId, "title")).toHaveTextContent("Changed meanwhile"));
    });

    it("follows the pointer outside the frame", () => {
      const { get, calls } = mount();
      press(get(heroId, "title"), 110, 210);
      moveTo(window, 180, 230);
      release(window, 180, 230);
      expect(calls.onMoveElement).toHaveBeenLastCalledWith(heroId, "title", 70, 20);
    });

    it("arrow keys move the selected free element by 1 px, 10 with Shift, in one undo step", () => {
      const { d, calls, rerender } = mount({ selectedSectionId: heroId, selectedElement: "title" });
      fireEvent.keyDown(d.body, { key: "ArrowRight" });
      expect(calls.onMoveElement).toHaveBeenLastCalledWith(heroId, "title", 1, 0, `nudge:${heroId}:title`);
      fireEvent.keyDown(d.body, { key: "ArrowUp", shiftKey: true });
      expect(calls.onMoveElement).toHaveBeenLastCalledWith(heroId, "title", 0, -10, `nudge:${heroId}:title`);
      rerender({ selectedSectionId: cardsId, selectedElement: "items.0" });
      fireEvent.keyDown(d.body, { key: "ArrowRight" });
      rerender({ selectedSectionId: heroId, selectedElement: "title", device: "phone" as never });
      fireEvent.keyDown(d.body, { key: "ArrowRight" });
      expect(calls.onMoveElement).toHaveBeenCalledTimes(2);
    });

    it("has a section bar and a + that adds after the section", () => {
      const { calls } = mount({ selectedSectionId: heroId });
      const button = (name: string) => screen.getByRole("button", { name, hidden: true });
      fireEvent.click(button("Move section down"));
      expect(calls.onMoveSection).toHaveBeenLastCalledWith(1, 2);
      fireEvent.click(button("Move section up"));
      expect(calls.onMoveSection).toHaveBeenLastCalledWith(1, 0);
      fireEvent.click(button("Duplicate section"));
      expect(calls.onDuplicateSection).toHaveBeenCalledWith(heroId);
      fireEvent.click(button("Delete section"));
      expect(calls.onDeleteSection).toHaveBeenCalledWith(heroId);
      fireEvent.click(button("Add a section after Hero"));
      expect(calls.onAddSection).toHaveBeenCalledWith(heroId);
    });

    it("reorders sections by the handle", () => {
      const { calls } = mount({ selectedSectionId: heroId });
      const handle = screen.getByRole("button", { name: "Drag to reorder Hero", hidden: true });
      dragBy(handle, [20, 150], [0, 900]);
      // Past the middle of the cards; the sections jsdom gives no place are all at 0.
      expect(calls.onMoveSection).toHaveBeenCalledTimes(1);
      expect(calls.onMoveSection.mock.calls[0]![0]).toBe(1);
      expect(calls.onMoveSection.mock.calls[0]![1]).toBeGreaterThan(1);
    });

    it("shows the element controls for a selected element, not during a drag", () => {
      const { get } = mount({ selectedSectionId: heroId, selectedElement: "title", elementControls: <button>Bold</button> });
      const box = screen.getByText("Bold").parentElement!;
      expect(box).toHaveClass("overlay__controls");
      box.closest(".canvas")!.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1280, height: 800 }) as DOMRect;
      fireEvent.scroll(get(heroId, "title").ownerDocument); // draws
      expect(box.style.visibility).toBe("visible");
      press(get(heroId, "title"), 110, 210);
      moveTo(get(heroId, "title"), 200, 250);
      expect(box.style.visibility).toBe("hidden");
      release(get(heroId, "title"), 200, 250);
      expect(box.style.visibility).toBe("visible");
    });

    it("measures the colour behind an element, also through see-through layers", () => {
      const { d, get, calls } = mount({ selectedSectionId: heroId, selectedElement: "title" });
      const last = () => calls.onMeasure.mock.lastCall?.[0]?.background;
      const title = get(heroId, "title");
      const section = title.closest<HTMLElement>("[data-wf-section]")!;
      const draw = () => fireEvent.scroll(d);
      section.style.background = "rgb(0, 0, 0)";
      for (let el = title.parentElement!; el !== section; el = el.parentElement!) el.style.background = "transparent";
      title.style.background = "transparent";
      draw();
      expect(last()).toBe("rgb(0, 0, 0)");
      title.style.background = "rgba(255, 255, 255, 0.5)";
      draw();
      expect(last()).toBe("rgb(128, 128, 128)");
      title.style.background = "rgb(1, 2, 3)";
      draw();
      expect(last()).toBe("rgb(1, 2, 3)");
    });

    it("writes and formats from outside the frame, and tells what is being written", () => {
      const { doc: withText, sectionId: textId } = addSection(site, home.id, "text", 2);
      const canvas: { current: CanvasApi | null } = { current: null };
      const onWriting = vi.fn();
      const { d, get } = mount({ doc: withText, selectedSectionId: textId, selectedElement: "body", canvas, onWriting });
      const exec = vi.fn();
      Object.assign(d, { execCommand: exec, queryCommandState: (c: string) => c === "bold" });
      canvas.current!.format("bold");
      expect(exec).not.toHaveBeenCalled(); // nothing is being written
      canvas.current!.write();
      expect(get(textId, "body")).toHaveAttribute("contenteditable", "true");
      expect(onWriting).toHaveBeenLastCalledWith({ rich: true, bold: true, italic: false });
      canvas.current!.format("italic");
      expect(exec).toHaveBeenLastCalledWith("italic");
      fireEvent.blur(get(textId, "body"));
      expect(onWriting).toHaveBeenLastCalledWith(null);
    });

    it("shows a style given to the text being written, without ending it", () => {
      const { get, rerender } = mount();
      fireEvent.doubleClick(get(heroId, "title"));
      const title = get(heroId, "title");
      rerender({ doc: setElementStyle(withCards, home.id, heroId, "title", { italic: true }) });
      expect(get(heroId, "title")).toBe(title);
      expect(title).toHaveAttribute("contenteditable");
      expect(title).toHaveAttribute("data-wf-el", `${heroId}:title`);
      rerender({ doc: withCards });
      expect(title).not.toHaveAttribute("data-wf-el");
    });

    describe("by touch", () => {
      beforeEach(() => void vi.useFakeTimers());
      afterEach(() => vi.useRealTimers());
      const wait = (ms = 0) => act(() => void vi.advanceTimersByTime(ms));
      const card = "items.0.title";

      it("a tap selects, a tap on the text that is selected writes there", () => {
        const { d, get, calls, rerender } = mount();
        touch.tap(get(heroId, "title"));
        expect(calls.onSelect).toHaveBeenLastCalledWith(heroId);
        expect(calls.onSelectElement).toHaveBeenLastCalledWith("title");
        expect(d.querySelector("[contenteditable]")).toBeNull();
        rerender({ selectedSectionId: heroId, selectedElement: "title" });
        touch.tap(get(heroId, "title"));
        expect(get(heroId, "title")).toHaveAttribute("contenteditable", "plaintext-only");
      });

      it("a tap on the caret's own text only moves the caret; one on another element ends the writing and selects", () => {
        const { d, get, calls, rerender } = mount({ selectedSectionId: heroId, selectedElement: "title" });
        touch.tap(get(heroId, "title"));
        const title = get(heroId, "title");
        expect(touch.tap(title)).toBe(true);
        expect(title).toHaveAttribute("contenteditable");
        expect(calls.onSelectElement).not.toHaveBeenCalled();
        touch.tap(get(heroId, "subtitle"));
        expect(d.querySelector("[contenteditable]")).toBeNull();
        expect(calls.onSelectElement).toHaveBeenLastCalledWith("subtitle");
        rerender({ selectedElement: "subtitle" });
        expect(d.querySelector("[contenteditable]")).toBeNull();
      });

      it("a tap on a selected card or section selects only", () => {
        const { d, get } = mount({ selectedSectionId: cardsId, selectedElement: "items.0" });
        touch.tap(get(cardsId, "items.0", "item"));
        expect(d.querySelector("[contenteditable]")).toBeNull();
      });

      it("a click of the mouse on a selected text still does not write, also after a tap", () => {
        const { d, get } = mount({ selectedSectionId: heroId, selectedElement: "title" });
        touch.tap(get(heroId, "subtitle"));
        press(get(heroId, "title"), 110, 210);
        release(get(heroId, "title"), 110, 210);
        fireEvent.click(get(heroId, "title"));
        expect(d.querySelector("[contenteditable]")).toBeNull();
      });

      it("holding a card for 400 ms picks it up, and moving swaps it", () => {
        const vibrate = vi.fn();
        vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { vibrate }));
        const { get, calls } = mount({ device: "phone" });
        const el = get(cardsId, card);
        touch.hold(el, 110, 820, 399);
        expect(calls.onSelectElement).not.toHaveBeenCalled();
        wait(1);
        expect(calls.onSelectElement).toHaveBeenLastCalledWith("items.0");
        expect(get(cardsId, "items.0", "item")).toHaveAttribute("data-wf-drag", "item");
        expect(vibrate.mock.calls).toEqual([[10]]);
        expect(touch.move(el, 112, 820)).toBe(false); // the very first move must not scroll
        touch.move(el, 910, 840);
        expect(touch.up(el, 910, 840)).toBe(false); // no click follows
        expect(calls.onMoveItem.mock.calls).toEqual([[cardsId, "items", 0, 2]]);
        expect(calls.onSelectElement).toHaveBeenCalledTimes(1);
        vi.unstubAllGlobals();
      });

      it("a held card that is not moved stays where it is, selected, and nothing is written", () => {
        const { d, get, calls, rerender } = mount();
        const el = get(cardsId, card);
        touch.hold(el, 110, 820, 1500);
        rerender({ selectedSectionId: cardsId, selectedElement: "items.0" });
        touch.move(el, 111, 821);
        expect(touch.up(el, 111, 821)).toBe(false);
        expect(calls.onMoveItem).not.toHaveBeenCalled();
        expect(calls.onSelectElement.mock.calls).toEqual([["items.0"]]);
        expect(d.querySelector("[data-wf-drag], [contenteditable]")).toBeNull();
        wait();
        expect(touch.tap(get(cardsId, card))).toBe(true); // the next tap counts again
        expect(calls.onSelectElement).toHaveBeenLastCalledWith(card);
      });

      it("a held title moves in the desktop preview, from where the finger was when it was picked up", () => {
        const { get, calls } = mount();
        const title = get(heroId, "title");
        touch.down(title, 110, 210);
        touch.move(title, 114, 213); // within what a still finger does
        wait(400);
        touch.move(title, 174, 243);
        touch.up(title, 174, 243);
        expect(calls.onMoveElement.mock.calls).toEqual([[heroId, "title", 60, 30]]);
      });

      it("in the phone preview a held title gives the notice, and is selected like a slow tap", () => {
        const { d, get, calls } = mount({ device: "phone" });
        const title = get(heroId, "title");
        touch.hold(title, 110, 210);
        expect(calls.onNotice.mock.calls).toEqual([["Switch to Desktop to move this freely"]]);
        expect(calls.onSelectElement).not.toHaveBeenCalled();
        expect(touch.up(title, 110, 210)).toBe(false);
        expect(calls.onSelectElement.mock.calls).toEqual([["title"]]);
        expect(calls.onMoveElement).not.toHaveBeenCalled();
        expect(d.querySelector("[contenteditable]")).toBeNull();
      });

      it("a finger that moves at once scrolls: nothing is picked up, and a change that waited is shown", () => {
        const { get, calls, rerender } = mount();
        const el = get(cardsId, card);
        touch.down(el, 110, 820);
        rerender({ doc: updateSectionProp(withCards, home.id, heroId, "title", "Changed meanwhile") });
        expect(get(heroId, "title")).not.toHaveTextContent("Changed meanwhile");
        expect(touch.move(el, 110, 811)).toBe(true); // the browser may scroll
        wait();
        expect(get(heroId, "title")).toHaveTextContent("Changed meanwhile");
        wait(1000);
        touch.move(el, 110, 500);
        touch.cancel(el);
        wait();
        expect(calls.onSelectElement).not.toHaveBeenCalled();
        expect(calls.onMoveItem).not.toHaveBeenCalled();
        rerender({ doc: updateSectionProp(withCards, home.id, heroId, "title", "Later") });
        expect(get(heroId, "title")).toHaveTextContent("Later");
      });

      it("the 8 px of travel are px of the screen, not of the page", () => {
        class RO {
          constructor(private cb: (e: { contentRect: { width: number; height: number } }[]) => void) {}
          observe() {
            this.cb([{ contentRect: { width: 320, height: 500 } }]); // a quarter of 1280
          }
          disconnect() {}
        }
        vi.stubGlobal("ResizeObserver", RO);
        const { get, calls } = mount();
        touch.down(get(cardsId, card), 110, 820);
        touch.move(get(cardsId, card), 134, 820); // 6 px on the screen
        wait(400);
        expect(calls.onSelectElement).toHaveBeenLastCalledWith("items.0");
        vi.unstubAllGlobals();
      });

      it.each([
        ["a cancelled touch", (el: Element) => void touch.cancel(el)],
        ["a second finger", (el: Element) => void touch.secondFinger(el, 300, 900)],
      ])("%s during a hold or a drag puts everything back, and later edits show", (_, stop) => {
        const { d, get, calls, rerender } = mount();
        const el = get(cardsId, card);
        const change = (title: string) => {
          rerender({ doc: updateSectionProp(withCards, home.id, heroId, "title", title) });
          wait();
        };
        touch.down(el, 110, 820);
        stop(el);
        wait(1000);
        expect(d.querySelector("[data-wf-drag]")).toBeNull();
        change("One");
        expect(get(heroId, "title")).toHaveTextContent("One");

        touch.hold(el, 110, 820);
        touch.move(el, 910, 840);
        change("Two");
        expect(get(heroId, "title")).not.toHaveTextContent("Two");
        stop(el);
        wait();
        expect(d.querySelector("[data-wf-drag], [data-wf-busy]")).toBeNull();
        expect(get(cardsId, "items.0", "item").getAttribute("style") ?? "").toBe("");
        expect(get(heroId, "title")).toHaveTextContent("Two");
        touch.move(el, 200, 840);
        pointer(el, "pointerup", 200, 840, 0, { pointerId: 7, pointerType: "touch" });
        expect(calls.onMoveItem).not.toHaveBeenCalled();
        expect(touch.tap(get(heroId, "subtitle"))).toBe(true);
        expect(calls.onSelectElement).toHaveBeenLastCalledWith("subtitle");
      });

      it("a second finger does not start a hold of its own", () => {
        const { get, calls } = mount();
        touch.down(get(heroId, "title"), 110, 210);
        touch.move(get(heroId, "title"), 110, 180);
        touch.secondFinger(get(cardsId, card), 110, 820);
        wait(1000);
        expect(calls.onSelectElement).not.toHaveBeenCalled();
      });

      it("a second finger in the text being written ends the hold of the first one", () => {
        const { get, calls, rerender } = mount({ selectedSectionId: heroId, selectedElement: "title" });
        touch.tap(get(heroId, "title"));
        touch.down(get(cardsId, card), 110, 820);
        rerender({ doc: updateSectionProp(withCards, home.id, cardsId, "heading", "Waited") });
        touch.secondFinger(get(heroId, "title"), 110, 210);
        wait(1000);
        expect(calls.onSelectElement).not.toHaveBeenCalled();
        expect(get(heroId, "title")).toHaveAttribute("contenteditable");
        expect(get(cardsId, "heading")).toHaveTextContent("Waited");
      });

      it("a second finger ends the drag of a section by its handle, and starts none", () => {
        const { d, calls } = mount({ selectedSectionId: heroId });
        const handle = screen.getByRole("button", { name: "Drag to reorder Hero", hidden: true });
        const finger = (type: string, y: number, fields = {}) =>
          act(() => void pointer(handle, type, 10, y, type === "pointerup" ? 0 : 1, { pointerId: 7, pointerType: "touch", ...fields }));
        finger("pointerdown", 100);
        finger("pointermove", 1000);
        expect(d.querySelector("[data-wf-drag=section]")).not.toBeNull();
        finger("pointerdown", 110, { pointerId: 8, isPrimary: false });
        expect(d.querySelector("[data-wf-drag]")).toBeNull();
        finger("pointermove", 1000, { pointerId: 8, isPrimary: false });
        finger("pointermove", 1050, { pointerId: 8, isPrimary: false });
        expect(d.querySelector("[data-wf-drag]")).toBeNull();
        finger("pointerup", 1000);
        expect(calls.onMoveSection).not.toHaveBeenCalled();
      });

      it("a change that arrives in the middle of a tap waits for its click", () => {
        const { get, calls, rerender } = mount();
        const change = (title: string) => rerender({ doc: updateSectionProp(withCards, home.id, heroId, "title", title) });
        const lift = (el: Element) => void pointer(el, "pointerup", 110, 210, 0, { pointerId: 7, pointerType: "touch" });
        const title = get(heroId, "title");
        touch.down(title, 110, 210);
        change("One");
        lift(title);
        wait(100); // the click of a touch comes in its own time
        change("Two");
        expect(title.isConnected).toBe(true);
        fireEvent.click(title);
        expect(calls.onSelectElement).toHaveBeenLastCalledWith("title");
        expect(get(heroId, "title")).toHaveTextContent("Two");

        const next = get(heroId, "title");
        touch.down(next, 110, 210);
        change("Three");
        lift(next);
        wait(349);
        expect(next.isConnected).toBe(true);
        wait(1); // no click came
        expect(get(heroId, "title")).toHaveTextContent("Three");
      });

      it("a tap that starts to write shows a change that waited first", () => {
        const { get, rerender } = mount({ selectedSectionId: heroId, selectedElement: "title" });
        const title = get(heroId, "title");
        touch.down(title, 110, 210);
        rerender({ doc: updateSectionProp(withCards, home.id, heroId, "title", "New") });
        touch.up(title, 110, 210);
        expect(get(heroId, "title")).toHaveAttribute("contenteditable");
        expect(get(heroId, "title")).toHaveTextContent("New");
      });

      it("a click that still comes after a drag or a hold does nothing, however late", () => {
        const { get, calls } = mount();
        for (const to of [910, 110]) {
          const el = get(cardsId, card);
          touch.hold(el, 110, 820);
          touch.move(el, to, 820);
          pointer(el, "pointerup", to, 820, 0, { pointerId: 7, pointerType: "touch" }); // its touchend was lost
          wait(300);
          calls.onSelectElement.mockClear();
          fireEvent.click(get(heroId, "title"));
          expect(calls.onSelectElement).not.toHaveBeenCalled();
          touch.tap(get(heroId, "subtitle"));
          expect(calls.onSelectElement).toHaveBeenLastCalledWith("subtitle");
        }
      });

      it("scrolling while writing goes on writing; picking something up ends it", () => {
        const { d, get, calls } = mount({ selectedSectionId: heroId, selectedElement: "title" });
        touch.tap(get(heroId, "title"));
        const el = get(cardsId, card);
        touch.down(el, 110, 820);
        touch.move(el, 110, 780);
        touch.cancel(el);
        wait();
        expect(get(heroId, "title")).toHaveAttribute("contenteditable");
        touch.hold(el, 110, 820);
        expect(d.querySelector("[contenteditable]")).toBeNull();
        touch.up(el, 110, 820);
        expect(calls.onSelectElement).toHaveBeenLastCalledWith("items.0");
      });

      it("a hold in the text being written is the browser's: it selects words", () => {
        const { get, calls } = mount({ selectedSectionId: heroId, selectedElement: "title" });
        touch.hold(get(cardsId, card), 110, 820);
        touch.up(get(cardsId, card), 110, 820);
        wait();
        calls.onSelectElement.mockClear();
        touch.tap(get(heroId, "title"));
        const title = get(heroId, "title");
        touch.hold(title, 110, 210);
        expect(fireEvent.contextMenu(title)).toBe(true);
        expect(touch.up(title, 110, 210)).toBe(true);
        expect(calls.onSelectElement).not.toHaveBeenCalled();
      });

      it("opens no menu of the browser on a held element, and leaves the one of the mouse", () => {
        const { get } = mount();
        touch.down(get(heroId, "title"), 110, 210);
        expect(fireEvent.contextMenu(get(heroId, "title"))).toBe(false);
        touch.cancel(get(heroId, "title"));
        press(get(heroId, "title"), 110, 210);
        release(get(heroId, "title"), 110, 210);
        expect(fireEvent.contextMenu(get(heroId, "title"))).toBe(true);
      });

      it("shows nothing as hovered under a finger", () => {
        const { get } = mount();
        const over = (type: string) => {
          pointer(get(heroId, "title"), "pointerover", 110, 210, 0, { pointerType: type });
          wait(500);
          return screen.queryByRole("button", { name: "Add a section after Hero", hidden: true });
        };
        expect(over("touch")).toBeNull();
        expect(over("mouse")).not.toBeNull();
      });

      it("a tap on the menu button of the page opens the menu", () => {
        const { d, calls } = mount();
        const summary = d.querySelector("summary")!;
        touch.down(summary, 1, 1);
        pointer(summary, "pointerup", 1, 1, 0, { pointerId: 7, pointerType: "touch" });
        expect(fireEvent.click(summary)).toBe(true); // not prevented
        expect(calls.onSelect).toHaveBeenLastCalledWith(home.sections[0]!.id);
      });
    });

    it("compact: only the marks and the + are drawn over the page", () => {
      const { calls } = mount({ compact: true, selectedSectionId: heroId, selectedElement: "title", elementControls: <button>Bold</button> });
      expect(screen.queryByText("Bold")).toBeNull();
      expect(screen.queryByRole("toolbar", { hidden: true })).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Add a section after Hero", hidden: true }));
      expect(calls.onAddSection).toHaveBeenCalledWith(heroId);
    });

    describe("compact: when the page gets less room", () => {
      let resize: (width: number, height: number) => void;
      beforeEach(() => {
        class RO {
          constructor(cb: (e: { contentRect: { width: number; height: number } }[]) => void) {
            resize = (width, height) => act(() => cb([{ contentRect: { width, height } }]));
          }
          observe() {}
          disconnect() {}
        }
        vi.stubGlobal("ResizeObserver", RO);
      });
      afterEach(() => vi.unstubAllGlobals());

      function open() {
        const m = mount({ compact: true, device: "phone", selectedSectionId: heroId, selectedElement: "title", sheet: null, docked: true });
        resize(375, 560);
        const win = m.d.defaultView as unknown as Window & { Element: typeof Element };
        const into = vi.fn();
        const by = vi.fn();
        win.Element.prototype.scrollIntoView = into;
        win.scrollBy = by as typeof win.scrollBy;
        layOut(m.d, { '[data-wf-field="title"]': [0, 540, 100, 20] }); // at the very end of what shows
        return { ...m, into, by };
      }

      it("a sheet that opens and a turned phone bring the selection back in sight", () => {
        const { rerender, into } = open();
        rerender({ sheet: "settings", docked: false });
        resize(375, 300);
        expect(into).toHaveBeenCalledTimes(1);
        resize(667, 200);
        expect(into).toHaveBeenCalledTimes(2);
      });

      it("a line for a save problem does not move the page, also with a sheet open", () => {
        const { rerender, into, by } = open();
        resize(375, 516);
        expect(into).not.toHaveBeenCalled();
        expect(by).not.toHaveBeenCalled();
        rerender({ sheet: "settings", docked: false });
        resize(375, 300);
        into.mockClear();
        resize(375, 256);
        rerender({ sheet: "structure" }); // another sheet in its place
        resize(375, 250);
        expect(into).not.toHaveBeenCalled();
        expect(by).not.toHaveBeenCalled();
      });

      it("the dock keeps what was just tapped above it", () => {
        const { rerender, into, by } = open();
        rerender({ docked: false });
        resize(375, 609);
        rerender({ docked: true });
        resize(375, 560);
        expect(into).not.toHaveBeenCalled();
        expect(by).not.toHaveBeenCalled(); // it ends right above the dock
        rerender({ docked: false });
        resize(375, 589);
        rerender({ docked: true });
        resize(375, 540);
        expect(by).toHaveBeenCalledWith(0, 20);
      });
    });

    it("keeps the caret above the dock on the keyboard, also while it moves", () => {
      vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(667);
      const canvas: { current: CanvasApi | null } = { current: null };
      const { d, get, rerender } = mount({ compact: true, selectedSectionId: heroId, selectedElement: "title", canvas });
      const win = d.defaultView as unknown as Window & { Range: typeof Range };
      let bottom = 300;
      win.Range.prototype.getBoundingClientRect = () => new DOMRect(0, bottom - 20, 0, 20);
      const by = vi.fn();
      win.scrollBy = by as typeof win.scrollBy;
      canvas.current!.write();
      const type = () => fireEvent.input(get(heroId, "title"));
      bottom = 500;
      type(); // no keyboard: nothing covers it
      expect(by).not.toHaveBeenCalled();
      bottom = 300;
      rerender({ covered: 349 });
      type();
      expect(by).not.toHaveBeenCalled();
      bottom = 330;
      type();
      expect(by.mock.calls).toEqual([[{ top: 20, behavior: "instant" }]]); // 330 + 8 - (667 - 349)
      bottom = 320;
      fireEvent(d, new Event("selectionchange"));
      expect(by).toHaveBeenLastCalledWith({ top: 10, behavior: "instant" });
      canvas.current!.done();
      by.mockClear();
      fireEvent(d, new Event("selectionchange"));
      expect(by).not.toHaveBeenCalled();
      vi.restoreAllMocks();
    });

    it("the end of the page can be scrolled above the keyboard, as long as it is open", () => {
      vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(667);
      const canvas: { current: CanvasApi | null } = { current: null };
      const { d, rerender } = mount({ compact: true, selectedSectionId: heroId, selectedElement: "title", canvas });
      screen.getByTitle("Site preview").getBoundingClientRect = () => new DOMRect(0, 50, 375, 560);
      d.defaultView!.scrollBy = () => {}; // "not implemented" in jsdom
      canvas.current!.write();
      rerender({ covered: 349 });
      expect(d.documentElement.style.paddingBottom).toBe("292px"); // the frame ends at 610, what is seen of it at 318
      rerender({ covered: 0 });
      expect(d.documentElement.style.paddingBottom).toBe("");
      vi.restoreAllMocks();
    });

    it("done ends the writing and keeps the text", () => {
      const canvas: { current: CanvasApi | null } = { current: null };
      const { d, get, calls } = mount({ selectedSectionId: heroId, selectedElement: "title", canvas });
      canvas.current!.write();
      get(heroId, "title").textContent = "Typed";
      fireEvent.input(get(heroId, "title"));
      canvas.current!.done();
      expect(d.querySelector("[contenteditable]")).toBeNull();
      expect(calls.onInlineEdit.mock.calls).toEqual([[heroId, "title", "Typed"]]);
    });
  });
});
