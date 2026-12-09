// Risograph Duotone, ported from the Forme atlas demo (demos/risograph-duotone.html):
// off-white paper with an SVG grain (feTurbulence), two inks (fluorescent pink and
// blue) that overprint with mix-blend-mode:multiply, a 2–3px misregistration offset
// on the big titles, photographs turned duotone (grayscale, then the two inks),
// 3px navy rules, hard offset shadows, uppercase Archivo Black titles over Courier
// Prime text and registration marks in the hero corners. Layers slide into
// register in --dur (260ms); nothing animates on its own.
// Colours only through theme variables. The raw pink ink (--color-accent-fill)
// fails AA as text, so it is used for fills, shadows and ink layers only; pink
// text uses the AA-safe --color-accent.

const INK = "var(--color-text)"; // navy: rules, borders, body text
const PINK = "var(--color-accent-fill)"; // the raw fluorescent pink ink
const BLUE = "var(--color-accent-2)"; // the second ink
const LINE = `3px solid ${INK}`;
const THIN = `2px solid ${INK}`;
const OFF = "var(--rd-off)"; // misregistration offset, 3px (2px on phones)
const SH_PINK = `${OFF} ${OFF} 0 ${PINK}`;
const SH_BLUE = `${OFF} ${OFF} 0 ${BLUE}`;
const SH_BLUE_2 = `calc(${OFF} * 2) calc(${OFF} * 2) 0 ${BLUE}`;
const SH_FLAT = `0 0 0 ${BLUE}`;
const MOVE = "transform var(--dur) var(--ease),box-shadow var(--dur) var(--ease),background-color var(--dur) var(--ease),color var(--dur) var(--ease),text-shadow var(--dur) var(--ease)";
// Misregistered title: the blue plate printed a few pixels off the pink one.
const MIS = `text-shadow:${OFF} ${OFF} 0 ${BLUE}`;
const H = "font-family:var(--font-heading);font-weight:400;text-transform:uppercase;letter-spacing:0";
// A small uppercase typewriter label (the demo's nav links and control labels).
const LABEL = "font-family:var(--font-body);font-weight:700;font-size:.8125rem;letter-spacing:.1em;text-transform:uppercase";

// Paper grain: fractal noise turned into an alpha mask; the colour comes from the layer's background.
const GRAIN_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E" +
  "%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E" +
  "%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.7 -.62'/%3E%3C/filter%3E" +
  "%3Crect width='160' height='160' filter='url%28%23n%29'/%3E%3C/svg%3E";
const GRAIN = `url("${GRAIN_SVG}")`;

// Halftone dots in the light of the paper, laid over an ink fill (the demo's .art .a).
const HALFTONE = "radial-gradient(rgba(255,255,255,.4) 30%,transparent 32%) 0 0/8px 8px";

// Registration marks (a ring with a cross) in the four corners of a layer.
function marks(): string {
  const c = "var(--rd-mark,var(--color-text))";
  const ring = `radial-gradient(circle,transparent 6px,${c} 6.5px,${c} 8px,transparent 8.5px)`;
  const bar = `linear-gradient(${c},${c})`;
  const out: string[] = [];
  for (const [x, y] of [["left", "top"], ["right", "top"], ["left", "bottom"], ["right", "bottom"]]) {
    out.push(`${bar} ${x} 13px ${y} 0/2px 28px no-repeat`);
    out.push(`${bar} ${x} 0 ${y} 13px/28px 2px no-repeat`);
    out.push(`${ring} ${x} 0 ${y} 0/28px 28px no-repeat`);
  }
  return out.join(",");
}
const MARKS = marks();

// Duotone photographs. A wrapper holds the grey image; its ::before prints the blue
// ink into the shadows (screen) and its ::after overprints the pink ink (multiply).
const DUO_WRAPS = [
  ".wf-hero__media:has(> .wf-hero__img)",
  ".wf-text-image__media:has(> .wf-text-image__img)",
  ".wf-gallery__link",
];
const DUO_IMGS = [".wf-hero__img", ".wf-text-image__img", ".wf-gallery__img"];
const GREY = "filter:grayscale(1) contrast(1.15) brightness(1.06)";
// Images without a wrapper of their own: a filter-only blue monotone.
const MONO = "filter:grayscale(1) contrast(1.25) sepia(1) hue-rotate(168deg) saturate(2.6) brightness(.92)";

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

