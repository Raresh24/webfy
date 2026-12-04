import { useId } from "react";
import { Switch } from "../controls";
import LinksList from "./LinksList";
import { asLinks, type FieldProps } from "./types";

/** The site's pages as explicit links, in page order. */
export function pageLinks(pages: readonly { slug: string; title: string }[]) {
  return pages.map((p) => ({ label: p.title, href: p.slug === "" ? "/" : `/${p.slug}/` }));
}

export default function NavLinksField({ field, value, set, doc }: FieldProps<"navLinks">) {
  const legend = useId();
  const auto = value === "auto";
  return (
    <fieldset className="insp-group" aria-labelledby={legend}>
      <div className="insp-group__head">
        <span id={legend} className="insp-label">
          {field.label}
        </span>
        <Switch
          label="Automatic (all pages)"
          checked={auto}
          onChange={(on) => set(field.key, on ? "auto" : pageLinks(doc.pages).slice(0, field.max))}
        />
      </div>
      {auto ? (
        <p className="insp-hint">Links to every page, in the order of your pages list. New pages appear here by themselves.</p>
      ) : (
        <LinksList path={field.key} links={asLinks(value)} max={field.max} set={set} />
      )}
    </fieldset>
  );
}
