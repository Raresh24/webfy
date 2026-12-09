// Soft Neumorphism, ported from the Forme atlas demo (demos/soft-neumorphism.html):
// the ground and every element share one colour; relief comes only from the double
// light/dark shadow (--shadow: light top-left, dark bottom-right). Raised = --shadow,
// pressed = the inset pair. 20px radius, pill nav links and buttons, blue accent
// labels on buttons, dark text, 200ms ease-in-out between raised and pressed.
// Accessibility: shadows alone are weak, so inputs carry a 1px --color-muted border
// (>= 3:1 on the ground), buttons and the lightbox controls a muted hairline, and every
// control has a 3px accent outline on :focus-visible (the demo's mandatory focus ring).
// Colours only through theme variables; the dark shade of the demo's inset is the text
// colour mixed into the ground.

const SHADE = "color-mix(in srgb,var(--color-text) 17%,var(--color-bg))"; // the demo's #C2C9D6
const OUT = "var(--shadow)";
const OUT_SM = `4px 4px 8px ${SHADE},-4px -4px 8px rgba(255,255,255,.9)`;
const IN = `inset 6px 6px 12px ${SHADE},inset -6px -6px 12px rgba(255,255,255,.9)`;
const IN_SM = `inset 3px 3px 6px ${SHADE},inset -3px -3px 6px rgba(255,255,255,.9)`;
const HAIR = "1px solid color-mix(in srgb,var(--color-muted) 55%,var(--color-bg))"; // button/control outline, no reliance on shadow
const EDGE = "1px solid var(--color-muted)"; // input boundary: >= 3:1 on the ground
const RING = "3px solid var(--color-accent)";
const MOVE = "box-shadow var(--dur) var(--ease),background-color var(--dur) var(--ease),color var(--dur) var(--ease),transform var(--dur) var(--ease)";
const H = "font-family:var(--font-heading);font-weight:700;letter-spacing:0;line-height:1.05;overflow-wrap:anywhere";

const SECTION_HEADINGS = [
  ".wf-text__heading",
  ".wf-text-image__heading",
  ".wf-cards__heading",
  ".wf-gallery__heading",
  ".wf-testimonials__heading",
  ".wf-video__heading",
  ".wf-form__heading",
  ".wf-cta__heading",
];

/** Raised cards (the demo's .card). */
const RAISED = [
  ".wf-cards--boxed .wf-cards__item",
  ".wf-testimonials--grid .wf-testimonials__item",
  ".wf-cta--split .wf-cta__inner",
  ".wf-form--split .wf-form__form",
];

/** Pictures and frames: the same raised plate. */
const FRAMED = [".wf-hero__img", ".wf-hero__art", ".wf-text-image__img", ".wf-text-image__art", ".wf-cards--grid .wf-cards__img", ".wf-cards--numbered .wf-cards__img", ".wf-gallery__link", ".wf-video__frame"];

const FOCUSABLE = [
  "a",
  "button",
  "summary",
  "input",
  "select",
  "textarea",
  ".wf-btn",
  ".wf-gallery__link",
  ".wf-form__input",
  ".wf-gallery__nav",
  ".wf-lightbox__btn",
  ".wf-navbar__toggle",
];

