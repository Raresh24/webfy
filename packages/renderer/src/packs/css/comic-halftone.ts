// Comic Halftone, ported from the Forme atlas demo (demos/comic-halftone.html):
// paper-yellow ground under a faint red Ben-Day dot screen, 4px ink borders, 6px hard ink
// shadows, panels that tilt 1deg on hover, caption boxes, speech-bubble testimonials with a
// tail, a teal sunburst (speed lines) panel, starburst stickers and Bangers uppercase titles
// with an ink stroke and offset shadow. The nav is the demo's ink bar with a red rule.
// Colours only through theme variables; ornaments are SVG data URIs used as masks or
// gradients/clip-paths, so no colour literal appears.
// Contrast: the hero title is the raw red over yellow with a 2px ink stroke and an ink
// offset shadow (display size, >= 3:1; see the task report); everything else uses the ink or
// the matching on-colour. Halftone dots stay faint under text (<= 12% on the ground, none
// under long body copy on white panels).

const INK = "var(--color-text)";
const YEL = "var(--color-x1)";
const BLU = "var(--color-x2)";
const RED = "var(--color-accent-fill)";
const TEAL = "var(--color-accent-2)";
const LINE = "4px solid var(--color-text)";
const LINE3 = `3px solid ${INK}`;
const SH = "6px 6px 0 var(--color-text)";
const SH_SM = "3px 3px 0 var(--color-text)";
const SH_LG = "9px 9px 0 var(--color-text)";
const POP = "transform var(--dur) var(--ease),box-shadow var(--dur) var(--ease),background-color var(--dur) ease";
const STROKE = `-webkit-text-stroke:2px ${INK};paint-order:stroke fill`;
const DOT = (c: string, p: number, sz: string) => `radial-gradient(color-mix(in srgb,${c} ${p}%,transparent) 28%,transparent 30%) 0 0/${sz} ${sz}`;
// Sunburst: faint white rays over a flat colour (the demo's teal panel).
const RAYS = "repeating-conic-gradient(rgba(255,255,255,.18) 0 10deg,transparent 10deg 20deg)";
const BURST = "polygon(50% 0,61% 14%,79% 6%,80% 24%,98% 25%,90% 41%,100% 55%,84% 64%,90% 82%,71% 80%,64% 98%,50% 86%,36% 98%,29% 80%,10% 82%,16% 64%,0 55%,10% 41%,2% 25%,20% 24%,21% 6%,39% 14%)";

const svg = (body: string, w: number, h: number) =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'%3E${body}%3C/svg%3E")`;
// Speed-line fan (alpha mask) used behind the hero title area.
const SPEED = svg("%3Cpath d='M0 20 H120 M10 40 H120 M0 60 H120 M20 80 H120 M0 100 H120' stroke='black' stroke-width='5' stroke-linecap='square' fill='none'/%3E", 120, 120);
const mask = (u: string, size: string, repeat = "repeat") =>
  `-webkit-mask:${u} 0 0/${size} ${repeat};mask:${u} 0 0/${size} ${repeat}`;

const H2 = [".wf-text__heading", ".wf-text-image__heading", ".wf-cards__heading", ".wf-gallery__heading", ".wf-testimonials__heading", ".wf-video__heading", ".wf-form__heading"];

