import { describe, expect, it } from "vitest";
import { SECTION_TYPES, TEMPLATE_IDS, createSiteFromTemplate, renderRichText } from "@webfy/renderer";
import { inertHtml } from "../../../packages/renderer/src/preview";
import { serializeRichText } from "../src/editor/canvas/richText";

const dom = (html: string): HTMLElement => {
  const el = document.createElement("div");
  el.innerHTML = html;
  return el;
};
const from = (html: string) => serializeRichText(dom(html));
const roundTrip = (source: string) => from(inertHtml(renderRichText(source)));

const bodies = [
  ...Object.values(SECTION_TYPES).map((def) => (def.defaultProps as { body?: string }).body),
  ...TEMPLATE_IDS.flatMap((id) => createSiteFromTemplate(id, "Acme").pages.flatMap((p) => p.sections.map((s) => s.props.body))),
].filter((b): b is string => typeof b === "string");

describe("serializeRichText", () => {
  it("gives every body of the section library and the templates back byte for byte", () => {
    expect(bodies.length).toBeGreaterThan(3);
    for (const body of bodies) expect(roundTrip(body)).toBe(body);
  });

  it.each([
    "Line one\nline two\n\nNext",
    "**bold with [a link](/about/) in it** and [**bold label**](https://example.com/?a=1&b=2)",
    "***lean* and strong** then *[soft link](#x)*",
    "**two\nlines**",
    "2 * 3 < 7 & done,  two  spaces",
    "",
  ])("keeps %j", (source) => {
    expect(roundTrip(source)).toBe(source);
  });

  it("reads what browsers write: <b>, <i>, <div> paragraphs, trailing <br>, nbsp", () => {
    expect(from("First<div>Second</div><div><br></div><div>Third<br></div>")).toBe("First\n\nSecond\n\nThird");
    expect(from("<p>a <b>b</b> <i>c</i></p>")).toBe("a **b** *c*");
    expect(from("<p>one\u00a0two&nbsp;</p>")).toBe("one two");
    expect(from("<p><span style='color:red'>plain</span></p>")).toBe("plain");
    expect(from("<br>")).toBe("");
  });

  it("joins neighbouring bold pieces and keeps spaces outside the markers", () => {
    expect(from("<p>a<strong> b</strong><b>c </b>d</p>")).toBe("a **bc** d");
    expect(from("<p>a<b> </b>b<b></b></p>")).toBe("a b");
  });

  it("writes only markup the renderer reads back", () => {
    // Bold inside italic and bold italic up to the closing marker do not exist in the source format: bold wins.
    for (const [html, source] of [
      ["<p><em>a <strong>b</strong> c</em></p>", "*a* **b** *c*"],
      ["<p><strong>a <em>b</em></strong></p>", "**a b**"],
      ["<p><strong><em>b</em></strong></p>", "**b**"],
      ["<p><em>a<br>b</em></p>", "*a*\n*b*"],
      ['<p><a data-wf-href="/x">a<br>b</a></p>', "[a](/x)\n[b](/x)"],
      ['<p><a data-wf-href="/x (1)">see [1]</a></p>', "[see (1)](/x%20%281%29)"],
      ["<p><a>no address</a></p>", "no address"],
    ] as const) {
      expect(from(html)).toBe(source);
      expect(roundTrip(source)).toBe(source);
    }
  });
});
