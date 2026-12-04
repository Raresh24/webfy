import { Fragment, useId, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronRight, Plus, X } from "lucide-react";
import type { ItemFieldDef } from "@webfy/renderer";
import type { FieldProps } from "./types";

type Item = Record<string, unknown>;

const asItems = (v: unknown): Item[] =>
  Array.isArray(v) ? v.map((x) => (typeof x === "object" && x !== null && !Array.isArray(x) ? (x as Item) : {})) : [];

/** The item's first non-empty `text` value, e.g. a card's title or a testimonial's name. */
function itemTitle(item: Item, fields: readonly ItemFieldDef[]): string | null {
  for (const f of fields) {
    if (f.kind !== "text") continue;
    const v = item[f.key];
    if (typeof v === "string" && v.trim() !== "") return v.trim();
  }
  return null;
}

/**
 * An array of objects: one collapsible row per item, its sub-fields edited with the regular field
 * components at full paths (`items.2.title`). Add, remove and move are one undo step each.
 */
export default function ListField({
  field,
  value,
  set,
  renderField,
}: FieldProps<"list"> & { renderField: (sub: ItemFieldDef, value: unknown) => ReactNode }) {
  const legend = useId();
  const items = asItems(value);
  const noun = field.itemLabel.toLowerCase();
  // Open rows by index; structural changes keep each row's state with its item.
  const [open, setOpen] = useState<boolean[]>([]);
  const isOpen = (i: number) => open[i] === true;

  const write = (next: Item[], nextOpen: boolean[]) => {
    set(field.key, next);
    setOpen(nextOpen);
  };
  const openFlags = () => items.map((_, i) => isOpen(i));
  const move = (from: number, to: number) => {
    const next = [...items];
    const flags = openFlags();
    const [item] = next.splice(from, 1);
    const [flag] = flags.splice(from, 1);
    next.splice(to, 0, item!);
    flags.splice(to, 0, flag!);
    write(next, flags);
  };
  const remove = (i: number) =>
    write(
      items.filter((_, j) => j !== i),
      openFlags().filter((_, j) => j !== i),
    );
  const add = () => write([...items, structuredClone(field.newItem)], [...openFlags(), true]);
  const toggle = (i: number) => setOpen(openFlags().map((f, j) => (j === i ? !f : f)));

  const atMax = items.length >= field.max;
  const atMin = items.length <= field.min;

  return (
    <fieldset className="insp-group" aria-labelledby={legend}>
      <div className="insp-group__head">
        <span id={legend} className="insp-label">
          {field.label}
        </span>
      </div>
      <div className="insp-list">
        <ol className="insp-list__items">
          {items.map((item, i) => {
            const n = i + 1;
            const expanded = isOpen(i);
            const bodyId = `${legend}-item-${i}`;
            return (
              <li key={i} className="insp-item" data-open={expanded || undefined}>
                <div className="insp-item__bar">
                  <button
                    type="button"
                    className="insp-item__toggle"
                    aria-expanded={expanded}
                    aria-controls={expanded ? bodyId : undefined}
                    onClick={() => toggle(i)}
                  >
                    <ChevronRight className="insp-item__chevron" size={14} aria-hidden="true" />
                    <span className="insp-item__title">{itemTitle(item, field.fields) ?? `${field.itemLabel} ${n}`}</span>
                  </button>
                  <span className="insp-list__tools">
                    <button
                      type="button"
                      className="icon-btn insp-mini"
                      aria-label={`Move ${noun} ${n} up`}
                      data-tooltip="Move up"
                      disabled={i === 0}
                      onClick={() => move(i, i - 1)}
                    >
                      <ArrowUp size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-btn insp-mini"
                      aria-label={`Move ${noun} ${n} down`}
                      data-tooltip="Move down"
                      disabled={i === items.length - 1}
                      onClick={() => move(i, i + 1)}
                    >
                      <ArrowDown size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-btn insp-mini insp-mini--danger"
                      aria-label={`Remove ${noun} ${n}`}
                      data-tooltip={atMin ? `At least ${field.min} ${field.min === 1 ? noun : `${noun}s`}` : "Remove"}
                      disabled={atMin}
                      onClick={() => remove(i)}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  </span>
                </div>
                {expanded && (
                  <div id={bodyId} className="insp-item__body">
                    {field.fields.map((sub) => (
                      <Fragment key={sub.key}>{renderField({ ...sub, key: `${field.key}.${i}.${sub.key}` }, item[sub.key])}</Fragment>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          className="insp-add"
          disabled={atMax}
          data-tooltip={atMax ? `Up to ${field.max} ${noun}s` : undefined}
          onClick={add}
        >
          <Plus size={14} aria-hidden="true" />
          Add {noun}
          <span className="insp-add__count" aria-hidden="true">
            {items.length} of {field.max}
          </span>
        </button>
      </div>
    </fieldset>
  );
}
