import { ChevronDown, ChevronUp, X } from "lucide-react";

type Props = { title: string; tall: boolean; onTall: (tall: boolean) => void; onClose: () => void };

/** Top of a panel that is shown as a sheet (compact layout). */
export default function SheetHead({ title, tall, onTall, onClose }: Props) {
  const Icon = tall ? ChevronDown : ChevronUp;
  return (
    <div className="sheet-head">
      <p className="sheet-head__title">{title}</p>
      <button
        type="button"
        className="icon-btn sheet-head__tall"
        aria-label={tall ? "Make shorter" : "Make taller"}
        aria-pressed={tall}
        onClick={() => onTall(!tall)}
      >
        <Icon size={18} aria-hidden="true" />
      </button>
      <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
