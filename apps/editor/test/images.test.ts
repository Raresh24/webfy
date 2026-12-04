import { describe, expect, it, vi } from "vitest";
import { ImageError, drawToContext, imageErrorMessage, prepareImage } from "../src/lib/images";

const MB = 1024 * 1024;

function file(type: string, size: number): File {
  return new File([new Uint8Array(size)], "x", { type });
}

function bitmap(width: number, height: number) {
  return { width, height, close: vi.fn() } as unknown as ImageBitmap & { close: ReturnType<typeof vi.fn> };
}

describe("prepareImage", () => {
  it("resizes a 6000x4000 JPEG to four WebP variants", async () => {
    const bmp = bitmap(6000, 4000);
    const encode = vi.fn(async (_b: ImageBitmap, _w: number, _h: number, type: string, _q: number) => new Blob(["x"], { type }));
    const out = await prepareImage(file("image/jpeg", 12 * MB), { decode: async () => bmp, encode });
    expect(out.ext).toBe("webp");
    expect(out.variants.map((v) => v.width)).toEqual([480, 960, 1600, 2400]);
    expect(out.width).toBe(2400);
    expect(out.height).toBe(1600);
    expect(encode.mock.calls.map((c) => [c[1], c[2], c[3], c[4]])).toEqual([
      [480, 320, "image/webp", 0.82],
      [960, 640, "image/webp", 0.82],
      [1600, 1067, "image/webp", 0.82],
      [2400, 1600, "image/webp", 0.82],
    ]);
    expect(bmp.close).toHaveBeenCalledTimes(1);
  });

  it("falls back to JPEG 0.85 for every variant when the browser cannot encode WebP", async () => {
    const encode = vi.fn(async () => new Blob(["x"], { type: "image/png" }));
    const out = await prepareImage(file("image/jpeg", 12 * MB), { decode: async () => bitmap(6000, 4000), encode });
    expect(out.ext).toBe("jpg");
    const jpegCalls = encode.mock.calls.filter((c) => (c as unknown[])[3] === "image/jpeg");
    expect(jpegCalls).toHaveLength(4);
    expect(jpegCalls.every((c) => (c as unknown[])[4] === 0.85)).toBe(true);
    expect(encode.mock.calls.filter((c) => (c as unknown[])[3] === "image/webp")).toHaveLength(1);
    expect((encode.mock.calls[0] as unknown[])[1]).toBe(480);
  });

  it("fills the canvas white before drawing for JPEG only", () => {
    const make = () => {
      const calls: string[] = [];
      const ctx = {
        fillStyle: "",
        imageSmoothingQuality: "low",
        fillRect: () => calls.push("fillRect"),
        drawImage: () => calls.push("drawImage"),
      };
      return { ctx, calls };
    };
    const bmp = bitmap(10, 10);
    const jpeg = make();
    drawToContext(jpeg.ctx as never, bmp, 5, 5, "image/jpeg");
    expect(jpeg.calls).toEqual(["fillRect", "drawImage"]);
    expect(jpeg.ctx.fillStyle).toBe("#fff");
    const webp = make();
    drawToContext(webp.ctx as never, bmp, 5, 5, "image/webp");
    expect(webp.calls).toEqual(["drawImage"]);
  });

  it("rejects unsupported types before decoding", async () => {
    const decode = vi.fn();
    await expect(prepareImage(file("image/heic", 1000), { decode })).rejects.toMatchObject({ code: "unsupported_type" });
    expect(decode).not.toHaveBeenCalled();
  });

  it("rejects files over 15 MB", async () => {
    const decode = vi.fn();
    await expect(prepareImage(file("image/jpeg", 16 * MB), { decode })).rejects.toMatchObject({ code: "too_large" });
    expect(decode).not.toHaveBeenCalled();
  });

  it("maps decoder failures to decode_failed", async () => {
    const err = await prepareImage(file("image/png", 1000), {
      decode: async () => {
        throw new Error("boom");
      },
    }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ImageError);
    expect(err).toMatchObject({ code: "decode_failed" });
  });

  it("rejects images over 40 megapixels and closes the bitmap", async () => {
    const bmp = bitmap(9000, 5000);
    await expect(
      prepareImage(file("image/jpeg", MB), { decode: async () => bmp, encode: vi.fn() }),
    ).rejects.toMatchObject({ code: "too_many_pixels" });
    expect(bmp.close).toHaveBeenCalled();
  });

  it("passes a GIF through unchanged as one variant", async () => {
    const gif = file("image/gif", MB);
    const encode = vi.fn();
    const out = await prepareImage(gif, { decode: async () => bitmap(800, 600), encode });
    expect(encode).not.toHaveBeenCalled();
    expect(out).toMatchObject({ ext: "gif", width: 800, height: 600 });
    expect(out.variants).toHaveLength(1);
    expect(out.variants[0]).toMatchObject({ width: 800, blob: gif });
  });

  it("rejects GIFs over 3 MB", async () => {
    await expect(
      prepareImage(file("image/gif", 4 * MB), { decode: async () => bitmap(10, 10) }),
    ).rejects.toMatchObject({ code: "too_large" });
  });

  it("has a message for every error code", () => {
    for (const code of ["unsupported_type", "too_large", "too_many_pixels", "decode_failed"] as const) {
      expect(imageErrorMessage(code)).not.toBe("");
    }
  });
});
