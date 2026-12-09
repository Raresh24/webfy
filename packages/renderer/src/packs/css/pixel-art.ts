// Pixel Art, ported from the Forme atlas demo (demos/pixel-art.html): an 8-bit game interface.
// Dark ground with the demo's 16px checkerboard (two 45deg gradients at 3% white), Press Start 2P
// uppercase titles (yellow, with a hard black drop and a red offset) and Pixelify Sans body,
// every panel a "px" box: 4px light border (var(--border)) and a hard 4px black shadow
// (var(--shadow)), dialog-box panels (black fill, cyan offset shadow, blinking ▼), buttons that
// invert in 4 steps on hover and sink 4px on press (the shadow goes away as the box moves), a black
// HUD bar as navbar, XP-bar style accents, square corners everywhere (radius 0) and
// image-rendering:pixelated on every image. All motion is steps() (the demo's steps(4)).
// Colours only through theme variables plus black/white rgba. Yellow (--color-accent) is the
// text ink on the dark ground; raw inks (--color-accent-fill, --color-accent-2, --color-x1,
// --color-x2) are used only for fills, borders, shadows and bars, except the cyan dialog shadow.
// Press Start 2P is very wide: sizes are small and long words break (overflow-wrap:anywhere).

const YEL = "var(--color-accent-fill)";
const CYAN = "var(--color-accent-2)";
const RED = "var(--color-x1)";
const GREEN = "var(--color-x2)";
const INK = "var(--color-text)";
const BORDER = "4px solid var(--color-text)";
const SHADOW = "4px 4px 0 rgba(0,0,0,.95)";
const BLACK = "rgba(0,0,0,.94)";
const mix = (c: string, a: number) => `color-mix(in srgb,${c} ${a}%,transparent)`;
const STEP = "steps(4,end)";
const MOVE = `background-color var(--dur) ${STEP},color var(--dur) ${STEP},border-color var(--dur) ${STEP}`;
const H = "font-family:var(--font-heading);font-weight:400;text-transform:uppercase;line-height:1.5;overflow-wrap:anywhere";
const PX = `border:${BORDER};background:var(--color-surface);box-shadow:${SHADOW}`;
// 16px checkerboard of the demo (two 45deg gradients, the second shifted by 8px).
const CHECK = "linear-gradient(45deg,rgba(255,255,255,.03) 25%,transparent 25% 75%,rgba(255,255,255,.03) 75%),linear-gradient(45deg,rgba(255,255,255,.03) 25%,transparent 25% 75%,rgba(255,255,255,.03) 75%)";
// XP bar fill: 8px green blocks with a 2px gap.
const XP = `repeating-linear-gradient(90deg,${GREEN} 0 8px,color-mix(in srgb,${GREEN} 65%,var(--color-bg)) 8px 10px)`;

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

const PANELS = [
  ".wf-cards--boxed .wf-cards__item",
  ".wf-testimonials--grid .wf-testimonials__item",
  ".wf-cta--split .wf-cta__inner",
  ".wf-form--split .wf-form__form",
  ".wf-testimonials--spotlight .wf-testimonials__item:first-child",
];

const FRAMES = [".wf-text-image__media", ".wf-video__frame", ".wf-hero--split .wf-hero__media", ".wf-hero--centered .wf-hero__media"];

const IMAGES = [
  ".wf-hero__img",
  ".wf-text-image__img",
  ".wf-cards__img",
  ".wf-gallery__img",
  ".wf-lightbox__img",
  ".wf-testimonials__avatar",
  ".wf-video__poster",
  ".wf-hero--editorial img",
];

