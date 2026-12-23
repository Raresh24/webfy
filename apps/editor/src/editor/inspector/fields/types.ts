import type { FieldDef } from "@webfy/renderer";
import type { SiteDocument } from "@webfy/schema";

export type Link = { label: string; href: string };

/**
 * Writes `value` at a dot path in the section's props. `typing` coalesces a burst into one undo step,
 * keyed by `path` (or by the given string, when one value is written from several inputs).
 */
export type SetProp = (path: string, value: unknown, typing?: boolean | string) => void;

export type FieldProps<K extends FieldDef["kind"]> = {
  field: Extract<FieldDef, { kind: K }>;
  value: unknown;
  set: SetProp;
  doc: SiteDocument;
  /** Default for this key from the section type, used to restore an optional value that was switched off. */
  fallback?: unknown;
};

export const str = (v: unknown): string => (typeof v === "string" ? v : "");

export function asLink(v: unknown): Link | null {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return null;
  const o = v as Record<string, unknown>;
  return { label: str(o.label), href: str(o.href) };
}

/** A stored list of links. Other keys (a link's own `_style`) stay on each one, so reordering keeps them. */
export const asLinks = (v: unknown): Link[] =>
  Array.isArray(v)
    ? v.map((x) => {
        const link = asLink(x);
        return link ? { ...(x as object), ...link } : { label: "", href: "" };
      })
    : [];
