// Paper Collage, ported from the Forme atlas demo (demos/paper-collage.html):
// a kraft-paper ground (faint scan lines and dots, plus an SVG fibre layer), every section a
// piece of paper cut out and stuck down: red and cream title pieces with torn clip-path edges,
// cream and yellow notes with a hard 3px/5px shadow, photos with a white border, translucent
// tape strips, a corkboard-style CTA and a torn dark strip as footer. Each piece is rotated a
// degree or two and straightens and lifts on hover (springy var(--ease)).
// clip-path cuts a piece's own box-shadow, so shadows of torn pieces are drop-shadow filters on
// the parent list; torn edges are kept inside the padding so no text is clipped, and the tape
// sticks out of the top through a clip polygon that starts above the box.
// Colours only through theme variables; fibres are an feTurbulence data URI used as a mask.
// Contrast: pieces carry the ink (or the matching on-colour) as text; the raw red is a fill
// only. The only raw-ink text is none: the hero title uses --color-on-accent-fill on the red piece.

const INK = "var(--color-text)";
const RED = "var(--color-accent-fill)";
const BLU = "var(--color-accent-2)";
const YEL = "var(--color-x1)";
const PAPER = "var(--color-surface)";
// The demo's #fffbe9 note: the surface warmed by a little yellow.
const NOTE = `color-mix(in srgb,${YEL} 14%,${PAPER})`;
// Dark corkboard (demo .board): the ground darkened with ink.
const BOARD = `color-mix(in srgb,${INK} 16%,var(--color-bg))`;
const SH = "3px 4px 0 rgba(0,0,0,.2)";
const SH_UP = "5px 9px 0 rgba(0,0,0,.2)";
const POP = "transform var(--dur) var(--ease),filter var(--dur) var(--ease),box-shadow var(--dur) var(--ease),background-color var(--dur) ease";
const DS = "filter:drop-shadow(3px 4px 0 rgba(0,0,0,.2))";
const DS_UP = "filter:drop-shadow(5px 9px 0 rgba(0,0,0,.2))";
const TAPE_BG = `color-mix(in srgb,${YEL} 68%,transparent)`;

// Torn edges (clip-path): a ragged paper outline; insets stay within a few px/percent.
const TORN_A = "polygon(0 4%,18% 1%,41% 4%,63% 0,84% 3%,100% 1%,99% 96%,78% 100%,55% 96%,30% 100%,8% 96%,0 99%)";
const TORN_B = "polygon(1% 0,100% 5%,98% 100%,0 95%)";
const TORN_C = "polygon(0 3%,100% 0,98% 97%,3% 100%)";
// Boxes with tape above them keep the top free (-20px) and tear only the bottom and the sides.
const TORN_BOT = "polygon(0 -20px,100% -20px,100% 97%,86% 99%,70% 96%,52% 100%,33% 96%,15% 99%,0 96%)";
const TORN_BOT2 = "polygon(0 -20px,100% -20px,99% 96%,82% 100%,61% 96%,40% 99%,19% 96%,0 100%)";
// Torn top edge of a dark strip (footer) and of the section bands.
const TORN_TOP = "polygon(0 8px,6% 2px,13% 7px,21% 0,31% 7px,42% 2px,53% 8px,64% 1px,75% 6px,86% 0,94% 6px,100% 2px,100% 100%,0 100%)";
const BAND = "polygon(0 5px,7% 1px,15% 6px,24% 0,34% 5px,45% 1px,56% 6px,67% 0,78% 5px,88% 1px,100% 5px,100% calc(100% - 5px),91% calc(100% - 1px),80% calc(100% - 6px),68% 100%,57% calc(100% - 5px),44% calc(100% - 1px),32% calc(100% - 6px),19% 100%,9% calc(100% - 4px),0 calc(100% - 1px))";

const svg = (body: string, w: number, h: number) =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'%3E${body}%3C/svg%3E")`;
// Paper fibres: stretched fractal noise as an alpha mask (the colour comes from the layer).
const FIBRE = svg("%3Cfilter id='f' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.02 .35' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2.2 -.95'/%3E%3C/filter%3E%3Crect width='240' height='240' filter='url%28%23f%29'/%3E", 240, 240);
const mask = (u: string, size: string) => `-webkit-mask:${u} 0 0/${size};mask:${u} 0 0/${size}`;

