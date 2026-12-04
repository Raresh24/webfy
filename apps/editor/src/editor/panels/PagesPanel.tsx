import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { FileText, House, Plus, Settings2, Trash2, X } from "lucide-react";
import type { SiteDocument } from "@webfy/schema";
import { addPage, removePage } from "../ops";
import type { Editor, Selection } from "../useEditor";
import RowMenu from "./RowMenu";
import "./panels.css";

type Props = {
  doc: SiteDocument;
  selection: Selection;
  apply: Editor["apply"];
  select: Editor["select"];
};

const MAX_TITLE = 60;

function titleError(raw: string): string | null {
  const t = raw.trim();
  if (t.length === 0) return "Enter a page title.";
  if (t.length > MAX_TITLE) return `Use ${MAX_TITLE} characters or fewer.`;
  return null;
}

export default function PagesPanel({ doc, selection, apply, select }: Props) {
  const headingId = useId();
  const [adding, setAdding] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const focusAddButton = useRef(false);

  // Home first, then the others in document order.
  const pages = [...doc.pages].sort((a, b) => Number(b.slug === "") - Number(a.slug === ""));

  useEffect(() => {
    if (!adding && focusAddButton.current) {
      focusAddButton.current = false;
      addButtonRef.current?.focus();
    }
  }, [adding]);

  const closeAdd = (refocus: boolean) => {
    focusAddButton.current = refocus;
    setAdding(false);
  };

  const create = (title: string) => {
    let pageId = "";
    apply((d) => {
      const r = addPage(d, title);
      pageId = r.pageId;
      return r.doc;
    });
    if (pageId) select({ pageId, sectionId: null });
    closeAdd(false);
  };

  const remove = (pageId: string) => {
    setConfirming(null);
    apply((d) => removePage(d, pageId)); // the selection is repaired to the home page if it was this one
  };

  return (
    <section className="lpanel__group" aria-labelledby={headingId}>
      <header className="lpanel__head">
        <h2 id={headingId} className="lpanel__title">
          Pages
        </h2>
        <span className="count" aria-hidden="true">
          {pages.length}
        </span>
      </header>
      <ul className="prows" aria-label="Pages">
        {pages.map((page) => {
          const isHome = page.slug === "";
          const current = page.id === selection.pageId;
          if (confirming === page.id) {
            return (
              <li key={page.id}>
                <DeleteConfirm title={page.title} onCancel={() => setConfirming(null)} onConfirm={() => remove(page.id)} />
              </li>
            );
          }
          return (
            <li key={page.id} className="prow" data-current={current || undefined}>
              <button
                type="button"
                className="prow__main"
                aria-current={current ? "page" : undefined}
                onClick={() => select({ pageId: page.id, sectionId: null })}
              >
                {isHome ? (
                  <House size={15} className="prow__icon" aria-hidden="true" />
                ) : (
                  <FileText size={15} className="prow__icon" aria-hidden="true" />
                )}
                <span className="prow__title">{page.title}</span>
                {isHome && <span className="sr-only">(home page)</span>}
                <span className="prow__slug">/{page.slug}</span>
              </button>
              <RowMenu
                label={`Options for ${page.title}`}
                items={[
                  {
                    label: "Page settings",
                    icon: <Settings2 size={15} aria-hidden="true" />,
                    onSelect: () => select({ pageId: page.id, sectionId: null }),
                  },
                  ...(isHome
                    ? []
                    : [
                        {
                          label: "Delete",
                          icon: <Trash2 size={15} aria-hidden="true" />,
                          danger: true,
                          onSelect: () => setConfirming(page.id),
                        },
                      ]),
                ]}
              />
            </li>
          );
        })}
      </ul>
      {adding ? (
        <AddPageForm onSubmit={create} onCancel={closeAdd} />
      ) : (
        <button ref={addButtonRef} type="button" className="lpanel__add" onClick={() => setAdding(true)}>
          <Plus size={15} aria-hidden="true" />
          Add page
        </button>
      )}
    </section>
  );
}

function DeleteConfirm({ title, onCancel, onConfirm }: { title: string; onCancel: () => void; onConfirm: () => void }) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const textId = useId();
  useEffect(() => cancelRef.current?.focus(), []);
  return (
    <div
      className="confirm"
      role="group"
      aria-label={`Delete ${title}`}
      aria-describedby={textId}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          onCancel();
        }
      }}
    >
      <p id={textId} className="confirm__text">
        <strong>{title}</strong>
        <span>Delete page? Undo is available.</span>
      </p>
      <div className="confirm__actions">
        <button ref={cancelRef} type="button" className="btn btn--sm btn--ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="btn btn--sm btn--danger" onClick={onConfirm}>
          Delete page
        </button>
      </div>
    </div>
  );
}

function AddPageForm({ onSubmit, onCancel }: { onSubmit: (title: string) => void; onCancel: (refocus: boolean) => void }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();
  const formRef = useRef<HTMLFormElement>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const err = titleError(value);
    if (err) {
      setError(err);
      return;
    }
    onSubmit(value.trim());
  };

  return (
    <form
      ref={formRef}
      className="add-page"
      onSubmit={submit}
      noValidate
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          onCancel(true);
        }
      }}
      onBlur={(e) => {
        // Leaving the form with nothing typed closes it; a typed title stays until Enter or Escape.
        if (!formRef.current?.contains(e.relatedTarget as Node | null) && value.trim() === "") onCancel(false);
      }}
    >
      <div className="add-page__row">
        <input
          className="input add-page__input"
          aria-label="Page title"
          placeholder="Page title"
          autoFocus
          maxLength={MAX_TITLE}
          value={value}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
        />
        <button type="submit" className="btn btn--sm btn--primary">
          Add
        </button>
        <button
          type="button"
          className="icon-btn icon-btn--sm"
          aria-label="Cancel new page"
          data-tooltip="Cancel"
          data-tooltip-side="top"
          onClick={() => onCancel(true)}
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
      {error ? (
        <p id={errorId} className="add-page__error" role="alert">
          {error}
        </p>
      ) : (
        <p className="add-page__hint">Press Enter to add it, Escape to cancel.</p>
      )}
    </form>
  );
}
