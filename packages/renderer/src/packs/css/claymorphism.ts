// Claymorphism, ported from the Forme atlas demo (demos/claymorphism.html): puffy pastel
// blobs. Every raised thing wears the four-layer clay shadow (--shadow: a warm drop shadow,
// a white highlight and two inset lights), 32px radius, Fredoka headings over Nunito.
// Buttons are coral pills: hover inflates 2-5%, :active squashes to scale(.94) with the
// springy --ease overshoot (the demo's cubic-bezier(.3,1.6,.5,1)). Floating blobs in the
// hero stand in for the demo's .blob shapes.
// Accessibility: clay relief is soft, so inputs and secondary buttons carry a 2px muted
// outline (>= 3:1 on the ground), primary buttons a 2px accent outline, and every control
// has a 3px accent outline on :focus-visible. Colours only through theme variables.

const CLAY = "var(--shadow)";
const CLAY_SM = "6px 6px 12px color-mix(in srgb,var(--color-accent-fill) 30%,transparent),-4px -4px 9px rgba(255,255,255,.85),inset 3px 3px 6px rgba(255,255,255,.7),inset -4px -4px 8px color-mix(in srgb,var(--color-accent-fill) 20%,transparent)";
const SQUASH = "3px 3px 8px color-mix(in srgb,var(--color-accent-fill) 35%,transparent),inset 5px 5px 12px color-mix(in srgb,var(--color-accent-fill) 40%,transparent),inset -3px -3px 8px rgba(255,255,255,.6)";
const WELL = "inset 5px 5px 11px color-mix(in srgb,var(--color-accent-fill) 28%,var(--color-bg)),inset -5px -5px 11px rgba(255,255,255,.85)";
const HAIR = "2px solid color-mix(in srgb,var(--color-muted) 80%,var(--color-bg))"; // control boundary, >= 3:1 on the ground
const EDGE = "2px solid var(--color-muted)";
const RING = "3px solid var(--color-accent)";
const SPRING = "transform var(--dur) var(--ease),box-shadow var(--dur) var(--ease),background-color var(--dur) var(--ease)";
const H = "font-family:var(--font-heading);font-weight:600;letter-spacing:0;line-height:1.05;overflow-wrap:anywhere";
const GRAD = "linear-gradient(145deg,color-mix(in srgb,var(--color-accent-fill) 70%,var(--color-surface)),var(--color-accent-fill))";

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

/** The demo's .clay: a puffy surface plate. */
const PLATES = [
  ".wf-cards--boxed .wf-cards__item",
  ".wf-cards--grid .wf-cards__item",
  ".wf-testimonials--grid .wf-testimonials__item",
  ".wf-cta--split .wf-cta__inner",
  ".wf-form--split .wf-form__form",
];

/** Pictures and frames: the same clay. */
const FRAMED = [".wf-hero__img", ".wf-hero__art", ".wf-text-image__img", ".wf-text-image__art", ".wf-cards__img", ".wf-gallery__link", ".wf-video__frame"];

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
body{font-weight:500;line-height:1.55}
h1,h2,h3{${H}}
${FOCUSABLE.map((s) => `${s}:focus-visible`).join(",")}{outline:${RING};outline-offset:4px}
.wf-eyebrow{color:var(--color-accent);font-weight:800;letter-spacing:.02em}
.wf-prose a{color:var(--color-accent);font-weight:800;text-decoration-thickness:2px;text-underline-offset:.2em}
.wf-prose a:hover{text-decoration-thickness:3px}
.wf-prose strong{font-weight:800}

.wf-btn{min-height:3rem;padding:.875rem 1.875rem;border:${HAIR};border-radius:99px;background:var(--color-surface);color:var(--color-text);box-shadow:${CLAY};font-family:var(--font-heading);font-weight:600;font-size:1.0625rem;letter-spacing:0;text-transform:none;transition:${SPRING}}
.wf-btn--primary{border-color:var(--color-accent);background:${GRAD};color:var(--color-on-accent-fill)}
.wf-btn--secondary{background:var(--color-surface);color:var(--color-text)}
.wf-btn:hover{transform:scale(1.03)}
.wf-btn:active,.wf-btn[aria-pressed="true"]{transform:scale(.94,.9);box-shadow:${SQUASH}}
.wf-btn--primary:hover{background:${GRAD};color:var(--color-on-accent-fill)}
.wf-btn--secondary:hover{background:var(--color-surface);color:var(--color-text)}

.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-bg)}
.wf-bg-accent-soft .wf-cards__item,.wf-bg-accent-soft .wf-testimonials__item{background:var(--color-surface)}

