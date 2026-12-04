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
  /** `{ src, alt, width?, height?, widths? }` */
  | { key: string; label: string; kind: "image"; optional: true }
  /** `Image[]` */
  | { key: string; label: string; kind: "images"; max: number }
  /** An array of objects, each edited with `fields`; `newItem` is the template for an added item. */
  | {
      key: string;
      label: string;
      kind: "list";
      max: number;
      min: number;
      itemLabel: string;
      fields: readonly ItemFieldDef[];
      newItem: Record<string, unknown>;
    };

export type ItemFieldDef = Extract<FieldDef, { kind: "text" | "textarea" | "link" | "image" }>;

/**
 * Resolve a `data-wf-field` path to its field: `title`, `primary.label` (the `link` field)
 * or `items.2.title` (the item's `title` field).
 */
export function fieldAt(fields: readonly FieldDef[], path: string): FieldDef | null {
  const parts = path.split(".");
  const top = fields.find((f) => f.key === parts[0]);
  if (!top) return null;
  if (top.kind === "list") {
    if (parts.length < 3 || !/^\d+$/.test(parts[1]!)) return null;
    return top.fields.find((f) => f.key === parts[2]) ?? null;
  }
  return top;
}
