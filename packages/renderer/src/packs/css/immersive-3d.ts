// Immersive 3D, ported from the Forme atlas demo (demos/immersive-3d.html): a dark studio with a soft
// light from above, real perspective and objects that answer the pointer. Taken over: the CSS 3D cube
// with gradient faces and a soft contact shadow (built here from the four art shapes of the split
// hero and their pseudo-elements); cards that tilt towards the pointer, with their title, text and
// chip raised on separate layers; chunky buttons on a lower edge that sink when pressed; layered
// plates behind pictures (the demo's camera lab); huge tight Syne headlines; 6px corners, 600ms easing.
// Left out: dragging, the angle sliders, explode view and hotspots (they need script and content).
// Without a pointer everything rests in a fixed three-quarter view: the variables fall back to 0.
// Text is only raised while the card is hovered, so it stays sharp at rest.

const mix = (c: string, a: number) => `color-mix(in srgb,${c} ${a}%,transparent)`;
const shade = (c: string, a: number) => `color-mix(in srgb,${c} ${a}%,rgba(0,0,0,.99))`;
const FILL = "var(--color-accent-fill)";
const TEAL = "var(--color-accent-2)";
const GOLD = "var(--color-x1)";
const LINE = "color-mix(in srgb,var(--color-text) 14%,transparent)";
const MOVE = "transform .25s var(--ease),translate .25s var(--ease),box-shadow .3s var(--ease),background-color .3s var(--ease),color .3s var(--ease),border-color .3s var(--ease)";
const PANEL = `border:1px solid ${LINE};border-radius:12px;background:linear-gradient(160deg,color-mix(in srgb,var(--color-surface) 90%,var(--color-text)),var(--color-surface) 45%,color-mix(in srgb,var(--color-surface) 60%,var(--color-bg)))`;
const CAST = "0 24px 44px rgba(0,0,0,.4)";
/** The lower edge that makes a key look solid. */
const edge = (color: string, depth: number) => `0 ${depth}px 0 ${shade(color, 58)},0 ${depth + 8}px 18px rgba(0,0,0,.4)`;
const TITLE_SIZE = "font-size:calc(var(--heading-scale) * clamp(1.75rem, 1.1rem + 2.2vw, 2.875rem));line-height:1.15";

const TILT = [".wf-cards__item", ".wf-testimonials__item", ".wf-gallery__item"];
const PANELS = [".wf-cards--boxed .wf-cards__item", ".wf-cards--grid .wf-cards__item", ".wf-cards--numbered .wf-cards__item", ".wf-testimonials__item"];
// The cube: half its edge, and one face.
const HALF = "calc(var(--cube) / 2)";
const FACE = `position:absolute;inset:0;overflow:visible;border:1px solid rgba(255,255,255,.2);border-radius:4px;backface-visibility:hidden`;
const face = (name: string, turn: string) => `.wf-hero--split .wf-hero__shape--${name}{${FACE};transform:${turn} translateZ(${HALF})}`;

