import { describe, expect, it } from "vitest";
import { formatAbsolute, formatRelative } from "../src/lib/time";

const now = Date.UTC(2026, 11, 3, 12, 0, 0);
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

describe("formatRelative", () => {
  it("says just now under a minute (and for slightly future times)", () => {
    expect(formatRelative(now - 20_000, now)).toBe("just now");
    expect(formatRelative(now + 5_000, now)).toBe("just now");
  });
  it("uses minutes, with singular", () => {
    expect(formatRelative(now - MIN, now)).toBe("1 minute ago");
    expect(formatRelative(now - 5 * MIN, now)).toBe("5 minutes ago");
  });
  it("uses hours", () => {
    expect(formatRelative(now - HOUR, now)).toBe("1 hour ago");
    expect(formatRelative(now - 2 * HOUR, now)).toBe("2 hours ago");
  });
  it("uses days up to a week", () => {
    expect(formatRelative(now - 3 * DAY, now)).toBe("3 days ago");
    expect(formatRelative(now - 6 * DAY, now)).toBe("6 days ago");
  });
  it("falls back to a short date after a week", () => {
    expect(formatRelative(now - 30 * DAY, now)).toBe("Nov 3, 2026");
  });
});

describe("formatAbsolute", () => {
  it("uses a medium date and short time in English", () => {
    const expected = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(now));
    expect(formatAbsolute(now)).toBe(expected);
    expect(formatAbsolute(now)).toMatch(/Dec 3, 2026/);
  });
});