.wf-navbar{background:var(--color-bg);border-bottom:0}
.wf-navbar__inner{min-height:4.75rem}
.wf-navbar__brand{font-family:var(--font-heading);font-size:1.625rem;font-weight:600;letter-spacing:0;color:var(--color-text)}
.wf-navbar__links{gap:.625rem}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{padding:.5rem 1.125rem;margin:0;border:${HAIR};border-radius:99px;background:var(--color-surface);box-shadow:${CLAY_SM};color:var(--color-text);font-size:1rem;font-weight:700;line-height:1.3;text-decoration:none;transition:${SPRING}}
.wf-navbar__links a:hover{transform:scale(1.05);color:var(--color-text)}
.wf-navbar__links a:active{transform:scale(.94)}
.wf-navbar__links a[aria-current="page"]{background:${GRAD};border-color:var(--color-accent);color:var(--color-on-accent-fill)}
.wf-navbar__toggle{min-height:2.75rem;padding:.5rem 1.125rem;border:${HAIR};border-radius:99px;background:var(--color-surface);box-shadow:${CLAY_SM};color:var(--color-text);font-weight:700;transition:${SPRING}}
.wf-navbar__toggle:active,.wf-navbar__menu[open] .wf-navbar__toggle{transform:scale(.94);box-shadow:${SQUASH}}
.wf-navbar__panel{padding-top:1.25rem;padding-bottom:1.75rem;background:var(--color-bg);border-bottom:0;border-radius:0 0 var(--radius) var(--radius);box-shadow:0 16px 24px -12px color-mix(in srgb,var(--color-accent-fill) 45%,transparent)}
.wf-navbar__panel-links{display:grid;gap:.875rem;margin:0 0 1rem}
.wf-navbar__panel-links a{padding:.875rem 1.25rem;border:${HAIR};border-radius:99px;background:var(--color-surface);box-shadow:${CLAY_SM};font-family:var(--font-heading);font-size:1.125rem;font-weight:600;text-align:center;transition:${SPRING}}
.wf-navbar__panel-links a:active{transform:scale(.94)}
.wf-navbar__panel-links a[aria-current="page"]{background:${GRAD};border-color:var(--color-accent);color:var(--color-on-accent-fill)}
@media (min-width:768px){
.wf-navbar__cta{min-height:2.75rem;padding:.5rem 1.25rem}
.wf-navbar--centered .wf-navbar__inner{min-height:5rem}
}

