import { describe, expect, it, vi, afterEach } from "vitest";
import { zipSync, strToU8 } from "fflate";
import {
  collectFromFiles,
  collectFromZip,
  CollectError,
  normalizeEntries,
} from "../src/lib/uploadFiles";

const html = strToU8("<h1>hi</h1>");
const zipBlob = (files: Record<string, Uint8Array>) =>
  new Blob([zipSync(files) as BlobPart], { type: "application/zip" });

/** Clears the "names are UTF-8" flag in a zip's headers, in place; returns how many had it. */
function clearUtf8Flag(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let cleared = 0;
  for (let i = 0; i + 4 <= bytes.length; i++) {
    const sig = view.getUint32(i, true);
    const at = sig === 0x04034b50 ? i + 6 : sig === 0x02014b50 ? i + 8 : -1;
    if (at >= 0 && view.getUint16(at, true) & 0x800) {
      view.setUint16(at, view.getUint16(at, true) & ~0x800, true);
      cleared++;
    }
  }
  return cleared;
}

async function codeOf(p: Promise<unknown>): Promise<CollectError> {
  try {
    await p;
  } catch (e) {
    expect(e).toBeInstanceOf(CollectError);
    return e as CollectError;
  }
  throw new Error("expected CollectError");
}

afterEach(() => vi.restoreAllMocks());

describe("collectFromZip", () => {
  it("strips a single top folder", async () => {
    const r = await collectFromZip(
      zipBlob({ "site-main/index.html": html, "site-main/css/a.css": strToU8("a{}") }),
    );
    expect(r.files.map((f) => f.path).sort()).toEqual(["css/a.css", "index.html"]);
    expect(r.bytes).toBe(html.length + 3);
  });

  it("skips hidden/junk as hidden and unsupported files as unsupported", async () => {
    const r = await collectFromZip(
      zipBlob({
        "index.html": html,
        "__MACOSX/._index.html": html,
        ".DS_Store": html,
        ".git/HEAD": html,
        "node_modules/x/index.js": html,
        _redirects: html,
        README: html,
      }),
    );
    expect(r.files.map((f) => f.path)).toEqual(["index.html"]);
    const by = (reason: string) => r.skipped.filter((s) => s.reason === reason).map((s) => s.path).sort();
    expect(by("hidden")).toEqual([".DS_Store", ".git/HEAD", "__MACOSX/._index.html", "node_modules/x/index.js"]);
    expect(by("unsupported")).toEqual(["README", "_redirects"]);
  });

  it("fails with no_index when there is no root index.html", async () => {
    expect((await codeOf(collectFromZip(zipBlob({ "a.css": html })))).code).toBe("no_index");
  });

  it("does not strip when other top-level files exist", async () => {
    const e = await codeOf(collectFromZip(zipBlob({ "site/index.html": html, "other.css": html })));
    expect(e.code).toBe("no_index");
  });

  it("fails with empty when nothing is kept", async () => {
    expect((await codeOf(collectFromZip(zipBlob({ ".DS_Store": html })))).code).toBe("empty");
  });

  it("refuses an entry declaring over 25 MiB without inflating it", async () => {
    // 26 MiB of zeros deflates to ~26 KB, so the declared size is real but the archive is tiny.
    const bytes = zipSync({ "index.html": html, "big.png": new Uint8Array(26 * 1024 * 1024) });
    const created: unknown[] = [];
    const RealBlob = Blob;
    vi.stubGlobal(
      "Blob",
      class extends RealBlob {
        constructor(parts?: BlobPart[], opts?: BlobPropertyBag) {
          super(parts, opts);
          // index.html is legitimately inflated; the oversized entry must never be.
          if (parts?.some((p) => (p as Uint8Array).length > 1024 * 1024)) created.push(parts);
        }
      },
    );
    const input = new RealBlob([bytes as BlobPart]);
    const e = await codeOf(collectFromZip(input));
    vi.unstubAllGlobals();
    expect(e.code).toBe("file_too_large");
    expect(e.detail).toBe("big.png");
    expect(created).toHaveLength(0);
  });

  it("zip running total of declared sizes -> too_large", async () => {
    const files: Record<string, Uint8Array> = { "index.html": html };
    for (let i = 0; i < 6; i++) files[`v${i}.mp4`] = new Uint8Array(9 * 1024 * 1024);
    expect((await codeOf(collectFromZip(zipBlob(files)))).code).toBe("too_large");
  });

  it("no index.html plus an oversized png -> no_index", async () => {
    const e = await codeOf(
      collectFromZip(zipBlob({ "a.css": html, "big.png": new Uint8Array(26 * 1024 * 1024) })),
    );
    expect(e.code).toBe("no_index");
  });

  it("an oversized file under a hidden path is just skipped", async () => {
    const r = await collectFromZip(
      zipBlob({ "index.html": html, "node_modules/big.png": new Uint8Array(26 * 1024 * 1024) }),
    );
    expect(r.files.map((f) => f.path)).toEqual(["index.html"]);
    expect(r.skipped).toEqual([{ path: "node_modules/big.png", reason: "hidden" }]);
  });

  // What macOS writes: names in decomposed form (NFD), as UTF-8, without the zip's UTF-8 flag.
  it("reads accented audio names from a macOS zip", async () => {
    const bytes = zipSync({
      "site/index.html": html,
      [`site/music/${"Ploaie în mai.mp3".normalize("NFD")}`]: strToU8("ID3x"),
    });
    expect(clearUtf8Flag(bytes)).toBe(2); // the local and the central header of the accented entry
    const r = await collectFromZip(new Blob([bytes as BlobPart]));
    expect(r.skipped).toEqual([]);
    const song = r.files.find((f) => f.path === "music/Ploaie în mai.mp3".normalize("NFC"))!;
    expect(song.size).toBe(4);
    expect(song.blob.size).toBe(4);
  });

  it("keeps names that a zip already marks as UTF-8", async () => {
    const r = await collectFromZip(zipBlob({ "index.html": html, "Ô, ăsta.mp3": html, "曲.mp3": html }));
    expect(r.files.map((f) => f.path).sort()).toEqual(["index.html", "Ô, ăsta.mp3", "曲.mp3"].sort());
  });

  it("keeps every audio format", async () => {
    const audio = ["mp3", "m4a", "aac", "ogg", "oga", "opus", "wav", "flac", "weba"].map((x) => `a.${x}`);
    const r = await collectFromZip(
      zipBlob({ "index.html": html, ...Object.fromEntries(audio.map((a) => [a, html])) }),
    );
    expect(r.files.map((f) => f.path).sort()).toEqual([...audio, "index.html"].sort());
    expect(r.skipped).toEqual([]);
  });

  it("lists a name in an old Windows code page as skipped instead of guessing", async () => {
    // "vară.mp3" in code page 852 is 76 61 72 C7: read as Latin-1 it would pass as "varÇ.mp3".
    const bytes = zipSync({ "index.html": html, "varXX.mp3": html });
    for (let i = 0; i + 5 <= bytes.length; i++) {
      if (String.fromCharCode(...bytes.subarray(i, i + 5)) === "varXX") bytes.set([0xc7, 0x31], i + 3);
    }
    const r = await collectFromZip(new Blob([bytes as BlobPart]));
    expect(r.files.map((f) => f.path)).toEqual(["index.html"]);
    expect(r.skipped).toEqual([{ path: "var\uFFFD1.mp3", reason: "invalid_path" }]);
  });

  it("rejects a blob over 4x the limit without reading it", async () => {
    const fake = {
      size: 4 * 50 * 1024 * 1024 + 1,
      arrayBuffer: () => {
        throw new Error("must not read");
      },
    } as unknown as Blob;
    expect((await codeOf(collectFromZip(fake))).code).toBe("too_large");
  });

  it("maps a corrupt buffer to bad_zip", async () => {
    const e = await codeOf(collectFromZip(new Blob([new Uint8Array([1, 2, 3, 4, 5])])));
    expect(e.code).toBe("bad_zip");
  });

  it("CollectError is named", () => {
    expect(new CollectError("empty").name).toBe("CollectError");
  });
});

