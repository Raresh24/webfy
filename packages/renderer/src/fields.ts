/** Describes one editable prop of a section, so the editor can build its inspector without knowing section internals. */
export type FieldDef =
  | { key: string; label: string; kind: "text"; optional?: boolean; maxLength?: number; placeholder?: string }
  | { key: string; label: string; kind: "textarea"; optional?: boolean; maxLength?: number }
  /** Supports `**bold**`, `*italic*` and `[label](url)`; edited in the inspector only. */
  | { key: string; label: string; kind: "richtext"; maxLength: number }
  /** `{ label, href }` */
  | { key: string; label: string; kind: "link"; optional?: boolean }
  /** `{ label, href }[]` */
  | { key: string; label: string; kind: "links"; max: number }
  /** `"auto"` or `{ label, href }[]` */
  | { key: string; label: string; kind: "navLinks"; max: number }
  /** `{ src, alt }`; a URL input until uploads exist. */
  | { key: string; label: string; kind: "image"; optional: true };
