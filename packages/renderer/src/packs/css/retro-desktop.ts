// Retro Desktop, ported from the Forme atlas demo (demos/retro-desktop.html): a 90s desktop. The page
// is the teal desktop (--color-x1) with a faint 2px dither; every section's container is a window:
// grey plate, bevel border (white top-left, dark grey bottom-right, the demo's .bv), a hard 2px drop,
// a navy-to-blue title bar (Silkscreen caps, white) carrying a file name and a close box. Fields and
// panels are sunken white wells (the demo's .bi), buttons are bevel buttons that turn inset when
// pressed (the content shifts 1px, as in the demo), the navbar and footer are taskbars (grey strips,
// Start-style brand, the current page a pressed taskbar button), the mobile menu is the Start menu
// (navy highlight on hover). No motion: --dur is 0ms and every transition is steps(1).
// Colours only through theme variables plus black/white rgba. Raw inks (--color-accent-fill,
// --color-accent-2, --color-x1, --color-x2) are fills, borders, bevel shades and decorative shapes;
// they are never used as text colour: body text, links and eyebrows use --color-text,
// --color-muted and --color-accent, which packTokens keeps at AA. Title bars carry white text on the
// navy gradient (the gradient's lightest stop keeps >= 5:1).

const GUT = "clamp(.5rem,3vw,2rem)";
const L = "var(--color-surface)"; // bevel light
const D = "color-mix(in srgb,var(--color-text) 85%,var(--color-surface))"; // bevel dark (the demo's #404040)
const M = "var(--color-x2)"; // bevel mid grey (the demo's #808080)
const S = "color-mix(in srgb,var(--color-surface) 45%,var(--color-bg))"; // bevel soft light (#dfdfdf)
const NAVY = "var(--color-accent-fill)";
const INK = "var(--color-text)";
const RAISED = `inset 1px 1px ${L},inset -1px -1px ${D},inset 2px 2px ${S},inset -2px -2px ${M}`;
const SUNK = `inset 1px 1px ${D},inset -1px -1px ${L},inset 2px 2px ${M},inset -2px -2px ${S}`;
const DROP = "2px 2px 0 rgba(0,0,0,.6)";
const STEP = "steps(1,end)";
const MOVE = `background-color var(--dur) ${STEP},color var(--dur) ${STEP},box-shadow var(--dur) ${STEP}`;
const SUNK_EDGE = `border:2px solid;border-color:${D} ${L} ${L} ${D}`; // for images, where inset shadows would be hidden
const DITHER = "linear-gradient(45deg,rgba(255,255,255,.07) 25%,transparent 25% 75%,rgba(255,255,255,.07) 75%)";
const PRESSED_BG = "linear-gradient(45deg,rgba(255,255,255,.55) 25%,transparent 25% 75%,rgba(255,255,255,.55) 75%)";
const TITLE_BAR = `linear-gradient(90deg,${NAVY},color-mix(in srgb,${NAVY} 62%,${L}))`;
const H = "font-family:var(--font-heading);font-weight:400;letter-spacing:.02em;text-transform:uppercase;overflow-wrap:anywhere";

/** The window of a section: its container, except a fullbleed hero that carries an image (text sits on the scrim). */
const WSEL = ":not(.wf-navbar):not(.wf-footer):not(.wf-hero--fullbleed.wf-hero--with-image)>.wf-container";
const W = `.wf-section${WSEL}`;
const WB = `.wf-section.wf-bg-surface${WSEL}`;
const WA = `.wf-section.wf-bg-accent-soft${WSEL}`;
const TITLES: [string, string][] = [
  [".wf-hero", "INDEX.HTM"],
  [".wf-text", "README.TXT"],
  [".wf-text-image", "ABOUT.TXT"],
  [".wf-cards", "ITEMS.DIR"],
  [".wf-gallery", "IMAGES.DIR"],
  [".wf-testimonials", "MAIL.EML"],
  [".wf-cta", "SETUP.EXE"],
  [".wf-video", "PLAYER.AVI"],
  [".wf-form", "FORM.DOC"],
];

const BTNS = (state: string) =>
  ["", ".wf-hero--fullbleed ", ".wf-hero--fullbleed:not(.wf-hero--with-image) ", ".wf-cta--banner "]
    .flatMap((ctx) => [".wf-btn", ".wf-btn--primary", ".wf-btn--secondary"].map((b) => `${ctx}${b}${state}`))
    .join(",");