describe("collectFromFiles", () => {
  it("uses webkitRelativePath and strips the folder", async () => {
    const f = new File([html as BlobPart], "index.html");
    Object.defineProperty(f, "webkitRelativePath", { value: "site/index.html" });
    const g = new File(["x"], "a.css");
    Object.defineProperty(g, "webkitRelativePath", { value: "site/a.css" });
    const r = await collectFromFiles([f, g]);
    expect(r.files.map((x) => x.path).sort()).toEqual(["a.css", "index.html"]);
    expect(r.files[0]!.blob).toBeInstanceOf(File);
  });

  it("puts accented folder names in NFC", async () => {
    const f = new File([html as BlobPart], "index.html");
    const g = new File(["x"], "în.mp3".normalize("NFD"));
    const r = await collectFromFiles([f, g]);
    expect(r.files.map((x) => x.path)).toEqual(["index.html", "în.mp3".normalize("NFC")]);
  });

  it("falls back to the file name", async () => {
    const r = await collectFromFiles([new File(["x"], "index.html")]);
    expect(r.files[0]!.path).toBe("index.html");
  });
});

describe("normalizeEntries limits", () => {
  const e = (path: string, size = 1) => ({ path, size, blob: new Blob(["x"]) });
  it("too_many_files", () => {
    const entries = [e("index.html")];
    for (let i = 0; i < 2000; i++) entries.push(e(`f${i}.css`));
    expect(() => normalizeEntries(entries)).toThrow(expect.objectContaining({ code: "too_many_files" }));
  });
  it("file_too_large reports the path", () => {
    expect(() => normalizeEntries([e("index.html"), e("v.mp4", 26 * 1024 * 1024)])).toThrow(
      expect.objectContaining({ code: "file_too_large", detail: "v.mp4" }),
    );
  });
  it("too_large", () => {
    const entries = [e("index.html")];
    for (let i = 0; i < 6; i++) entries.push(e(`v${i}.mp4`, 9 * 1024 * 1024));
    expect(() => normalizeEntries(entries)).toThrow(expect.objectContaining({ code: "too_large" }));
  });
  it("duplicate final paths: first kept, later skipped as invalid_path", () => {
    const r = normalizeEntries([e("index.html"), e("a.css"), e("a.css")]);
    expect(r.files.map((f) => f.path)).toEqual(["index.html", "a.css"]);
    expect(r.skipped).toEqual([{ path: "a.css", reason: "invalid_path" }]);
  });
  it("skips invalid paths and backslashes are normalised", () => {
    const r = normalizeEntries([e("index.html"), e("a\\b.css"), e("bad:name.css")]);
    expect(r.files.map((f) => f.path).sort()).toEqual(["a/b.css", "index.html"]);
    expect(r.skipped).toEqual([{ path: "bad:name.css", reason: "invalid_path" }]);
  });
});
