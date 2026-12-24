import type { Ref } from "react";
import { Layers, Palette, SlidersHorizontal } from "lucide-react";
import DeviceToggle from "./DeviceToggle";
import type { Device } from "./canvas/PreviewFrame";
import type { Tab } from "./inspector/Inspector";

/** The side panel that is open as a sheet: pages and sections, or the inspector. */
export type Sheet = "structure" | "settings";

type Props = {
  sheet: Sheet | null;
  /** The inspector's tab: "Edit" and "Theme" open the same sheet. */
  tab: Tab;
  /** Open a sheet, on this tab of the inspector, or close the open one (null). */
  onOpen: (sheet: Sheet | null, tab?: Tab) => void;
  device: Device;
  onDevice: (d: Device) => void;
  ref?: Ref<HTMLElement>;
};

/** Compact layout: the way to the panels, at the thumb. */
export default function BottomBar({ sheet, tab, onOpen, device, onDevice, ref }: Props) {
  const inTheme = tab === "theme";
  const items = [
    { label: "Sections", Icon: Layers, open: sheet === "structure", show: () => onOpen("structure") },
    { label: "Edit", Icon: SlidersHorizontal, open: sheet === "settings" && !inTheme, show: () => onOpen("settings", "selection") },
    { label: "Theme", Icon: Palette, open: sheet === "settings" && inTheme, show: () => onOpen("settings", "theme") },
  ];
  return (
    <nav className="ed-bottombar" aria-label="Editor" ref={ref}>
      <div className="ed-bottombar__items">
        {items.map(({ label, Icon, open, show }) => (
          <button
            key={label}
            type="button"
            className="ed-bottombar__item"
            aria-expanded={open}
            onClick={(e) => {
              // iOS leaves the focus in a field when a button is tapped. Leaving the field first saves what is in it.
              e.currentTarget.focus();
              if (open) onOpen(null);
              else show();
            }}
          >
            <Icon size={20} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
      <DeviceToggle value={device} onChange={onDevice} />
    </nav>
  );
}
