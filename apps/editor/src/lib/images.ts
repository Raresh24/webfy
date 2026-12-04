import { targetWidths, type MediaExt } from "@webfy/schema";

export type ImageErrorCode =
  | "unsupported_type"
  | "too_large"
  | "gif_too_large"
  | "too_many_pixels"
  | "bad_dimensions"
  | "too_large_encoded"
  | "decode_failed"
  | "encode_failed";

export class ImageError extends Error {
  constructor(public readonly code: ImageErrorCode) {
    super(code);
    this.name = "ImageError";
  }
}

const MESSAGES: Record<ImageErrorCode, string> = {
  unsupported_type: "This file type isn't supported. Use JPG, PNG, WebP, AVIF or GIF.",
  too_large: "This file is larger than 15 MB.",
  gif_too_large: "Animated GIFs can be at most 3 MB.",
  too_many_pixels: "This image is too large to process (over 40 megapixels).",
  bad_dimensions: "This image is too tall or too small to use.",
  too_large_encoded: "This image is still too large after resizing. Try a smaller image.",
  decode_failed: "This file couldn't be read as an image.",
  encode_failed: "This image couldn't be processed in your browser.",
};

export function imageErrorMessage(code: ImageErrorCode): string {
  return MESSAGES[code];
}

export type PreparedImage = {
  /** Size of the largest variant (the GIF's own size for GIFs). */
  width: number;
  height: number;
  ext: MediaExt;
  variants: { width: number; blob: Blob }[];
};

export interface ImageDeps {
  decode?: (f: File) => Promise<ImageBitmap>;
  encode?: (bmp: ImageBitmap, w: number, h: number, type: string, quality: number) => Promise<Blob>;
}

const ACCEPTED = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]);
const MAX_BYTES = 15 * 1024 * 1024;
const MAX_GIF_BYTES = 3 * 1024 * 1024;
const MAX_VARIANT_BYTES = 3 * 1024 * 1024; // the server's per-file limit
const MAX_HEIGHT = 10_000;
const MIN_WIDTH = 10;
const MAX_PIXELS = 40_000_000;
const WEBP_QUALITY = 0.82;
const JPEG_QUALITY = 0.85;

const defaultDecode = (f: File): Promise<ImageBitmap> => createImageBitmap(f, { imageOrientation: "from-image" });

type Ctx2D = Pick<CanvasRenderingContext2D, "drawImage" | "fillRect"> & { fillStyle: unknown; imageSmoothingQuality: unknown };

/** Draws the bitmap scaled to w x h. JPEG has no alpha, so it gets a white backdrop first. */
export function drawToContext(ctx: Ctx2D, bmp: ImageBitmap, w: number, h: number, type: string): void {
  ctx.imageSmoothingQuality = "high";
  if (type === "image/jpeg") {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(bmp, 0, 0, w, h);
}

async function defaultEncode(bmp: ImageBitmap, w: number, h: number, type: string, quality: number): Promise<Blob> {
  if (typeof OffscreenCanvas !== "undefined") {
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no 2d context");
    drawToContext(ctx, bmp, w, h, type);
    return canvas.convertToBlob({ type, quality });
  }
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no 2d context");
  drawToContext(ctx, bmp, w, h, type);
  try {
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), type, quality),
    );
  } finally {
    canvas.width = canvas.height = 0;
  }
}

export async function prepareImage(file: File, deps: ImageDeps = {}): Promise<PreparedImage> {
  const decode = deps.decode ?? defaultDecode;
  const encode = deps.encode ?? defaultEncode;

  if (!ACCEPTED.has(file.type)) throw new ImageError("unsupported_type");
  if (file.size > MAX_BYTES) throw new ImageError("too_large");
  const isGif = file.type === "image/gif";
  if (isGif && file.size > MAX_GIF_BYTES) throw new ImageError("gif_too_large");

  let bmp: ImageBitmap;
  try {
    bmp = await decode(file);
  } catch {
    throw new ImageError("decode_failed");
  }
  try {
    const { width: W, height: H } = bmp;
    if (W * H > MAX_PIXELS) throw new ImageError("too_many_pixels");

    if (isGif) return { width: W, height: H, ext: "gif", variants: [{ width: W, blob: file }] };

    const sized = targetWidths(W).map((width) => ({ width, height: Math.round((H * width) / W) }));
    const largest = sized[sized.length - 1]!;
    if (largest.height > MAX_HEIGHT || largest.width < MIN_WIDTH) throw new ImageError("bad_dimensions");
    const run = async (list: typeof sized, type: string, quality: number) => {
      const blobs: Blob[] = [];
      try {
        for (const s of list) blobs.push(await encode(bmp, s.width, s.height, type, quality));
      } catch {
        throw new ImageError("encode_failed");
      }
      return blobs;
    };

    // Probe WebP support on the smallest variant; browsers that can't encode it return PNG.
    let ext: MediaExt = "webp";
    let blobs: Blob[];
    const [probe] = await run(sized.slice(0, 1), "image/webp", WEBP_QUALITY);
    if (probe!.type === "image/webp") {
      blobs = [probe!, ...(await run(sized.slice(1), "image/webp", WEBP_QUALITY))];
      if (blobs.some((b) => b.type !== "image/webp")) {
        ext = "jpg";
        blobs = await run(sized, "image/jpeg", JPEG_QUALITY);
      }
    } else {
      ext = "jpg";
      blobs = await run(sized, "image/jpeg", JPEG_QUALITY);
    }
    if (blobs.some((b) => b.size > MAX_VARIANT_BYTES)) throw new ImageError("too_large_encoded");
    return {
      width: largest.width,
      height: largest.height,
      ext,
      variants: sized.map((s, i) => ({ width: s.width, blob: blobs[i]! })),
    };
  } finally {
    bmp.close();
  }
}
