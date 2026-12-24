// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStarterSite, type SiteDocument } from "@webfy/schema";
import { STYLE_PACKS, renderSite } from "../src/index";
import { pointerJs } from "../src/js";
import { usesPointer } from "../src/looks";

const root = document.documentElement;
let reduced = false;
let onReduced = () => {};

function move(target: Element, x: number, y: number, pointerType = "mouse") {
  const e = new MouseEvent("pointermove", { bubbles: true, clientX: x, clientY: y });
  Object.defineProperty(e, "pointerType", { value: pointerType });
  target.dispatchEvent(e);
}

beforeEach(() => {
  reduced = false;
  root.removeAttribute("style");
  vi.stubGlobal("requestAnimationFrame", (fn: () => void) => fn());
  vi.stubGlobal("matchMedia", () => ({ get matches() { return reduced; }, addEventListener: (_: string, fn: () => void) => { onReduced = fn; } }));
  document.body.innerHTML = `<section class="wf-hero"><a class="wf-btn">Go</a></section><ul><li class="wf-cards__item"><p>Text</p></li></ul>`;
  for (const el of Array.from(document.querySelectorAll<HTMLElement>(".wf-cards__item,.wf-hero,.wf-btn"))) {
    el.getBoundingClientRect = () => ({ left: 100, top: 100, width: 200, height: 100 }) as DOMRect;
  }
  new Function(pointerJs(true))();
});
afterEach(() => vi.unstubAllGlobals());

describe("pointerJs", () => {
  const card = () => document.querySelector<HTMLElement>(".wf-cards__item")!;

  it("writes the position on the page and inside the hovered card", () => {
    move(document.querySelector("p")!, 150, 175);
    expect(root.style.getPropertyValue("--wf-px")).toBe("150px");
    expect(root.style.getPropertyValue("--wf-py")).toBe("175px");
    expect(card().style.getPropertyValue("--wf-mx")).toBe("25.0%");
    expect(card().style.getPropertyValue("--wf-my")).toBe("75.0%");
    expect(card().style.getPropertyValue("--wf-tx")).toBe("-0.500");
    expect(card().style.getPropertyValue("--wf-ty")).toBe("0.500");
  });
  it("sets a button and the hero around it", () => {
    move(document.querySelector(".wf-btn")!, 200, 150);
    for (const sel of [".wf-btn", ".wf-hero"]) expect(document.querySelector<HTMLElement>(sel)!.style.getPropertyValue("--wf-tx"), sel).toBe("0.000");
  });
  it("lets a card fall back into place when the pointer leaves it", () => {
    move(card(), 150, 175);
    move(document.body, 500, 500);
    expect(card().style.getPropertyValue("--wf-tx")).toBe("");
  });
  it("lets it fall back on scroll and when the mouse leaves the page", () => {
    move(card(), 150, 175);
    document.dispatchEvent(new Event("scroll"));
    expect(card().style.getPropertyValue("--wf-tx")).toBe("");
    move(card(), 150, 175);
    root.dispatchEvent(new Event("pointerleave"));
    expect(card().style.getPropertyValue("--wf-tx")).toBe("");
    expect(root.style.getPropertyValue("--wf-px")).toBe("");
  });
  it("rests when reduced motion is turned on during the visit", () => {
    move(card(), 150, 175);
    onReduced();
    expect(card().style.getPropertyValue("--wf-tx")).toBe("");
    expect(root.style.getPropertyValue("--wf-px")).toBe("");
  });
  it("writes the position on the page only for packs that read it", () => {
    expect(pointerJs(true)).toContain("--wf-px");
    expect(pointerJs(false)).not.toContain("--wf-p");
  });
  it("does nothing for touch or with reduced motion", () => {
    move(card(), 150, 175, "touch");
    reduced = true;
    move(card(), 150, 175);
    expect(root.style.getPropertyValue("--wf-px")).toBe("");
    expect(card().getAttribute("style")).toBeNull();
  });
});

describe("usesPointer", () => {
  const doc = (pack?: string, look?: string): SiteDocument => {
    const d = createStarterSite("Acme");
    if (pack) d.theme.pack = pack;
    if (look) d.pages[0]!.sections[0]!.style = { look };
    return d;
  };
  it("finds a pointer pack on the page or on one section only", () => {
    expect(usesPointer(doc())).toBe(false);
    expect(usesPointer(doc("neo-brutalism", "bento-grid"))).toBe(false);
    expect(usesPointer(doc("spotlight-cursor"))).toBe("page");
    expect(usesPointer(doc("neo-brutalism", "immersive-3d"))).toBe("element");
  });
  it("decides whether a site gets the script and its reset", () => {
    const text = (d: SiteDocument) =>
      renderSite(d, { isDemo: false, fontBytes: () => new Uint8Array(), siteUrl: "https://a.example.com" }).map((f) => (typeof f.body === "string" ? f.body : "")).join("\n");
    expect(text(doc("spotlight-cursor"))).toContain("pointermove");
    expect(text(doc("spotlight-cursor"))).toContain("--wf-tx:initial");
    expect(text(doc("bento-grid"))).not.toContain("--wf-tx");
  });
  it("covers exactly the four packs whose stylesheets read the variables", () => {
    const ids = Object.values(STYLE_PACKS).filter((p) => p.pointer).map((p) => p.id);
    expect(ids.sort()).toEqual(["immersive-3d", "kinetic-typography", "spatial-ui", "spotlight-cursor"]);
    for (const p of Object.values(STYLE_PACKS)) if (/--wf-(?:px|mx|tx)/.test(p.css)) expect(p.pointer, p.id).toBe(true);
  });
});