export const CSS = `
body{background:radial-gradient(900px 700px at 60% 0,color-mix(in srgb,var(--color-text) 9%,var(--color-bg)),var(--color-bg) 70%) fixed,var(--color-bg);color:var(--color-text)}
h1,h2,h3{letter-spacing:-.03em;line-height:1.12;overflow-wrap:anywhere}
::selection{background:${FILL};color:var(--color-on-accent-fill)}
:focus-visible{outline:2px solid ${TEAL};outline-offset:4px}
.wf-bg-surface{background:${mix("var(--color-surface)", 82)}}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
.wf-eyebrow{font-size:.8125rem;font-weight:700;letter-spacing:.18em;text-transform:uppercase}
.wf-eyebrow::before{content:"";display:inline-block;width:.7rem;height:.7rem;margin-right:.75rem;background:${FILL};box-shadow:3px 3px 0 ${shade(FILL, 55)};rotate:12deg}
.wf-prose a{text-decoration-thickness:2px}
.wf-prose a:hover{color:var(--color-text)}

/* Buttons: chunky keys on a lower edge. */
.wf-btn{min-height:3rem;padding:.75rem 1.5rem;border-radius:var(--radius-control);font-weight:700;transition:${MOVE}}
.wf-btn--primary,.wf-btn--primary:hover{background:${FILL};color:var(--color-on-accent-fill);box-shadow:${edge(FILL, 7)}}
.wf-btn--primary:hover{translate:0 -2px;box-shadow:${edge(FILL, 9)}}
.wf-btn--primary:active{translate:0 5px;box-shadow:${edge(FILL, 2)}}
.wf-btn--secondary{background:transparent;color:var(--color-text);box-shadow:inset 0 0 0 1px ${mix("var(--color-text)", 36)}}
.wf-btn--secondary:hover{translate:0 -2px;background:${mix("var(--color-text)", 9)}}
.wf-btn--secondary:active{translate:0 2px}
.wf-hero__actions,.wf-cta__actions{gap:1rem;row-gap:1.25rem}

/* Navbar */
.wf-navbar{position:sticky;top:0;z-index:30;background:var(--color-bg);border-bottom:1px solid ${LINE}}
html{scroll-padding-top:5.5rem}
.wf-navbar__brand{font-size:1.0625rem;letter-spacing:.1em;text-transform:uppercase}
.wf-navbar__links a{color:var(--color-muted)}
.wf-navbar__links a:hover{color:var(--color-text)}
.wf-navbar__links a[aria-current="page"]{color:var(--color-text);text-decoration-color:${FILL};text-decoration-thickness:3px}
.wf-navbar__cta{box-shadow:0 4px 0 ${shade(FILL, 58)}}
.wf-navbar__cta.wf-btn--primary{box-shadow:0 4px 0 ${shade(FILL, 58)}}
.wf-navbar__toggle{border-color:${mix("var(--color-text)", 30)};box-shadow:0 4px 0 rgba(0,0,0,.45)}
.wf-navbar__menu[open] .wf-navbar__toggle{translate:0 3px;box-shadow:0 1px 0 rgba(0,0,0,.45)}
.wf-navbar__panel{background:var(--color-bg);box-shadow:0 30px 50px rgba(0,0,0,.5)}

/* Hero */
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.25rem, 1.2rem + 3.4vw, 4.25rem));line-height:1.12;letter-spacing:-.035em;text-shadow:0 .05em 0 rgba(0,0,0,.45)}
.wf-hero__media{perspective:1100px}
.wf-hero--split .wf-hero__media,.wf-hero--centered .wf-hero__media{position:relative;isolation:isolate}
/* A picture is a slab turned in space, over two offset plates. */
.wf-hero--split.wf-hero--with-image .wf-hero__media::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:10px;background:linear-gradient(160deg,${mix(TEAL, 75)},${mix(TEAL, 20)});transform:translate(1.25rem,-1.25rem)}
.wf-hero--split.wf-hero--with-image .wf-hero__img{transform:perspective(1100px) rotateY(calc(-8deg + var(--wf-tx,0) * 6deg)) rotateX(calc(3deg - var(--wf-ty,0) * 5deg));box-shadow:0 14px 0 ${shade(FILL, 55)},0 44px 60px rgba(0,0,0,.55);border-radius:10px;transition:transform .25s var(--ease)}
.wf-hero--centered .wf-hero__img{border-radius:10px;box-shadow:0 14px 0 ${shade(FILL, 55)},0 44px 60px rgba(0,0,0,.55)}
/* The cube, from the four shapes: front, right, top and left faces. */
.wf-hero--split:not(.wf-hero--with-image) .wf-hero__media{--cube:min(17rem,58vw);display:grid;place-items:center;aspect-ratio:auto;min-height:calc(var(--cube) * 2)}
.wf-hero--split:not(.wf-hero--with-image) .wf-hero__media::after{content:"";position:absolute;z-index:-1;left:50%;top:calc(50% + var(--cube) * .66);width:calc(var(--cube) * 1.5);height:calc(var(--cube) * .3);translate:-50% 0;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.75),rgba(0,0,0,.35) 55%,transparent)}
.wf-hero--split .wf-hero__art{display:block;position:relative;width:var(--cube);height:var(--cube);overflow:visible;border-radius:0;background:transparent;transform-style:preserve-3d;transform:rotateX(calc(-22deg - var(--wf-ty,0) * 8deg)) rotateY(calc(-32deg + var(--wf-tx,0) * 10deg));transition:transform .25s var(--ease)}
${face("a", "rotateY(0deg)")}
${face("b", "rotateY(90deg)")}
${face("c", "rotateX(90deg)")}
${face("d", "rotateY(-90deg)")}
.wf-hero--split .wf-hero__shape{border-radius:4px}
.wf-hero--split .wf-hero__shape--a{background:linear-gradient(135deg,color-mix(in srgb,${FILL} 78%,var(--color-text)),${FILL} 70%);transform-style:preserve-3d}
.wf-hero--split .wf-hero__shape--a::before{top:21%;left:21%;height:58%;border:calc(var(--cube) * .085) solid var(--color-text);border-radius:50%;background:transparent;box-shadow:0 14px 22px rgba(0,0,0,.35);transform:translateZ(calc(var(--cube) * .2))}
.wf-hero--split .wf-hero__shape--b{background:linear-gradient(135deg,${TEAL},${shade(TEAL, 45)})}
.wf-hero--split .wf-hero__shape--b::before{inset:18%;border:2px solid rgba(255,255,255,.4);border-radius:4px;rotate:45deg;scale:.75}
.wf-hero--split .wf-hero__shape--c{background:linear-gradient(135deg,color-mix(in srgb,${GOLD} 55%,var(--color-text)),${GOLD})}
.wf-hero--split .wf-hero__shape--c::before{inset:12% 12% 50%;background:rgba(255,255,255,.45)}
.wf-hero--split .wf-hero__shape--c::after{inset:50% 12% 12%;background:${mix(FILL, 75)}}
.wf-hero--split .wf-hero__shape--d{background:linear-gradient(135deg,${shade(TEAL, 60)},${shade(TEAL, 30)})}
.wf-hero--split .wf-hero__shape--d::before{inset:20%;border-radius:50%;background:rgba(255,255,255,.18)}
@media (min-width:900px){
/* Syne is very wide: sizes stay where "Responsabilitatea" fits on a line. */
.wf-hero--split .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.25rem, 3.55vw, 2.7rem))}
.wf-hero--split .wf-hero__inner{grid-template-columns:minmax(0,1.45fr) minmax(0,1fr)}
}
.wf-hero--fullbleed:not(.wf-hero--with-image){background:radial-gradient(70% 90% at 80% 20%,color-mix(in srgb,${FILL} 80%,${GOLD}),${FILL} 70%);color:var(--color-on-accent-fill)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__title{text-shadow:none}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-eyebrow::before{background:var(--color-on-accent-fill);box-shadow:none}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:var(--color-bg);color:var(--color-text);box-shadow:0 7px 0 rgba(0,0,0,.45)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--secondary{color:var(--color-on-accent-fill);box-shadow:inset 0 0 0 2px var(--color-on-accent-fill)}
.wf-hero--fullbleed:not(.wf-hero--with-image) :focus-visible{outline-color:var(--color-on-accent-fill)}
.wf-hero--fullbleed.wf-hero--with-image{background:var(--color-bg);color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow,.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary{color:var(--color-on-scrim);background:rgba(0,0,0,.35);box-shadow:inset 0 0 0 1px var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.25rem, 6.3vw, 4.8rem));line-height:1.12}
.wf-hero--editorial .wf-hero__masthead{border-top:4px solid ${FILL}}
.wf-hero--editorial .wf-hero__figure{padding-bottom:1rem}
.wf-hero--editorial .wf-hero__img{border-radius:10px;box-shadow:0 12px 0 ${shade(FILL, 55)},0 40px 60px rgba(0,0,0,.5)}
.wf-hero__caption{margin-top:1.5rem}

/* Headings */
.wf-text__heading,.wf-text-image__heading,.wf-cards__heading,.wf-gallery__heading,.wf-testimonials__heading,.wf-video__heading,.wf-form__heading{${TITLE_SIZE}}
.wf-text__body--editorial>p:first-child::first-letter{color:var(--color-accent);text-shadow:.04em .04em 0 ${shade(FILL, 50)}}
@media (min-width:900px){
.wf-text--two-column .wf-text__body{padding-left:2rem;border-left:3px solid ${FILL}}
}

/* Text + image: the picture on a stack of plates. */
.wf-text-image__media{margin:1.75rem 1.75rem 0;isolation:isolate}
.wf-text-image__media::before,.wf-text-image__media::after{content:"";position:absolute;inset:0;z-index:-1;border-radius:14px;border:1px solid rgba(255,255,255,.2);background:linear-gradient(135deg,${mix(TEAL, 80)},${shade(TEAL, 45)});transform:translate(-.875rem,-.875rem);box-shadow:0 18px 30px rgba(0,0,0,.4)}
.wf-text-image__media::before{z-index:-2;background:linear-gradient(135deg,${FILL},${shade(FILL, 50)});transform:translate(-1.75rem,-1.75rem)}
.wf-text-image--image-right .wf-text-image__media::after{transform:translate(.875rem,-.875rem)}
.wf-text-image--image-right .wf-text-image__media::before{transform:translate(1.75rem,-1.75rem)}
.wf-text-image__img,.wf-text-image__art{border-radius:14px;box-shadow:0 24px 40px rgba(0,0,0,.5)}
.wf-text-image__art{background:var(--color-surface)}
.wf-text-image__shape--a{border-radius:14px;rotate:12deg;background:${FILL};box-shadow:14px 14px 0 ${shade(FILL, 50)}}
.wf-text-image__shape--b{border-radius:0;right:12%;bottom:14%;width:36%;height:34%;background:${TEAL};box-shadow:-12px 12px 0 ${shade(TEAL, 45)}}
.wf-text-image__shape--c{border-radius:50%;top:12%;right:14%;width:22%;height:auto;aspect-ratio:1;background:radial-gradient(circle at 30% 30%,var(--color-text),${GOLD} 40%,${shade(GOLD, 40)})}

/* Cards with depth: tilt to the pointer; content on raised layers. */
.wf-cards__list,.wf-testimonials__list{gap:clamp(1.25rem,2vw,1.5rem)}
${PANELS.join(",")}{position:relative;padding:1.5rem;${PANEL};box-shadow:${CAST};transition:${MOVE}}
.wf-testimonials--grid .wf-testimonials__item{padding:1.5rem;border:1px solid ${LINE};border-radius:12px}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding-top:1.5rem;border-top:1px solid ${LINE}}
.wf-cards--boxed .wf-cards__img{width:calc(100% + 3rem);margin:-1.5rem -1.5rem 1.25rem;border-radius:11px 11px 0 0}
.wf-cards--grid .wf-cards__img{margin:0 0 1.25rem;border-radius:8px;box-shadow:0 14px 24px rgba(0,0,0,.4)}
.wf-cards__title{font-size:1.1875rem;line-height:1.2}
/* A raised chip on cards without a picture. */
.wf-cards--boxed .wf-cards__item:not(:has(.wf-cards__img))::before,.wf-cards--grid .wf-cards__item:not(:has(.wf-cards__img))::before{content:"";width:2.75rem;height:2.75rem;margin:0 0 1.75rem .25rem;border-radius:8px;background:${FILL};rotate:12deg;box-shadow:6px 8px 0 ${shade(FILL, 52)},0 16px 22px rgba(0,0,0,.4)}
.wf-cards--boxed .wf-cards__item:nth-child(3n+2):not(:has(.wf-cards__img))::before,.wf-cards--grid .wf-cards__item:nth-child(3n+2):not(:has(.wf-cards__img))::before{background:${TEAL};box-shadow:6px 8px 0 ${shade(TEAL, 45)},0 16px 22px rgba(0,0,0,.4)}
.wf-cards--boxed .wf-cards__item:nth-child(3n):not(:has(.wf-cards__img))::before,.wf-cards--grid .wf-cards__item:nth-child(3n):not(:has(.wf-cards__img))::before{background:${GOLD};box-shadow:6px 8px 0 ${shade(GOLD, 50)},0 16px 22px rgba(0,0,0,.4)}
.wf-cards--numbered .wf-cards__item{padding:1.5rem}
.wf-cards--numbered .wf-cards__item::before{position:static;width:3rem;height:3rem;margin:0 0 1.75rem;border-radius:8px;background:${FILL};color:var(--color-on-accent-fill);font-size:1.25rem;box-shadow:0 7px 0 ${shade(FILL, 52)},0 14px 20px rgba(0,0,0,.4)}
.wf-cards__link{align-self:flex-start;margin-top:auto;padding-top:1rem;text-decoration:none}
.wf-cards__link::after{content:" \\2192"}
.wf-cards__link:hover{text-decoration:underline}
.wf-testimonials__quote{font-family:var(--font-body);font-weight:400;font-size:1.125rem;letter-spacing:0;line-height:1.6}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-family:var(--font-heading);font-weight:700;font-size:calc(var(--heading-scale) * clamp(1.375rem, 1rem + 1.6vw, 2.25rem));line-height:1.3}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{color:var(--color-accent)}
.wf-testimonials__avatar{border-radius:8px;box-shadow:0 5px 0 ${shade(TEAL, 45)}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{justify-self:center}
@media (hover:hover){
.wf-gallery__item{transition:transform .25s var(--ease)}
${TILT.join(":hover,")}:hover{transform:perspective(900px) rotateX(calc(var(--wf-ty,0) * -8deg)) rotateY(calc(var(--wf-tx,0) * 8deg));transform-style:preserve-3d}
${PANELS.join(":hover,")}:hover{border-color:${mix("var(--color-text)", 30)};box-shadow:0 34px 60px rgba(0,0,0,.55)}
.wf-cards__item:hover .wf-cards__title{transform:translateZ(36px)}
.wf-cards__item:hover .wf-cards__text,.wf-testimonials__item:hover .wf-testimonials__quote{transform:translateZ(18px)}
.wf-cards__item:hover::before{transform:translateZ(48px)}
.wf-testimonials__item:hover .wf-testimonials__who{transform:translateZ(30px)}
.wf-cards__item:hover .wf-cards__link{transform:translateZ(28px)}
}
.wf-cards__title,.wf-cards__text,.wf-testimonials__quote,.wf-testimonials__who,.wf-cards__link{transition:transform .25s var(--ease)}

/* Gallery */
.wf-gallery__list{padding-bottom:.5rem}
.wf-gallery__link{border-radius:10px;box-shadow:0 8px 0 ${shade("var(--color-surface)", 55)},0 22px 34px rgba(0,0,0,.45)}
.wf-gallery__img{border-radius:10px}
.wf-gallery__item:nth-child(3n+1) .wf-gallery__link{box-shadow:0 8px 0 ${shade(FILL, 55)},0 22px 34px rgba(0,0,0,.45)}
.wf-gallery__item:nth-child(3n+2) .wf-gallery__link{box-shadow:0 8px 0 ${shade(TEAL, 45)},0 22px 34px rgba(0,0,0,.45)}
.wf-gallery__caption{margin-top:1rem}
.wf-gallery--grid .wf-gallery__list,.wf-gallery--masonry .wf-gallery__list{column-gap:clamp(1rem,2vw,1.5rem);row-gap:1.75rem}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:1.75rem}
.wf-gallery__placeholder{border:1px solid ${LINE};border-radius:10px;background:var(--color-surface);box-shadow:0 8px 0 rgba(0,0,0,.45)}
.wf-gallery--carousel .wf-gallery__list{padding:.5rem .25rem 1.25rem}
.wf-gallery__nav,.wf-lightbox__btn{border:0;border-radius:var(--radius);background:${FILL};color:var(--color-on-accent-fill);box-shadow:0 5px 0 ${shade(FILL, 55)};transition:${MOVE}}
.wf-gallery__nav:hover,.wf-lightbox__btn:hover{background:color-mix(in srgb,${FILL} 80%,var(--color-text))}
.wf-gallery__nav:active,.wf-lightbox__btn:active{translate:0 4px;box-shadow:0 1px 0 ${shade(FILL, 55)}}
.wf-lightbox__img{border-radius:10px}

/* Call to action */
.wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(2rem, 1.2rem + 3vw, 3.75rem))}
.wf-cta .wf-cta__heading{line-height:1.12}
.wf-cta--banner{position:relative;overflow:clip;background:radial-gradient(60% 120% at 85% 10%,color-mix(in srgb,${FILL} 75%,${GOLD}),${FILL} 70%);color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:var(--color-bg);color:var(--color-text);box-shadow:0 7px 0 rgba(0,0,0,.45),0 14px 20px rgba(0,0,0,.25)}
.wf-cta--banner .wf-btn--primary:active{box-shadow:0 2px 0 rgba(0,0,0,.45)}
.wf-cta--banner .wf-btn--secondary{color:var(--color-on-accent-fill);box-shadow:inset 0 0 0 2px var(--color-on-accent-fill)}
.wf-cta--banner .wf-btn:focus-visible{outline-color:var(--color-on-accent-fill)}
.wf-cta--split .wf-cta__inner{${PANEL};box-shadow:0 12px 0 rgba(0,0,0,.4),${CAST}}
.wf-cta--split .wf-cta__text,.wf-cta--centered .wf-cta__text{color:var(--color-muted)}

/* Video: a screen on a solid slab. */
.wf-video__inner{padding-bottom:.75rem}
.wf-video__frame{border-color:${LINE};border-radius:12px;box-shadow:0 12px 0 ${shade("var(--color-surface)", 55)},0 40px 70px rgba(0,0,0,.5)}
.wf-video__play{width:4.25rem;height:4.25rem;border-radius:12px;background:${FILL};color:var(--color-on-accent-fill);box-shadow:0 8px 0 ${shade(FILL, 55)},0 18px 26px rgba(0,0,0,.4);transition:${MOVE}}
.wf-video__frame:hover .wf-video__play{translate:0 -3px}

/* Form */
.wf-form__form{padding:clamp(1.25rem,3vw,2rem);${PANEL};box-shadow:0 12px 0 rgba(0,0,0,.4),${CAST}}
.wf-form__label{font-size:.8125rem;letter-spacing:.14em;text-transform:uppercase;color:var(--color-muted)}
.wf-form__input{border:1px solid ${mix("var(--color-text)", 30)};background:var(--color-bg);box-shadow:inset 0 3px 8px rgba(0,0,0,.45)}
.wf-form__input:focus-visible{border-color:${TEAL};outline:2px solid ${TEAL};outline-offset:1px}
.wf-form__form .wf-btn{margin-bottom:.5rem}
.wf-form__form .wf-btn:disabled{translate:0 0}
.wf-form__status:empty{display:none}
.wf-form__status{padding:.625rem .875rem;border-left:4px solid ${TEAL};background:var(--color-bg)}

/* Footer */
.wf-footer{border-top:1px solid ${LINE};background:var(--color-surface);box-shadow:inset 0 14px 24px -14px rgba(0,0,0,.6)}
.wf-footer__links a{display:inline-block;padding:.25rem 0;color:var(--color-muted)}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{color:var(--color-text);text-decoration-color:${FILL};text-decoration-thickness:3px}
.wf-footer--columns .wf-footer__text{text-transform:uppercase}

main.wf-404 h1{font-size:clamp(2.5rem,1rem + 7vw,5.5rem);line-height:1.12;max-width:14ch;text-shadow:.025em .025em 0 ${shade(FILL, 70)},.05em .05em 0 ${shade(FILL, 55)},.075em .075em 0 ${shade(FILL, 40)}}
main.wf-404 a{padding:.75rem 1.5rem;border-radius:var(--radius);background:${FILL};color:var(--color-on-accent-fill);box-shadow:${edge(FILL, 7)};text-decoration:none}
main.wf-404 a:active{translate:0 5px;box-shadow:${edge(FILL, 2)}}

@media (max-width:767px){
.wf-hero__title,.wf-hero--split .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.25rem, 6.3vw, 2.75rem))}
.wf-text__heading,.wf-text-image__heading,.wf-cards__heading,.wf-gallery__heading,.wf-testimonials__heading,.wf-video__heading,.wf-form__heading,.wf-cta .wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(1.125rem, 6.2vw, 2.25rem))}
.wf-text-image__media{margin-inline:1rem}
.wf-hero--split.wf-hero--with-image .wf-hero__media{margin:.75rem .5rem 1.5rem 0}
}
`;
