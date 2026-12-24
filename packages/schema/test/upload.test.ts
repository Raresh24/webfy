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
    expect(UPLOAD_MAX_FILE_BYTES).toBe(25 * 1024 * 1024);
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
    "music/01 - It's My Life (feat. X & Y) [Live]!.mp3",
    "music/It’s Mine – Part 2.mp3",
    "music/Ploaie în mai.mp3",
    "音楽/曲.mp3",
    "music/AC⚡DC… “live” · 30°.mp3",
    "music/❤️ 🎵.mp3",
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
    ["Ploaie i\u0302n mai.mp3", "bad_segment"], // not NFC
    ["a\u202Egnp.mp3", "bad_segment"], // bidi override
    ["a\u0000.mp3", "bad_segment"],
    ["\u3164.mp3", "bad_segment"], // invisible, though Unicode calls it a letter
    ["a\uFFFD.mp3", "bad_segment"],
    ["a#1.mp3", "bad_segment"],
    ["a?.mp3", "bad_segment"],
    ["100%.mp3", "bad_segment"],
    ["a:b.mp3", "bad_segment"],
    ["<b>.mp3", "bad_segment"],
    ['"a".mp3', "bad_segment"],
    ["a|b.mp3", "bad_segment"],
    ["a*.mp3", "bad_segment"],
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
  it.each([
    ["mp3", "audio/mpeg"],
    ["m4a", "audio/mp4"],
    ["aac", "audio/aac"],
    ["ogg", "audio/ogg"],
    ["oga", "audio/ogg"],
    ["opus", "audio/ogg"],
    ["wav", "audio/wav"],
    ["flac", "audio/flac"],
    ["weba", "audio/webm"],
  ])("knows .%s audio", (ext, type) => {
    expect(uploadContentType(`music/a.${ext}`)).toBe(type);
  });

  it("maps extensions case-insensitively", () => {
    expect(uploadContentType("A/B.PNG")).toBe("image/png");
    expect(uploadContentType("x.wasm")).toBe("application/wasm");
    expect(uploadContentType("x.mjs")).toBe("text/javascript; charset=utf-8");
    expect(uploadContentType("x.exe")).toBeNull();
    expect(uploadContentType("noext")).toBeNull();
  });
});