// Translucent tape strip with serrated ends; place it with position:absolute on a relative box.
const TAPE = (rot: string, left = "50%") =>
  `content:"";position:absolute;z-index:3;top:-.8rem;left:${left};width:5.5rem;height:1.6rem;background:${TAPE_BG};transform:translateX(-50%) rotate(${rot});clip-path:polygon(0 0,3% 25%,0 50%,3% 75%,0 100%,100% 100%,97% 75%,100% 50%,97% 25%,100% 0);pointer-events:none`;

const H2 = [".wf-text__heading", ".wf-text-image__heading", ".wf-cards__heading", ".wf-gallery__heading", ".wf-testimonials__heading", ".wf-video__heading", ".wf-form__heading"];

export const CSS = `
body{background-color:var(--color-bg);background-image:repeating-linear-gradient(0deg,color-mix(in srgb,${INK} 4%,transparent) 0 1px,transparent 1px 4px),radial-gradient(color-mix(in srgb,${INK} 6%,transparent) 1px,transparent 1.5px);background-size:auto,9px 9px;font-size:1.0625rem;line-height:1.55;overflow-x:clip}
body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:color-mix(in srgb,${INK} 7%,transparent);${mask(FIBRE, "240px 240px")}}
h1,h2,h3{font-weight:400;line-height:1.05;overflow-wrap:anywhere}
:focus-visible{outline:3px solid ${INK};outline-offset:3px}
.wf-eyebrow{display:inline-block;padding:.15em .7em .2em;background:${YEL};color:${INK};font-family:var(--font-body);font-size:.875rem;line-height:1.35;letter-spacing:.02em;text-transform:none;transform:rotate(-2deg);clip-path:${TORN_C}}

.wf-btn{min-height:3rem;padding:.4rem 1.6rem;border:0;border-radius:0;font-family:var(--font-heading);font-weight:400;font-size:1.5rem;letter-spacing:.02em;line-height:1.2;clip-path:${TORN_C};transform:rotate(-1.5deg);transition:${POP}}
.wf-btn:hover{transform:rotate(1deg) scale(1.05)}
.wf-btn:active{transform:rotate(0) scale(.97) translateY(2px)}
.wf-btn--primary,.wf-btn--primary:hover{background:${RED};color:var(--color-on-accent-fill)}
.wf-btn--secondary,.wf-btn--secondary:hover{background:${BLU};color:var(--color-on-accent-2)}
.wf-btn:focus-visible{outline:none;box-shadow:inset 0 0 0 3px ${INK}}
.wf-hero__actions,.wf-cta__actions{${DS}}

.wf-prose a{color:${INK};font-weight:400;text-decoration-line:underline;text-decoration-thickness:4px;text-decoration-color:color-mix(in srgb,${RED} 70%,transparent);text-underline-offset:.12em}
.wf-prose a:hover{background:${YEL};text-decoration-color:${RED}}

/* Section bands are paper sheets with ragged top and bottom edges. */
.wf-bg-surface,.wf-bg-accent-soft{position:relative;clip-path:${BAND}}
.wf-bg-surface{background:${PAPER}}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}

html{scroll-padding-top:5rem}
.wf-navbar{position:sticky;top:0;z-index:20;background:color-mix(in srgb,var(--color-bg) 94%,transparent)}
.wf-navbar__inner{min-height:4rem}
.wf-navbar__brand{font-size:1.875rem;font-weight:400;letter-spacing:.01em;transform:rotate(-3deg);transform-origin:left;color:${INK}}
.wf-navbar__links{gap:.75rem}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{display:inline-block;padding:.4rem .95rem;margin:0;border:0;border-radius:0;background:${PAPER};color:${INK};font-size:1rem;font-weight:400;line-height:1.4;text-decoration:none;clip-path:polygon(0 4%,100% 0,98% 96%,2% 100%);transform:rotate(1deg);transition:${POP}}
.wf-navbar__links li:nth-child(even) a{transform:rotate(-2deg)}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{background:${YEL};color:${INK};text-decoration:none;transform:rotate(0) translateY(-2px)}
.wf-navbar__toggle{min-height:2.75rem;padding-inline:1rem;border:0;border-radius:0;background:${PAPER};color:${INK};font-family:var(--font-heading);font-size:1.125rem;font-weight:400;clip-path:polygon(0 4%,100% 0,98% 96%,2% 100%);transform:rotate(1.5deg);transition:${POP}}
.wf-navbar__links a:focus-visible,.wf-navbar__toggle:focus-visible,.wf-video__play:focus-visible{clip-path:none;outline:3px solid ${INK};outline-offset:2px}
.wf-video__play:focus-visible{outline-color:${PAPER}}
.wf-navbar__toggle:active{transform:rotate(0) scale(.96)}
.wf-navbar__menu[open] .wf-navbar__toggle{background:${YEL}}
.wf-navbar__icon,.wf-navbar__icon::before,.wf-navbar__icon::after{height:3px}
.wf-navbar__panel{display:flex;flex-direction:column;gap:1rem;min-height:calc(100dvh - 4rem);padding-top:1.5rem;padding-bottom:2rem;overflow-y:auto;background:var(--color-bg);background-image:repeating-linear-gradient(0deg,color-mix(in srgb,${INK} 4%,transparent) 0 1px,transparent 1px 4px)}
.wf-navbar__panel-links{display:grid;gap:1rem;margin:0}
.wf-navbar__panel-links a{display:block;padding:.6rem 1.125rem;background:${NOTE};color:${INK};font-family:var(--font-heading);font-size:1.625rem;line-height:1.15;box-shadow:${SH};transform:rotate(-1.5deg)}
.wf-navbar__panel-links li:nth-child(even) a{transform:rotate(1.2deg);background:${PAPER}}
.wf-navbar__panel-links a[aria-current="page"]{background:${YEL}}
.wf-navbar__panel .wf-btn{min-height:3.5rem;font-size:1.625rem}
@media (min-width:768px){
.wf-navbar__cta{min-height:2.5rem;padding:.2rem 1.1rem;font-size:1.25rem}
.wf-navbar--centered .wf-navbar__inner{min-height:5rem}
.wf-navbar--centered .wf-navbar__brand{font-size:2.25rem}
}

/* Hero: the title is a red scrap with white marker lettering; the subtitle a cream note; the photo is taped. */
.wf-hero{position:relative;overflow:clip}
.wf-hero__content{position:relative}
.wf-hero__title{display:inline-block;max-width:100%;padding:.12em .24em .16em;background:${RED};color:var(--color-on-accent-fill);font-size:calc(var(--heading-scale) * clamp(2.5rem, 0.6rem + 4.6vw, 4.5rem));line-height:1;letter-spacing:.01em;transform:rotate(-2deg);transform-origin:left bottom;clip-path:polygon(0 6%,98% 0,100% 94%,3% 100%)}
.wf-hero__eyebrow{margin-bottom:1.25rem}
.wf-hero__subtitle{display:inline-block;max-width:36ch;margin-top:1.5rem;padding:.85rem 1.1rem;background:${NOTE};color:${INK};font-size:1.25rem;line-height:1.4;box-shadow:${SH};transform:rotate(-1deg)}
.wf-hero__actions{gap:1.1rem;margin-top:1.75rem}
.wf-hero--centered .wf-hero__title{transform-origin:center}
.wf-hero--centered .wf-hero__subtitle{margin-inline:auto}
.wf-hero__media{position:relative;${DS_UP.replace("5px 9px","6px 8px")}}
.wf-hero--split .wf-hero__media{margin:.5rem .75rem .75rem .25rem;transform:rotate(3deg);transition:${POP}}
.wf-hero--split .wf-hero__media:hover{transform:rotate(0) translateY(-6px)}
.wf-hero--centered .wf-hero__media{margin-top:var(--space-gap);transform:rotate(-1.5deg)}
.wf-hero--split .wf-hero__media::before,.wf-hero--centered .wf-hero__media::before{${TAPE("-4deg")}}
.wf-hero__img{border:0;border-radius:0;clip-path:polygon(0 3%,97% 0,100% 97%,4% 100%)}
.wf-hero__art{border:0;border-radius:0;background:linear-gradient(160deg,${BLU},color-mix(in srgb,${BLU} 55%,${PAPER}) 55%,color-mix(in srgb,${YEL} 50%,${PAPER}));clip-path:polygon(0 3%,97% 0,100% 97%,4% 100%)}
.wf-hero__shape--a{background:${YEL}}
.wf-hero__shape--a::before{background:${RED};clip-path:circle(46%)}
.wf-hero__shape--b,.wf-hero__shape--d::before{background:${INK}}
.wf-hero__shape--c::before{background:${RED}}
.wf-hero__shape--c::after{background:${PAPER}}
/* Fullbleed: with an image the scrim stays and the pieces sit on it; without, the ground is a corkboard and the text is ink. */
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__title{color:var(--color-on-accent-fill)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle,.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow{color:${INK}}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__media{filter:none}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__img{clip-path:none}
.wf-hero--fullbleed:not(.wf-hero--with-image){background:${BOARD};background-image:repeating-linear-gradient(45deg,color-mix(in srgb,${INK} 5%,transparent) 0 2px,transparent 2px 6px);color:${INK}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-eyebrow,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__subtitle{color:${INK}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:${RED};color:var(--color-on-accent-fill)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--secondary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--secondary:hover{background:${BLU};color:var(--color-on-accent-2)}
.wf-hero--editorial .wf-hero__masthead{border-top:4px solid ${INK};border-image:none}
.wf-hero--editorial .wf-hero__deck>*+*{border-left:2px dashed color-mix(in srgb,${INK} 45%,transparent)}
.wf-hero--editorial .wf-hero__media{transform:rotate(1.5deg)}
.wf-hero--editorial .wf-hero__media::before{${TAPE("3deg")}}
.wf-hero__caption{display:inline-block;padding:.1rem .6rem;background:${NOTE};color:${INK};font-size:.8125rem;transform:rotate(-1deg);box-shadow:${SH}}
@media (min-width:900px){
.wf-hero--split .wf-hero__inner{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);column-gap:clamp(1.5rem,3vw,2.5rem)}
}
@media (max-width:767px){
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.5rem,12vw,3.5rem))}
.wf-hero--split .wf-hero__media{margin-inline:.5rem}
}

/* Section headings: a cream strip of paper with a marker underline in the red ink. */
${H2.join(",")}{display:inline-block;max-width:100%;padding:0 .3em .05em;background-color:${PAPER};background-image:linear-gradient(transparent 76%,color-mix(in srgb,${RED} 60%,transparent) 76% 90%,transparent 90%);font-size:calc(var(--heading-scale) * clamp(2.125rem, 1.1rem + 3.4vw, 3.5rem));line-height:1.15;box-shadow:${SH};transform:rotate(-1deg)}
.wf-text__heading{margin-bottom:1.5rem}
.wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(2.25rem, 1.2rem + 4vw, 4.25rem));line-height:1.05;transform:rotate(-1deg)}
.wf-text__body{line-height:1.65}
.wf-text__body--editorial>p:first-child::first-letter{float:left;padding:.02em .16em .06em;margin:.08em .12em 0 0;background:${RED};color:var(--color-on-accent-fill);font-family:var(--font-heading);font-size:3.4em;line-height:.95;transform:rotate(-4deg)}
@media (min-width:900px){
.wf-text__body--editorial{column-rule:2px dashed color-mix(in srgb,${INK} 35%,transparent)}
}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:${INK}}

.wf-text-image__media{position:relative;${DS_UP.replace("5px 9px","6px 8px")};transform:rotate(2deg);transition:${POP}}
.wf-text-image__media:hover{transform:rotate(0) translateY(-6px)}
.wf-text-image__media::before{${TAPE("-4deg")}}
.wf-text-image__img,.wf-text-image__art{border:0;border-radius:0;clip-path:polygon(0 2%,98% 0,100% 98%,3% 100%)}
.wf-text-image__art{background:linear-gradient(160deg,${BLU},color-mix(in srgb,${BLU} 55%,${PAPER}) 55%,color-mix(in srgb,${YEL} 50%,${PAPER}))}
.wf-text-image__shape--a{background:${YEL}}
.wf-text-image__shape--b{background:${RED}}
.wf-text-image__shape--c{background:${INK}}

/* Cards are paper notes (cream, yellow, white), torn at the bottom, taped on top, tilted. The drop shadow sits on the list because clip-path cuts a box-shadow. */
.wf-cards__list{gap:1.75rem;${DS}}
.wf-cards__item,.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item,.wf-cards--numbered .wf-cards__item{--color-muted:currentColor;position:relative;padding:1.5rem 1.35rem 1.75rem;border:0;border-radius:0;background:${NOTE};color:${INK};clip-path:${TORN_BOT};transform:rotate(-1.5deg);transition:${POP}}
.wf-cards__item:nth-child(3n+2){background:${YEL};transform:rotate(2deg);clip-path:${TORN_BOT2}}
.wf-cards__item:nth-child(3n){background:${PAPER};transform:rotate(-.5deg)}
.wf-cards__item::after{${TAPE("-3deg")}}
.wf-cards__item:nth-child(even)::after{${TAPE("4deg", "40%")}}
.wf-cards__item:hover,.wf-cards__item:nth-child(n):hover{transform:rotate(0) translateY(-6px)}
.wf-cards__title{font-size:calc(var(--heading-scale) * 1.75rem);line-height:1.1;overflow-wrap:anywhere}
.wf-cards__text{margin-top:.625rem;color:inherit;font-size:1rem;line-height:1.55}
.wf-cards__link{margin-top:1rem;align-self:flex-start;color:${INK};font-weight:400;text-decoration:underline;text-decoration-thickness:3px;text-decoration-color:${RED};text-underline-offset:.15em}
.wf-cards__link:hover{background:color-mix(in srgb,${YEL} 70%,transparent)}
.wf-cards__img,.wf-cards--boxed .wf-cards__img{width:calc(100% + 2.7rem);max-width:none;margin:-1.5rem -1.35rem 1.1rem;border-radius:0}
.wf-cards--numbered .wf-cards__list{row-gap:2.75rem;padding-top:1rem}
.wf-cards--numbered .wf-cards__item{padding-top:2.5rem}
.wf-cards--numbered .wf-cards__item::before{top:-.2rem;left:1.1rem;width:auto;min-width:3rem;height:auto;padding:.1rem .7rem;border:0;border-radius:0;background:${RED};color:var(--color-on-accent-fill);font-size:1.75rem;line-height:1.15;transform:rotate(-5deg);clip-path:${TORN_C}}

/* Testimonials: torn notes on yellow and cream paper, taped, with handwriting-style names. */
.wf-testimonials__list{gap:2.5rem 1.75rem;${DS}}
.wf-testimonials__item{gap:1.25rem}
.wf-testimonials__quote{position:relative;padding:1.4rem 1.5rem 1.6rem;background:${NOTE};color:${INK};font-family:var(--font-body);font-size:calc(var(--heading-scale) * 1.125rem);line-height:1.45;letter-spacing:0;clip-path:${TORN_BOT};transform:rotate(-1.2deg);transition:${POP}}
.wf-testimonials__quote::after{${TAPE("3deg")}}
.wf-testimonials__item:nth-child(even) .wf-testimonials__quote{background:${YEL};transform:rotate(1.5deg);clip-path:${TORN_BOT2}}
.wf-testimonials__item:hover .wf-testimonials__quote{transform:rotate(0) translateY(-5px)}
.wf-testimonials__who{padding-left:.75rem}
.wf-testimonials__avatar{width:3.25rem;height:3.25rem;border:3px solid ${PAPER};border-radius:0;box-shadow:${SH};transform:rotate(-4deg)}
.wf-testimonials__name{font-family:var(--font-heading);font-size:1.375rem;font-weight:400}
.wf-testimonials__role{color:${INK};font-size:.9375rem}
.wf-testimonials--grid .wf-testimonials__item{padding:0;border:0;border-radius:0;background:transparent}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{padding:clamp(1.5rem,3vw,2.25rem) clamp(1.5rem,4vw,2.5rem);font-size:calc(var(--heading-scale) * clamp(1.375rem,1rem + 1.6vw,2rem))}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding:0;border-top:0}

/* Gallery: photos with a thick white border, taped, each a little off square. */
.wf-gallery__item{position:relative}
.wf-gallery__item::before{${TAPE("-4deg")}}
.wf-gallery__item:nth-child(even)::before{${TAPE("3deg", "56%")}}
.wf-gallery__link{border:8px solid ${PAPER};border-bottom-width:14px;border-radius:0;background:${PAPER};box-shadow:${SH};transform:rotate(-1.5deg);transition:${POP}}
.wf-gallery__item:nth-child(even) .wf-gallery__link{transform:rotate(1.8deg)}
.wf-gallery__item:nth-child(3n) .wf-gallery__link{transform:rotate(-.6deg)}
.wf-gallery__link:hover,.wf-gallery__item:nth-child(n) .wf-gallery__link:hover{transform:rotate(0) translateY(-6px);box-shadow:${SH_UP}}
.wf-gallery__link:active{transform:rotate(0) translateY(0);box-shadow:${SH}}
.wf-gallery__caption{display:inline-block;margin-top:.9rem;padding:.05rem .6rem;background:${NOTE};color:${INK};font-size:.875rem;transform:rotate(-1deg);box-shadow:${SH}}
.wf-gallery__placeholder{border:2px dashed color-mix(in srgb,${INK} 45%,transparent);border-radius:0}
.wf-gallery--grid .wf-gallery__list,.wf-gallery--carousel .wf-gallery__list{gap:1.75rem}
.wf-gallery--masonry .wf-gallery__list{column-gap:1.75rem}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:1.75rem;break-inside:avoid}
.wf-gallery--carousel .wf-gallery__list{padding:1.25rem .75rem 1.25rem .75rem}
.wf-gallery__nav{width:3rem;height:3rem;border:0;border-radius:0;background:${YEL};color:${INK};font-weight:400;box-shadow:${SH};transform:rotate(-3deg);transition:${POP}}
.wf-gallery__nav:hover{background:${PAPER};transform:rotate(2deg)}
.wf-gallery__nav:active{transform:scale(.94)}
.wf-lightbox__img{border:10px solid ${PAPER};border-bottom-width:18px;box-shadow:${SH_UP}}
.wf-lightbox__caption{display:inline-block;padding:.15rem .8rem;background:${NOTE};color:${INK};transform:rotate(-1deg)}
.wf-lightbox__btn{width:3rem;height:3rem;border:0;border-radius:0;background:${YEL};color:${INK};box-shadow:${SH};transition:${POP}}
.wf-lightbox__btn:hover{background:${RED};color:var(--color-on-accent-fill);transform:rotate(-4deg)}
.wf-lightbox__btn:active{transform:scale(.94)}

/* CTA: the demo's corkboard (darker kraft, diagonal hatch, white border) or a taped note. */
.wf-cta--banner{--color-muted:currentColor;background:${BOARD};background-image:repeating-linear-gradient(45deg,color-mix(in srgb,${INK} 5%,transparent) 0 2px,transparent 2px 6px);color:${INK};border-block:10px solid ${PAPER};box-shadow:inset 0 0 40px rgba(0,0,0,.2)}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:${RED};color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-btn--secondary,.wf-cta--banner .wf-btn--secondary:hover{background:${PAPER};color:${INK}}
.wf-cta--banner .wf-cta__text,.wf-cta--split .wf-cta__text{color:${INK}}
.wf-cta--centered .wf-cta__heading{max-width:20ch}
.wf-cta--split .wf-cta__inner{position:relative;width:calc(100% - 2 * clamp(1.25rem,5vw,3rem));padding:clamp(1.5rem,4vw,2.5rem);background:${NOTE};color:${INK};box-shadow:${SH_UP};transform:rotate(-1deg)}
.wf-cta--split .wf-cta__inner::before{${TAPE("-3deg")}}
.wf-cta--split .wf-btn--secondary,.wf-cta--split .wf-btn--secondary:hover{background:${BLU};color:var(--color-on-accent-2)}

.wf-video__frame{border:10px solid ${PAPER};border-radius:0;background:${BOARD};box-shadow:inset 0 0 40px rgba(0,0,0,.2),${SH};transform:rotate(-.8deg)}
.wf-video__frame:not(:has(.wf-video__poster)){background-image:repeating-linear-gradient(45deg,color-mix(in srgb,${INK} 5%,transparent) 0 2px,transparent 2px 6px)}
.wf-video__play{width:4.75rem;height:4.75rem;border:0;border-radius:0;background:${RED};color:var(--color-on-accent-fill);clip-path:${TORN_C};transition:${POP}}
.wf-video__play:hover{transform:rotate(-6deg) scale(1.08)}
.wf-video__note{padding:.1rem .7rem;border-radius:0;background:${NOTE};color:${INK};font-size:.875rem;transform:rotate(-1deg)}
.wf-video__poster ~ .wf-video__preview{color:var(--color-on-scrim)}

.wf-form__form{gap:1.25rem}
.wf-form__label{font-family:var(--font-body);font-size:1rem;letter-spacing:.02em}
.wf-form__input{min-height:3rem;padding:.6rem .8rem;border:2px solid ${INK};border-radius:0;background:${NOTE};color:${INK};font-family:var(--font-body)}
.wf-form__input:focus-visible{outline:3px solid ${INK};outline-offset:3px;background:${PAPER}}
.wf-form__form .wf-btn:focus-visible{outline:3px solid ${INK};outline-offset:4px}
.wf-form__form .wf-btn:disabled{transform:rotate(0) translateY(2px)}
.wf-form__status:not(:empty){justify-self:start;padding:.4rem .9rem;border-radius:0;background:${YEL};color:${INK};box-shadow:${SH};transform:rotate(-1deg)}
.wf-form--split .wf-form__form{position:relative;padding:clamp(1.5rem,4vw,2rem);background:${NOTE};box-shadow:${SH_UP};transform:rotate(.8deg)}
.wf-form--split .wf-form__form::before{${TAPE("-3deg")}}

/* Footer: a strip of dark paper torn along its top edge. */
.wf-footer{--color-muted:var(--color-bg);background:${INK};color:var(--color-bg);clip-path:${TORN_TOP};padding-top:calc(var(--space-section, 3rem) * .5 + 10px);font-size:1rem}
.wf-footer :focus-visible{outline-color:${YEL}}
.wf-footer__links{gap:.5rem}
.wf-footer__links a{display:inline-block;padding:.2rem .7rem;color:var(--color-bg);text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:.2em;transition:${POP}}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{background:${YEL};color:${INK};text-decoration:none;transform:rotate(-2deg)}
.wf-footer--columns .wf-footer__text,.wf-footer__brand{color:${YEL};font-family:var(--font-heading);font-size:1.5rem;line-height:1.1}

/* The 404 and form-sent CSS comes after the pack, hence main.wf-404. */
main.wf-404 h1{display:inline-block;padding:.1em .3em .15em;background:${RED};color:var(--color-on-accent-fill);font-size:clamp(3.5rem,12vw,7rem);transform:rotate(-2deg);clip-path:polygon(0 6%,98% 0,100% 94%,3% 100%)}
main.wf-404 a{display:inline-block;padding:.3rem 1.3rem;background:${PAPER};color:${INK};font-family:var(--font-heading);font-size:1.5rem;text-decoration:none;box-shadow:${SH};transform:rotate(1.5deg)}

@media (max-width:767px){
.wf-cards__item:nth-child(n),.wf-testimonials__item:nth-child(n) .wf-testimonials__quote,.wf-cta--split .wf-cta__inner,.wf-form--split .wf-form__form,.wf-video__frame{transform:rotate(-.6deg)}
.wf-cards__item:nth-child(even),.wf-testimonials__item:nth-child(even) .wf-testimonials__quote{transform:rotate(.8deg)}
}
`;
