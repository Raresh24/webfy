import { Monitor, Smartphone, Tablet } from "lucide-react";
import type { Device } from "./canvas/PreviewFrame";

const OPTIONS: { value: Device; label: string; Icon: typeof Monitor }[] = [
  { value: "desktop", label: "Desktop", Icon: Monitor },
  { value: "tablet", label: "Tablet", Icon: Tablet },
  { value: "phone", label: "Phone", Icon: Smartphone },
];

export default function DeviceToggle({ value, onChange }: { value: Device; onChange: (d: Device) => void }) {
  return (
    <div className="segmented" role="group" aria-label="Preview size">
      {OPTIONS.map(({ value: v, label, Icon }) => (
        <button
          key={v}
          type="button"
          className="segmented__btn"
          aria-label={label}
          aria-pressed={value === v}
          data-tooltip={label}
          onClick={() => onChange(v)}
        >
          <Icon size={16} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