export const CSS = `
body{--nm-in:${IN};font-weight:500;line-height:1.5}
h1,h2,h3{${H}}
${FOCUSABLE.map((s) => `${s}:focus-visible`).join(",")}{outline:${RING};outline-offset:4px}
.wf-eyebrow{color:var(--color-accent);font-weight:700;letter-spacing:.02em}
.wf-prose a{color:var(--color-accent);font-weight:700;text-decoration-thickness:2px;text-underline-offset:.2em}
.wf-prose a:hover{text-decoration-thickness:3px}
.wf-prose strong{font-weight:700}

.wf-btn{min-height:3rem;padding:.875rem 1.75rem;border:${HAIR};border-radius:99px;background:var(--color-bg);box-shadow:${OUT};font-family:var(--font-body);font-weight:700;font-size:1rem;letter-spacing:0;text-transform:none;transition:${MOVE}}
.wf-btn--primary,.wf-btn--primary:hover{background:var(--color-bg);color:var(--color-accent)}
.wf-btn--secondary,.wf-btn--secondary:hover{background:var(--color-bg);color:var(--color-text)}
.wf-btn:hover{box-shadow:${OUT_SM}}
.wf-btn:active,.wf-btn[aria-pressed="true"]{box-shadow:${IN}}

.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-bg)}
.wf-bg-accent-soft .wf-cards__item,.wf-bg-accent-soft .wf-testimonials__item{box-shadow:${IN}}

.wf-navbar{background:var(--color-bg);border-bottom:0}
.wf-navbar__inner{min-height:4.5rem}
.wf-navbar__brand{font-family:var(--font-heading);font-size:1.375rem;font-weight:700;letter-spacing:0;color:var(--color-text)}
.wf-navbar__links{gap:.875rem}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{padding:.5625rem 1.125rem;margin:0;border:${HAIR};border-radius:99px;box-shadow:${OUT};color:var(--color-text);font-size:1rem;font-weight:600;line-height:1.3;transition:${MOVE}}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{box-shadow:${IN};color:var(--color-text)}
.wf-navbar__toggle{min-height:2.75rem;padding:.5rem 1.125rem;border:${HAIR};border-radius:99px;background:var(--color-bg);box-shadow:${OUT};color:var(--color-text);font-weight:700;transition:${MOVE}}
.wf-navbar__menu[open] .wf-navbar__toggle,.wf-navbar__toggle:active{box-shadow:${IN}}
.wf-navbar__panel{padding-top:1.25rem;padding-bottom:1.75rem;background:var(--color-bg);border-bottom:0;box-shadow:0 14px 20px -10px ${SHADE}}
.wf-navbar__panel-links{display:grid;gap:1rem;margin:0 0 1rem}
.wf-navbar__panel-links a{padding:.875rem 1.25rem;border:${HAIR};border-radius:var(--radius);box-shadow:${OUT};font-family:var(--font-body);font-size:1.125rem;font-weight:700;transition:${MOVE}}
.wf-navbar__panel-links a[aria-current="page"],.wf-navbar__panel-links a:hover{box-shadow:${IN}}
@media (min-width:768px){
.wf-navbar__cta{min-height:2.75rem;padding:.5rem 1.25rem}
.wf-navbar--centered .wf-navbar__inner{min-height:5rem}
}

.wf-hero{padding-block:clamp(2rem,5vw,3.5rem)}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.25rem, 1rem + 4.6vw, 4.25rem));line-height:1}
.wf-hero__subtitle{max-width:36ch;margin-top:.875rem;color:var(--color-muted)}
.wf-hero--centered .wf-hero__subtitle{margin-inline:auto}
.wf-hero__actions{margin-top:1.5rem;gap:1rem}
${FRAMED.join(",")}{border-radius:var(--radius);box-shadow:${OUT}}
.wf-hero__img,.wf-text-image__img,.wf-cards__img,.wf-gallery__img{border-radius:var(--radius)}
.wf-hero__media{padding:.625rem;border-radius:var(--radius);background:var(--color-bg);box-shadow:${OUT}}
.wf-hero__media .wf-hero__img,.wf-hero__media .wf-hero__art{box-shadow:${IN_SM};border-radius:calc(var(--radius) - 6px)}
.wf-hero__shape--a{background:var(--color-bg);box-shadow:${OUT}}
.wf-hero__shape--a::before{background:var(--color-accent-fill)}
.wf-hero__shape--b{background:var(--color-bg);box-shadow:${IN}}
.wf-hero__shape--c{background:var(--color-bg);box-shadow:${OUT}}
.wf-hero__shape--c::before,.wf-hero__shape--c::after{background:var(--color-accent-fill)}
.wf-hero__shape--d{background:var(--color-bg);box-shadow:${IN}}
.wf-hero__shape--d::before{background:var(--color-accent-fill)}
.wf-hero--fullbleed{min-height:min(70vh,36rem);background:var(--color-bg)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__title,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__subtitle{color:var(--color-text)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__subtitle{color:var(--color-muted)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__media{padding:0;background:transparent;box-shadow:none;border-radius:0}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__media::after{background:linear-gradient(to top,rgba(0,0,0,.78),rgba(0,0,0,.42) 75%)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__img{border-radius:0;box-shadow:none}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn{border-color:var(--color-muted)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial .wf-hero__masthead{border-top:0;box-shadow:inset 0 3px 3px -2px ${SHADE}}
.wf-hero--editorial .wf-hero__deck>*+*{border-left:0}
.wf-hero__caption{color:var(--color-muted)}

${SECTION_HEADINGS.join(",")}{${H};font-size:calc(var(--heading-scale) * clamp(1.75rem, 1.2rem + 1.7vw, 2.75rem));margin-bottom:.25rem}
.wf-cards__head,.wf-gallery__head,.wf-video__head{margin-bottom:1.75rem}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:var(--color-muted)}
.wf-text__body,.wf-text-image__body{color:var(--color-text)}
.wf-text__body--editorial>p:first-child::first-letter{color:var(--color-accent)}
.wf-text-image__link{color:var(--color-accent);font-weight:700}
.wf-text-image__shape--a{background:var(--color-bg);box-shadow:${OUT}}
.wf-text-image__shape--b{background:var(--color-bg);box-shadow:${IN}}
.wf-text-image__shape--c{background:var(--color-accent-fill)}
.wf-text-image__media{padding:.625rem;border-radius:var(--radius);background:var(--color-bg);box-shadow:${OUT}}
.wf-text-image__media .wf-text-image__img,.wf-text-image__media .wf-text-image__art{box-shadow:${IN_SM};border-radius:calc(var(--radius) - 6px)}

${RAISED.join(",")}{padding:1.5rem;border:0;border-radius:var(--radius);background:var(--color-bg);box-shadow:${OUT}}
.wf-cards__list,.wf-testimonials__list{gap:clamp(1.25rem,3vw,1.75rem)}
.wf-cards__title{${H};font-family:var(--font-heading);font-size:1.3125rem;line-height:1.2}
.wf-cards__text{margin-top:.375rem;color:var(--color-muted)}
.wf-cards__link{color:var(--color-accent);font-weight:700}
.wf-cards--boxed .wf-cards__img{width:100%;margin:0 0 1rem;box-shadow:${IN_SM};border-radius:calc(var(--radius) - 6px)}
.wf-cards--grid .wf-cards__item{padding:0}
.wf-cards--grid .wf-cards__img{margin:0 0 1rem}
.wf-cards--numbered .wf-cards__item{padding:0 0 0 4rem}
.wf-cards--numbered .wf-cards__item::before{width:3rem;height:3rem;border:${HAIR};background:var(--color-bg);box-shadow:${OUT_SM};color:var(--color-accent);font-family:var(--font-heading);font-weight:700}

.wf-testimonials__quote{font-family:var(--font-body);font-weight:500;font-style:normal;letter-spacing:0}
.wf-testimonials__avatar{border:${HAIR};box-shadow:${OUT_SM}}
.wf-testimonials__name{font-weight:700}
.wf-testimonials__role{color:var(--color-muted)}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{padding:1.75rem;border-radius:var(--radius);box-shadow:${IN}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{${H};font-size:calc(var(--heading-scale) * clamp(1.5rem, 1.2rem + 1vw, 2rem));line-height:1.25}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{color:var(--color-accent)}

.wf-gallery__link{padding:.5rem;background:var(--color-bg);transition:${MOVE}}
.wf-gallery__link:hover{box-shadow:${OUT_SM}}
.wf-gallery__link:active{box-shadow:${IN}}
.wf-gallery__img{box-shadow:${IN_SM};border-radius:calc(var(--radius) - 6px)}
.wf-gallery__caption{color:var(--color-muted)}
.wf-gallery__placeholder{border-radius:var(--radius);background:var(--color-bg);box-shadow:${IN}}
.wf-gallery--grid .wf-gallery__list,.wf-gallery--masonry .wf-gallery__list,.wf-gallery--carousel .wf-gallery__list{gap:1.25rem}
.wf-gallery--masonry .wf-gallery__list{column-gap:1.25rem}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:1.25rem}
.wf-gallery__nav{width:3rem;height:3rem;border:${HAIR};border-radius:50%;background:var(--color-bg);box-shadow:${OUT};color:var(--color-accent);font-weight:700;transition:${MOVE}}
.wf-gallery__nav:hover{box-shadow:${OUT_SM}}
.wf-gallery__nav:active{box-shadow:${IN}}
/* The lightbox stays one colour with the page: raised controls, a pressed plate for the picture. */
.wf-lightbox{background:var(--color-bg);color:var(--color-text);font-family:var(--font-body)}
.wf-lightbox::backdrop{background:var(--color-bg)}
.wf-lightbox__img{padding:.625rem;border:${HAIR};border-radius:var(--radius);background:var(--color-bg);box-shadow:${OUT}}
.wf-lightbox__caption{color:var(--color-text);font-weight:600}
.wf-lightbox__count{color:var(--color-muted);opacity:1}
.wf-lightbox__btn{width:3rem;height:3rem;border:2px solid var(--color-muted);background:var(--color-bg);color:var(--color-accent);box-shadow:${OUT_SM};font-weight:700;transition:${MOVE}}
.wf-lightbox__btn:hover{background:var(--color-bg);box-shadow:${OUT}}
.wf-lightbox__btn:active{box-shadow:${IN_SM}}
.wf-lightbox__btn:focus-visible{outline:${RING};outline-offset:3px}

.wf-cta--banner{background:var(--color-bg);color:var(--color-text)}
.wf-cta--banner .wf-cta__inner{width:calc(100% - 2 * clamp(1.25rem,5vw,3rem));max-width:calc(74rem - 2 * clamp(1.25rem,5vw,3rem));grid-template-columns:minmax(0,1fr);padding:clamp(1.25rem,4vw,2.5rem);border-radius:var(--radius);box-shadow:${IN}}
@media (min-width:900px){.wf-cta--banner .wf-cta__inner{grid-template-columns:minmax(0,1fr) auto}}
.wf-cta__text{color:var(--color-muted)}
.wf-cta--split .wf-cta__inner{padding:clamp(1.5rem,4vw,2.25rem)}

.wf-video__frame{padding:.625rem;background:var(--color-bg)}
.wf-video__poster,.wf-video__preview{border-radius:calc(var(--radius) - 6px)}
.wf-video__play{width:4.25rem;height:4.25rem;border:${HAIR};background:var(--color-bg);box-shadow:${OUT};color:var(--color-accent);transition:${MOVE}}
.wf-video__frame:hover .wf-video__play{box-shadow:${OUT_SM}}
.wf-video__frame:active .wf-video__play{box-shadow:${IN}}
.wf-video__note{color:var(--color-muted);font-weight:600}
.wf-video__poster ~ .wf-video__preview{background:linear-gradient(to top,rgba(0,0,0,.72),transparent 70%)}
.wf-video__poster ~ .wf-video__preview .wf-video__note{color:var(--color-on-scrim)}

.wf-form__form{gap:1.375rem}
.wf-form__label{color:var(--color-text);font-weight:700}
.wf-form__input{min-height:3rem;padding:.75rem 1.125rem;border:${EDGE};border-radius:16px;background:var(--color-bg);box-shadow:${IN};color:var(--color-text);font-weight:500;transition:${MOVE}}
.wf-form__textarea{min-height:9rem}
.wf-form__input::placeholder{color:var(--color-muted);opacity:1}
.wf-form__input:focus-visible{outline:${RING};outline-offset:2px;border-color:var(--color-accent)}
.wf-form__status:not(:empty){padding:.875rem 1.125rem;border:${EDGE};border-radius:16px;box-shadow:${IN_SM};font-weight:600}
.wf-form--split .wf-form__form{padding:1.5rem}

.wf-footer{background:var(--color-bg);color:var(--color-muted);box-shadow:inset 0 8px 8px -6px ${SHADE}}
.wf-footer__links a{color:var(--color-text);font-weight:600;text-decoration-thickness:1px;text-underline-offset:.25em}
.wf-footer__links a:hover{color:var(--color-accent);text-decoration-thickness:2px}
.wf-footer__links a[aria-current="page"]{color:var(--color-accent)}
.wf-footer--columns .wf-footer__text{${H};color:var(--color-text)}

/* The 404 and form-sent CSS comes after the pack, hence main.wf-404. */
main.wf-404 h1{${H}}
main.wf-404 a{padding:.875rem 1.75rem;border:${HAIR};border-radius:99px;background:var(--color-bg);color:var(--color-accent);font-weight:700;text-decoration:none;box-shadow:${OUT}}
main.wf-404 a:hover{box-shadow:${OUT_SM}}
main.wf-404 a:active{box-shadow:${IN}}
`;