export const CSS = `
body{background-color:var(--color-bg);background-image:${CHECK};background-size:16px 16px;background-position:0 0,8px 8px;color:var(--color-text);line-height:1.7;overflow-x:clip}
img,svg,canvas,video{image-rendering:pixelated}
${IMAGES.join(",")}{image-rendering:pixelated;border-radius:0}
::selection{background:${YEL};color:var(--color-on-accent-fill)}
h1,h2,h3{${H}}
:focus-visible{outline:4px solid ${CYAN};outline-offset:2px}
.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
@keyframes wf-px-blink{50%{opacity:0}}
.wf-eyebrow{font-family:var(--font-heading);font-size:.625rem;font-weight:400;letter-spacing:.08em;text-transform:uppercase;line-height:1.8;color:var(--color-accent);overflow-wrap:anywhere}
.wf-eyebrow::before{content:"\\25B6\\00a0";content:"\\25B6\\00a0"/""}
.wf-prose a{color:var(--color-accent);text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:.25em}
.wf-prose a:hover{background:${YEL};color:var(--color-on-accent-fill);text-decoration:none}
.wf-prose strong{color:var(--color-accent);font-weight:400}

/* Buttons: the demo's .btn. Pressed = the box moves 4px onto its shadow, which disappears ("sinks"). */
.wf-btn{min-height:2.75rem;padding:.75rem 1.125rem;border:${BORDER};border-radius:0;background:var(--color-surface);color:var(--color-text);font-family:var(--font-heading);font-size:.75rem;font-weight:400;line-height:1.5;letter-spacing:0;text-transform:uppercase;box-shadow:${SHADOW};overflow-wrap:anywhere;transition:${MOVE}}
.wf-btn--primary,.wf-btn--secondary{background:var(--color-surface);color:var(--color-text);box-shadow:${SHADOW}}
.wf-btn--secondary{background:${RED};color:var(--color-on-scrim)}
.wf-btn--primary::before{content:"\\25B6\\00a0";content:"\\25B6\\00a0"/"";font-size:.625rem}
.wf-btn:hover,.wf-btn:focus-visible,.wf-btn--primary:hover,.wf-btn--primary:focus-visible,.wf-btn--secondary:hover,.wf-btn--secondary:focus-visible{background:${YEL};color:var(--color-on-accent-fill)}
.wf-btn:focus-visible{outline:4px solid ${CYAN};outline-offset:2px}
.wf-btn:active,.wf-btn--primary:active,.wf-btn--secondary:active{background:${YEL};color:var(--color-on-accent-fill);transform:translate(4px,4px);box-shadow:0 0 0 rgba(0,0,0,.95)}
.wf-bg-accent-soft .wf-btn--secondary{background:var(--color-surface);color:var(--color-text)}

/* Navbar: the demo's black HUD bar with a 4px light rule under it. */
.wf-navbar{background:${BLACK};border-bottom:${BORDER};position:sticky;top:0;z-index:20}
html{scroll-padding-top:5rem}
.wf-navbar__inner{min-height:3.25rem}
.wf-navbar__brand{${H};font-size:.75rem;color:var(--color-accent);letter-spacing:.04em}
.wf-navbar__brand::before{content:"";display:inline-block;width:.625rem;height:.625rem;margin-right:.5rem;background:${YEL};animation:wf-px-blink 1s steps(2) infinite}
.wf-navbar__links a{padding:.5rem .625rem;border-radius:0;color:var(--color-text);font-family:var(--font-heading);font-size:.625rem;line-height:1.5;text-transform:uppercase;transition:${MOVE}}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{color:var(--color-accent-2);text-decoration:none}
.wf-navbar__cta{min-height:0;padding:.5rem .75rem;font-size:.625rem;box-shadow:3px 3px 0 rgba(0,0,0,.95)}
.wf-navbar__toggle{border:${BORDER};border-radius:0;background:var(--color-surface);color:var(--color-text);font-family:var(--font-heading);font-size:.625rem;text-transform:uppercase;box-shadow:3px 3px 0 rgba(0,0,0,.95)}
.wf-navbar__icon,.wf-navbar__icon::before,.wf-navbar__icon::after{transition:none;border-radius:0}
.wf-navbar__menu[open] .wf-navbar__toggle{background:${YEL};color:var(--color-on-accent-fill)}
.wf-navbar__panel{background:${BLACK};border-bottom:${BORDER};box-shadow:${SHADOW}}
.wf-navbar__panel-links a{font-family:var(--font-heading);font-size:.75rem;line-height:1.6;text-transform:uppercase;letter-spacing:0;border-bottom:2px dashed ${mix(INK, 35)};color:var(--color-text);transition:${MOVE}}
.wf-navbar__panel-links a::before{content:"\\25B6\\00a0";content:"\\25B6\\00a0"/"";font-size:.625rem;color:var(--color-accent)}
.wf-navbar__panel-links a:hover,.wf-navbar__panel-links a[aria-current="page"]{color:var(--color-accent-2)}

/* Hero: "PRESS START": yellow title, hard black drop and a red offset, the blinking cursor. */
.wf-hero{position:relative;overflow:clip}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.25rem, .5rem + 3.6vw, 3.25rem));line-height:1.5;color:var(--color-accent);text-shadow:4px 4px 0 rgba(0,0,0,.95),-2px 0 0 ${RED};overflow-wrap:anywhere}
.wf-hero__title::after,main.wf-404 h1::after{content:"_";margin-left:.25em;animation:wf-px-blink 1s steps(2) infinite}
.wf-hero__subtitle{color:var(--color-muted);font-size:1.0625rem;line-height:1.8}
.wf-hero__actions{gap:1rem}
.wf-hero--split .wf-hero__media,.wf-hero--centered .wf-hero__media{${PX};padding:8px;overflow:hidden}
.wf-hero__art{border-radius:0}
.wf-hero__shape--a{background:${YEL}}
.wf-hero__shape--a::before{background:${RED}}
.wf-hero__shape--b{background:${CYAN}}
.wf-hero__shape--c::before{background:${GREEN}}
.wf-hero__shape--c::after{background:${YEL}}
.wf-hero__shape--d::before{background:${RED}}
.wf-hero--fullbleed{background:transparent;color:var(--color-text)}
.wf-hero--fullbleed .wf-eyebrow{color:var(--color-accent)}
.wf-hero--fullbleed .wf-hero__subtitle{color:var(--color-muted)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:active{background:var(--color-surface);color:var(--color-text)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:focus-visible,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:active{background:${YEL};color:var(--color-on-accent-fill)}
.wf-hero--fullbleed.wf-hero--with-image{background:var(--color-bg);color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__title{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__media::after{background:linear-gradient(to top,var(--color-scrim),transparent 70%),linear-gradient(var(--color-scrim),var(--color-scrim))}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle,.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn{color:var(--color-text);background:var(--color-surface)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn:hover,.wf-hero--fullbleed.wf-hero--with-image .wf-btn:focus-visible,.wf-hero--fullbleed.wf-hero--with-image .wf-btn:active{background:${YEL};color:var(--color-on-accent-fill);border-color:var(--color-text)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial{background:transparent}
.wf-hero--editorial .wf-hero__title{max-width:none;font-size:calc(var(--heading-scale) * clamp(1.25rem, .6rem + 3.2vw, 2.75rem));line-height:1.6}
.wf-hero--editorial .wf-hero__masthead{border-top:${BORDER};border-bottom:${BORDER}}
.wf-hero--editorial .wf-hero__figure{${PX};padding:8px}
.wf-hero--editorial .wf-hero__deck>*+*{border-left:4px dotted ${mix(INK, 45)}}
.wf-hero__caption{color:var(--color-muted);font-size:.875rem}

/* Section titles: small yellow caps, an 8px pixel bar under each. */
${SECTION_HEADINGS.join(",")}{font-size:calc(var(--heading-scale) * clamp(1rem, .7rem + 1.5vw, 1.5rem));line-height:1.5;color:var(--color-accent);overflow-wrap:anywhere}
${SECTION_HEADINGS.join("::after,")}::after{content:"";display:block;width:6rem;height:8px;margin-top:.875rem;background:repeating-linear-gradient(90deg,${YEL} 0 8px,transparent 8px 12px)}
.wf-cta--centered .wf-cta__heading::after{margin-inline:auto}
.wf-text__body--editorial>p:first-child::first-letter{font-family:var(--font-heading);color:var(--color-accent);text-shadow:3px 3px 0 rgba(0,0,0,.95);font-size:2.75rem;line-height:1}
.wf-text__body,.wf-text-image__body{line-height:1.8;font-size:1.0625rem}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:var(--color-muted)}
.wf-text--two-column .wf-text__body{border-left:4px dotted ${mix(INK, 45)};padding-left:1.25rem}

${FRAMES.join(",")}{${PX};padding:8px;overflow:hidden}
.wf-text-image__shape--a{background:${YEL}}
.wf-text-image__shape--b{background:${RED}}
.wf-text-image__shape--c{background:${CYAN}}

/* Panels: the demo's .px; hover lights the border cyan, in steps. */
${PANELS.join(",")}{${PX};padding:1.25rem;transition:${MOVE}}
.wf-cards--boxed .wf-cards__item{padding:1.25rem}
.wf-cards--boxed .wf-cards__img{width:calc(100% + 2.5rem);max-width:none;margin:-1.25rem -1.25rem .875rem;border-bottom:${BORDER}}
.wf-cards--boxed .wf-cards__item:hover,.wf-testimonials--grid .wf-testimonials__item:hover{border-color:${CYAN}}
.wf-cards__title{${H};font-size:.8125rem;line-height:1.6;color:var(--color-accent)}
.wf-cards__text{color:var(--color-text);font-size:1rem}
.wf-cards__link{color:var(--color-accent-2);font-family:var(--font-heading);font-size:.625rem;line-height:1.8;text-transform:uppercase;text-decoration:none}
.wf-cards__link::after{content:" \\25B6"}
.wf-cards__link:hover{background:${CYAN};color:var(--color-bg)}
.wf-cards--grid .wf-cards__item{padding:.875rem 1rem 1rem;border:${BORDER};background:${mix("var(--color-surface)", 55)}}
.wf-cards--grid .wf-cards__item:hover{border-color:${CYAN}}
.wf-cards--numbered .wf-cards__item::before{border:${BORDER};border-radius:0;background:${BLACK};color:var(--color-accent);font-family:var(--font-heading);font-weight:400;box-shadow:3px 3px 0 rgba(0,0,0,.95)}

/* Testimonials: the dialog box (black, cyan offset shadow, blinking ▼). */
.wf-testimonials--grid .wf-testimonials__item,.wf-testimonials--spotlight .wf-testimonials__item:first-child{background:${BLACK};box-shadow:4px 4px 0 ${CYAN};position:relative;padding-bottom:2.25rem}
.wf-testimonials--grid .wf-testimonials__item::after,.wf-testimonials--spotlight .wf-testimonials__item:first-child::after{content:"\\25BC";content:"\\25BC"/"";position:absolute;right:.75rem;bottom:.5rem;color:var(--color-accent);animation:wf-px-blink .8s steps(2) infinite}
.wf-testimonials__quote{font-family:var(--font-body);font-weight:400;font-size:1.0625rem;text-transform:none;letter-spacing:0;line-height:1.7;color:var(--color-text)}
.wf-testimonials__name{font-family:var(--font-heading);font-size:.625rem;line-height:1.8;text-transform:uppercase;color:var(--color-accent)}
.wf-testimonials__role{color:var(--color-muted);font-size:.875rem}
.wf-testimonials__avatar{border:4px solid var(--color-text);border-radius:0}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-size:1.25rem;line-height:1.6}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){border-top:4px dotted ${mix(INK, 45)}}

.wf-gallery__link{border:${BORDER};padding:4px;background:var(--color-surface);box-shadow:${SHADOW};transition:${MOVE}}
.wf-gallery__link:hover{border-color:${CYAN}}
.wf-gallery__caption{color:var(--color-muted);font-size:.875rem}
.wf-gallery__placeholder{border:4px dashed ${INK};background:var(--color-surface)}
.wf-gallery__nav,.wf-lightbox__btn{border:${BORDER};border-radius:0;background:var(--color-surface);color:var(--color-text);box-shadow:3px 3px 0 rgba(0,0,0,.95);transition:${MOVE}}
.wf-gallery__nav:hover,.wf-gallery__nav:focus-visible,.wf-lightbox__btn:hover,.wf-lightbox__btn:focus-visible{background:${YEL};color:var(--color-on-accent-fill)}
.wf-gallery__nav:active,.wf-lightbox__btn:active{transform:translate(3px,3px);box-shadow:none}
.wf-lightbox{background:${BLACK};color:var(--color-text)}
.wf-lightbox::backdrop{background:rgba(0,0,0,.88)}
.wf-lightbox__img{border:${BORDER};box-shadow:4px 4px 0 ${CYAN}}
.wf-lightbox__caption{color:var(--color-text);font-size:1rem}
.wf-lightbox__count{color:var(--color-accent);opacity:1;font-family:var(--font-heading);font-size:.625rem}

/* CTA band: a dialog panel with an XP bar along its top. */
.wf-cta--banner{position:relative;background:var(--color-surface);color:var(--color-text);border-block:${BORDER}}
.wf-cta--banner::before{content:"";position:absolute;top:0;left:0;right:0;height:10px;background:${XP};opacity:.9}
.wf-cta--banner .wf-btn--primary:hover,.wf-cta--banner .wf-btn--primary:focus-visible{background:${YEL};color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-cta__text{color:var(--color-text)}
.wf-cta--split .wf-cta__inner{padding:clamp(1.25rem,3vw,2rem)}

.wf-video__frame:not(:has(.wf-video__poster)){background-image:${CHECK};background-size:16px 16px;background-position:0 0,8px 8px}
.wf-video__play{border:${BORDER};border-radius:0;background:${BLACK};color:var(--color-accent);box-shadow:${SHADOW};transition:${MOVE}}
.wf-video__frame:hover .wf-video__play{background:${YEL};color:var(--color-on-accent-fill)}
.wf-video__note{color:var(--color-muted);font-size:.875rem}

/* Form: black inputs with a 4px light border; labels in small caps. */
.wf-form__form{gap:1rem}
.wf-form__label{font-family:var(--font-heading);font-size:.625rem;line-height:1.8;text-transform:uppercase;color:var(--color-accent)}
.wf-form__input{min-height:2.75rem;border:${BORDER};border-radius:0;background:${BLACK};color:var(--color-text);caret-color:${YEL};font-family:var(--font-body);font-size:1rem;transition:${MOVE}}
.wf-form__input:hover{border-color:${YEL}}
.wf-form__input:focus-visible{border-color:${CYAN};outline:4px solid ${CYAN};outline-offset:0}
.wf-form__input::placeholder{color:var(--color-muted)}
.wf-form__status{color:var(--color-text);background:${BLACK};border:${BORDER};box-shadow:4px 4px 0 ${CYAN};padding:.75rem 1rem}
.wf-form__status:empty{display:none}
.wf-form__status::before{content:"\\25B6\\00a0";content:"\\25B6\\00a0"/"";color:var(--color-accent)}

/* Footer: the HUD bar again, at the bottom. */
.wf-footer{background:${BLACK};color:var(--color-muted);border-top:${BORDER};font-size:.9375rem}
.wf-footer__links a{color:var(--color-text);font-family:var(--font-heading);font-size:.625rem;line-height:1.8;text-transform:uppercase;text-decoration:none;transition:${MOVE}}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{color:var(--color-accent-2);text-decoration:none}
.wf-footer--columns .wf-footer__text{${H};font-size:.75rem;color:var(--color-accent)}

main.wf-404 h1{font-size:clamp(1.75rem,1rem + 5vw,4rem);color:var(--color-accent);text-shadow:4px 4px 0 rgba(0,0,0,.95),-2px 0 0 ${RED}}
main.wf-404 a{display:inline-block;padding:.75rem 1.125rem;border:${BORDER};background:var(--color-surface);color:var(--color-text);font-family:var(--font-heading);font-size:.75rem;line-height:1.5;text-transform:uppercase;text-decoration:none;box-shadow:${SHADOW};transition:${MOVE}}
main.wf-404 a:hover,main.wf-404 a:focus-visible{background:${YEL};color:var(--color-on-accent-fill)}
main.wf-404 a:active{transform:translate(4px,4px);box-shadow:none}

@media (max-width:767px){
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.125rem, .3rem + 5vw, 1.75rem))}
.wf-btn{font-size:.6875rem}
${SECTION_HEADINGS.join(",")}{font-size:calc(var(--heading-scale) * 1rem)}
}
`;
