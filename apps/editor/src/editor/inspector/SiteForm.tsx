import { useId } from "react";
import { Globe } from "lucide-react";
import { SiteNameSchema, type SiteDocument } from "@webfy/schema";
import { renameSite, setFavicon } from "../ops";
import type { Editor } from "../useEditor";
import { Counter, LabelRow } from "./controls";
import SrcImagePicker from "./fields/SrcImagePicker";
import { useDraft } from "./useDraft";

type Props = { doc: SiteDocument; apply: Editor["apply"] };

const NAME_MAX = 80;

export function siteNameError(v: string): string | null {
  if (v.trim() === "") return "Enter a name.";
  return SiteNameSchema.safeParse(v).success ? null : `Use ${NAME_MAX} characters or fewer.`;
}

export default function SiteForm({ doc, apply }: Props) {
  const nameId = useId();
  const nameMsgId = useId();
  const name = useDraft(
    doc.name,
    siteNameError,
    (v) => {
      const t = v.trim();
      if (t !== doc.name) apply((d) => renameSite(d, t), { key: "site:name" });
    },
    // Commit on blur or Enter, so a half-typed name never becomes an undo step.
    { onBlurOnly: true },
  );

  return (
    <div className="insp-body">
      <header className="insp-head">
        <span className="insp-head__icon" aria-hidden="true">
          <Globe size={16} />
        </span>
        <div className="insp-head__text">
          <h2 className="insp-head__title">Site settings</h2>
          <p className="insp-head__desc">Identity shared by every page.</p>
        </div>
      </header>

      <section className="insp-block" aria-label="Identity">
        <div className="insp-field">
          <LabelRow htmlFor={nameId} label="Site name" aside={<Counter value={name.value.trim()} max={NAME_MAX} />} />
          <input
            id={nameId}
            className="input insp-input"
            value={name.value}
            aria-invalid={name.error ? true : undefined}
            aria-describedby={name.error ? nameMsgId : undefined}
            onChange={(e) => name.onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                name.submit();
              }
            }}
            onBlur={name.reset}
          />
          {name.error && (
            <p id={nameMsgId} className="insp-error">
              {name.error}
            </p>
          )}
        </div>

        <SrcImagePicker
          label="Favicon"
          value={doc.favicon}
          onChange={(src) => apply((d) => setFavicon(d, src))}
          emptyNote="Uses the first letter of your site name"
        />
      </section>
    </div>
  );
}
