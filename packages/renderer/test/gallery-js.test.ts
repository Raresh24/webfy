// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStarterSite, type Section } from "@webfy/schema";
import { makeRenderContext, renderSection } from "../src/index";
import { GALLERY_JS } from "../src/js";

const site = createStarterSite("Acme");
const pub = makeRenderContext(site, site.pages[0]!, { isDemo: false });
const sec = (variant: string): Section => ({
  id: "g1",
  type: "gallery",
  variant,
  props: {
    images: [1, 2, 3].map((n) => ({ src: `/media/${"a".repeat(23)}${n}-960.webp`, alt: `Photo ${n}`, width: 960, height: 640, widths: [480, 960, 1600] })),
  },
});

let added: [string, EventListenerOrEventListenerObject][] = [];

/** Renders a gallery into the page and runs the site script against it. */
function mount(variant: string) {
  document.body.innerHTML = renderSection(sec(variant), pub);
  new Function(GALLERY_JS)();
  return Array.from(document.querySelectorAll<HTMLAnchorElement>("a[data-wf-lightbox]"));
}

const lightbox = () => document.querySelector<HTMLDialogElement>("dialog.wf-lightbox")!;
const lightboxImg = () => lightbox().querySelector<HTMLImageElement>(".wf-lightbox__img")!;
const click = (el: Element, init: MouseEventInit = {}) =>
  el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, ...init }));

beforeEach(() => {
  // The script registers document listeners; drop them so each test starts clean.
  added = [];
  const orig = document.addEventListener.bind(document);
  vi.spyOn(document, "addEventListener").mockImplementation((type: string, fn: EventListenerOrEventListenerObject, o?: boolean | AddEventListenerOptions) => {
    added.push([type, fn]);
    orig(type, fn, o);
  });
  // jsdom has no modal dialog support.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const [type, fn] of added) document.removeEventListener(type, fn);
  document.body.innerHTML = "";
});

describe("GALLERY_JS lightbox", () => {
  it("opens on a plain click with the Close button focused", () => {
    const links = mount("grid");
    expect(click(links[0]!)).toBe(false); // default prevented: the link is not followed
    expect(lightbox().hasAttribute("open")).toBe(true);
    expect(document.activeElement).toBe(lightbox().querySelector(".wf-lightbox__close"));
    expect(lightboxImg().getAttribute("src")).toBe(links[0]!.href);
    expect(lightbox().querySelector(".wf-lightbox__count")!.textContent).toBe("1 / 3");
  });

  it("does not open on a modified click", () => {
    const links = mount("grid");
    // Window sees the click after the script's document listener; it stops jsdom from following the link.
    const seen: boolean[] = [];
    const swallow = (e: Event) => {
      seen.push(e.defaultPrevented);
      e.preventDefault();
    };
    window.addEventListener("click", swallow);
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) click(links[0]!, init);
    window.removeEventListener("click", swallow);
    expect(seen).toEqual([false, false, false, false, false]); // the script left the link alone
    expect(document.querySelector("dialog.wf-lightbox")).toBeNull();
  });

  it("ArrowRight shows the next image after clearing the old src", () => {
    const links = mount("grid");
    click(links[0]!);
    const img = lightboxImg();
    const srcs: (string | null)[] = [];
    const set = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src")!.set!;
    Object.defineProperty(img, "src", {
      configurable: true,
      get: () => img.getAttribute("src") ?? "",
      set(v: string) {
        srcs.push(img.getAttribute("src")); // what was showing when the new src was set
        set.call(img, v);
      },
    });
    lightbox().dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
    expect(srcs).toEqual([null]);
    expect(img.getAttribute("src")).toBe(links[1]!.href);
    expect(lightbox().querySelector(".wf-lightbox__count")!.textContent).toBe("2 / 3");
    lightbox().dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }));
    expect(lightbox().querySelector(".wf-lightbox__count")!.textContent).toBe("1 / 3");
  });

  it("a click outside the image closes it and returns focus to the link", () => {
    const links = mount("grid");
    click(links[1]!);
    click(lightboxImg()); // on the image: stays open
    expect(lightbox().hasAttribute("open")).toBe(true);
    click(lightbox().querySelector(".wf-lightbox__next")!); // on a button: stays open
    expect(lightbox().hasAttribute("open")).toBe(true);
    click(lightbox());
    expect(lightbox().hasAttribute("open")).toBe(false);
    expect(document.activeElement).toBe(links[1]);
  });
});

describe("GALLERY_JS carousel", () => {
  const scrollWith = (reduced: boolean) => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: reduced && q === "(prefers-reduced-motion: reduce)" }));
    mount("carousel");
    const list = document.querySelector<HTMLElement>(".wf-gallery__list")!;
    const scrollBy = vi.fn();
    list.scrollBy = scrollBy;
    Object.defineProperty(list, "clientWidth", { configurable: true, value: 100 });
    click(document.querySelector("[data-wf-carousel-next]")!);
    return scrollBy;
  };

  afterEach(() => vi.unstubAllGlobals());

  it("scrolls instantly when the visitor prefers reduced motion", () => {
    expect(scrollWith(true)).toHaveBeenCalledWith({ left: 90, behavior: "auto" });
  });

  it("scrolls smoothly otherwise", () => {
    expect(scrollWith(false)).toHaveBeenCalledWith({ left: 90, behavior: "smooth" });
  });
});
