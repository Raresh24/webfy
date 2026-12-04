import { useId } from "react";
import { House } from "lucide-react";
import type { SiteDocument } from "@webfy/schema";
import { pageSlugError, updatePage } from "../ops";
import type { Editor } from "../useEditor";
import { Counter, LabelRow } from "./controls";
import SrcImagePicker from "./fields/SrcImagePicker";
import { useDraft } from "./useDraft";

type Props = { doc: SiteDocument; pageId: string; apply: Editor["apply"] };

const TITLE_MAX = 60;
const DESCRIPTION_MAX = 160;

export function titleError(v: string): string | null {
  const t = v.trim();
  if (t === "") return "Add a page title";
  if (t.length > TITLE_MAX) return `Use ${TITLE_MAX} characters or fewer`;
  return null;
}

export default function PageForm({ doc, pageId, apply }: Props) {
  const titleId = useId();
  const titleErrId = useId();
  const slugId = useId();
  const slugMsgId = useId();
  const descId = useId();
  const page = doc.pages.find((p) => p.id === pageId);
  const isHome = page?.slug === "";

  const title = useDraft(page?.title ?? "", titleError, (v) => {
    // Typed spaces at the ends stay in the input but not in the document.
    const t = v.trim();
    if (page && t !== page.title) apply((d) => updatePage(d, pageId, { title: t }), { key: `page:${pageId}:title` });
  });
  const slug = useDraft(
    page?.slug ?? "",
    (v) => pageSlugError(doc, pageId, v),
    (v) => {
      if (page && v !== page.slug) apply((d) => updatePage(d, pageId, { slug: v }), { key: `page:${pageId}:slug` });
    },
    // Half-typed addresses ("our" on the way to "our-team") must never reach the document.
    { onBlurOnly: true },
  );

  if (!page) return null;
  const description = page.seo.description ?? "";

  return (
    <div className="insp-body">
      <header className="insp-head">
        <span className="insp-head__icon" aria-hidden="true">
          <House size={16} />
        </span>
        <div className="insp-head__text">
          <h2 className="insp-head__title">Page settings</h2>
          <p className="insp-head__desc">
            {isHome ? "The first page visitors see." : "Select a section in the preview to edit its content."}
          </p>
        </div>
      </header>

      <section className="insp-block" aria-label="Page">
        <div className="insp-field">
          <LabelRow htmlFor={titleId} label="Title" aside={<Counter value={title.value.trim()} max={TITLE_MAX} />} />
          <input
            id={titleId}
            className="input insp-input"
            value={title.value}
            aria-invalid={title.error ? true : undefined}
            aria-describedby={title.error ? titleErrId : undefined}
            onChange={(e) => title.onChange(e.target.value)}
            onBlur={title.reset}
          />
          {title.error ? (
            <p id={titleErrId} className="insp-error">
              {title.error}
            </p>
          ) : (
            <p className="insp-hint">Shown in the browser tab and in automatic navigation links.</p>
          )}
        </div>

        <div className="insp-field">
          <LabelRow htmlFor={slugId} label="Address" />
          <div className="insp-affix" data-disabled={isHome || undefined} data-invalid={slug.error ? true : undefined}>
            <span className="insp-affix__prefix" aria-hidden="true">
              /
            </span>
            <input
              id={slugId}
              className="insp-affix__input"
              value={isHome ? "" : slug.value}
              disabled={isHome}
              spellCheck={false}
              autoCapitalize="off"
              aria-invalid={slug.error ? true : undefined}
              aria-describedby={slugMsgId}
              onChange={(e) => slug.onChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  slug.submit();
                }
              }}
              onBlur={slug.reset}
            />
          </div>
          {isHome ? (
            <p id={slugMsgId} className="insp-hint">
              <span className="insp-tag">Home page</span> Always at the root of your site.
            </p>
          ) : slug.error ? (
            <p id={slugMsgId} className="insp-error">
              {slug.error}
            </p>
          ) : (
            <p id={slugMsgId} className="insp-hint">
              Lowercase letters, numbers and dashes.
            </p>
          )}
        </div>
      </section>

      <section className="insp-block" aria-label="Search engines">
        <div className="insp-field">
          <LabelRow htmlFor={descId} label="SEO description" aside={<Counter value={description} max={DESCRIPTION_MAX} />} />
          <textarea
            id={descId}
            className="textarea insp-textarea"
            rows={4}
            value={description}
            aria-invalid={description.length > DESCRIPTION_MAX ? true : undefined}
            onChange={(e) => {
              const v = e.target.value;
              if (v !== description) apply((d) => updatePage(d, pageId, { description: v }), { key: `page:${pageId}:description` });
            }}
          />
          <p className="insp-hint">The short summary search engines show under the page title.</p>
        </div>
        <SrcImagePicker
          label="Social image"
          value={page.seo.image}
          onChange={(src) => apply((d) => updatePage(d, pageId, { image: src }),)}
          hint="Shown when this page is shared. 1200 × 630 works best."
        />
      </section>
    </div>
  );
}