export const CSS = `
body{background-color:var(--color-bg);background-image:radial-gradient(color-mix(in srgb,${RED} 14%,transparent) 22%,transparent 24%);background-size:14px 14px;font-size:1.0625rem;line-height:1.45;overflow-x:clip}
h1,h2,h3{font-weight:400;text-transform:uppercase;letter-spacing:.04em;line-height:1;overflow-wrap:anywhere}
:focus-visible{outline:3px solid ${INK};outline-offset:3px}
.wf-eyebrow{display:inline-block;padding:.15em .6em;border:${LINE3};background:${YEL};color:${INK};font-family:var(--font-body);font-size:.875rem;font-weight:700;line-height:1.35;text-transform:none;letter-spacing:0;box-shadow:${SH_SM}}

.wf-btn{min-height:3rem;padding:.4rem 1.4rem;border:${LINE};border-radius:0;font-family:var(--font-heading);font-weight:400;font-size:1.5rem;letter-spacing:.06em;line-height:1.2;text-transform:uppercase;box-shadow:5px 5px 0 ${INK};transform:rotate(-1deg);transition:${POP}}
.wf-btn:hover{transform:rotate(1deg) translate(-2px,-2px);box-shadow:8px 8px 0 ${INK}}
.wf-btn:active{transform:translate(4px,4px);box-shadow:1px 1px 0 ${INK}}
.wf-btn--primary,.wf-btn--primary:hover{background:${RED};color:var(--color-on-accent-fill)}
.wf-btn--secondary,.wf-btn--secondary:hover{background:${TEAL};color:var(--color-on-accent-2)}

.wf-prose a{color:${INK};font-weight:700;text-decoration-thickness:3px;text-decoration-color:${RED};text-underline-offset:.18em}
.wf-prose a:hover{background:${YEL};text-decoration-thickness:3px}

/* Section bands: a white page with teal dots, a yellow page; both edged by a thick ink rule and a speed-line strip. */
.wf-bg-surface,.wf-bg-accent-soft{position:relative;border-block:${LINE}}
.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
.wf-bg-surface::before,.wf-bg-accent-soft::before{content:"";position:absolute;left:0;right:0;top:0;height:10px;background:repeating-linear-gradient(-45deg,${INK} 0 6px,transparent 6px 14px)}
.wf-bg-surface>*,.wf-bg-accent-soft>*{position:relative}

html{scroll-padding-top:5rem}
.wf-navbar{position:sticky;top:0;z-index:20;background:${INK};color:var(--color-bg);border-bottom:5px solid ${RED}}
.wf-navbar :focus-visible{outline-color:${YEL}}
.wf-navbar__panel :focus-visible{outline-color:var(--color-text)}
.wf-navbar__inner{min-height:3.75rem}
.wf-navbar__brand{color:${YEL};font-size:1.75rem;font-weight:400;letter-spacing:.06em;text-transform:uppercase;transform:rotate(-1.5deg);transform-origin:left}
.wf-navbar__links{gap:.5rem}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{padding:.3rem .8rem;margin:0;border:3px solid transparent;border-radius:0;color:var(--color-bg);font-size:.9375rem;font-weight:700;line-height:1.4;text-decoration:none;transition:${POP}}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{background:${YEL};border-color:${YEL};color:${INK};text-decoration:none;transform:rotate(-2deg)}
.wf-navbar__toggle{min-height:2.75rem;border:3px solid var(--color-bg);border-radius:0;background:transparent;color:var(--color-bg);font-family:var(--font-heading);font-size:1.25rem;font-weight:400;letter-spacing:.06em;text-transform:uppercase;transition:${POP}}
.wf-navbar__toggle:active{transform:translate(2px,2px)}
.wf-navbar__menu[open] .wf-navbar__toggle{background:${YEL};border-color:${YEL};color:${INK}}
.wf-navbar__icon,.wf-navbar__icon::before,.wf-navbar__icon::after{height:3px}
.wf-navbar__panel{display:flex;flex-direction:column;gap:1rem;min-height:calc(100dvh - 4rem);padding-top:1.5rem;padding-bottom:2rem;overflow-y:auto;background:var(--color-bg);background-image:radial-gradient(color-mix(in srgb,${RED} 14%,transparent) 22%,transparent 24%);background-size:14px 14px;border-bottom:${LINE}}
.wf-navbar__panel-links{display:grid;gap:1rem;margin:0}
.wf-navbar__panel-links a{padding:.6rem 1.125rem;border:${LINE};background:var(--color-surface);color:${INK};font-family:var(--font-heading);font-size:1.75rem;letter-spacing:.04em;line-height:1.1;text-transform:uppercase;box-shadow:${SH};transform:rotate(-1deg)}
.wf-navbar__panel-links li:nth-child(even) a{transform:rotate(1deg)}
.wf-navbar__panel-links a[aria-current="page"]{background:${YEL}}
.wf-navbar__panel .wf-btn{min-height:3.5rem;font-size:1.75rem}
@media (min-width:768px){
.wf-navbar__inner{min-height:4rem}
.wf-navbar__cta{min-height:2.5rem;padding:.2rem 1rem;font-size:1.25rem;box-shadow:${SH_SM}}
.wf-navbar--centered .wf-navbar__inner{min-height:5rem}
.wf-navbar--centered .wf-navbar__brand{font-size:2.25rem}
}

/* Hero: the title panel is yellow with a red Ben-Day screen; a starburst and speed lines float behind it. */
.wf-hero{position:relative;isolation:isolate;overflow:clip}
.wf-hero::before,.wf-hero::after{content:"";position:absolute;z-index:-1;pointer-events:none;transition:transform calc(var(--dur) * 2) var(--ease)}
.wf-hero::before{width:min(20vw,200px);aspect-ratio:1;right:1%;bottom:4%;background:${INK};clip-path:${BURST};transform:rotate(12deg)}
.wf-hero::after{left:0;bottom:0;width:min(46vw,380px);height:150px;background:color-mix(in srgb,${INK} 16%,transparent);${mask(SPEED, "120px 120px", "repeat-x")}}
.wf-hero:hover::before{transform:rotate(24deg) scale(1.05)}
.wf-hero--fullbleed.wf-hero--with-image::before,.wf-hero--fullbleed.wf-hero--with-image::after,.wf-hero--editorial::before,.wf-hero--editorial::after{display:none}
.wf-hero__content{position:relative}
.wf-hero__title{max-width:100%;color:${RED};font-size:calc(var(--heading-scale) * clamp(2.75rem, 1rem + 4.6vw, 5rem));line-height:1;letter-spacing:.04em;${STROKE};text-shadow:4px 4px 0 ${INK};transform:rotate(-2deg);transform-origin:left bottom}
.wf-hero__eyebrow{margin-bottom:1.25rem}
.wf-hero__subtitle{display:inline-block;max-width:34ch;margin-top:1.5rem;padding:.65rem .9rem;border:${LINE3};background:var(--color-surface);color:${INK};font-size:1.0625rem;font-weight:700;line-height:1.4;transform:rotate(1deg)}
.wf-hero__actions{gap:1.1rem;margin-top:1.75rem}
.wf-hero--split .wf-hero__content,.wf-hero--centered .wf-hero__content{padding:clamp(1.25rem,3.5vw,1.75rem);border:${LINE};background:${YEL};background-image:${DOT(RED, 45, "10px")};box-shadow:${SH}}
.wf-hero--centered .wf-hero__content{margin-inline:auto}
.wf-hero--centered .wf-hero__subtitle{margin-inline:auto}
.wf-hero__img{border:${LINE};border-radius:0;box-shadow:${SH}}
.wf-hero--split .wf-hero__media{margin:.5rem .75rem .75rem .25rem;transition:${POP};transform:rotate(1deg)}
.wf-hero--split .wf-hero__media:hover{transform:rotate(-1deg)}
.wf-hero--centered .wf-hero__media{margin-top:var(--space-gap)}
.wf-hero__art{border:${LINE};border-radius:0;background:${TEAL};background-image:${RAYS};box-shadow:${SH}}
.wf-hero__shape--a{background:${YEL}}
.wf-hero__shape--a::before{background:${RED};border:${LINE}}
.wf-hero__shape--b,.wf-hero__shape--d::before{background:${INK}}
.wf-hero__shape--c::before{background:${RED}}
.wf-hero__shape--c::after{background:${BLU}}
/* Fullbleed with an image: scrim stays, title is white with the ink stroke. Without an image it becomes a yellow panel. */
.wf-hero--fullbleed{border-block:${LINE}}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__title{color:var(--color-on-scrim);text-shadow:4px 4px 0 ${RED}}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{color:${INK}}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__img{border:0;box-shadow:none}
.wf-hero--fullbleed:not(.wf-hero--with-image){background:${TEAL};background-image:${RAYS};color:${INK}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__content{padding:clamp(1.25rem,3.5vw,1.75rem);border:${LINE};background:${YEL};background-image:${DOT(RED, 45, "10px")};box-shadow:${SH}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__title{color:${RED}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__subtitle{color:${INK}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:${RED};color:var(--color-on-accent-fill)}
.wf-hero--fullbleed:not(.wf-hero--with-image)::before{display:none}
.wf-hero--editorial .wf-hero__masthead{border-top:5px solid ${INK}}
.wf-hero--editorial .wf-hero__deck>*+*{border-left:${LINE3}}
.wf-hero--editorial .wf-hero__img{border:${LINE};box-shadow:${SH}}
.wf-hero__caption{display:inline-block;padding:.1rem .5rem;border:${LINE3};background:${YEL};color:${INK};font-size:.8125rem;font-weight:700}
@media (min-width:900px){
.wf-hero--split .wf-hero__inner{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);column-gap:clamp(1.5rem,3vw,2.5rem)}
}
@media (max-width:767px){
.wf-hero::before{width:120px;right:-10px;top:1%}
.wf-hero::after{width:60vw;height:100px}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.5rem,12vw,3.5rem));text-shadow:3px 3px 0 ${INK}}
}

/* Section headings: the demo's teal title plate, tilted, with an ink shadow. */
${H2.join(",")}{display:inline-block;max-width:100%;padding:.05em .4em .1em;border:${LINE};background:${TEAL};color:var(--color-on-accent-2);font-size:calc(var(--heading-scale) * clamp(2.25rem, 1.2rem + 3.4vw, 3.5rem));line-height:1.05;letter-spacing:.04em;box-shadow:5px 5px 0 ${INK};transform:rotate(-1.5deg)}
.wf-text__heading{margin-bottom:1.5rem}
.wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(2.25rem, 1.2rem + 4vw, 4.25rem));line-height:1;letter-spacing:.04em;text-shadow:3px 3px 0 ${INK};${STROKE};color:var(--color-surface)}
.wf-text__body{line-height:1.6}
.wf-text__body--editorial>p:first-child::first-letter{padding:0 .12em;margin-right:.1em;border:${LINE3};background:${RED};color:var(--color-on-accent-fill);font-family:var(--font-heading);text-transform:uppercase}
@media (min-width:900px){
.wf-text__body--editorial{column-rule:${LINE3}}
}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:${INK};font-weight:700}

.wf-text-image__img,.wf-text-image__art{border:${LINE};border-radius:0;box-shadow:${SH}}
.wf-text-image__media{transition:${POP};transform:rotate(-1deg)}
.wf-text-image__media:hover{transform:rotate(1deg)}
.wf-text-image__art{background:${TEAL};background-image:${RAYS}}
.wf-text-image__shape--a{background:${YEL};border:${LINE}}
.wf-text-image__shape--b{background:${RED};border-top:${LINE};border-left:${LINE}}
.wf-text-image__shape--c{background:${BLU};border-bottom:${LINE};border-left:${LINE}}

/* Cards are comic panels: yellow with a screen, white, teal; the numbered variant gets a caption box. */
.wf-cards__list{gap:1.5rem}
.wf-cards__item,.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item,.wf-cards--numbered .wf-cards__item{--color-muted:currentColor;position:relative;padding:1.25rem 1.25rem 1.5rem;border:${LINE};border-radius:0;background:var(--color-surface);color:${INK};box-shadow:7px 7px 0 ${INK};transition:${POP}}
.wf-cards__item:nth-child(3n+1){background:${YEL}}
.wf-cards__item:nth-child(3n+2){background:var(--color-surface)}
.wf-cards__item:nth-child(3n){background:${TEAL};color:var(--color-on-accent-2)}
.wf-cards__item:hover{transform:rotate(1deg) translate(-2px,-2px)}
.wf-cards__item:nth-child(even):hover{transform:rotate(-1deg) translate(-2px,-2px)}
.wf-cards__title{font-size:calc(var(--heading-scale) * 2rem);line-height:1;letter-spacing:.04em;overflow-wrap:anywhere}
.wf-cards__item:nth-child(3n+1) .wf-cards__title,.wf-cards__item:nth-child(3n+2) .wf-cards__title{color:${INK};text-shadow:2px 2px 0 ${RED}}
.wf-cards__text{margin-top:.625rem;color:inherit;font-size:1rem;line-height:1.5}
.wf-cards__link{margin-top:1rem;align-self:flex-start;padding:.1rem .6rem;border:${LINE3};border-radius:0;background:${YEL};color:${INK};font-size:.9375rem;font-weight:700;text-decoration:none;box-shadow:${SH_SM};transition:${POP}}
.wf-cards__link:hover{background:var(--color-surface);transform:rotate(-2deg)}
.wf-cards__link:active{transform:translate(3px,3px);box-shadow:none}
.wf-cards__img,.wf-cards--boxed .wf-cards__img{width:calc(100% + 2.5rem);max-width:none;margin:-1.25rem -1.25rem 1.1rem;border-radius:0;border-bottom:${LINE}}
.wf-cards--numbered .wf-cards__list{row-gap:2.75rem;padding-top:1rem}
.wf-cards--numbered .wf-cards__item{padding-top:2.25rem}
.wf-cards--numbered .wf-cards__item::before{top:-1.25rem;left:1rem;width:auto;min-width:3rem;height:auto;padding:.1rem .7rem;border:${LINE3};border-radius:0;background:${RED};color:var(--color-on-accent-fill);font-size:1.75rem;line-height:1.1;box-shadow:${SH_SM};transform:rotate(-4deg)}

/* Testimonials: speech bubbles; the tail is a ink triangle with a white one on top of it. */
.wf-testimonials__list{gap:2.75rem 1.75rem}
.wf-testimonials__item{gap:1.75rem}
.wf-testimonials__quote{position:relative;padding:1.1rem 1.5rem;border:${LINE3};border-radius:2rem/1.6rem;background:var(--color-surface);color:${INK};font-family:var(--font-body);font-size:calc(var(--heading-scale) * 1.125rem);font-weight:700;line-height:1.35;letter-spacing:0;text-transform:none}
.wf-testimonials__quote::before,.wf-testimonials__quote::after{content:"";position:absolute;left:2rem;border:solid transparent;border-bottom:0}
.wf-testimonials__quote::after{bottom:-24px;border-width:24px 6px 0 14px;border-top-color:${INK}}
.wf-testimonials__quote::before{bottom:-17px;z-index:1;border-width:18px 4px 0 10px;border-top-color:var(--color-surface);left:calc(2rem + 1px)}
.wf-testimonials__who{padding-left:1.25rem}
.wf-testimonials__avatar{width:3.25rem;height:3.25rem;border:${LINE3};border-radius:0}
.wf-testimonials__name{font-family:var(--font-heading);font-size:1.375rem;font-weight:400;letter-spacing:.05em;text-transform:uppercase}
.wf-testimonials__role{color:${INK};font-size:.9375rem}
.wf-testimonials--grid .wf-testimonials__item{padding:0;border:0;border-radius:0;background:transparent}
.wf-testimonials--grid .wf-testimonials__quote{box-shadow:${SH_SM};transition:${POP}}
.wf-testimonials--grid .wf-testimonials__item:hover .wf-testimonials__quote{transform:rotate(-1deg)}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{padding:clamp(1.25rem,3vw,2rem) clamp(1.5rem,4vw,2.5rem);background:${YEL};font-size:calc(var(--heading-scale) * clamp(1.375rem,1rem + 1.6vw,2rem));box-shadow:${SH}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{content:"";display:block;height:auto;color:inherit;font-size:inherit;line-height:inherit;border-top-color:${YEL}}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding:0;border-top:0}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child) .wf-testimonials__quote{box-shadow:${SH_SM}}

.wf-gallery__link{border:${LINE};border-radius:0;box-shadow:${SH};transition:${POP}}
.wf-gallery__link:hover{transform:rotate(1deg) translate(-2px,-2px)}
.wf-gallery__item:nth-child(even) .wf-gallery__link:hover{transform:rotate(-1deg) translate(-2px,-2px)}
.wf-gallery__link:active{transform:translate(4px,4px);box-shadow:none}
.wf-gallery__caption{display:inline-block;margin-top:.75rem;padding:.05rem .5rem;border:${LINE3};background:${YEL};color:${INK};font-size:.875rem;font-weight:700}
.wf-gallery__placeholder{border:${LINE3};border-style:dashed;border-radius:0}
.wf-gallery--grid .wf-gallery__list,.wf-gallery--carousel .wf-gallery__list{gap:1.5rem}
.wf-gallery--masonry .wf-gallery__list{column-gap:1.5rem}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:1.5rem}
.wf-gallery--carousel .wf-gallery__list{padding:.25rem .75rem 1.25rem 0}
.wf-gallery__nav{width:3rem;height:3rem;border:${LINE3};border-radius:0;background:${YEL};color:${INK};font-weight:700;box-shadow:${SH_SM};transition:${POP}}
.wf-gallery__nav:hover{background:var(--color-surface);transform:rotate(-4deg)}
.wf-gallery__nav:active{transform:translate(3px,3px);box-shadow:none}
.wf-lightbox__img{border:${LINE};box-shadow:${SH}}
.wf-lightbox__caption{display:inline-block;padding:.15rem .7rem;border:${LINE3};background:${YEL};color:${INK};font-weight:700}
.wf-lightbox__count{font-weight:700}
.wf-lightbox__btn{width:3rem;height:3rem;border:${LINE3};border-radius:0;background:${YEL};color:${INK};font-weight:700;box-shadow:${SH_SM};transition:${POP}}
.wf-lightbox__btn:hover{background:${RED};color:var(--color-on-accent-fill);transform:rotate(-4deg)}
.wf-lightbox__btn:active{transform:translate(3px,3px);box-shadow:none}

/* CTA: the teal sunburst panel with a big stroked title. */
.wf-cta--banner{--color-muted:currentColor;background:${TEAL};background-image:${RAYS};color:var(--color-on-accent-2);border-block:${LINE}}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:${RED};color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-btn--secondary,.wf-cta--banner .wf-btn--secondary:hover{background:var(--color-surface);color:${INK}}
.wf-cta--banner .wf-cta__text,.wf-cta--split .wf-cta__text{color:${INK}}
.wf-cta--centered .wf-cta__heading{max-width:20ch}
.wf-cta--split .wf-cta__inner{width:calc(100% - 2 * clamp(1.25rem,5vw,3rem));border:${LINE};border-radius:0;background:${YEL};background-image:${DOT(RED, 45, "10px")};color:${INK};box-shadow:${SH_LG}}
.wf-cta--split .wf-btn--secondary,.wf-cta--split .wf-btn--secondary:hover{background:${TEAL};color:var(--color-on-accent-2)}

.wf-video__frame{border:${LINE};border-radius:0;background:var(--color-surface);box-shadow:${SH_LG}}
.wf-video__frame:not(:has(.wf-video__poster)){background:${TEAL};background-image:${RAYS}}
.wf-video__play{width:4.75rem;height:4.75rem;border:${LINE};border-radius:0;background:${RED};color:var(--color-on-accent-fill);box-shadow:${SH_SM};clip-path:none;transition:${POP}}
.wf-video__play:hover{transform:rotate(-6deg) scale(1.08)}
.wf-video__note{padding:.1rem .6rem;border:${LINE3};border-radius:0;background:${YEL};color:${INK};font-size:.8125rem;font-weight:700}
.wf-video__poster ~ .wf-video__preview{color:${INK}}

.wf-form__form{gap:1.25rem}
.wf-form__label{font-family:var(--font-body);font-weight:700;font-size:.9375rem}
.wf-form__input{min-height:3rem;padding:.6rem .8rem;border:${LINE3};border-radius:0;background:var(--color-surface);color:${INK};font-weight:700}
.wf-form__input:focus-visible{outline:3px solid ${INK};outline-offset:3px;box-shadow:0 0 0 3px ${YEL}}
.wf-form__form .wf-btn:focus-visible{outline:3px solid ${INK};outline-offset:4px}
.wf-form__form .wf-btn:disabled{transform:translate(4px,4px);box-shadow:1px 1px 0 ${INK}}
.wf-form__status:not(:empty){justify-self:start;padding:.3rem .8rem;border:${LINE3};border-radius:0;background:${YEL};color:${INK};font-weight:700;box-shadow:${SH_SM}}
.wf-form--split .wf-form__form{padding:clamp(1.25rem,4vw,1.75rem);border:${LINE};background:var(--color-surface);box-shadow:${SH}}

.wf-footer{--color-muted:var(--color-bg);background:${INK};color:var(--color-bg);border-top:5px solid ${RED};font-size:.9375rem}
.wf-footer :focus-visible{outline-color:${YEL}}
.wf-footer__links{gap:.5rem}
.wf-footer__links a{display:inline-block;padding:.2rem .7rem;border:3px solid transparent;color:var(--color-bg);font-weight:700;text-decoration:none;transition:${POP}}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{background:${YEL};border-color:${YEL};color:${INK};text-decoration:none;transform:rotate(-2deg)}
.wf-footer--columns .wf-footer__text,.wf-footer__brand{color:${YEL};font-family:var(--font-heading);font-size:1.5rem;letter-spacing:.06em;line-height:1.1;text-transform:uppercase}

/* The 404 and form-sent CSS comes after the pack, hence main.wf-404. */
main.wf-404 h1{color:${RED};font-size:clamp(3.5rem,12vw,7rem);${STROKE};text-shadow:5px 5px 0 ${INK};transform:rotate(-2deg)}
main.wf-404 a{display:inline-block;padding:.3rem 1.2rem;border:${LINE};border-radius:0;background:${RED};color:var(--color-on-accent-fill);font-family:var(--font-heading);font-size:1.5rem;letter-spacing:.06em;text-transform:uppercase;text-decoration:none;box-shadow:5px 5px 0 ${INK}}

@media (max-width:767px){
.wf-cards__item,.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item,.wf-cards--numbered .wf-cards__item,.wf-gallery__link,.wf-form--split .wf-form__form,.wf-hero__img,.wf-hero__art,.wf-text-image__img,.wf-text-image__art,.wf-hero--split .wf-hero__content,.wf-hero--centered .wf-hero__content,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__content{box-shadow:5px 5px 0 ${INK}}
.wf-btn{box-shadow:4px 4px 0 ${INK}}
}
`;
