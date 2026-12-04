import { describe, it, expect } from "vitest";
import { MEDIA_FILE_RE, MEDIA_SRC_RE, MEDIA_WIDTHS, mediaFileName, parseMediaSrc, targetWidths } from "../src/index";

const id = "a".repeat(24);

describe("targetWidths", () => {
  it("follows the variant rule", () => {
    expect(targetWidths(6000)).toEqual([480, 960, 1600, 2400]);
    expect(targetWidths(1000)).toEqual([480, 960, 1000]);
    expect(targetWidths(960)).toEqual([480, 960]);
    expect(targetWidths(300)).toEqual([300]);
  });
  it("exposes the width ladder", () => {
    expect(MEDIA_WIDTHS).toEqual([480, 960, 1600, 2400]);
  });
});

describe("media names", () => {
  it("builds file names", () => {
    expect(mediaFileName(id, 960, "webp")).toBe(`${id}-960.webp`);
    expect(MEDIA_FILE_RE.test(mediaFileName(id, 480, "jpg"))).toBe(true);
    expect(MEDIA_SRC_RE.test(`/media/${id}-480.gif`)).toBe(true);
  });
  it("parses valid sources", () => {
    expect(parseMediaSrc(`/media/${id}-960.webp`)).toEqual({ id, width: 960, ext: "webp" });
  });
  it("rejects invalid sources", () => {
    expect(parseMediaSrc(`/media/${"A".repeat(24)}-960.webp`)).toBeNull();
    expect(parseMediaSrc(`/media/${id}-0960.webp`)).toBeNull();
    expect(parseMediaSrc(`/media/${id}-960.png`)).toBeNull();
    expect(parseMediaSrc("/media/../x")).toBeNull();
  });
});
