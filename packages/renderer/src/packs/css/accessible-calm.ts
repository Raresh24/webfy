// Accessible Calm, ported from the Forme atlas demo (demos/accessible-calm.html):
// warm paper ground, one centred 680px column, Atkinson Hyperlegible at 18px with
// a 1.7 line height, 700 headings at a modest size, flat surfaces with 2px dark
// borders and a 12px radius, no shadows and no texture. Every control (buttons,
// navigation links, form fields, toggles, carousel and lightbox buttons) is at
// least 48px tall; links in running text are always underlined; every interactive
// element shows a 3px high-contrast focus ring with an offset; labels sit above
// their fields. Hover changes colour only, in 150ms (--dur/--ease); nothing moves.
// Colours only through theme variables, plus black rgba for the image scrim.

const LINE = "2px solid var(--color-border)"; // the demo's 2px solid #1F2933
const RULE = "2px solid color-mix(in srgb,var(--color-text) 15%,transparent)"; // section dividers
const RING = "3px solid var(--color-accent-2)"; // the demo's focus ring (.sum:focus)
const OFFSET = "3px";
const TARGET = "3rem"; // 48px minimum target
const COL = "42.5rem"; // the demo's 680px column
const GUTTER = "var(--ac-gutter)";
const FADE = "background-color var(--dur) var(--ease),color var(--dur) var(--ease),border-color var(--dur) var(--ease),filter var(--dur) var(--ease)";
const H = "font-family:var(--font-heading);font-weight:700;letter-spacing:0;line-height:1.2;text-transform:none";
// Always-underlined link: thick enough to see, offset clear of descenders.
const LINK = "text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:.2em";
// A small outlined control, like the demo's header buttons (.btn.o.s).
const OUTLINED = `display:inline-flex;align-items:center;justify-content:center;min-height:${TARGET};padding:.5rem 1rem;border:${LINE};border-radius:var(--radius-control);background:var(--color-surface);color:var(--color-text);font-family:var(--font-body);font-weight:700;text-decoration:none;transition:${FADE}`;
// Selected / current state of a control (.grp button[aria-pressed=true]).
const PRESSED = "background:var(--color-text);border-color:var(--color-text);color:var(--color-bg)";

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

/** Flat surfaces with a visible 2px border and the 12px radius (the demo's .rc / details / input). */
const BOXES = [
  ".wf-cards--boxed .wf-cards__item",
  ".wf-testimonials--grid .wf-testimonials__item",
  ".wf-cta--split .wf-cta__inner",
  ".wf-form--split .wf-form__form",
];

/** Pictures and frames: drawn with the same 2px line. */
const FRAMED = [
  ".wf-hero__img",
  ".wf-hero__art",
  ".wf-text-image__img",
  ".wf-text-image__art",
  ".wf-cards--grid .wf-cards__img",
  ".wf-cards--numbered .wf-cards__img",
  ".wf-gallery__link",
  ".wf-video__frame",
];

/** Sections that paint their own band and so take no divider above or below. */
const BANDS = ".wf-navbar,.wf-footer,.wf-hero--fullbleed,.wf-cta--banner,.wf-bg-surface,.wf-bg-accent-soft";

/** Everything a keyboard can reach gets the same ring. */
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
  ".wf-form__form .wf-btn",
  ".wf-gallery__nav",
  ".wf-lightbox__btn",
  ".wf-navbar__toggle",
];

