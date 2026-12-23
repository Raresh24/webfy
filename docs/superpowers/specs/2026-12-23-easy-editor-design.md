# Easier manual editing: design

Date: 2026-12-23. Extends `2026-12-03-platforma-site-builder-design.md`; that document still holds for everything not changed here.

## The request (rares, translated)

> No more bugs when building a site by hand. Make arranging the boxes and text boxes as easy as possible. Double-click a text box to write in it. Move things by dragging with the cursor. Make the app look a bit more interesting, but keep it simple. Let me combine design styles on the page being made, for example one text box in another colour, or only different lettering. Above all fix the major problem: on some clicks on a section the screen goes blank and I cannot go back.

The request says to turn this into a detailed brief, plan it and execute without waiting for approval. This is the brief.

## What is wrong today (evidence)

1. **Blank screen, reproduced in WebKitGTK 2.52 (Safari's engine).** The preview iframe has `sandbox="allow-same-origin"`. WebKit does not run event listeners in a frame without `allow-scripts`, even listeners the parent attached. So no click reaches the editor, and a click on a link or button in the page follows the link. The frame leaves `srcdoc`, the app's `X-Frame-Options: DENY` blocks the target and the frame stays empty. Undo changes the document, not the frame, so there is no way back. Adding `allow-scripts` to the built bundle made all clicks work in the same test.
2. For the same reason inline editing and canvas selection never worked in Safari.
3. The app has no error boundary (any render error empties the whole window) and no catch-all route (an unknown address renders nothing).
4. Chromium: 29 section/variant combinations and 141 clickable elements clicked twice, no failure.
5. Inspector tabs wrap onto two lines ("Theme" drops below).

## Goals

- A click in the preview can never navigate it. If the frame is ever lost, it rebuilds itself.
- Single click selects, double click writes, drag moves. The same in Safari and Chrome.
- One element or one section can use another style than the page.
- A livelier editor look that is still calm and simple.

## Non-goals

- A free canvas (absolute positions for everything), moving a text into another section, new "loose" text boxes, resizing boxes, touch dragging, any JavaScript from the site running in the preview.

## Approaches considered for dragging

- **Free canvas** (Wix classic): every element absolute. Rejected: each page would need a hand-made phone layout, and all 28 style packs assume normal flow.
- **Reorder only:** always tidy, but does not let you place a text box where you want it.
- **Chosen, hybrid:** elements stay in normal flow and may carry an offset; repeated items (cards, testimonials, gallery pictures, footer links) swap places; sections reorder. Offsets apply only from 900 px up, where the desktop layout is stable; phones and tablets get the natural order. Cost: a moved text leaves its original space empty.

## Behaviour

### Canvas
| Gesture | Result |
|---|---|
| Click | Selects the section and the element under the cursor (text, button, picture, card) |
| Double click on text, or Enter on a selected text | Writes in place, including paragraph text with bold, italic and links |
| Escape / click outside | Escape while writing restores the old text; Escape again deselects the element, then the section |
| Drag a text, button or picture | Moves it inside its section, with guide lines; Desktop preview only. On Tablet/Phone a notice says "Switch to Desktop to move this freely" |
| Drag a card, testimonial, gallery picture or footer link | Swaps its place, in every preview size |
| Drag the section handle | Reorders sections, with a line at the drop place |
| Arrow keys | Move the selected free element by 1 px, 10 px with Shift (Desktop preview) |

- A drag starts after 4 screen px, so a click never moves anything. Escape during a drag cancels it. One drag is one undo step.
- An element cannot leave its section. It snaps (6 screen px) to its original place, to the section's centre and to the left, centre and right of the section's other elements.

### Combining styles
- **Look**: any of the 5 palettes or 28 style packs, applied to one section, one card/testimonial, or one top-level text or button, while the page keeps its own. "Same as page" removes it.
- **Element style**: text colour, background, font, size, bold, italic, alignment, each with a way back to "Same as page". Colours are theme colours (they follow the theme) or a custom colour.
- With a background and no text colour, the text turns dark or light, whichever reads better.
- A site with no such overrides publishes byte-identical files to today.

### Editor look
Keep layout, fonts and the indigo accent. Changes: tabs on one line, a softly tinted canvas with a fine dot grid, a browser-like frame bar on the preview, a floating toolbar on the selection, a "+" between sections, a coloured icon tile per section type, short transitions (none with reduced motion), and a one-time three-line hint ("Click to select. Double-click to write. Drag to move.").

## Data model

No migration: `Section.style` is already an open record and item objects may carry extra keys, which section schemas strip.

```ts
interface ElementStyle {
  look?: string;        // palette or pack id; not on a text inside an item
  color?: string;       // "text" | "muted" | "accent" | "bg" | "surface" | "accent-soft" | "#RRGGBB"
  background?: string;  // same values
  font?: string;        // a FONT_OPTIONS id
  size?: number;        // desktop px, 10..160
  bold?: boolean; italic?: boolean;
  align?: "left" | "center" | "right";
  x?: number; y?: number; // px at 1280 wide, -1200..1200; top-level elements only
}
section.style.look?: string
section.style.elements?: Record<string /* "title", "primary.label", "image" */, ElementStyle>
section.props.items[n]._style?: Record<string /* "box", "title", "link.label" */, ElementStyle>
```
Item styles live inside the item so they follow it when it is moved, copied or removed. The renderer reads all of this as untrusted: anything invalid is ignored, never an error.

## Safety of the preview

The frame becomes `sandbox="allow-same-origin allow-scripts"`. Script protection now rests on the CSP `script-src 'none'` in the frame document plus renderer escaping, so: the CSP meta stays the first element after the charset, preview HTML has no `href`, `action`, `formaction` or `target` attributes, and a test proves that an inline script and an `onerror` in the frame do not run.
