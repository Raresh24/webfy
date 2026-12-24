import { useState } from "react";
import { LOOKS } from "@webfy/renderer";
import { Picker } from "./controls";
import LookThumb, { lookThumbColors, type ThumbColors } from "./LookThumb";

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

type Props = {
  /** Id of a palette or style pack, or null for the page's own. */
  value: string | null;
  onChange: (look: string | null) => void;
  label: string;
  /** The colours without a look of its own, for the "Same as page" thumbnail. */
  page: ThumbColors;
};

/** Pick a palette or style pack for one section or element. */
export default function LookField({ value, onChange, label, page }: Props) {
  const [query, setQuery] = useState("");
  const current = LOOKS.find((l) => l.id === value);
  const needle = fold(query.trim());
  const found = LOOKS.filter((l) => fold(l.name).includes(needle));

  const tile = (id: string | null, name: string, colors: ThumbColors) => (
    <button
      key={id ?? ""}
      type="button"
      className="insp-palette insp-style"
      aria-pressed={(current?.id ?? null) === id}
      title={name}
      onClick={() => (current?.id ?? null) !== id && onChange(id)}
    >
      <LookThumb colors={colors} />
      <span className="insp-palette__name">{name}</span>
    </button>
  );

  return (
    <Picker label={label} value={current?.name ?? "Same as page"} preview={<LookThumb small colors={current ? lookThumbColors(current) : page} />}>
      <input
        type="search"
        className="input insp-input"
        aria-label="Search looks"
        placeholder="Search looks"
        autoComplete="off"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="insp-palettes insp-styles insp-styles-scroll" role="group" aria-label={label}>
        {tile(null, "Same as page", page)}
        {found.map((l) => tile(l.id, l.name, lookThumbColors(l)))}
      </div>
      {found.length === 0 && (
        <p className="insp-hint" role="status">
          No look matches {"\u201c"}
          {query.trim()}
          {"\u201d"}.
        </p>
      )}
    </Picker>
  );
}