const on = (list: string[], suffix: string) => list.map((s) => s + suffix).join(",");

export const CSS = `
:root{--rd-off:3px}
body{position:relative;font-size:1rem;line-height:1.6}
body::before{content:"";position:fixed;inset:0;z-index:50;pointer-events:none;background:${INK};opacity:.1;-webkit-mask:${GRAIN};mask:${GRAIN}}
h1,h2,h3{${H};line-height:1.02}
:focus-visible{outline:3px solid ${BLUE};outline-offset:3px}
::selection{background:${PINK};color:var(--color-on-accent-fill)}
.wf-eyebrow{display:inline-block;padding:.25rem .625rem;border:${THIN};color:${INK};${LABEL};line-height:1.4;transform:rotate(-1.5deg)}

.wf-btn{min-height:3rem;padding:.625rem 1.5rem;border:${LINE};border-radius:0;font-family:var(--font-heading);font-weight:400;font-size:1.0625rem;letter-spacing:.02em;text-transform:uppercase;box-shadow:${SH_BLUE};transition:${MOVE}}
.wf-btn:hover{transform:translate(-2px,-2px);box-shadow:${SH_BLUE_2}}
.wf-btn:active{transform:translate(${OFF},${OFF});box-shadow:${SH_FLAT}}
.wf-btn--primary,.wf-btn--primary:hover{background:${PINK};color:var(--color-on-accent-fill)}
.wf-btn--primary:active{background:${BLUE};color:var(--color-on-accent-2)}
.wf-btn--secondary,.wf-btn--secondary:hover{background:var(--color-surface);color:${INK}}
.wf-btn--secondary:active{background:${PINK};color:var(--color-on-accent-fill)}

.wf-prose a{color:${INK};font-weight:700;text-decoration:underline;text-decoration-color:${PINK};text-decoration-thickness:3px;text-underline-offset:.2em;transition:${MOVE}}
.wf-prose a:hover{text-decoration-color:${BLUE}}
.wf-prose strong{font-weight:700}

.wf-bg-surface{background:var(--color-surface);border-block:${LINE}}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft) ${HALFTONE.replace(".4", ".35")};border-block:${LINE}}

.wf-navbar{background:var(--color-bg);border-bottom:${LINE}}
.wf-navbar__inner{min-height:4rem}
.wf-navbar__brand{color:var(--color-accent);font-size:1.375rem;letter-spacing:0;text-transform:uppercase;line-height:1.1}
.wf-navbar__links{gap:.25rem 1.25rem}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{padding:.5rem 0;color:${INK};${LABEL};font-weight:400;transition:${MOVE}}
.wf-navbar__links a:hover{color:var(--color-accent)}
.wf-navbar__links a[aria-current="page"]{color:var(--color-accent);text-decoration:underline;text-decoration-color:${BLUE};text-decoration-thickness:2px;text-underline-offset:.45em}
.wf-navbar__toggle{min-height:2.75rem;border:${LINE};border-radius:0;background:var(--color-surface);color:${INK};${LABEL};box-shadow:${SH_PINK};transition:${MOVE}}
.wf-navbar__toggle:active{transform:translate(${OFF},${OFF});box-shadow:0 0 0 ${PINK}}
.wf-navbar__menu[open] .wf-navbar__toggle{background:${PINK};color:var(--color-on-accent-fill)}
.wf-navbar__icon,.wf-navbar__icon::before,.wf-navbar__icon::after{height:3px}
.wf-navbar__panel{display:flex;flex-direction:column;gap:.75rem;padding-top:1rem;padding-bottom:1.75rem;background:var(--color-bg);border-bottom:${LINE}}
.wf-navbar__panel-links{display:grid;gap:.625rem;margin:0}
.wf-navbar__panel-links a{padding:.75rem 1rem;border:${LINE};background:var(--color-surface);color:${INK};font-size:1.375rem;line-height:1.15;text-transform:uppercase;transition:${MOVE}}
.wf-navbar__panel-links a[aria-current="page"]{background:${PINK};color:var(--color-on-accent-fill);box-shadow:${SH_BLUE}}
.wf-navbar__panel .wf-btn{margin-top:.5rem}
@media (min-width:768px){
.wf-navbar__inner{min-height:4.5rem}
.wf-navbar__cta{min-height:2.5rem;padding:.375rem 1rem;font-size:.9375rem}
.wf-navbar--centered .wf-navbar__brand{font-size:1.75rem}
}

.wf-hero{position:relative}
.wf-hero::before{content:"";position:absolute;inset:.875rem;pointer-events:none;background:${MARKS}}
.wf-hero__title{color:var(--color-accent);font-size:calc(var(--heading-scale) * clamp(2.5rem, 1rem + 5vw, 5.75rem));line-height:1.02;${MIS};transition:${MOVE}}
.wf-hero__title:hover{text-shadow:calc(${OFF} * 3) calc(${OFF} * 3) 0 ${BLUE}}
.wf-hero__subtitle{max-width:36ch;margin-top:1.25rem;color:${INK};font-size:1.0625rem;line-height:1.6}
.wf-hero__actions{gap:1.125rem;margin-top:1.75rem}
.wf-hero__img,.wf-hero__art{border-radius:0}
.wf-hero--split .wf-hero__media,.wf-hero--centered .wf-hero__media{border:${LINE}}
.wf-hero__art{position:relative;display:block;background:var(--color-surface);isolation:isolate}
.wf-hero__shape{position:absolute;mix-blend-mode:multiply}
.wf-hero__shape::before,.wf-hero__shape::after{content:none}
.wf-hero__shape--a{left:8%;top:10%;width:70%;aspect-ratio:1;border-radius:50%;background:${HALFTONE},${PINK}}
.wf-hero__shape--b{left:34%;top:34%;width:60%;aspect-ratio:1;border-radius:50%;background:${BLUE}}
.wf-hero__shape--c{left:18%;top:62%;width:30%;aspect-ratio:1;background:${PINK};transform:rotate(14deg)}
.wf-hero__shape--d{display:none}
.wf-hero--centered .wf-hero__subtitle{margin-inline:auto}
.wf-hero--fullbleed{border-bottom:${LINE}}
.wf-hero--fullbleed:not(.wf-hero--with-image){background:${BLUE};color:var(--color-on-accent-2)}
.wf-hero--fullbleed{--rd-mark:currentColor}
.wf-hero--fullbleed .wf-hero__title{color:inherit;text-shadow:${OFF} ${OFF} 0 ${PINK}}
.wf-hero--fullbleed .wf-hero__title:hover{text-shadow:calc(${OFF} * 3) calc(${OFF} * 3) 0 ${PINK}}
.wf-hero--fullbleed .wf-hero__subtitle,.wf-hero--fullbleed .wf-eyebrow{color:inherit}
.wf-hero--fullbleed .wf-eyebrow{border-color:currentColor}
.wf-hero--fullbleed .wf-btn{box-shadow:${OFF} ${OFF} 0 ${INK}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:${PINK};color:var(--color-on-accent-fill)}
.wf-hero--fullbleed .wf-btn--secondary,.wf-hero--fullbleed .wf-btn--secondary:hover{background:var(--color-surface);color:${INK}}
.wf-hero--fullbleed.wf-hero--with-image::before{z-index:1}
.wf-hero--editorial .wf-hero__masthead{border-top:${LINE}}
.wf-hero--editorial .wf-hero__deck>*+*{border-left:${LINE}}
.wf-hero--editorial .wf-hero__img{border:${LINE};${GREY}}
.wf-hero__figure{position:relative;isolation:isolate}
.wf-hero__figure::before,.wf-hero__figure::after{content:"";position:absolute;top:0;left:0;right:0;z-index:1;aspect-ratio:16/9;pointer-events:none}
.wf-hero__figure::before{background:${BLUE};mix-blend-mode:screen}
.wf-hero__figure::after{background:${PINK};mix-blend-mode:multiply;opacity:.5}
.wf-hero__caption{color:${INK};${LABEL};font-weight:400;letter-spacing:.06em}
@media (min-width:900px){
.wf-hero--split .wf-hero__inner{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);column-gap:clamp(2rem,4vw,3.5rem)}
.wf-hero--split .wf-hero__media{aspect-ratio:1/1}
.wf-hero--editorial .wf-hero__deck>:only-child.wf-hero__subtitle{column-rule:${LINE}}
}

${on(DUO_WRAPS, "")}{isolation:isolate;background:var(--color-surface)}
.wf-gallery__link{position:relative}
${on(DUO_IMGS, "")}{${GREY}}
${on(DUO_WRAPS, "::before")},${on(DUO_WRAPS, "::after")}{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;transition:transform var(--dur) var(--ease)}
${on(DUO_WRAPS, "::before")}{background:${BLUE};mix-blend-mode:screen}
${on(DUO_WRAPS, "::after")}{background:${PINK};mix-blend-mode:multiply;opacity:.5}
.wf-hero--fullbleed .wf-hero__media:has(> .wf-hero__img)::after{background:linear-gradient(to top,rgba(0,0,0,.62),transparent 70%),linear-gradient(rgba(0,0,0,.3),rgba(0,0,0,.3)),${PINK};opacity:1}
.wf-testimonials__avatar,.wf-video__poster,.wf-lightbox__img{${MONO}}
.wf-cards__img{${MONO}}
.wf-cards__item:has(> .wf-cards__img){isolation:isolate}
.wf-cards__item:has(> .wf-cards__img) .wf-cards__img{${GREY}}
.wf-cards__item:has(> .wf-cards__img)::after{content:"";position:absolute;z-index:1;top:0;left:0;right:0;aspect-ratio:3/2;pointer-events:none;background:${BLUE};mix-blend-mode:screen}

${SECTION_HEADINGS.join(",")}{color:${BLUE};font-size:calc(var(--heading-scale) * clamp(2rem, 1.2rem + 3vw, 3.5rem));line-height:1.02}
.wf-text__heading{max-width:20ch}
.wf-text__body,.wf-text-image__body{font-size:1.0625rem;line-height:1.65}
.wf-text__body--editorial>p:first-child::first-letter{color:var(--color-accent);text-shadow:2px 2px 0 ${BLUE}}
@media (min-width:900px){
.wf-text__body--editorial{column-rule:${THIN}}
}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:${INK}}

.wf-text-image__media{border:${LINE}}
.wf-text-image__img,.wf-text-image__art{border-radius:0}
.wf-text-image__art{isolation:isolate;background:var(--color-surface)}
.wf-text-image__shape{mix-blend-mode:multiply;border-radius:0}
.wf-text-image__shape--a{top:14%;left:12%;width:56%;border-radius:50%;background:${PINK}}
.wf-text-image__shape--b{top:12%;right:auto;bottom:auto;left:30%;width:58%;height:auto;aspect-ratio:1;background:${BLUE};clip-path:polygon(50% 5%,95% 90%,5% 90%)}
.wf-text-image__shape--c{top:auto;right:10%;bottom:10%;width:22%;height:auto;aspect-ratio:1;background:${HALFTONE},${PINK};transform:rotate(-10deg)}

.wf-cards__list{gap:1.125rem}
.wf-cards__item,.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item,.wf-cards--numbered .wf-cards__item{--color-muted:var(--color-text);position:relative;padding:0 1.125rem 1.25rem;border:${LINE};border-radius:0;background:var(--color-surface);color:${INK}}
.wf-cards__title{margin:0 -1.125rem 1.25rem;padding:1.25rem 1.125rem 1rem;background:${PINK};color:${INK};font-size:calc(var(--heading-scale) * 1.5rem);line-height:1.05;overflow-wrap:anywhere}
.wf-cards__item:nth-child(3n+2) .wf-cards__title{background:${BLUE};color:var(--color-on-accent-2)}
.wf-cards__item:nth-child(3n) .wf-cards__title{background:var(--color-accent-soft) ${HALFTONE.replace(".4", ".5")}}
.wf-cards__text{margin-top:0;color:inherit;font-size:.875rem;line-height:1.6}
.wf-cards__link{margin-top:1rem;align-self:flex-start;color:${INK};${LABEL};text-decoration:underline;text-decoration-color:${PINK};text-decoration-thickness:3px;text-underline-offset:.3em}
.wf-cards__link:hover{text-decoration-color:${BLUE}}
.wf-cards__img,.wf-cards--boxed .wf-cards__img,.wf-cards--grid .wf-cards__img{width:calc(100% + 2.25rem);max-width:none;margin:0 -1.125rem;border-radius:0}
.wf-cards__img + .wf-cards__title{border-top:${LINE}}
.wf-cards--numbered .wf-cards__list{counter-reset:wf-card}
.wf-cards--numbered .wf-cards__item{padding-left:1.125rem}
.wf-cards--numbered .wf-cards__title{padding-left:4.25rem}
.wf-cards--numbered .wf-cards__item::before{top:.75rem;left:.75rem;z-index:1;width:2.75rem;height:2.75rem;border:${LINE};border-radius:50%;background:var(--color-surface);color:${INK};font-size:1.25rem;box-shadow:${SH_PINK}}

.wf-testimonials__list{gap:1.25rem}
.wf-testimonials__quote{font-family:var(--font-body);font-size:1.0625rem;line-height:1.55;letter-spacing:0}
.wf-testimonials__avatar{width:3.25rem;height:3.25rem;border:${THIN};border-radius:50%}
.wf-testimonials__name{${H};font-size:.9375rem;line-height:1.2}
.wf-testimonials__role{color:${INK};${LABEL};font-weight:400;font-size:.75rem}
.wf-testimonials--grid .wf-testimonials__item{padding:1.25rem;border:${LINE};border-radius:0;background:var(--color-surface);box-shadow:${SH_PINK}}
.wf-testimonials--grid .wf-testimonials__item:nth-child(even){box-shadow:${SH_BLUE}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{${H};color:var(--color-accent);font-size:calc(var(--heading-scale) * clamp(1.625rem, 1rem + 2.4vw, 2.75rem));line-height:1.08;${MIS}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{content:"\\201C";content:"\\201C"/"";color:${BLUE};text-shadow:none}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding:1.25rem;border:${LINE};background:var(--color-surface)}

.wf-gallery__link{border:${LINE};border-radius:0;box-shadow:${SH_PINK};transition:${MOVE}}
.wf-gallery__link:hover{transform:translate(-2px,-2px);box-shadow:calc(${OFF} * 2) calc(${OFF} * 2) 0 ${PINK}}
.wf-gallery__link:active{transform:translate(${OFF},${OFF});box-shadow:0 0 0 ${PINK}}
.wf-gallery__caption{margin-top:.625rem;color:${INK};${LABEL};font-weight:400;letter-spacing:.06em}
.wf-gallery__placeholder{border:3px dashed ${INK};border-radius:0;background:var(--color-surface) ${HALFTONE.replace("rgba(255,255,255,.4)", "rgba(0,0,0,.08)")}}
.wf-gallery--grid .wf-gallery__list,.wf-gallery--carousel .wf-gallery__list{gap:1.25rem}
.wf-gallery--masonry .wf-gallery__list{column-gap:1.25rem}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:1.25rem}
.wf-gallery--carousel .wf-gallery__list{padding:0 .5rem 1rem 0}
.wf-gallery__nav{width:3rem;height:3rem;border:${LINE};border-radius:0;background:${PINK};color:var(--color-on-accent-fill);font-family:var(--font-heading);box-shadow:${SH_BLUE};transition:${MOVE}}
.wf-gallery__nav:hover{background:${PINK};transform:translate(-2px,-2px);box-shadow:${SH_BLUE_2}}
.wf-gallery__nav:active{transform:translate(${OFF},${OFF});box-shadow:${SH_FLAT}}
.wf-lightbox{background:var(--color-bg);color:${INK}}
.wf-lightbox::backdrop{background:var(--color-bg)}
.wf-lightbox__img{border:${LINE}}
.wf-lightbox__caption{${LABEL};font-weight:400;letter-spacing:.06em}
.wf-lightbox__count{${LABEL};opacity:1}
.wf-lightbox__btn{width:3rem;height:3rem;border:${LINE};border-radius:0;background:var(--color-surface);color:${INK};font-family:var(--font-heading);box-shadow:${SH_BLUE};transition:${MOVE}}
.wf-lightbox__btn:hover{background:${PINK};color:var(--color-on-accent-fill)}
.wf-lightbox__btn:active{transform:translate(${OFF},${OFF});box-shadow:${SH_FLAT}}
.wf-lightbox__btn:focus-visible{outline:3px solid ${BLUE};outline-offset:3px}

.wf-cta--banner{--color-muted:var(--color-on-accent-2);position:relative;background:${BLUE};color:var(--color-on-accent-2);border-block:${LINE}}
.wf-cta--banner .wf-cta__heading{color:inherit;text-shadow:${OFF} ${OFF} 0 ${PINK};overflow-wrap:anywhere}
.wf-cta--banner .wf-cta__text{color:inherit}
.wf-cta--banner .wf-btn{box-shadow:${OFF} ${OFF} 0 ${INK}}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:${PINK};color:var(--color-on-accent-fill)}
.wf-cta--centered .wf-cta__heading{max-width:20ch;color:var(--color-accent);${MIS}}
.wf-cta--split .wf-cta__inner{border:${LINE};border-radius:0;background:var(--color-surface);box-shadow:6px 6px 0 ${PINK}}

.wf-video__frame{border:${LINE};border-radius:0;background:var(--color-surface);box-shadow:6px 6px 0 ${PINK}}
.wf-video__frame:has(.wf-video__preview):not(:has(.wf-video__poster)){isolation:isolate}
.wf-video__frame:has(.wf-video__preview):not(:has(.wf-video__poster))::before{content:"";position:absolute;inset:18% 30% 18% 22%;border-radius:50%;background:${HALFTONE},${PINK};mix-blend-mode:multiply}
.wf-video__frame:has(.wf-video__preview):not(:has(.wf-video__poster))::after{content:"";position:absolute;inset:26% 20% 10% 40%;background:${BLUE};mix-blend-mode:multiply;clip-path:polygon(50% 0,100% 100%,0 100%)}
.wf-video__preview{z-index:1}
.wf-video__play{width:4.5rem;height:4.5rem;border:${LINE};border-radius:0;background:${PINK};color:var(--color-on-accent-fill);box-shadow:${SH_BLUE}}
.wf-video__note{padding:.2rem .6rem;border:${THIN};background:var(--color-surface);color:${INK};${LABEL};font-weight:400}

.wf-form__form{gap:1.125rem}
.wf-form__label{color:${INK};${LABEL};letter-spacing:.08em}
.wf-form__input{min-height:3rem;padding:.65rem .8rem;border:${LINE};border-radius:0;background:var(--color-surface);color:${INK};font-family:var(--font-body);transition:${MOVE}}
.wf-form__input:focus-visible{outline:0;box-shadow:${SH_PINK},calc(${OFF} * -1) calc(${OFF} * -1) 0 ${BLUE}}
.wf-form__form .wf-btn:focus-visible{outline:3px solid ${BLUE};outline-offset:4px}
.wf-form__form .wf-btn:disabled{transform:translate(${OFF},${OFF});box-shadow:${SH_FLAT}}
.wf-form__status:not(:empty){justify-self:start;padding:.375rem .75rem;border:${THIN};background:var(--color-surface);color:${INK};${LABEL};transform:rotate(-1.5deg);box-shadow:${SH_PINK}}
.wf-form--split .wf-form__form{padding:clamp(1.25rem,4vw,2rem);border:${LINE};background:var(--color-surface);box-shadow:6px 6px 0 ${PINK}}

.wf-footer{--color-muted:var(--color-text);background:var(--color-bg);color:${INK};border-top:${LINE};font-size:.875rem}
.wf-footer__links{gap:.5rem 1.5rem}
.wf-footer__links a{color:${INK};${LABEL};font-weight:400;text-decoration:none}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{color:var(--color-accent);text-decoration:underline;text-decoration-color:${BLUE};text-decoration-thickness:2px}
.wf-footer--columns .wf-footer__text{color:var(--color-accent);${H};line-height:1.05;text-shadow:2px 2px 0 ${BLUE}}

main.wf-404{position:relative}
main.wf-404::before{content:"";position:absolute;inset:.875rem;pointer-events:none;background:${MARKS}}
main.wf-404 h1{${H};color:var(--color-accent);font-size:clamp(2.75rem,1.5rem + 6vw,6rem);line-height:1.02;${MIS}}
main.wf-404 a{padding:.625rem 1.5rem;border:${LINE};background:${PINK};color:var(--color-on-accent-fill);font-family:var(--font-heading);font-weight:400;text-transform:uppercase;text-decoration:none;box-shadow:${SH_BLUE};transition:${MOVE}}
main.wf-404 a:hover{transform:translate(-2px,-2px);box-shadow:${SH_BLUE_2}}

@media (max-width:767px){
:root{--rd-off:2px}
.wf-hero::before,main.wf-404::before{inset:.5rem}
}
`;
