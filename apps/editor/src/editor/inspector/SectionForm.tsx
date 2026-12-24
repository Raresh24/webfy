import { useId } from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";
import {
  PALETTES,
  SECTION_BACKGROUNDS,
  SECTION_TYPES,
  isSectionType,
  sectionBackground,
  sectionLook,
  elementColors,
  tokenColors,
  type FieldDef,
  type Palette,
  type SectionBackground,
} from "@webfy/renderer";
import type { Section, SiteDocument } from "@webfy/schema";
import { replaceSectionProps, setSectionBackground, setSectionLook, setSectionVariant, updateSectionProp } from "../ops";
import type { Editor } from "../useEditor";
import { SectionIcon, variantName } from "../panels/sectionMeta";
import ImageField from "./fields/ImageField";
import ImagesField from "./fields/ImagesField";
import LinkField from "./fields/LinkField";
import LinksField from "./fields/LinksField";
import ListField from "./fields/ListField";
import NavLinksField from "./fields/NavLinksField";
import RichTextField from "./fields/RichTextField";
import TextareaField from "./fields/TextareaField";
import TextField from "./fields/TextField";
import type { SetProp } from "./fields/types";
import LookField from "./LookField";

type Props = { doc: SiteDocument; section: Section; pageId: string; apply: Editor["apply"] };

const BACKGROUND_LABELS: Record<SectionBackground, string> = { default: "Default", surface: "Surface", "accent-soft": "Accent soft" };

function getPath(obj: unknown, path: string): unknown {
  let v = obj;
  for (const key of path.split(".")) {
    if (v === null || typeof v !== "object") return undefined;
    v = (v as Record<string, unknown>)[key];
  }
  return v;
}

const same = (a: unknown, b: unknown) => a === b || (a !== undefined && b !== undefined && JSON.stringify(a) === JSON.stringify(b));

export function paletteOf(doc: SiteDocument): Palette {
  const key = doc.theme.palette;
  return Object.prototype.hasOwnProperty.call(PALETTES, key) ? PALETTES[key as keyof typeof PALETTES] : PALETTES.neutral;
}

function Field({ field, ...rest }: { field: FieldDef; value: unknown; set: SetProp; doc: SiteDocument; fallback: unknown }) {
  switch (field.kind) {
    case "text":
      return <TextField field={field} {...rest} />;
    case "textarea":
      return <TextareaField field={field} {...rest} />;
    case "richtext":
      return <RichTextField field={field} {...rest} />;
    case "link":
      return <LinkField field={field} {...rest} />;
    case "links":
      return <LinksField field={field} {...rest} />;
    case "navLinks":
      return <NavLinksField field={field} {...rest} />;
    case "image":
      return <ImageField field={field} {...rest} />;
    case "list":
      return (
        <ListField
          field={field}
          {...rest}
          renderField={(sub, value) => <Field field={sub} value={value} set={rest.set} doc={rest.doc} fallback={undefined} />}
        />
      );
    case "images":
      return <ImagesField field={field} {...rest} />;
  }
}

export default function SectionForm({ doc, section, pageId, apply }: Props) {
  const headingId = useId();
  const bgId = useId();
  const variantId = useId();

  if (!isSectionType(section.type)) {
    return (
      <div className="insp-body">
        <p className="insp-hint">This section type isn't supported by the editor. It stays on the page as it is.</p>
      </div>
    );
  }
  const def = SECTION_TYPES[section.type];
  const fields: readonly FieldDef[] = def.fields;
  const defaults = def.defaultProps as Record<string, unknown>;
  const parsed = def.propsSchema.safeParse(section.props);
  const issues = parsed.success
    ? []
    : parsed.error.issues.map((i) => {
        const key = String(i.path[0] ?? "");
        const label = fields.find((f) => f.key === key)?.label;
        return label ? `${label}: ${i.message}` : i.message;
      });
  const variant = def.variants.includes(section.variant) ? section.variant : (def.variants[0] ?? "");
  const bg = sectionBackground(section.style);
  const palette = paletteOf(doc);
  const { tokens } = elementColors(doc, section, ""); // in the section's own look
  const swatch: Record<SectionBackground, string> = { default: tokens.bg, surface: tokens.surface, "accent-soft": tokens["accent-soft"] };

  const set: SetProp = (path, value, typing) => {
    if (same(getPath(section.props, path), value)) return;
    const key = typing ? `field:${section.id}:${typeof typing === "string" ? typing : path}` : undefined;
    apply((d) => updateSectionProp(d, pageId, section.id, path, value), key ? { key } : undefined);
  };

  return (
    <div className="insp-body">
      <header className="insp-head">
        <span className="insp-head__icon" aria-hidden="true">
          <SectionIcon type={section.type} size={16} />
        </span>
        <div className="insp-head__text">
          <h2 id={headingId} className="insp-head__title">
            {def.label}
          </h2>
          <p className="insp-head__desc">{def.description}</p>
        </div>
      </header>

      {issues.length > 0 && (
        <div className="insp-problem" role="alert">
          <p className="insp-problem__title">
            <TriangleAlert size={15} aria-hidden="true" />
            This section has settings the site can't use
          </p>
          <ul className="insp-problem__list">
            {issues.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
          <button type="button" className="btn btn--sm" onClick={() => apply((d) => replaceSectionProps(d, pageId, section.id, defaults))}>
            <RotateCcw size={13} aria-hidden="true" />
            Reset to defaults
          </button>
        </div>
      )}

      <section className="insp-block" aria-label="Layout">
        {def.variants.length > 1 && (
          <div className="insp-field">
            <span id={variantId} className="insp-label">
              Variant
            </span>
            <div className="insp-seg" role="group" aria-labelledby={variantId}>
              {def.variants.map((v) => (
                <button
                  key={v}
                  type="button"
                  className="insp-seg__btn"
                  aria-pressed={v === variant}
                  onClick={() => v !== section.variant && apply((d) => setSectionVariant(d, pageId, section.id, v))}
                >
                  {variantName(v)}
                </button>
              ))}
            </div>
          </div>
        )}
        <LookField
          label="Section look"
          value={sectionLook(section.style)}
          onChange={(look) => apply((d) => setSectionLook(d, pageId, section.id, look))}
          page={tokenColors(doc.theme)}
        />
        <div className="insp-field">
          <span id={bgId} className="insp-label">
            Background
          </span>
          <div className="insp-swatches" role="group" aria-labelledby={bgId}>
            {SECTION_BACKGROUNDS.map((b) => (
              <button
                key={b}
                type="button"
                className="insp-swatch"
                aria-label={BACKGROUND_LABELS[b]}
                aria-pressed={b === bg}
                data-tooltip={BACKGROUND_LABELS[b]}
                onClick={() => b !== bg && apply((d) => setSectionBackground(d, pageId, section.id, b))}
              >
                <span className="insp-swatch__chip" style={{ background: swatch[b], borderColor: palette.border }}>
                  <span className="insp-swatch__line" style={{ background: tokens.text }} />
                  <span className="insp-swatch__line insp-swatch__line--short" style={{ background: tokens.muted }} />
                </span>
                <span className="insp-swatch__name" aria-hidden="true">
                  {BACKGROUND_LABELS[b]}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="insp-block" aria-label="Content">
        {fields.map((f) => (
          <Field key={f.key} field={f} value={getPath(section.props, f.key)} set={set} doc={doc} fallback={defaults[f.key]} />
        ))}
      </section>
    </div>
  );
}
