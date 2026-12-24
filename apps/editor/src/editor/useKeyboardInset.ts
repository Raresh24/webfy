import { useEffect, useState } from "react";

/** Less than this is a bar of the browser that comes and goes, not a keyboard. */
const MIN_KEYBOARD = 120;

function covered(): number {
  const seen = window.visualViewport;
  if (!seen) return 0;
  const px = Math.round(window.innerHeight - seen.offsetTop - seen.height);
  return px < MIN_KEYBOARD ? 0 : px;
}

/** Px at the bottom of the window that the on-screen keyboard covers, while `active`: it does not make the window smaller. */
export function useKeyboardInset(active: boolean): number {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const seen = window.visualViewport;
    if (!active || !seen) return;
    const update = () => setInset(covered());
    update();
    seen.addEventListener("resize", update);
    seen.addEventListener("scroll", update); // the browser moved the page to show the caret
    return () => {
      seen.removeEventListener("resize", update);
      seen.removeEventListener("scroll", update);
      setInset(0);
    };
  }, [active]);
  return active ? inset : 0;
}