.wf-hero{padding-block:clamp(2rem,5vw,3.5rem)}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.5rem, 1rem + 6vw, 5.25rem));line-height:1}
.wf-hero__subtitle{max-width:38ch;margin-top:1rem;color:var(--color-muted);font-size:1.1875rem}
.wf-hero--centered .wf-hero__subtitle{margin-inline:auto}
.wf-hero__actions{margin-top:1.75rem;gap:1rem}
.wf-hero .wf-btn--primary{min-height:3.5rem;padding:1rem 2.5rem;font-size:1.25rem}
${FRAMED.join(",")}{border-radius:var(--radius);box-shadow:${CLAY}}
.wf-hero__media,.wf-text-image__media{padding:.75rem;border-radius:var(--radius);background:var(--color-surface);box-shadow:${CLAY}}
.wf-hero__media .wf-hero__img,.wf-hero__media .wf-hero__art,.wf-text-image__media .wf-text-image__img,.wf-text-image__media .wf-text-image__art{box-shadow:none;border-radius:calc(var(--radius) - 10px)}
/* Floating blobs: the demo's .blob (50% 45% 55% 50% radius, lilac / mint / peach). */
.wf-hero__shape--a,.wf-hero__shape--b,.wf-hero__shape--c,.wf-hero__shape--d{border-radius:50% 45% 55% 50%;box-shadow:${CLAY};animation:wf-clay-float 7s ease-in-out infinite alternate}
.wf-hero__shape--a{background:var(--color-accent-2)}
.wf-hero__shape--a::before,.wf-hero__shape--c::before,.wf-hero__shape--c::after,.wf-hero__shape--d::before{background:var(--color-surface)}
.wf-hero__shape--b{background:var(--color-x1);animation-delay:-3s}
.wf-hero__shape--c{background:var(--color-accent-fill);animation-delay:-5s}
.wf-hero__shape--d{background:var(--color-accent-2);animation-delay:-2s}
@keyframes wf-clay-float{to{transform:translateY(-14px) rotate(12deg)}}
.wf-hero--fullbleed{min-height:min(70vh,36rem);background:var(--color-bg)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__title{color:var(--color-text)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__subtitle{color:var(--color-muted)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__media{padding:0;background:transparent;box-shadow:none;border-radius:0}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__media::after{background:linear-gradient(to top,rgba(0,0,0,.78),rgba(0,0,0,.42) 75%)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__img{border-radius:0;box-shadow:none}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle,.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial .wf-hero__masthead{border-top:0;border-radius:99px;box-shadow:${WELL}}
.wf-hero--editorial .wf-hero__deck>*+*{border-left:0}
.wf-hero__caption{color:var(--color-muted)}

${SECTION_HEADINGS.join(",")}{${H};font-size:calc(var(--heading-scale) * clamp(1.875rem, 1.2rem + 2.2vw, 3.25rem));margin-bottom:.25rem}
.wf-cards__head,.wf-gallery__head,.wf-video__head{margin-bottom:1.75rem}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:var(--color-muted)}
.wf-text__body,.wf-text-image__body{color:var(--color-text)}
.wf-text__body--editorial>p:first-child::first-letter{color:var(--color-accent)}
.wf-text-image__link{color:var(--color-accent);font-weight:800}
.wf-text-image__shape--a{background:var(--color-accent-2);border-radius:50% 45% 55% 50%;box-shadow:${CLAY}}
.wf-text-image__shape--b{background:var(--color-x1);border-radius:50% 45% 55% 50%;box-shadow:${CLAY}}
.wf-text-image__shape--c{background:var(--color-accent-fill);border-radius:50% 45% 55% 50%;box-shadow:${CLAY}}

${PLATES.join(",")}{padding:1.75rem;border:0;border-radius:var(--radius);background:var(--color-surface);box-shadow:${CLAY};transition:${SPRING}}
.wf-cards__list,.wf-testimonials__list{gap:clamp(1.25rem,3vw,1.75rem)}
.wf-cards__item:hover{transform:scale(1.02)}
.wf-cards__title{${H};font-size:1.625rem;line-height:1.15}
.wf-cards__text{margin-top:.375rem;color:var(--color-muted)}
.wf-cards__link{color:var(--color-accent);font-weight:800}
.wf-cards__img{width:100%;margin:0 0 1rem;border-radius:calc(var(--radius) - 8px);box-shadow:${CLAY_SM}}
.wf-cards--grid .wf-cards__item{padding:.75rem .75rem 1.5rem}
.wf-cards--grid .wf-cards__title,.wf-cards--grid .wf-cards__text,.wf-cards--grid .wf-cards__link{margin-inline:.75rem}
.wf-cards--numbered .wf-cards__item{padding:0 0 0 4.5rem;border-radius:0;background:transparent;box-shadow:none}
.wf-cards--numbered .wf-cards__item:hover{transform:none}
.wf-cards--numbered .wf-cards__item::before{width:3.25rem;height:3.25rem;border:${HAIR};border-radius:50% 40% 55% 45%;background:var(--color-surface);box-shadow:${CLAY_SM};color:var(--color-accent);font-family:var(--font-heading);font-weight:600}

.wf-testimonials__quote{font-family:var(--font-body);font-weight:600;font-style:normal;letter-spacing:0}
.wf-testimonials__avatar{border:${HAIR};box-shadow:${CLAY_SM}}
.wf-testimonials__name{font-weight:800}
.wf-testimonials__role{color:var(--color-muted)}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{padding:2rem;border-radius:var(--radius);background:var(--color-surface);box-shadow:${CLAY}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{${H};font-size:calc(var(--heading-scale) * clamp(1.5rem, 1.2rem + 1vw, 2.125rem));line-height:1.25}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{color:var(--color-accent)}

.wf-gallery__link{padding:.5rem;background:var(--color-surface);transition:${SPRING}}
.wf-gallery__link:hover{transform:scale(1.03)}
.wf-gallery__link:active{transform:scale(.94)}
.wf-gallery__img{box-shadow:none;border-radius:calc(var(--radius) - 8px)}
.wf-gallery__caption{color:var(--color-muted)}
.wf-gallery__placeholder{border-radius:var(--radius);background:var(--color-surface);box-shadow:${WELL}}
.wf-gallery--grid .wf-gallery__list,.wf-gallery--masonry .wf-gallery__list,.wf-gallery--carousel .wf-gallery__list{gap:1.25rem}
.wf-gallery--masonry .wf-gallery__list{column-gap:1.25rem}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:1.25rem}
.wf-gallery__nav{width:3.25rem;height:3.25rem;border:${HAIR};border-radius:50%;background:var(--color-surface);box-shadow:${CLAY_SM};color:var(--color-accent);font-weight:700;transition:${SPRING}}
.wf-gallery__nav:hover{transform:scale(1.08)}
.wf-gallery__nav:active{transform:scale(.94);box-shadow:${SQUASH}}
/* The lightbox: a pastel ground, the picture on a clay plate, clay round controls with a visible outline. */
.wf-lightbox{background:var(--color-bg);color:var(--color-text);font-family:var(--font-body)}
.wf-lightbox::backdrop{background:var(--color-bg)}
.wf-lightbox__img{padding:.75rem;border:${HAIR};border-radius:var(--radius);background:var(--color-surface);box-shadow:${CLAY}}
.wf-lightbox__caption{color:var(--color-text);font-weight:700}
.wf-lightbox__count{color:var(--color-muted);opacity:1}
.wf-lightbox__btn{width:3.25rem;height:3.25rem;border:2px solid var(--color-muted);background:var(--color-surface);color:var(--color-accent);box-shadow:${CLAY_SM};font-weight:700;transition:${SPRING}}
.wf-lightbox__btn:hover{background:var(--color-surface);transform:scale(1.08)}
.wf-lightbox__btn:active{transform:scale(.94);box-shadow:${SQUASH}}
.wf-lightbox__btn:focus-visible{outline:${RING};outline-offset:3px}

.wf-cta--banner{background:var(--color-bg);color:var(--color-text)}
.wf-cta--banner .wf-cta__inner{width:calc(100% - 2 * clamp(1.25rem,5vw,3rem));max-width:calc(74rem - 2 * clamp(1.25rem,5vw,3rem));grid-template-columns:minmax(0,1fr);padding:clamp(1.5rem,4vw,2.75rem);border-radius:var(--radius);background:var(--color-surface);box-shadow:${CLAY}}
@media (min-width:900px){.wf-cta--banner .wf-cta__inner{grid-template-columns:minmax(0,1fr) auto}}
.wf-cta--split .wf-cta__inner{padding:clamp(1.5rem,4vw,2.25rem)}

.wf-video__frame{padding:.75rem;background:var(--color-surface)}
.wf-video__poster,.wf-video__preview{border-radius:calc(var(--radius) - 10px)}
.wf-video__play{width:4.5rem;height:4.5rem;border:2px solid var(--color-accent);background:${GRAD};color:var(--color-on-accent-fill);box-shadow:${CLAY};transition:${SPRING}}
.wf-video__frame:hover .wf-video__play{transform:scale(1.08)}
.wf-video__frame:active .wf-video__play{transform:scale(.94);box-shadow:${SQUASH}}
.wf-video__note{color:var(--color-muted);font-weight:700}
.wf-video__poster ~ .wf-video__preview{background:linear-gradient(to top,rgba(0,0,0,.72),transparent 70%)}
.wf-video__poster ~ .wf-video__preview .wf-video__note{color:var(--color-on-scrim)}

.wf-form__form{gap:1.375rem}
.wf-form__label{color:var(--color-text);font-weight:800}
.wf-form__input{min-height:3.25rem;padding:.75rem 1.25rem;border:${EDGE};border-radius:20px;background:var(--color-surface);box-shadow:${WELL};color:var(--color-text);font-weight:600;transition:${SPRING}}
.wf-form__textarea{min-height:9rem}
.wf-form__input::placeholder{color:var(--color-muted);opacity:1}
.wf-form__input:focus-visible{outline:${RING};outline-offset:2px;border-color:var(--color-accent)}
.wf-form__status:not(:empty){padding:.875rem 1.25rem;border:${EDGE};border-radius:20px;background:var(--color-surface);box-shadow:${CLAY_SM};font-weight:700}
.wf-form--split .wf-form__form{padding:1.75rem}

.wf-footer{background:var(--color-surface);color:var(--color-muted);border-radius:var(--radius) var(--radius) 0 0;box-shadow:0 -10px 24px -10px color-mix(in srgb,var(--color-accent-fill) 35%,transparent)}
.wf-footer__links a{color:var(--color-text);font-weight:700;text-decoration-thickness:1px;text-underline-offset:.25em}
.wf-footer__links a:hover{color:var(--color-accent);text-decoration-thickness:2px}
.wf-footer__links a[aria-current="page"]{color:var(--color-accent)}
.wf-footer--columns .wf-footer__text{${H};color:var(--color-text)}

/* The 404 and form-sent CSS comes after the pack, hence main.wf-404. */
main.wf-404 h1{${H}}
main.wf-404 a{padding:.875rem 1.875rem;border:2px solid var(--color-accent);border-radius:99px;background:${GRAD};color:var(--color-on-accent-fill);font-family:var(--font-heading);font-weight:600;text-decoration:none;box-shadow:${CLAY};transition:${SPRING}}
main.wf-404 a:hover{transform:scale(1.03)}
main.wf-404 a:active{transform:scale(.94,.9);box-shadow:${SQUASH}}
`;
