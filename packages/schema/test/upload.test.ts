import { describe, expect, it } from "vitest";
import {
  UPLOAD_MAX_BYTES,
  UPLOAD_MAX_DEPTH,
  UPLOAD_MAX_FILES,
  UPLOAD_MAX_FILE_BYTES,
  UPLOAD_MAX_PATH,
  UPLOAD_KEEP_DEPLOYS,
  UPLOAD_PENDING_TTL_MS,
  UPLOAD_SITES_PER_USER,
  uploadContentType,
  validateUploadPath,
} from "../src/upload";

describe("upload constants", () => {
  it("match the plan", () => {
    expect(UPLOAD_MAX_FILES).toBe(2000);
    expect(UPLOAD_MAX_BYTES).toBe(50 * 1024 * 1024);
    expect(UPLOAD_MAX_FILE_BYTES).toBe(10 * 1024 * 1024);
    expect(UPLOAD_MAX_PATH).toBe(200);
    expect(UPLOAD_MAX_DEPTH).toBe(12);
    expect(UPLOAD_SITES_PER_USER).toBe(10);
    expect(UPLOAD_KEEP_DEPLOYS).toBe(5);
    expect(UPLOAD_PENDING_TTL_MS).toBe(2 * 60 * 60 * 1000);
  });
});

describe("validateUploadPath", () => {
  it.each([
    "index.html",
    "assets/index-QfS9_Y82.js",
    "Images/Logo Final.PNG",
    "demos/soft-neumorphism.html",
    "data/features.json",
    "manifest.webmanifest",
    "sw.js",
  ])("accepts %s", (p) => {
    expect(validateUploadPath(p)).toEqual({ ok: true });
  });

  it.each([
    ["/index.html", "bad_segment"],
    ["a//b.html", "bad_segment"],
    ["../x.html", "bad_segment"],
    ["a/./b.html", "bad_segment"],
    [".env", "bad_segment"],
    [".git/config", "bad_segment"],
    ["a/b .html ", "bad_segment"],
    ["x\\y.html", "bad_segment"],
    ["", "bad_segment"],
    ["_webfy/forms.html", "reserved"],
    ["_WEBFY/x.css", "reserved"],
    ["run.php", "bad_type"],
    ["README", "bad_type"],
    ["a/".repeat(12) + "x.html", "too_deep"],
    ["a".repeat(196) + ".html", "too_long"],
  ])("rejects %j as %s", (p, reason) => {
    expect(validateUploadPath(p)).toEqual({ ok: false, reason });
  });
});

describe("uploadContentType", () => {
  it("maps extensions case-insensitively", () => {
    expect(uploadContentType("A/B.PNG")).toBe("image/png");
    expect(uploadContentType("x.wasm")).toBe("application/wasm");
    expect(uploadContentType("x.mjs")).toBe("text/javascript; charset=utf-8");
    expect(uploadContentType("x.exe")).toBeNull();
    expect(uploadContentType("noext")).toBeNull();
  });
});
