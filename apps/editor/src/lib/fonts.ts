import type { FontFace } from "@webfy/renderer";

// The self-hosted font files, bundled by Vite so the preview loads the same faces a published site does.
const FILES = import.meta.glob<string>("../../../../packages/fonts/files/*.woff2", {
  query: "?url",
  import: "default",
  eager: true,
});

const BY_NAME = new Map(Object.entries(FILES).map(([path, url]) => [path.slice(path.lastIndexOf("/") + 1), url]));

/** URL of a font face's file in the editor bundle (empty when the file is unknown, so the stack falls back). */
export function previewFontUrl(face: FontFace): string {
  return BY_NAME.get(face.file) ?? "";
}
