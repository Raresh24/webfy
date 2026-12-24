import { useEffect, useState } from "react";

/** Less than this is a bar of the browser that comes and goes, not a keyboard. */
const MIN_KEYBOARD = 120;

/** `covered`: px at the bottom of the window under the keyboard; 0 also when the browser moved the page up by all of it. */
export type Keyboard = { open: boolean; covered: number };

const CLOSED: Keyboard = { open: false, covered: 0 };

function measure(): Keyboard {
  const seen = window.visualViewport;
  if (!seen) return CLOSED;
  const height = document.documentElement.clientHeight; // `innerHeight` shrinks with the keyboard in some browsers
  // A page that is zoomed in or moved up shows less of itself too: only the height on the screen tells of a keyboard.
  if (height - seen.height * seen.scale < MIN_KEYBOARD) return CLOSED;
  return { open: true, covered: Math.max(0, Math.round(height - seen.offsetTop - seen.height)) };
}

/** The on-screen keyboard, while `active`: it covers the window and does not make it smaller. */
export function useKeyboardInset(active: boolean): Keyboard {
  const [keyboard, setKeyboard] = useState(CLOSED);
  useEffect(() => {
    const seen = window.visualViewport;
    if (!active || !seen) return;
    const update = () => {
      const next = measure();
      setKeyboard((last) => (last.open === next.open && last.covered === next.covered ? last : next));
    };
    update();
    seen.addEventListener("resize", update);
    seen.addEventListener("scroll", update); // the browser moved the page to show the caret
    return () => {
      seen.removeEventListener("resize", update);
      seen.removeEventListener("scroll", update);
      setKeyboard(CLOSED);
    };
  }, [active]);
  return active ? keyboard : CLOSED;
}
