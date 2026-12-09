// Noir Cinematic, ported from the Forme atlas demo (demos/noir-cinematic.html):
// a black-and-white film. Near-black ground with a corner vignette and 6% moving film grain
// (feTurbulence as a mask over a layer coloured by a theme variable), Bebas Neue titles with
// wide tracking and .92 line height, Courier Prime body, hero with cinemascope letterbox bars
// and a slow light sweep, title on the lower third, 2.39:1 frames with grayscale images that
// regain colour on hover, subtitle-style centred quotes, scene index and timecode labels per
// section, 1px hairline panels, 700ms fades, red focus.
// Letterbox bars, vignette, grain and labels are pseudo-elements with pointer-events:none that
// stay inside their section or are fixed overlays; nothing sticks out horizontally.
// Colours only through theme variables (color-mix of them) plus black/white rgba. Raw ink
// (--color-accent-fill red) is used for fills, borders and the playhead only; text uses
// --color-accent, which packTokens guarantees at >= 4.5:1.

const RED = "var(--color-accent-fill)";
const mix = (c: string, a: number) => `color-mix(in srgb,${c} ${a}%,transparent)`;
const INK = (a: number) => mix("var(--color-text)", a);
const LINE = INK(20);
const MOVE = "background-color var(--dur) var(--ease),color var(--dur) var(--ease),border-color var(--dur) var(--ease),opacity var(--dur) var(--ease),transform var(--dur) var(--ease),filter var(--dur) var(--ease)";
const H = "font-family:var(--font-heading);font-weight:400;text-transform:uppercase;letter-spacing:.06em";
const MONO = "font-family:var(--font-body)";
const GRAY = "filter:grayscale(1) contrast(1.15)";
const COLOR = "filter:grayscale(.2) contrast(1.1)";
const BLK = "rgba(0,0,0,.98)";
const BAR = "clamp(1.25rem,5.5vh,3.5rem)";

// Film grain: fractal noise turned into an alpha mask; the colour comes from the layer background.
const GRAIN_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E" +
  "%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E" +
  "%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.6 -.6'/%3E%3C/filter%3E" +
  "%3Crect width='180' height='180' filter='url%28%23n%29'/%3E%3C/svg%3E";
const GRAIN = `url("${GRAIN_SVG}")`;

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

// 2.39:1 frames.
const FRAMES = [".wf-hero--split .wf-hero__media", ".wf-hero--centered .wf-hero__media", ".wf-text-image__media", ".wf-video__frame"];