export const CSS = `
body{--ac-gutter:clamp(1rem,4vw,1.375rem);--space-section:clamp(2.25rem,5vw,3.25rem);--space-gap:clamp(1.5rem,4vw,2rem);font-size:1.125rem;line-height:1.7}
h1,h2,h3{${H};text-wrap:balance}
${FOCUSABLE.map((s) => `${s}:focus-visible`).join(",")}{outline:${RING};outline-offset:${OFFSET}}
.wf-container{max-width:calc(${COL} + 2 * ${GUTTER});padding-inline:${GUTTER}}
.wf-eyebrow{color:var(--color-accent);font-size:1rem;font-weight:700;letter-spacing:0;text-transform:none}
.wf-prose a{color:var(--color-accent-2);${LINK};transition:${FADE}}
.wf-prose a:hover{color:var(--color-text);text-decoration-thickness:3px}
.wf-prose strong{font-weight:700}
.wf-prose em{font-style:normal;font-weight:700}

.wf-btn{min-height:${TARGET};padding:.75rem 1.375rem;border:${LINE};border-radius:var(--radius-control);font-family:var(--font-body);font-size:1.125rem;font-weight:700;line-height:1.2;letter-spacing:0;text-transform:none;box-shadow:none;transition:${FADE}}
.wf-btn--primary{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-btn--secondary{background:var(--color-surface);color:var(--color-text);box-shadow:none}
.wf-btn--primary:hover,.wf-btn--secondary:hover{filter:brightness(1.12)}
.wf-btn--primary:hover{background:var(--color-accent-fill)}
.wf-btn--secondary:hover{background:var(--color-surface)}
.wf-btn:active{filter:brightness(.94)}

.wf-bg-surface{background:var(--color-surface);border-block:${LINE}}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft);border-block:${LINE}}

.wf-section:not(${BANDS})+.wf-section:not(${BANDS}){padding-top:0}
.wf-section:not(${BANDS})+.wf-section:not(${BANDS})::before{content:"";display:block;width:min(${COL},100% - 2 * ${GUTTER});margin:0 auto var(--space-section);border-top:${RULE}}

.wf-navbar{background:var(--color-surface);border-bottom:${LINE}}
.wf-navbar__inner,.wf-navbar--centered .wf-navbar__inner{max-width:none;min-height:4.75rem;gap:.75rem;padding:1rem 1.5rem}
.wf-navbar__brand,.wf-navbar--centered .wf-navbar__brand{display:inline-flex;align-items:center;min-height:${TARGET};font-family:var(--font-body);font-weight:700;font-size:1.25rem;letter-spacing:0;line-height:1.2;color:var(--color-text)}
.wf-navbar__brand:hover{${LINK}}
.wf-navbar__links{gap:.75rem}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{${OUTLINED};margin:0;font-size:1.125rem;line-height:1.2}
.wf-navbar__links a:hover{${LINK}}
.wf-navbar__links a[aria-current="page"]{${PRESSED};text-decoration:none}
.wf-navbar__toggle{${OUTLINED};gap:.625rem;padding:.5rem 1rem;font-size:1.125rem}
.wf-navbar__toggle:hover{background:var(--color-bg)}
.wf-navbar__menu[open] .wf-navbar__toggle{${PRESSED}}
.wf-navbar__icon,.wf-navbar__icon::before,.wf-navbar__icon::after{transition:none}
.wf-navbar__panel{padding:1rem ${GUTTER} 1.5rem;background:var(--color-surface);border-bottom:${LINE}}
.wf-navbar__panel-links{display:grid;gap:.625rem;margin:0 0 1rem}
.wf-navbar__panel-links a{${OUTLINED};display:flex;justify-content:flex-start;padding:.625rem 1rem;font-size:1.125rem;letter-spacing:0}
.wf-navbar__panel-links a:hover{${LINK}}
.wf-navbar__panel-links a[aria-current="page"]{${PRESSED};text-decoration:none}
@media (min-width:768px){
.wf-navbar__cta{min-height:${TARGET};padding:.5rem 1.25rem;font-size:1.125rem}
.wf-navbar--simple .wf-navbar__nav{margin-right:.75rem}
.wf-navbar--centered .wf-navbar__inner{min-height:4.75rem}
.wf-navbar--centered .wf-navbar__links a{margin-right:.75rem}
}

.wf-hero{padding-block:clamp(2.5rem,5vw,3.5rem)}
.wf-hero__inner,.wf-hero--split .wf-hero__inner{grid-template-columns:minmax(0,1fr)}
.wf-hero__content{max-width:none}
.wf-hero__eyebrow{margin-bottom:.75rem}
.wf-hero__title{max-width:18ch;font-size:calc(var(--heading-scale) * clamp(2.25rem, 1.85rem + 1.4vw, 2.75rem));line-height:1.2}
.wf-hero__subtitle{max-width:none;margin-top:1rem;color:var(--color-text);font-size:1.125rem;line-height:1.7}
.wf-hero__actions{gap:.75rem;margin-top:1.5rem}
.wf-hero--split .wf-hero__media,.wf-hero--centered .wf-hero__media{aspect-ratio:3/2;margin-top:.5rem}
.wf-hero__art{border:${LINE}}
.wf-hero__shape--a{background:var(--color-accent-soft)}
.wf-hero__shape--a::before{background:var(--color-accent-fill)}
.wf-hero__shape--b,.wf-hero__shape--d::before{background:var(--color-accent-2)}
.wf-hero__shape--c::before{background:var(--color-accent-soft)}
.wf-hero__shape--c::after{background:var(--color-accent-fill)}
.wf-hero--centered .wf-hero__title{margin-inline:auto}
.wf-hero--fullbleed{min-height:min(70vh,36rem);padding-block:clamp(2.5rem,6vw,4rem)}
.wf-hero--fullbleed .wf-hero__inner{max-width:calc(${COL} + 2 * ${GUTTER})}
.wf-hero--fullbleed:not(.wf-hero--with-image){background:var(--color-surface);color:var(--color-text);border-block:${LINE}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-eyebrow{color:var(--color-accent)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__media::after{background:linear-gradient(to top,rgba(0,0,0,.82),rgba(0,0,0,.45) 75%)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary{border-color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial .wf-hero__masthead{border-top:${RULE}}
.wf-hero--editorial .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.25rem, 1.85rem + 1.4vw, 2.75rem));line-height:1.2}
.wf-hero--editorial .wf-hero__img{border:${LINE};border-radius:var(--radius)}
.wf-hero__caption{color:var(--color-muted);font-size:1rem}
@media (min-width:900px){
.wf-hero--split .wf-hero__inner{grid-template-columns:minmax(0,1fr)}
.wf-hero--split .wf-hero__media,.wf-hero--centered .wf-hero__media{aspect-ratio:3/2}
.wf-hero--editorial .wf-hero__deck{grid-template-columns:minmax(0,1fr)}
.wf-hero--editorial .wf-hero__deck>*+*{padding-left:0;border-left:0}
.wf-hero--editorial .wf-hero__deck>:only-child.wf-hero__subtitle{column-count:1}
}
${FRAMED.join(",")}{border:${LINE};border-radius:var(--radius)}

${SECTION_HEADINGS.join(",")}{${H};max-width:none;font-size:calc(var(--heading-scale) * clamp(1.625rem, 1.45rem + .7vw, 1.875rem))}
.wf-cards__head,.wf-gallery__head,.wf-video__head{max-width:none;margin-bottom:1.5rem}
.wf-testimonials__heading{margin-bottom:1.5rem}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{margin-top:.75rem;color:var(--color-text);font-size:1.125rem;line-height:1.7}
.wf-text__inner{gap:1rem}
.wf-text__body,.wf-text-image__body{max-width:none;font-size:1.125rem;line-height:1.7}
.wf-text__body--editorial>p:first-child::first-letter{float:none;margin:0;color:inherit;font:inherit;font-weight:700;line-height:inherit}
@media (min-width:900px){
.wf-text--two-column .wf-text__inner{grid-template-columns:minmax(0,1fr)}
.wf-text--two-column .wf-text__body{grid-column:1;padding-top:0}
.wf-text__body--editorial{column-count:1}
}

.wf-text-image__inner{gap:1.5rem}
.wf-text-image__content{max-width:none}
.wf-text-image__body{margin-top:1rem}
.wf-text-image__link{margin-top:1.5rem}
.wf-text-image__media{aspect-ratio:3/2}
.wf-text-image__art{border:${LINE}}
.wf-text-image__shape--a{background:var(--color-accent-fill)}
.wf-text-image__shape--b{background:var(--color-accent-2)}
.wf-text-image__shape--c{background:var(--color-accent-soft)}
@media (min-width:900px){
.wf-text-image__inner{grid-template-columns:minmax(0,1fr)}
.wf-text-image__media{aspect-ratio:3/2}
}

${BOXES.join(",")}{padding:1rem 1.25rem 1.125rem;border:${LINE};border-radius:var(--radius);background:var(--color-surface)}
.wf-cards__list,.wf-testimonials__list{gap:.75rem}
.wf-cards__title{${H};font-family:var(--font-body);font-size:1.125rem;line-height:1.4}
.wf-cards__text{margin-top:.25rem;color:var(--color-muted);font-size:1rem;font-weight:700;line-height:1.6}
.wf-cards__link{display:inline-flex;align-items:center;min-height:${TARGET};margin-top:.25rem;align-self:flex-start;color:var(--color-accent-2);font-weight:700;${LINK};transition:${FADE}}
.wf-cards__link:hover{color:var(--color-text);text-decoration-thickness:3px}
.wf-cards--boxed .wf-cards__img{width:calc(100% + 2.5rem);margin:-1rem -1.25rem 1rem;aspect-ratio:21/9;border-bottom:${LINE};border-radius:calc(var(--radius) - 2px) calc(var(--radius) - 2px) 0 0}
.wf-cards--grid .wf-cards__item{padding-top:1rem;border-top:${LINE}}
.wf-cards--grid .wf-cards__img{margin:0 0 1rem}
.wf-cards--numbered .wf-cards__list{gap:1.25rem}
.wf-cards--numbered .wf-cards__item{padding-left:4rem}
.wf-cards--numbered .wf-cards__item::before{width:${TARGET};height:${TARGET};border:${LINE};border-radius:var(--radius-control);background:var(--color-surface);color:var(--color-text);font-family:var(--font-body);font-weight:700;font-size:1.125rem}
.wf-cards--numbered .wf-cards__title{padding-top:.625rem}
@media (min-width:720px){
.wf-cards--grid .wf-cards__list{grid-template-columns:repeat(3,minmax(0,1fr));gap:1.25rem}
.wf-cards--grid .wf-cards__list--2{grid-template-columns:repeat(2,minmax(0,1fr))}
}
.wf-cards--boxed .wf-cards__list,.wf-cards--numbered .wf-cards__list,.wf-cards__list.wf-cards__list--1{grid-template-columns:minmax(0,1fr)}

.wf-testimonials__item{gap:1rem}
.wf-testimonials__quote{font-family:var(--font-body);font-weight:400;font-style:normal;font-size:1.125rem;letter-spacing:0;line-height:1.7}
.wf-testimonials__avatar{width:${TARGET};height:${TARGET};border:${LINE}}
.wf-testimonials__name{font-weight:700}
.wf-testimonials__role{color:var(--color-muted);font-size:1rem;font-weight:700}
.wf-testimonials--grid .wf-testimonials__list,.wf-testimonials--grid .wf-testimonials__list--2,.wf-testimonials--spotlight .wf-testimonials__list{grid-template-columns:minmax(0,1fr)}
.wf-testimonials--spotlight .wf-testimonials__list{gap:1.5rem}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{max-width:none}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{${H};font-size:calc(var(--heading-scale) * clamp(1.5rem, 1.3rem + .8vw, 1.875rem));line-height:1.35}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{content:"\\201C";content:"\\201C"/"";display:inline;height:auto;color:var(--color-accent);font-size:1em;line-height:inherit}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding-top:1rem;border-top:${RULE}}
@media (min-width:720px){
.wf-testimonials--grid .wf-testimonials__list,.wf-testimonials--spotlight .wf-testimonials__list{grid-template-columns:minmax(0,1fr)}
}
@media (min-width:900px){
.wf-testimonials--grid .wf-testimonials__list,.wf-testimonials--grid .wf-testimonials__list--2{grid-template-columns:minmax(0,1fr)}
}

.wf-gallery__link{background:var(--color-surface);transition:${FADE}}
.wf-gallery__link:hover{border-color:var(--color-accent-fill)}
.wf-gallery__caption{margin-top:.375rem;color:var(--color-muted);font-size:1rem;font-weight:700}
.wf-gallery__placeholder{border:2px dashed var(--color-border);border-radius:var(--radius)}
.wf-gallery--grid .wf-gallery__list{grid-template-columns:repeat(2,minmax(0,1fr));gap:.75rem}
.wf-gallery--masonry .wf-gallery__list{columns:2;column-gap:.75rem}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:.75rem}
.wf-gallery--carousel .wf-gallery__list{gap:.75rem}
.wf-gallery__nav{width:${TARGET};height:${TARGET};border:${LINE};border-radius:var(--radius-control);background:var(--color-surface);color:var(--color-text);font-family:var(--font-body);font-weight:700;font-size:1.5rem;transition:${FADE}}
.wf-gallery__nav:hover{${PRESSED}}
.wf-lightbox{background:var(--color-bg);color:var(--color-text);font-family:var(--font-body)}
.wf-lightbox::backdrop{background:var(--color-bg)}
.wf-lightbox__img{border:${LINE};border-radius:var(--radius);background:var(--color-surface)}
.wf-lightbox__caption{color:var(--color-text);font-size:1.125rem;font-weight:700}
.wf-lightbox__count{color:var(--color-text);font-size:1rem;opacity:1}
.wf-lightbox__btn{width:${TARGET};height:${TARGET};border:${LINE};border-radius:var(--radius-control);background:var(--color-surface);color:var(--color-text);font-family:var(--font-body);font-weight:700;font-size:1.5rem;transition:${FADE}}
.wf-lightbox__btn:hover{${PRESSED}}
@media (min-width:900px){
.wf-gallery--grid .wf-gallery__list{grid-template-columns:repeat(3,minmax(0,1fr))}
.wf-gallery--carousel .wf-gallery__item{flex-basis:60%}
}

.wf-cta__inner{gap:1.25rem}
.wf-cta--banner{--color-accent-2:var(--color-on-accent-fill);background:var(--color-accent-fill);color:var(--color-on-accent-fill);border-block:${LINE}}
.wf-cta--banner .wf-cta__text{color:inherit}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:var(--color-surface);color:var(--color-text)}
.wf-cta--banner .wf-btn--secondary{border-color:var(--color-on-accent-fill);background:transparent;color:inherit}
.wf-cta--banner :focus-visible{outline-color:var(--color-on-accent-fill)}
.wf-cta--split .wf-cta__inner{width:calc(100% - 2 * ${GUTTER});max-width:${COL};padding:clamp(1.25rem,4vw,1.75rem)}
.wf-cta--centered .wf-cta__heading{max-width:24ch}
@media (min-width:900px){
.wf-cta--banner .wf-cta__inner,.wf-cta--split .wf-cta__inner{grid-template-columns:minmax(0,1fr)}
}

.wf-video__frame{background:var(--color-surface)}
.wf-video--contained .wf-video__inner{max-width:calc(${COL} + 2 * ${GUTTER})}
.wf-video--contained .wf-video__head{text-align:left}
.wf-video__play{width:auto;height:auto;min-height:${TARGET};gap:.5rem;padding:.625rem 1.25rem;border:${LINE};border-radius:var(--radius-control);background:var(--color-accent-fill);color:var(--color-on-accent-fill);transition:${FADE}}
.wf-video__play svg{width:1.125rem;height:1.125rem;margin:0}
.wf-video__play{display:inline-flex;align-items:center}
.wf-video__frame:hover .wf-video__play{filter:brightness(1.12)}
.wf-video__note{color:var(--color-text);font-size:1rem;font-weight:700}
.wf-video__poster ~ .wf-video__preview{background:linear-gradient(to top,rgba(0,0,0,.75),transparent 70%)}
.wf-video__poster ~ .wf-video__preview .wf-video__note{color:var(--color-on-scrim)}
@media (min-width:900px){
.wf-video--split .wf-video__inner{grid-template-columns:minmax(0,1fr)}
}

.wf-form__inner{gap:1.5rem}
.wf-form__form{gap:1.375rem;max-width:none}
.wf-form__row{gap:.375rem}
.wf-form__label{display:block;color:var(--color-text);font-size:1.125rem;font-weight:700;line-height:1.4}
.wf-form__input{min-height:${TARGET};padding:.75rem .875rem;border:${LINE};border-radius:var(--radius-control);background:var(--color-surface);color:var(--color-text);font-size:1.125rem;line-height:1.5;transition:${FADE}}
.wf-form__textarea{min-height:9rem}
.wf-form__input::placeholder{color:var(--color-muted);opacity:1}
.wf-form__input:hover{background:var(--color-bg)}
.wf-form__input:focus-visible{border-color:var(--color-text);background:var(--color-surface)}
.wf-form__form .wf-btn{min-height:${TARGET}}
.wf-form__status{font-weight:700}
.wf-form__status:empty{min-height:0}
.wf-form__status:not(:empty){padding:.875rem 1.125rem;border:2px solid var(--color-accent-fill);border-radius:var(--radius);background:var(--color-surface)}
.wf-form--split .wf-form__form{padding:1.25rem}
@media (min-width:768px){
.wf-form--split .wf-form__inner{grid-template-columns:minmax(0,1fr)}
}

.wf-footer{background:var(--color-surface);color:var(--color-text);border-top:${LINE};font-size:1rem}
.wf-footer__links{gap:.25rem 1.5rem}
.wf-footer__links a{display:inline-flex;align-items:center;min-height:${TARGET};color:var(--color-accent-2);font-weight:700;${LINK};transition:${FADE}}
.wf-footer__links a:hover{color:var(--color-text);text-decoration-thickness:3px}
.wf-footer__links a[aria-current="page"]{color:var(--color-text)}
.wf-footer--columns{padding-block:clamp(2.5rem,6vw,3.5rem)}
.wf-footer--columns .wf-footer__inner{gap:1.5rem}
.wf-footer--columns .wf-footer__text{${H};font-size:calc(var(--heading-scale) * clamp(1.5rem, 1.35rem + .6vw, 1.75rem))}
.wf-footer--columns .wf-footer__links{gap:0 2rem;font-size:1.0625rem}

main.wf-404{gap:1.5rem;padding:2rem ${GUTTER}}
main.wf-404 h1{${H};max-width:18ch;font-size:clamp(2.25rem,1.85rem + 1.4vw,2.75rem)}
main.wf-404 a{display:inline-flex;align-items:center;min-height:${TARGET};padding:.75rem 1.375rem;border:${LINE};border-radius:var(--radius-control);background:var(--color-accent-fill);color:var(--color-on-accent-fill);font-weight:700;text-decoration:none;transition:${FADE}}
main.wf-404 a:hover{filter:brightness(1.12)}
main.wf-404 a:focus-visible{outline:${RING};outline-offset:${OFFSET}}

@media (max-width:767px){
.wf-navbar__inner{padding:.75rem ${GUTTER}}
.wf-hero__actions .wf-btn,.wf-cta__actions .wf-btn,.wf-form__form .wf-btn{width:100%}
}
`;