const SECTION_HEADINGS = [
  ".wf-text__heading",
  ".wf-text-image__heading",
  ".wf-cards__heading",
  ".wf-gallery__heading",
  ".wf-testimonials__heading",
  ".wf-video__heading",
  ".wf-form__heading",
  ".wf-cta__heading",
].join(",");

const PANELS = [
  ".wf-cards--boxed .wf-cards__item",
  ".wf-testimonials--grid .wf-testimonials__item",
  ".wf-testimonials--spotlight .wf-testimonials__item:first-child",
].join(",");

export const CSS = `
body{background-color:var(--color-x1);background-image:${DITHER},${DITHER};background-size:4px 4px;background-position:0 0,2px 2px;font-size:1rem;line-height:1.6;overflow-x:clip}
h1,h2,h3{${H};line-height:1.25}
:focus-visible{outline:2px solid var(--color-accent);outline-offset:2px}
::selection{background:${NAVY};color:${L}}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text)}
.wf-section.wf-bg-surface:not(.wf-navbar):not(.wf-footer),.wf-section.wf-bg-accent-soft:not(.wf-navbar):not(.wf-footer){background:transparent}
.wf-prose a{color:var(--color-accent);text-decoration:underline;text-underline-offset:.2em}
.wf-prose a:hover{background:${NAVY};color:${L};text-decoration:none}
.wf-prose strong{font-weight:700}
main>.wf-section:not(.wf-navbar):not(.wf-footer):not(.wf-hero--fullbleed){padding-block:clamp(.75rem,2vw,1.25rem)}

/* Windows: grey plate, bevel, hard drop; the title bar and close box are pseudo-elements. */
${W}{position:relative;width:calc(100% - 2 * ${GUT});max-width:74rem;padding-top:calc(1.5rem + 3px + clamp(1.25rem,3vw,2rem));padding-bottom:clamp(1.25rem,3vw,2rem);background:var(--color-bg);box-shadow:${RAISED},${DROP}}
${WB}{background:${S}}
${WA}{background:var(--color-accent-soft)}
${W}::before{position:absolute;top:3px;left:3px;right:3px;display:flex;align-items:center;height:1.5rem;padding:0 2.5rem 0 .5rem;overflow:hidden;background:${TITLE_BAR};color:${L};font-family:var(--font-heading);font-size:.75rem;font-weight:400;letter-spacing:.06em;line-height:1;white-space:nowrap}
${W}::after{content:"\\00d7";content:"\\00d7"/"";position:absolute;top:calc(3px + .1875rem);right:calc(3px + .25rem);display:grid;place-items:center;width:1.125rem;height:1.125rem;background:var(--color-bg);color:${INK};font:700 .875rem/1 var(--font-body);box-shadow:inset 1px 1px ${L},inset -1px -1px ${D},inset -2px -2px ${M}}
${TITLES.map(([s, t]) => `.wf-section${s}:not(.wf-hero--fullbleed.wf-hero--with-image)>.wf-container::before{content:"${t}";content:"${t}"/""}`).join("\n")}

/* Eyebrows: small caps labels. */
.wf-eyebrow{font-family:var(--font-heading);font-size:.75rem;font-weight:400;letter-spacing:.06em;text-transform:uppercase;line-height:1.4;color:var(--color-accent);overflow-wrap:anywhere}

/* Buttons: the demo's .btn. Raised bevel; pressed = inset and the label shifts 1px. Primary is the default button (extra black frame). */
.wf-btn{min-height:2.75rem;padding:.5rem 1.25rem;border:0;border-radius:0;font-family:var(--font-body);font-size:1rem;font-weight:400;line-height:1.2;transition:${MOVE}}
${BTNS("")}{background:var(--color-bg);color:${INK};box-shadow:${RAISED};text-decoration:none}
.wf-btn--primary,${BTNS("")}{font-weight:400}
.wf-btn--primary,.wf-hero--fullbleed .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-cta--banner .wf-btn--primary{box-shadow:0 0 0 1px ${INK},${RAISED};font-family:var(--font-heading);font-size:.8125rem;letter-spacing:.04em;text-transform:uppercase}
${BTNS(":hover")}{background:color-mix(in srgb,var(--color-bg) 78%,${L});color:${INK}}
${BTNS(":focus-visible")}{background:var(--color-bg);color:${INK};outline:2px dotted ${INK};outline-offset:-6px}
${BTNS(":active")}{background:var(--color-bg);color:${INK};box-shadow:${SUNK};padding:calc(.5rem + 1px) calc(1.25rem - 1px) calc(.5rem - 1px) calc(1.25rem + 1px)}
.wf-btn--primary:active,.wf-hero--fullbleed .wf-btn--primary:active,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:active,.wf-cta--banner .wf-btn--primary:active{box-shadow:0 0 0 1px ${INK},${SUNK}}
.wf-btn--primary:focus-visible,.wf-hero--fullbleed .wf-btn--primary:focus-visible,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:focus-visible,.wf-cta--banner .wf-btn--primary:focus-visible{box-shadow:0 0 0 1px ${INK},${RAISED}}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn{outline-color:${INK}}

/* Navbar: the taskbar. The brand is the Start button, links are taskbar buttons, the current page is pressed. */
.wf-navbar{background:var(--color-bg);border-bottom:0;box-shadow:${RAISED},0 2px 0 rgba(0,0,0,.6)}
.wf-navbar__inner{min-height:3.5rem;padding-block:.25rem}
.wf-navbar__brand{${H};display:inline-flex;align-items:center;gap:.5rem;min-height:2.5rem;padding:.25rem 1rem;background:var(--color-bg);color:${INK};font-size:.875rem;box-shadow:0 0 0 1px ${INK},${RAISED}}
.wf-navbar__brand::before{content:"\\25A6";content:"\\25A6"/"";font-size:1rem}
.wf-navbar__brand:active{box-shadow:0 0 0 1px ${INK},${SUNK}}
.wf-navbar__brand:focus-visible{outline:2px dotted ${INK};outline-offset:-6px}
.wf-navbar__links{gap:.25rem}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{display:block;margin:0;padding:.4375rem 1rem;background:var(--color-bg);color:${INK};font-size:.9375rem;font-weight:400;text-decoration:none;box-shadow:${RAISED};transition:${MOVE}}
.wf-navbar__links a:hover{background:color-mix(in srgb,var(--color-bg) 78%,${L});color:${INK}}
.wf-navbar__links a[aria-current="page"]{background-color:var(--color-bg);background-image:${PRESSED_BG};background-size:2px 2px;color:${INK};text-decoration:none;box-shadow:${SUNK};padding:calc(.4375rem + 1px) calc(1rem - 1px) calc(.4375rem - 1px) calc(1rem + 1px)}
.wf-navbar__links a:focus-visible{outline:2px dotted ${INK};outline-offset:-5px}
.wf-navbar__cta{min-height:2.5rem;padding:.375rem 1.25rem}
.wf-navbar__toggle{min-height:2.75rem;padding:.5rem 1.125rem;border:0;border-radius:0;background:var(--color-bg);color:${INK};font-family:var(--font-body);font-size:1rem;font-weight:400;box-shadow:${RAISED};transition:${MOVE}}
.wf-navbar__toggle:focus-visible{outline:2px dotted ${INK};outline-offset:-6px}
.wf-navbar__menu[open] .wf-navbar__toggle{box-shadow:${SUNK}}
.wf-navbar__icon,.wf-navbar__icon::before,.wf-navbar__icon::after{transition:none}
/* Mobile menu: the Start menu. */
.wf-navbar__panel{padding:3px;background:var(--color-bg);border-bottom:0;box-shadow:${RAISED},${DROP}}
.wf-navbar__panel-links{margin:0 0 3px}
.wf-navbar__panel-links a{padding:.75rem .875rem;border-bottom:1px solid ${M};background:var(--color-bg);color:${INK};font-size:1rem;letter-spacing:.02em;text-transform:uppercase;transition:${MOVE}}
.wf-navbar__panel-links a[aria-current="page"]{color:${INK};background-image:${PRESSED_BG};background-size:2px 2px}
.wf-navbar__panel-links a:hover,.wf-navbar__panel-links a:focus-visible{background:${NAVY};background-image:none;color:var(--color-on-accent-fill);outline:0}
.wf-navbar__panel-links a:focus-visible{outline:2px dotted ${L};outline-offset:-5px}
.wf-navbar__panel .wf-btn{margin:0}

/* Hero. */
.wf-hero{position:relative}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.25rem, .8rem + 2.4vw, 2.5rem));line-height:1.3;overflow-wrap:anywhere}
.wf-hero__eyebrow{margin-bottom:1rem}
.wf-hero__subtitle{color:var(--color-muted);font-size:1.0625rem;line-height:1.6}
.wf-hero__actions{gap:.75rem;margin-top:1.75rem}
.wf-hero__img,.wf-hero__art{${SUNK_EDGE};border-radius:0}
.wf-hero__art{background:var(--color-surface)}
.wf-hero__shape--a{background:var(--color-x1)}
.wf-hero__shape--a::before{border-radius:0;background:${NAVY}}
.wf-hero__shape--b{border-bottom-left-radius:0;background:var(--color-accent-2)}
.wf-hero__shape--c::before{border-radius:0;background:${M}}
.wf-hero__shape--c::after{background:${NAVY}}
.wf-hero__shape--d::before{border-top-left-radius:0;background:${INK}}
.wf-hero--fullbleed:not(.wf-hero--with-image){align-items:center;min-height:0;padding-block:clamp(.75rem,2vw,1.25rem);background:transparent;color:${INK}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-eyebrow{color:var(--color-accent)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__subtitle{color:var(--color-muted)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__content{max-width:none}
/* With an image: the base scrim stays; type is white on it. */
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__title{color:var(--color-on-scrim);text-shadow:2px 2px 0 rgba(0,0,0,.85)}
.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow,.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__title,.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{text-shadow:2px 2px 0 rgba(0,0,0,.85)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn:focus-visible{outline-color:${INK}}
.wf-hero--editorial .wf-hero__masthead{border-top:3px double ${INK}}
.wf-hero--editorial .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.375rem, .9rem + 2.6vw, 2.75rem));line-height:1.3}
.wf-hero--editorial .wf-hero__deck>*+*{border-left:2px groove ${M}}
.wf-hero--editorial .wf-hero__deck>:only-child.wf-hero__subtitle{column-rule:2px groove ${M}}
.wf-hero--editorial .wf-hero__img{${SUNK_EDGE}}
.wf-hero__caption{color:var(--color-muted)}

/* Section headings and intros. */
${SECTION_HEADINGS}{font-size:calc(var(--heading-scale) * clamp(1.125rem, .8rem + 1.5vw, 1.875rem));line-height:1.3;overflow-wrap:anywhere}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:var(--color-muted)}
.wf-cta--banner .wf-cta__text{color:${INK}}
.wf-cards__head,.wf-gallery__head{margin-bottom:clamp(1.25rem,3vw,2rem)}
.wf-text__body,.wf-text-image__body{font-size:1.0625rem;line-height:1.65}
.wf-text__body--editorial>p:first-child::first-letter{font-family:var(--font-heading);color:var(--color-accent);font-size:3em;line-height:.9}
.wf-text__body--editorial{column-rule:2px groove ${M}}
.wf-text-image__img{${SUNK_EDGE};border-radius:0}
.wf-text-image__art{border-radius:0;${SUNK_EDGE}}
.wf-text-image__shape--a{border-radius:0;background:${NAVY}}
.wf-text-image__shape--b{border-top-left-radius:0;background:var(--color-accent-2)}
.wf-text-image__shape--c{border-bottom-left-radius:0;background:var(--color-x1)}

/* Panels: sunken white wells (the demo's .bi). Padding stays on the item; the card image sits inside it. */
${PANELS}{background:var(--color-surface);border:0;box-shadow:${SUNK}}
.wf-cards--boxed .wf-cards__item{padding:1.25rem}
.wf-cards--boxed .wf-cards__img{width:100%;max-width:none;margin:0 0 1rem}
.wf-cards__list{gap:clamp(1rem,2vw,1.5rem)}
.wf-cards__img{${SUNK_EDGE};border-radius:0;margin-bottom:1rem}
.wf-cards__title{${H};font-size:calc(var(--heading-scale) * 1rem);line-height:1.35}
.wf-cards__text{color:var(--color-muted)}
.wf-cards__link{color:var(--color-accent);font-weight:700;text-decoration:underline;text-underline-offset:.2em}
.wf-cards__link::after{content:" \\25B6";content:" \\25B6"/"";font-size:.7em}
.wf-cards__link:hover{background:${NAVY};color:${L};text-decoration:none}
.wf-cards--grid .wf-cards__item{padding-top:1rem;border-top:2px groove ${M}}
.wf-cards--numbered .wf-cards__item::before{border-radius:0;background:var(--color-bg);color:${INK};font-size:1rem;box-shadow:0 0 0 1px ${INK},${RAISED}}

/* Testimonials. */
.wf-testimonials__list{gap:clamp(1rem,2vw,1.5rem)}
.wf-testimonials--grid .wf-testimonials__item{padding:1.25rem;border-left:0;border-radius:0}
.wf-testimonials__quote{font-family:var(--font-body);font-weight:400;font-size:1.0625rem;letter-spacing:0;line-height:1.6}
.wf-testimonials__avatar{${SUNK_EDGE};border-radius:0}
.wf-testimonials__name{font-weight:700}
.wf-testimonials__role{color:var(--color-muted)}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{padding:clamp(1.25rem,3vw,1.75rem)}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-size:calc(var(--heading-scale) * clamp(1.125rem, .9rem + 1.2vw, 1.625rem));line-height:1.45}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{font-family:var(--font-heading)}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){border-top:2px groove ${M}}

/* Gallery: pictures in sunken frames. Rings sit outside the link. */
.wf-gallery--grid .wf-gallery__list,.wf-gallery--carousel .wf-gallery__list{gap:clamp(.75rem,2vw,1.125rem)}
.wf-gallery--masonry .wf-gallery__list{column-gap:clamp(.75rem,2vw,1.125rem)}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:clamp(.75rem,2vw,1.125rem)}
.wf-gallery__link{padding:3px;background:var(--color-surface);box-shadow:${SUNK};transition:${MOVE}}
.wf-gallery__link:hover{outline:2px solid ${NAVY};outline-offset:0}
.wf-gallery__link:focus-visible{outline:3px solid ${INK};outline-offset:3px}
.wf-gallery__caption{color:var(--color-muted)}
.wf-gallery__placeholder{border:2px dashed ${M};background:var(--color-surface)}
.wf-gallery--carousel .wf-gallery__list{padding:4px 4px 1rem}
.wf-gallery__nav,.wf-lightbox__btn{border:0;border-radius:0;background:var(--color-bg);color:${INK};box-shadow:0 0 0 1px ${INK},${RAISED};transition:${MOVE}}
.wf-gallery__nav{width:3rem;height:3rem}
.wf-gallery__nav:hover,.wf-lightbox__btn:hover{background:color-mix(in srgb,var(--color-bg) 78%,${L});color:${INK}}
.wf-gallery__nav:active,.wf-lightbox__btn:active{box-shadow:0 0 0 1px ${INK},${SUNK}}
.wf-gallery__nav:focus-visible,.wf-lightbox__btn:focus-visible{outline:2px dotted ${INK};outline-offset:-6px}
.wf-lightbox{background:rgba(0,0,0,.92);color:var(--color-on-scrim)}
.wf-lightbox::backdrop{background:rgba(0,0,0,.8)}
.wf-lightbox__btn{width:3rem;height:3rem}
.wf-lightbox__img{border:4px solid var(--color-bg);box-shadow:${DROP};border-radius:0}
.wf-lightbox__caption{color:var(--color-on-scrim)}
.wf-lightbox__count{opacity:1;color:var(--color-on-scrim)}

/* CTA: the window carries the call; no band. */
.wf-cta--banner{background:transparent;color:${INK}}
.wf-cta--split .wf-cta__inner{border:0;border-radius:0}

/* Video. */
.wf-video__frame{${SUNK_EDGE};border-radius:0;background:var(--color-surface)}
.wf-video__play{width:4rem;height:4rem;border-radius:0;background:var(--color-bg);color:${INK};box-shadow:0 0 0 1px ${INK},${RAISED}}
.wf-video__frame:hover .wf-video__play{background:color-mix(in srgb,var(--color-bg) 78%,${L})}
.wf-video__note{color:var(--color-muted)}
.wf-video__poster ~ .wf-video__preview .wf-video__note{color:var(--color-on-scrim)}

/* Form: labels in small caps, sunken white fields; the status is a sunken box, hidden when empty. */
.wf-form__form{gap:1rem}
.wf-form__label{font-family:var(--font-heading);font-size:.75rem;font-weight:400;letter-spacing:.06em;text-transform:uppercase;color:${INK}}
.wf-form__input{min-height:2.75rem;padding:.625rem .75rem;border:0;border-radius:0;background:var(--color-surface);color:${INK};box-shadow:${SUNK};font-family:var(--font-body)}
.wf-form__textarea{min-height:8rem}
.wf-form__input::placeholder{color:var(--color-muted)}
.wf-form__input:focus-visible{outline:2px solid ${INK};outline-offset:2px}
.wf-form__form .wf-btn:focus-visible{outline:2px dotted ${INK};outline-offset:-6px}
.wf-form__form .wf-btn:disabled{opacity:1;background:var(--color-bg);color:var(--color-muted)}
.wf-form__status:empty{display:none}
.wf-form__status:not(:empty){padding:.625rem .875rem;background:var(--color-surface);color:${INK};box-shadow:${SUNK}}

/* Footer: the taskbar at the bottom, the text in a sunken "clock" well. */
.wf-footer{padding-block:clamp(.5rem,1.5vw,.75rem);background:var(--color-bg);color:var(--color-muted);box-shadow:${RAISED}}
.wf-footer__inner{gap:.75rem}
.wf-footer__text{display:block;width:fit-content;max-width:100%;padding:.25rem .75rem;background:var(--color-surface);color:${INK};box-shadow:${SUNK}}
.wf-footer__links{gap:.375rem}
.wf-footer__links a{display:block;padding:.3125rem .875rem;background:var(--color-bg);color:${INK};font-weight:400;text-decoration:none;box-shadow:${RAISED};transition:${MOVE}}
.wf-footer__links a:hover{background:color-mix(in srgb,var(--color-bg) 78%,${L});text-decoration:none}
.wf-footer__links a[aria-current="page"]{background-image:${PRESSED_BG};background-size:2px 2px;box-shadow:${SUNK};text-decoration:none}
.wf-footer__links a:focus-visible{outline:2px dotted ${INK};outline-offset:-5px}
.wf-footer--columns{padding-block:clamp(.75rem,2vw,1.25rem)}
.wf-footer--columns .wf-footer__text{${H};max-width:none;font-size:calc(var(--heading-scale) * 1rem);line-height:1.4;padding:.5rem 1rem}
.wf-footer--columns .wf-footer__links{gap:.5rem 1rem}

/* The 404 and form-sent CSS comes after the pack, hence main.wf-404: one window on the desktop. */
main.wf-404{position:relative;width:calc(100% - 2 * ${GUT});max-width:34rem;min-height:0;margin:auto;padding:calc(1.5rem + 3px + 1.75rem) clamp(1.25rem,4vw,2.5rem) 2rem;gap:1.25rem;background:var(--color-bg);box-shadow:${RAISED},${DROP}}
main.wf-404::before{content:"ERROR.TXT";content:"ERROR.TXT"/"";position:absolute;top:3px;left:3px;right:3px;display:flex;align-items:center;height:1.5rem;padding:0 2.5rem 0 .5rem;overflow:hidden;background:${TITLE_BAR};color:${L};font-family:var(--font-heading);font-size:.75rem;letter-spacing:.06em;line-height:1;white-space:nowrap}
main.wf-404::after{content:"\\00d7";content:"\\00d7"/"";position:absolute;top:calc(3px + .1875rem);right:calc(3px + .25rem);display:grid;place-items:center;width:1.125rem;height:1.125rem;background:var(--color-bg);color:${INK};font:700 .875rem/1 var(--font-body);box-shadow:inset 1px 1px ${L},inset -1px -1px ${D},inset -2px -2px ${M}}
main.wf-404 h1{font-size:clamp(1.25rem,.8rem + 2.4vw,2.25rem);line-height:1.3}
main.wf-404 a{display:inline-flex;align-items:center;min-height:2.75rem;padding:.5rem 1.25rem;background:var(--color-bg);color:${INK};font-family:var(--font-heading);font-size:.8125rem;font-weight:400;letter-spacing:.04em;text-transform:uppercase;text-decoration:none;box-shadow:0 0 0 1px ${INK},${RAISED}}
main.wf-404 a:hover{background:color-mix(in srgb,var(--color-bg) 78%,${L})}
main.wf-404 a:active{box-shadow:0 0 0 1px ${INK},${SUNK}}
main.wf-404 a:focus-visible{outline:2px dotted ${INK};outline-offset:-6px}
`;