export const CSS = `
body{background:var(--color-bg);color:var(--color-text);counter-reset:wf-scene;position:relative}
@keyframes wf-nc-grain{33%{transform:translate(-3%,2%)}66%{transform:translate(2%,-3%)}}
@keyframes wf-nc-sweep{to{transform:rotate(7deg) translateX(-3%)}}
/* Vignette (fixed, above the page, never catches the pointer). */
body::before{content:"";position:fixed;inset:0;z-index:58;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(0,0,0,.55) 100%)}
/* Film grain: 6%, jittering in three steps like the demo. */
body::after{content:"";position:fixed;inset:-5%;z-index:59;pointer-events:none;background:var(--color-text);opacity:.06;-webkit-mask:${GRAIN};mask:${GRAIN};animation:wf-nc-grain .6s steps(3) infinite}
html{overflow-x:clip}
::selection{background:${RED};color:var(--color-on-accent-fill)}
h1,h2,h3{${H};line-height:1.1;overflow-wrap:anywhere}
:focus-visible{outline:2px solid var(--color-accent);outline-offset:3px}
.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
.wf-eyebrow{${MONO};font-size:.8125rem;font-weight:400;letter-spacing:.3em;text-transform:uppercase;color:var(--color-muted)}
.wf-prose a{color:var(--color-accent);text-decoration-thickness:1px;text-underline-offset:.25em}
.wf-prose a:hover{color:var(--color-text)}
.wf-prose strong{color:var(--color-text);font-weight:700}

/* Scene index and timecode: a small label in the top-left corner of every band. */
.wf-section{position:relative;counter-increment:wf-scene}
.wf-section:not(.wf-hero):not(.wf-navbar):not(.wf-footer){padding-top:calc(var(--space-section) + 1.75rem)}
.wf-section:not(.wf-hero):not(.wf-navbar):not(.wf-footer)::before{content:"SC " counter(wf-scene,decimal-leading-zero) "  \\2022  00:" counter(wf-scene,decimal-leading-zero) ":00";position:absolute;z-index:1;top:.6rem;left:max(1.5rem,calc(50% - 34.5rem + .5rem));${MONO};font-size:.6875rem;letter-spacing:.2em;white-space:nowrap;color:var(--color-muted);pointer-events:none}
.wf-section:not(.wf-hero):not(.wf-navbar):not(.wf-footer)::after{content:"";position:absolute;z-index:1;top:.6rem;right:max(1.5rem,calc(50% - 34.5rem + 1.5rem));width:.5rem;height:.5rem;border-radius:50%;background:${RED};pointer-events:none}

/* Buttons: hairline outline, mono caps, fills red on hover over 300ms (the demo's .btn). */
.wf-btn{min-height:2.75rem;padding:.7rem 1.9rem;border:1px solid var(--color-text);border-radius:0;background:none;color:var(--color-text);${MONO};font-size:.8125rem;font-weight:400;letter-spacing:.24em;text-transform:uppercase;transition:background-color .3s,color .3s,border-color .3s}
.wf-btn--primary,.wf-btn--secondary{background:none;color:var(--color-text)}
.wf-btn--secondary{border-color:${INK(55)}}
.wf-btn--primary:hover,.wf-btn--primary:focus-visible,.wf-btn--secondary:hover,.wf-btn--secondary:focus-visible,.wf-btn:active{background:${RED};border-color:${RED};color:var(--color-on-accent-fill)}
.wf-btn:focus-visible{outline:2px solid var(--color-accent);outline-offset:3px}
.wf-bg-accent-soft .wf-btn--secondary{border-color:var(--color-text);color:var(--color-text)}

/* Navbar: black fading to transparent, red Bebas brand. */
.wf-navbar{position:sticky;top:0;z-index:20;background:linear-gradient(var(--color-bg) 55%,${mix("var(--color-bg)", 80)});border-bottom:1px solid ${INK(10)}}
html{scroll-padding-top:5rem}
.wf-navbar__brand{${H};font-size:1.625rem;letter-spacing:.2em;color:var(--color-accent)}
.wf-navbar__links a{${MONO};padding:.5rem .6rem;color:var(--color-text);font-size:.8125rem;letter-spacing:.1em;text-transform:uppercase;text-decoration:none;opacity:.8;transition:${MOVE}}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{opacity:1;color:var(--color-accent)}
.wf-navbar__cta{min-height:0;padding:.45rem 1.1rem;font-size:.75rem}
.wf-navbar__toggle{border:1px solid var(--color-text);border-radius:0;color:var(--color-text);${MONO};font-size:.75rem;letter-spacing:.2em;text-transform:uppercase}
.wf-navbar__panel{background:var(--color-bg);border:1px solid ${LINE};border-top:0}
.wf-navbar__panel-links a{${MONO};font-size:.9375rem;letter-spacing:.14em;text-transform:uppercase;color:var(--color-text);border-bottom:1px solid ${INK(14)};transition:${MOVE}}
.wf-navbar__panel-links a:hover,.wf-navbar__panel-links a[aria-current="page"]{color:var(--color-accent)}
.wf-navbar__panel :focus-visible{outline-color:var(--color-accent)}

/* Hero: a cinemascope frame. Black bars top and bottom, a slow light sweep, the title on the lower third. */
.wf-hero{position:relative;isolation:isolate;overflow:clip;display:flex;align-items:flex-end;min-height:clamp(30rem,86vh,54rem);padding-block:calc(${BAR} + 3rem) calc(${BAR} + 2.5rem);background:radial-gradient(ellipse at 70% 30%,${mix("var(--color-text)", 16)},var(--color-bg) 60%)}
.wf-hero::before{content:"";position:absolute;z-index:-1;inset:-10%;pointer-events:none;background:conic-gradient(from 200deg at 72% -10%,transparent 0 40%,${INK(14)} 48%,transparent 56%);filter:blur(10px);animation:wf-nc-sweep 9s ease-in-out infinite alternate}
.wf-hero:not(.wf-hero--editorial)::after{content:"";position:absolute;z-index:3;inset:0;pointer-events:none;background:linear-gradient(${BLK},${BLK}) top/100% ${BAR} no-repeat,linear-gradient(${BLK},${BLK}) bottom/100% ${BAR} no-repeat}
.wf-hero__inner{position:relative;z-index:2;width:100%}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(3.25rem, .5rem + 10.5vw, 11rem));line-height:1.1;letter-spacing:.06em;color:var(--color-text);text-wrap:balance;overflow-wrap:anywhere}
.wf-hero--split .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.75rem, .5rem + 5.2vw, 6rem))}
.wf-hero .wf-eyebrow{margin-bottom:1rem}
.wf-hero__subtitle{${MONO};max-width:44ch;color:var(--color-muted);font-size:1rem;line-height:1.6;margin-block:1.4rem 1.8rem}
.wf-hero__actions{gap:.9rem}
.wf-hero__content{position:relative;z-index:2}
.wf-hero--centered .wf-hero__content{text-align:center}
.wf-hero--centered .wf-hero__subtitle{margin-inline:auto}
.wf-hero__media{z-index:1}
.wf-hero--split .wf-hero__media,.wf-hero--centered .wf-hero__media{background:${BLK};overflow:hidden;box-shadow:inset 0 0 140px ${BLK}}
.wf-hero--split .wf-hero__media{aspect-ratio:2.39}
.wf-hero--centered .wf-hero__media{aspect-ratio:2.39}
.wf-hero--split .wf-hero__img,.wf-hero--centered .wf-hero__img{border-radius:0;width:100%;height:100%;object-fit:cover;${GRAY};transition:${MOVE}}
.wf-hero--split .wf-hero__media:hover .wf-hero__img,.wf-hero--centered .wf-hero__media:hover .wf-hero__img{${COLOR}}
.wf-hero__art{border-radius:0;${GRAY}}
.wf-hero__shape--a{background:${INK(18)}}
.wf-hero__shape--a::before{background:${INK(30)}}
.wf-hero__shape--b{background:${INK(14)}}
.wf-hero__shape--c::before{background:${INK(20)}}
.wf-hero__shape--c::after{background:${RED}}
.wf-hero__shape--d::before{background:${INK(24)}}
.wf-hero--fullbleed{background:radial-gradient(ellipse at 70% 30%,${mix("var(--color-text)", 16)},var(--color-bg) 60%);color:var(--color-text)}
.wf-hero--fullbleed .wf-eyebrow{color:var(--color-muted)}
.wf-hero--fullbleed .wf-hero__subtitle{color:var(--color-text);opacity:.85}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn{color:var(--color-text);border-color:var(--color-text)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--secondary{border-color:${INK(55)}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn:hover,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn:focus-visible,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn:active{background:${RED};border-color:${RED};color:var(--color-on-accent-fill)}
.wf-hero--fullbleed.wf-hero--with-image{background:var(--color-bg);color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image::before{display:none}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__img{${GRAY}}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__media::after{background:linear-gradient(to top,var(--color-scrim),transparent 70%),linear-gradient(var(--color-scrim),var(--color-scrim));box-shadow:inset 0 0 160px ${BLK}}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__title{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle,.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn{color:var(--color-on-scrim);border-color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn:hover,.wf-hero--fullbleed.wf-hero--with-image .wf-btn:focus-visible,.wf-hero--fullbleed.wf-hero--with-image .wf-btn:active{background:var(--color-on-scrim);color:var(--color-scrim);border-color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial{background:var(--color-bg);display:block;min-height:0}
.wf-hero--editorial::before{display:none}
.wf-hero--editorial .wf-hero__masthead{border-top:1px solid ${LINE};padding-top:1rem}
.wf-hero--editorial .wf-hero__figure{aspect-ratio:2.39;overflow:hidden;background:${BLK};box-shadow:inset 0 0 140px ${BLK}}
.wf-hero--editorial .wf-hero__img{aspect-ratio:2.39;${GRAY}}
.wf-hero--editorial .wf-hero__deck>*+*{border-left:1px solid ${LINE}}
.wf-hero__caption{${MONO};color:var(--color-muted);font-size:.75rem;letter-spacing:.08em;text-align:center}

/* Section titles: Bebas, big and tight, with a red timecode tick above. */
${SECTION_HEADINGS.join(",")}{font-size:calc(var(--heading-scale) * clamp(2.5rem, 1rem + 4.8vw, 4.5rem));line-height:.92;letter-spacing:.06em}
.wf-cta__heading{text-align:center}
.wf-text__body--editorial>p:first-child::first-letter{font-family:var(--font-heading);color:var(--color-accent)}
.wf-text__body,.wf-text-image__body{line-height:1.7;font-size:1rem}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:var(--color-muted)}
.wf-text--two-column .wf-text__body{border-left:1px solid ${LINE};padding-left:1.25rem}

/* Frames: 2.39:1 black plates, grayscale picture, inset vignette; colour returns on hover. */
${FRAMES.join(",")}{background:${BLK};overflow:hidden;position:relative}
.wf-text-image__media{aspect-ratio:2.39;box-shadow:inset 0 0 140px ${BLK}}
.wf-video__frame{aspect-ratio:2.39;box-shadow:inset 0 0 140px ${BLK}}
.wf-text-image__img{border-radius:0;width:100%;height:100%;object-fit:cover;${GRAY};transition:${MOVE}}
.wf-text-image__media:hover .wf-text-image__img{${COLOR}}
.wf-text-image__shape--a{background:${INK(26)}}
.wf-text-image__shape--b{background:${INK(18)}}
.wf-text-image__shape--c{background:${RED}}

/* Panels: the demo's .tl (hairline frame on a slightly lifted black). */
${PANELS.join(",")}{border:1px solid ${LINE};border-radius:0;background:var(--color-surface);padding:1.25rem;transition:${MOVE}}
.wf-cards--boxed .wf-cards__item:hover,.wf-testimonials--grid .wf-testimonials__item:hover{border-color:${INK(45)}}
.wf-cards--boxed .wf-cards__item{padding:1.25rem 0}
.wf-cards--boxed .wf-cards__item>*:not(.wf-cards__img){padding-inline:1.25rem}
.wf-cards__img{aspect-ratio:2.39;border-radius:0;${GRAY};transition:${MOVE}}
.wf-cards__item:hover .wf-cards__img{${COLOR}}
.wf-cards--boxed .wf-cards__img{width:100%;margin:-1.25rem 0 1rem}
.wf-cards__title{${H};font-size:1.75rem;letter-spacing:.1em;line-height:1;color:var(--color-text)}
.wf-cards__text{color:var(--color-muted);font-size:.9375rem}
.wf-cards__link{${MONO};color:var(--color-accent);font-size:.75rem;letter-spacing:.22em;text-transform:uppercase;text-decoration:none}
.wf-cards__link::after{content:" \\2192"}
.wf-cards__link:hover{color:var(--color-text)}
.wf-cards--grid .wf-cards__item{padding-top:1rem;border-top:1px solid ${LINE}}
.wf-cards--grid .wf-cards__item:hover{border-top-color:${RED}}
.wf-cards--numbered .wf-cards__item::before{border:1px solid ${LINE};border-radius:0;background:none;color:var(--color-accent);font-family:var(--font-heading);letter-spacing:.1em}

/* Testimonials: subtitle lines, centred under the picture like burnt-in captions. */
.wf-testimonials__quote{${MONO};font-weight:400;font-size:clamp(1rem,.8rem + 1vw,1.5rem);text-transform:none;letter-spacing:.03em;line-height:1.5;color:var(--color-text);text-shadow:0 2px 6px ${BLK};text-align:center}
.wf-testimonials__item{text-align:center}
.wf-testimonials__author,.wf-testimonials__item footer{justify-content:center}
.wf-testimonials__name{${MONO};font-size:.8125rem;letter-spacing:.2em;text-transform:uppercase;color:var(--color-accent)}
.wf-testimonials__role{color:var(--color-muted);font-size:.75rem}
.wf-testimonials__avatar{border-radius:0;${GRAY};outline:1px solid ${LINE}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{${H};font-size:calc(var(--heading-scale) * clamp(1.75rem, 1rem + 2.6vw, 3rem));line-height:1;letter-spacing:.06em;text-shadow:none}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){border-top:1px solid ${LINE}}

/* Gallery: the demo's .fl strip, 4px gaps, 2.39 frames, caption lower left. */
.wf-gallery--grid .wf-gallery__list{gap:4px}
.wf-gallery--masonry .wf-gallery__list{column-gap:4px}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:4px}
.wf-gallery--carousel .wf-gallery__list{gap:4px}
.wf-gallery__link{position:relative;display:block;overflow:hidden;background:${BLK};border:0;border-radius:0}
.wf-gallery__link::after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 40%,rgba(0,0,0,.65));pointer-events:none}
.wf-gallery__link:focus-visible{outline-offset:2px}
.wf-gallery__img{border-radius:0;${GRAY};transition:transform .8s,filter .5s}
.wf-gallery--grid .wf-gallery__img,.wf-gallery--carousel .wf-gallery__img{aspect-ratio:2.39}
.wf-gallery__link:hover .wf-gallery__img,.wf-gallery__link:focus-visible .wf-gallery__img{transform:scale(1.06);${COLOR}}
.wf-gallery__caption{${MONO};color:var(--color-muted);font-size:.75rem;letter-spacing:.1em;text-transform:uppercase;padding-top:.4rem}
.wf-gallery__placeholder{aspect-ratio:2.39;border:1px solid ${LINE};background:var(--color-surface)}
.wf-gallery__nav,.wf-lightbox__btn{border:1px solid var(--color-text);border-radius:0;background:var(--color-bg);color:var(--color-text);transition:background-color .3s,color .3s}
.wf-gallery__nav:hover,.wf-lightbox__btn:hover{background:${RED};border-color:${RED};color:var(--color-on-accent-fill)}
.wf-lightbox{background:${BLK};color:var(--color-text)}
.wf-lightbox::backdrop{background:rgba(0,0,0,.94)}
.wf-lightbox__img{box-shadow:0 0 120px ${BLK}}
.wf-lightbox__caption{${MONO};color:var(--color-text);text-align:center;letter-spacing:.05em;text-shadow:0 2px 6px ${BLK}}
.wf-lightbox__count{${MONO};color:var(--color-accent);opacity:1;letter-spacing:.2em}

/* CTA: a black title card with a red hairline. */
.wf-cta--banner{position:relative;isolation:isolate;overflow:clip;text-align:center;background:radial-gradient(ellipse at 50% 50%,var(--color-surface),var(--color-bg) 75%);color:var(--color-text);border-block:1px solid ${LINE}}
.wf-cta--banner::before{top:.6rem}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:none;color:var(--color-text)}
.wf-cta--banner .wf-btn--primary:hover,.wf-cta--banner .wf-btn--primary:focus-visible{background:${RED};color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-cta__text{color:var(--color-muted)}
.wf-cta--split .wf-cta__inner{padding:clamp(1.25rem,3vw,2rem)}

.wf-video__frame:not(:has(.wf-video__poster)){background-image:repeating-linear-gradient(90deg,${INK(13)} 0 1px,transparent 1px 24px)}
.wf-video__poster{${GRAY};transition:${MOVE}}
.wf-video__frame:hover .wf-video__poster{${COLOR}}
.wf-video__play{border:1px solid var(--color-text);border-radius:0;background:${mix("var(--color-bg)", 70)};color:var(--color-text);transition:background-color .3s,color .3s}
.wf-video__frame:hover .wf-video__play{background:${RED};border-color:${RED};color:var(--color-on-accent-fill)}
.wf-video__note{color:var(--color-muted);font-size:.75rem}

/* Form: mono labels, hairline fields; focus in red. */
.wf-form__form{gap:1rem}
.wf-form__label{${MONO};font-size:.75rem;letter-spacing:.22em;text-transform:uppercase;color:var(--color-muted)}
.wf-form__input{min-height:2.75rem;border:1px solid ${INK(40)};border-radius:0;background:${mix("var(--color-bg)", 85)};color:var(--color-text);caret-color:${RED};${MONO};transition:${MOVE}}
.wf-form__input:hover{border-color:var(--color-text)}
.wf-form__input:focus-visible{border-color:var(--color-accent);outline:2px solid var(--color-accent);outline-offset:0}
.wf-form__input::placeholder{color:var(--color-muted)}
.wf-form__status:empty{display:none}
.wf-form__status{${MONO};color:var(--color-text);letter-spacing:.05em;padding:.6rem .9rem;border:1px solid ${RED};text-shadow:0 2px 6px ${BLK}}

/* Footer: end credits. */
.wf-footer{background:var(--color-bg);color:var(--color-muted);border-top:1px solid ${LINE};${MONO};font-size:.8125rem;letter-spacing:.06em}
.wf-footer__links a{color:var(--color-muted);font-size:.75rem;letter-spacing:.2em;text-transform:uppercase;text-decoration:none;transition:${MOVE}}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{color:var(--color-accent)}
.wf-footer--columns .wf-footer__text{${H};font-size:1.5rem;letter-spacing:.2em;color:var(--color-accent)}
.wf-footer::before,.wf-footer::after{content:none}

main.wf-404 h1{font-size:clamp(5rem,2rem + 14vw,14rem);color:var(--color-text);line-height:.9}
main.wf-404 a{display:inline-block;padding:.7rem 1.9rem;border:1px solid var(--color-text);color:var(--color-text);${MONO};font-size:.8125rem;letter-spacing:.24em;text-transform:uppercase;text-decoration:none;transition:background-color .3s,color .3s}
main.wf-404 a:hover,main.wf-404 a:focus-visible{background:${RED};border-color:${RED};color:var(--color-on-accent-fill)}

@media (max-width:767px){
.wf-hero__title,.wf-hero--split .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.75rem, .5rem + 13vw, 5rem))}
.wf-section:not(.wf-hero):not(.wf-navbar):not(.wf-footer)::before{font-size:.625rem;letter-spacing:.14em}
.wf-btn{letter-spacing:.16em;padding-inline:1.25rem}
.wf-hero__subtitle{font-size:.9375rem}
}
`;
