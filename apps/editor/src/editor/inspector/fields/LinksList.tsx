import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { LinkInputs } from "./LinkField";
import type { Link, SetProp } from "./types";

/** List editor shared by `links` and `navLinks`: edit, add, remove and reorder up to `max` links. */
export default function LinksList({ path, links, max, set }: { path: string; links: Link[]; max: number; set: SetProp }) {
  const write = (next: Link[]) => set(path, next);
  const move = (from: number, to: number) => {
    const next = [...links];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item!);
    write(next);
  };
  return (
    <div className="insp-list">
      {links.length === 0 && <p className="insp-hint">No links yet.</p>}
      <ol className="insp-list__items">
        {links.map((link, i) => (
          <li key={i} className="insp-list__item">
            <div className="insp-list__bar">
              <span className="insp-list__num">Link {i + 1}</span>
              <span className="insp-list__tools">
                <button
                  type="button"
                  className="icon-btn insp-mini"
                  aria-label={`Move link ${i + 1} up`}
                  data-tooltip="Move up"
                  disabled={i === 0}
                  onClick={() => move(i, i - 1)}
                >
                  <ArrowUp size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-btn insp-mini"
                  aria-label={`Move link ${i + 1} down`}
                  data-tooltip="Move down"
                  disabled={i === links.length - 1}
                  onClick={() => move(i, i + 1)}
                >
                  <ArrowDown size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-btn insp-mini insp-mini--danger"
                  aria-label={`Remove link ${i + 1}`}
                  data-tooltip="Remove"
                  onClick={() => write(links.filter((_, j) => j !== i))}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </span>
            </div>
            <LinkInputs link={link} path={`${path}.${i}`} set={set} />
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="insp-add"
        disabled={links.length >= max}
        onClick={() => write([...links, { label: "New link", href: "/" }])}
      >
        <Plus size={14} aria-hidden="true" />
        Add link
        <span className="insp-add__count" aria-hidden="true">
          {links.length} of {max}
        </span>
      </button>
    </div>
  );
}
