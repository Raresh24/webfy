import { describe, it, expect } from "vitest";
import { escapeHtml, escapeAttr, safeUrl } from "../src/index";

describe("escapeHtml / escapeAttr", () => {
  it("neutralises markup and quotes", () => {
    const out = escapeHtml("<script>\"&'");
    expect(out).not.toContain("<script");
    expect(out).toBe("&lt;script&gt;&quot;&amp;&#39;");
  });
  it("escapes attribute breakers", () => {
    const out = escapeAttr('" onmouseover="alert(1)');
    expect(out).not.toContain('"');
    expect(out).toBe("&quot; onmouseover=&quot;alert(1)");
  });
});

describe("safeUrl", () => {
  it.each([
    "javascript:alert(1)",
    " JAVASCRIPT:x",
    "data:text/html,x",
    "//evil.com",
    "/\\evil.com",
    "vbscript:x",
    "java\tscript:x",
    "https://a.b/\u0000",
    "",
    "about",
  ])("rejects %j", (u) => {
    expect(safeUrl(u)).toBe("#");
  });
  it("rejects non-strings", () => {
    expect(safeUrl(undefined)).toBe("#");
    expect(safeUrl(42)).toBe("#");
    expect(safeUrl({ href: "https://a.b" })).toBe("#");
  });
  it.each(["https://a.b", "http://a.b/x?y=1", "/about/", "/", "#top", "mailto:a@b.c", "tel:+15551234", "HTTPS://A.B"])(
    "passes %j through",
    (u) => {
      expect(safeUrl(u)).toBe(u);
    },
  );
  it("trims surrounding whitespace", () => {
    expect(safeUrl("  https://a.b  ")).toBe("https://a.b");
  });
  it("is safe to put in an attribute once escaped", () => {
    expect(escapeAttr(safeUrl('https://a.b/?x=1&y="2"'))).toBe("https://a.b/?x=1&amp;y=&quot;2&quot;");
  });
});
