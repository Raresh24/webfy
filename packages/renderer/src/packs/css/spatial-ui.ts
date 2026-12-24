// Spatial UI, ported from the Forme atlas demo (demos/spatial-ui.html): translucent windows floating
// on a blue-lilac-pink sky, on different depth planes. Taken over: the fixed 160deg sky with soft blue
// and green pools of light; white 72% glass with 26px blur and 150% saturation, a bright edge, 32px
// radius and a long cool shadow; the pill tab bar; the "three dots" window title bar; windows that
// overlap and sit at different heights; a blue glow under the pointer and a 420ms lift with no bounce;
// the icon-like gradient tiles of the gallery window as the art placeholder; Lexend headings.
// Left out: the draggable depth planes, the ornament tab rail and the to-do widgets (no content for them).
// Without backdrop-filter the glass is simply more opaque; the blur and the thinner fill sit inside
// @supports at the end. Tilts stay below 6deg and only happen under a real pointer.
// The sky is built from theme variables: the pink is an oklch mix of the warm extra ink and the lilac
// ground, whose short hue path passes through pink. Muted text is only used inside windows; copy that
// sits straight on the sky uses a darker ink.

const WHITE = (a: number) => `rgba(255,255,255,${a})`;
const EDGE = `1px solid ${WHITE(0.85)}`;
const SHADE = "color-mix(in srgb,var(--color-text) 20%,var(--color-accent-fill))";
const mix = (c: string, a: number) => `color-mix(in srgb,${c} ${a}%,transparent)`;
const FAR = `0 1px 2px ${mix(SHADE, 14)},0 14px 30px ${mix(SHADE, 18)}`;
const NEAR = `0 30px 60px ${mix(SHADE, 30)},0 2px 6px ${mix(SHADE, 14)}`;
const HIGH = `0 40px 80px ${mix(SHADE, 36)},0 2px 6px ${mix(SHADE, 14)}`;
const MOVE = "translate var(--dur) var(--ease),transform .2s ease-out,box-shadow var(--dur) var(--ease),background-color var(--dur) var(--ease),color var(--dur) var(--ease),filter var(--dur) var(--ease)";
const INK = "color-mix(in srgb,var(--color-text) 90%,var(--color-bg))";
const PINK = "color-mix(in oklch,var(--color-x1) 45%,var(--color-bg))";
const SKY = `linear-gradient(160deg,color-mix(in srgb,var(--color-accent-fill) 34%,var(--color-bg)) 0,var(--color-bg) 48%,${PINK} 100%)`;
// Window title bar: three dots, drawn with gradients.
const DOTS = [0.42, 0.3, 0.2].map((a, i) => `radial-gradient(circle at ${5 + i * 15}px 50%,color-mix(in srgb,var(--color-text) ${Math.round(a * 100)}%,transparent) 4.5px,transparent 5px)`).join(",");
const BAR = `content:"";display:block;flex:none;width:100%;height:.75rem;margin-bottom:1.1rem;background:${DOTS}`;
// Every window.
const GLASS = `border:${EDGE};border-radius:var(--radius);background:${WHITE(0.86)}`;
const WINDOW = `${GLASS};box-shadow:${NEAR}`;
const TITLE_SIZE = "font-size:calc(var(--heading-scale) * clamp(1.75rem, 1.2rem + 1.8vw, 2.75rem));line-height:1.15";

/** Windows that carry their own title bar. */
const BARRED = [
  ".wf-cards--boxed .wf-cards__item",
  ".wf-cards--numbered .wf-cards__item",
  ".wf-testimonials__item",
  ".wf-text__inner",
  ".wf-text-image__content",
  ".wf-form__form",
  ".wf-cta__inner",
];
/** Tiles that lift towards the pointer and glow under it. */
const LIFTS = [".wf-cards__item", ".wf-testimonials__item", ".wf-gallery__item"];

export const CSS = `
body{background:radial-gradient(40vmax 30vmax at 15% 20%,color-mix(in srgb,var(--color-accent-fill) 22%,transparent),transparent 70%) fixed,radial-gradient(36vmax 30vmax at 85% 70%,color-mix(in srgb,var(--color-accent-2) 20%,transparent),transparent 70%) fixed,radial-gradient(30vmax 26vmax at 88% 8%,${WHITE(0.55)},transparent 70%) fixed,${SKY} fixed,var(--color-bg);color:var(--color-text)}
h1,h2,h3{letter-spacing:-.02em;overflow-wrap:anywhere}
::selection{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
:focus-visible{outline:3px solid var(--color-accent);outline-offset:3px}
.wf-bg-surface{background:${WHITE(0.42)}}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
.wf-eyebrow{display:inline-block;padding:.3rem .875rem;border:${EDGE};border-radius:99px;background:${WHITE(0.8)};color:var(--color-accent);font-size:.8125rem}
.wf-prose a{color:inherit;text-decoration-color:var(--color-accent);text-decoration-thickness:2px}
.wf-prose a:hover{background:${WHITE(0.7)}}

/* Buttons: system-blue pills and white glass pills. */
.wf-btn{min-height:2.875rem;padding:.7rem 1.4rem;border-radius:99px;font-weight:500;transition:${MOVE}}
.wf-btn:hover{translate:0 -2px;filter:brightness(.95)}
.wf-btn:active{translate:0 0;scale:.98}
.wf-btn--primary,.wf-btn--primary:hover{background:var(--color-accent-fill);color:var(--color-on-accent-fill);box-shadow:0 10px 22px ${mix("var(--color-accent-fill)", 34)}}
.wf-btn--secondary,.wf-btn--secondary:hover{background:${WHITE(0.8)};color:var(--color-text);box-shadow:inset 0 0 0 1px ${WHITE(0.9)},0 8px 18px ${mix(SHADE, 16)}}
.wf-btn--secondary:hover{background:${WHITE(0.99)}}

/* Navbar: a floating glass bar with the links in a segmented pill. */
.wf-navbar{position:sticky;top:0;z-index:30;padding:.625rem 0 .25rem;background:transparent;border:0}
html{scroll-padding-top:6rem}
.wf-navbar__inner{width:calc(100% - 1.25rem);min-height:3.5rem;padding-inline:1.25rem .625rem;border:${EDGE};border-radius:99px;background:${WHITE(0.94)};box-shadow:${FAR}}
.wf-navbar__brand{font-size:1.125rem}
.wf-navbar__links{gap:2px;padding:4px;border-radius:99px;background:color-mix(in srgb,var(--color-text) 7%,transparent)}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{margin:0;padding:.4rem .9rem;border-radius:99px;color:var(--color-text);font-size:.875rem;transition:${MOVE}}
.wf-navbar__links a:hover{background:${WHITE(0.8)}}
.wf-navbar__links a[aria-current="page"]{background:${WHITE(0.99)};box-shadow:0 2px 8px ${mix(SHADE, 20)};text-decoration:none}
.wf-navbar__cta{min-height:2.5rem;padding:.45rem 1.1rem}
.wf-navbar__toggle{border:0;border-radius:99px;background:color-mix(in srgb,var(--color-text) 7%,transparent)}
.wf-navbar__panel{top:calc(100% + .5rem);padding:.75rem 1.25rem 1.25rem;${GLASS};background:var(--color-surface);box-shadow:${HIGH}}
.wf-navbar__panel-links a{font-size:1.125rem;border-bottom-color:color-mix(in srgb,var(--color-text) 10%,transparent)}
@media (min-width:768px){
.wf-navbar--centered .wf-navbar__inner{min-height:4rem}
}
@media (min-width:768px) and (max-width:899px){
.wf-navbar__inner{gap:.5rem;padding-block:.375rem}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{padding-inline:.6rem}
.wf-navbar__links{border-radius:1.5rem}
}

/* Hero: two overlapping windows on separate planes. */
.wf-hero{padding-block:calc(var(--space-section) * .75)}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.125rem, 1.1rem + 3.6vw, 4rem));line-height:1.12;letter-spacing:-.025em}
.wf-hero__subtitle{color:${INK}}
.wf-hero--split .wf-hero__content,.wf-hero--centered .wf-hero__content,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__content{position:relative;z-index:2;padding:1.25rem clamp(1.25rem,3.5vw,2.75rem) clamp(1.5rem,3.5vw,2.75rem);${WINDOW}}
.wf-hero--split .wf-hero__content::before,.wf-hero--centered .wf-hero__content::before,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__content::before{${BAR};align-self:flex-start}
.wf-hero--split .wf-hero__content .wf-hero__subtitle,.wf-hero--centered .wf-hero__content .wf-hero__subtitle,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__subtitle{color:var(--color-muted)}
.wf-hero--split .wf-hero__media{padding:2.25rem .625rem .625rem;${GLASS};box-shadow:${FAR};transform:perspective(1400px) rotateY(calc(var(--wf-tx,0) * 4deg)) rotateX(calc(var(--wf-ty,0) * -3deg));transition:transform .2s ease-out}
.wf-hero--split .wf-hero__media::before,.wf-hero--centered .wf-hero__media::before{content:"";position:absolute;top:.8rem;left:1.25rem;width:3rem;height:.75rem;background:${DOTS}}
.wf-hero--split .wf-hero__img,.wf-hero--centered .wf-hero__img,.wf-hero__art{border-radius:22px}
.wf-hero--centered .wf-hero__media{padding:2.25rem .625rem .625rem;${GLASS};box-shadow:${NEAR}}
.wf-hero__art{gap:10px;background:transparent}
.wf-hero__shape{border-radius:20px}
.wf-hero__shape--a{background:linear-gradient(135deg,var(--color-accent-fill),color-mix(in srgb,var(--color-accent-fill) 45%,var(--color-surface)))}
.wf-hero__shape--a::before{background:${WHITE(0.75)}}
.wf-hero__shape--b{background:linear-gradient(135deg,var(--color-x1),${PINK});border-radius:20px}
.wf-hero__shape--c{background:linear-gradient(135deg,var(--color-accent-2),color-mix(in srgb,var(--color-accent-2) 45%,var(--color-surface)))}
.wf-hero__shape--c::before{background:${WHITE(0.55)}}
.wf-hero__shape--c::after{background:${WHITE(0.3)}}
.wf-hero__shape--d{background:linear-gradient(135deg,color-mix(in oklch,var(--color-accent-fill) 40%,${PINK}),${PINK})}
.wf-hero__shape--d::before{background:${WHITE(0.5)}}
@media (min-width:900px){
.wf-hero--split .wf-hero__inner{column-gap:0;grid-template-columns:minmax(0,1.08fr) minmax(0,1fr)}
.wf-hero--split .wf-hero__content{margin-right:-2rem;padding-right:clamp(1.5rem,3.5vw,3rem)}
.wf-hero--split .wf-hero__media{translate:0 2.5rem;margin-bottom:2.5rem;padding-left:2.625rem}
.wf-hero--split .wf-hero__media::before{left:3.25rem}
}
.wf-hero--centered .wf-hero__content{max-width:52rem}
.wf-hero--centered .wf-hero__content::before{align-self:flex-start}
.wf-hero--fullbleed:not(.wf-hero--with-image){background:transparent;color:var(--color-text);min-height:min(74vh,40rem);align-items:center}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__content{max-width:48rem}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-eyebrow,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{color:var(--color-accent)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-hero--fullbleed.wf-hero--with-image{background:var(--color-text);color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow{border-color:${WHITE(0.4)};background:rgba(0,0,0,.4);color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary{background:rgba(0,0,0,.4);color:var(--color-on-scrim);box-shadow:inset 0 0 0 1px ${WHITE(0.7)}}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial .wf-hero__title{line-height:1.12}
.wf-hero--editorial .wf-hero__masthead{border-top:0}
.wf-hero--editorial .wf-hero__deck{padding:1.5rem clamp(1.25rem,3vw,2rem);${WINDOW}}
.wf-hero--editorial .wf-hero__subtitle{color:var(--color-muted)}
.wf-hero--editorial .wf-hero__deck>*+*{border-left-color:color-mix(in srgb,var(--color-text) 12%,transparent)}
.wf-hero--editorial .wf-hero__figure{padding:.625rem;${GLASS};box-shadow:${NEAR}}
.wf-hero--editorial .wf-hero__img{border-radius:22px}
.wf-hero__caption{padding:0 .75rem .25rem;color:var(--color-muted)}

/* Text: one wide window. */
.wf-text__inner{width:min(calc(100% - 2.5rem),68rem);padding:1.25rem clamp(1.25rem,4vw,3rem) clamp(1.5rem,4vw,3rem);${WINDOW}}
.wf-text__inner::before{${BAR};grid-column:1/-1;margin-bottom:-.5rem}
.wf-text__heading,.wf-text-image__heading,.wf-cards__heading,.wf-gallery__heading,.wf-testimonials__heading,.wf-video__heading,.wf-form__heading{${TITLE_SIZE}}
.wf-text__body--editorial>p:first-child::first-letter{color:var(--color-accent)}
.wf-text--editorial .wf-text__body{column-rule-color:color-mix(in srgb,var(--color-text) 14%,transparent)}

/* Text + image: a text window in front, the picture window behind it and lower. */
.wf-text-image__content{position:relative;z-index:2;max-width:none;padding:1.25rem clamp(1.25rem,3.5vw,2.5rem) clamp(1.5rem,3.5vw,2.5rem);${WINDOW}}
.wf-text-image__content::before{${BAR}}
.wf-text-image__media{padding:.625rem;${GLASS};box-shadow:${FAR}}
.wf-text-image__img,.wf-text-image__art{border-radius:22px}
.wf-text-image__art{background:linear-gradient(160deg,color-mix(in srgb,var(--color-accent-fill) 55%,var(--color-surface)),${PINK})}
.wf-text-image__shape{border:${EDGE};background:${WHITE(0.6)};box-shadow:${FAR}}
.wf-text-image__shape--a{border-radius:50%;background:linear-gradient(135deg,var(--color-x1),${PINK})}
.wf-text-image__shape--b{right:8%;bottom:10%;width:52%;height:42%;border-radius:22px}
.wf-text-image__shape--c{top:14%;right:12%;width:28%;height:24%;border-radius:18px;background:var(--color-accent-2)}
@media (min-width:900px){
.wf-text-image__inner{column-gap:0;align-items:center}
.wf-text-image--image-left .wf-text-image__content{margin-left:-2rem;padding-left:clamp(2.25rem,3.5vw,3rem)}
.wf-text-image--image-left .wf-text-image__media{translate:0 -2rem}
.wf-text-image--image-right .wf-text-image__content{margin-right:-2rem;padding-right:clamp(2.25rem,3.5vw,3rem)}
.wf-text-image--image-right .wf-text-image__media{translate:0 2rem}
}

/* Section heads sit on the sky. */
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro{color:${INK}}
.wf-bg-accent-soft .wf-cards__intro,.wf-bg-accent-soft .wf-gallery__intro{color:var(--color-text)}

/* Cards and testimonials: floating windows. */
.wf-cards__list,.wf-testimonials__list{gap:clamp(1.25rem,2.5vw,2rem)}
.wf-cards__item,.wf-testimonials__item{position:relative;isolation:isolate;overflow:hidden}
.wf-cards--grid .wf-cards__item{padding:.75rem .75rem 1.5rem;${GLASS};box-shadow:${FAR}}
.wf-cards--grid .wf-cards__item>:not(.wf-cards__img){margin-inline:.75rem}
.wf-cards--grid .wf-cards__item>.wf-cards__title:first-child{margin-top:1rem}
.wf-cards--grid .wf-cards__img{width:100%;margin:0 0 1.25rem;border-radius:22px}
.wf-cards--boxed .wf-cards__item{padding:1.25rem;${WINDOW}}
.wf-cards--boxed .wf-cards__img{width:100%;margin:0 0 1.25rem;border-radius:20px}
.wf-cards--numbered .wf-cards__item{padding:1.25rem 1.5rem 1.5rem;${WINDOW}}
.wf-cards--numbered .wf-cards__item::before{position:static;width:2.5rem;height:2.5rem;margin:1.1rem 0 1rem;border-radius:50%;background:var(--color-accent-fill) padding-box;color:var(--color-on-accent-fill);box-shadow:0 8px 16px ${mix("var(--color-accent-fill)", 34)}}
.wf-cards--numbered .wf-cards__list{gap:clamp(1.25rem,2.5vw,2rem)}
.wf-cards__title{font-size:1.25rem}
.wf-cards__link{align-self:flex-start;margin-top:auto;padding:.5rem 1rem;border-radius:99px;background:color-mix(in srgb,var(--color-accent-fill) 14%,transparent);text-decoration:none;font-size:.9375rem;transition:${MOVE}}
.wf-cards__text:has(+.wf-cards__link){margin-bottom:1.25rem}
.wf-cards__link:hover{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-testimonials__item{padding:1.25rem clamp(1.25rem,3vw,1.75rem) 1.5rem;${WINDOW}}
.wf-testimonials--grid .wf-testimonials__item{border:${EDGE};border-radius:var(--radius);background:${WHITE(0.86)};padding:1.25rem clamp(1.25rem,3vw,1.75rem) 1.5rem}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding-top:1.25rem;border-top:${EDGE}}
.wf-testimonials__quote{flex:1;font-size:1.1875rem;line-height:1.5}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{color:var(--color-accent-fill)}
.wf-testimonials__avatar{border:2px solid ${WHITE(0.99)};box-shadow:0 6px 14px ${mix(SHADE, 24)}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{justify-self:center}

/* Depth: every other window sits a plane lower, with a longer shadow. */
@media (min-width:900px){
.wf-cards__list:not(.wf-cards__list--1),.wf-testimonials--grid .wf-testimonials__list:not(.wf-testimonials__list--1){padding-bottom:1.75rem}
.wf-cards__list:not(.wf-cards__list--1)>.wf-cards__item:nth-child(3n+2),.wf-testimonials--grid .wf-testimonials__list:not(.wf-testimonials__list--1)>.wf-testimonials__item:nth-child(3n+2){translate:0 1.75rem;box-shadow:${HIGH}}
}
/* The glow under the pointer, behind the content. */
${LIFTS.join("::after,")}::after{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none;background:radial-gradient(14rem circle at var(--wf-mx,50%) var(--wf-my,50%),color-mix(in srgb,var(--color-accent-fill) 26%,transparent),transparent 70%);opacity:0;transition:opacity .3s}
${LIFTS.join(":focus-within::after,")}:focus-within::after{opacity:1}
@media (hover:hover){
${LIFTS.join(":hover::after,")}:hover::after{opacity:1}
${LIFTS.join(",")}{transition:${MOVE}}
${LIFTS.join(":hover,")}:hover{box-shadow:${HIGH};transform:perspective(1200px) translateY(-6px) rotateX(calc(var(--wf-ty,0) * -4deg)) rotateY(calc(var(--wf-tx,0) * 4deg))}
.wf-gallery__item:hover{z-index:2}
}

/* Gallery: each picture in its own small window. */
.wf-gallery__item{position:relative;isolation:isolate;padding:.5rem;${GLASS};border-radius:26px;box-shadow:${FAR}}
.wf-gallery__link{border-radius:19px}
.wf-gallery__img{border-radius:19px}
.wf-gallery__caption{margin:.625rem .625rem .25rem;color:var(--color-muted)}
.wf-gallery__placeholder{border:${EDGE};border-radius:26px;background:${WHITE(0.5)}}
.wf-gallery--carousel .wf-gallery__list{padding:.75rem .25rem 2.5rem}
.wf-gallery__nav,.wf-lightbox__btn{border:${EDGE};border-radius:50%;background:${WHITE(0.94)};color:var(--color-text);box-shadow:${FAR};transition:${MOVE}}
.wf-gallery__nav:hover,.wf-lightbox__btn:hover{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-lightbox__btn:focus-visible{outline-color:var(--color-on-scrim)}
.wf-lightbox__img{border-radius:24px}

/* Call to action: one large window; the banner's is system blue. */
.wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(1.875rem, 1.2rem + 2.4vw, 3rem))}
.wf-cta .wf-cta__heading{line-height:1.15}
.wf-cta__inner,.wf-cta--split .wf-cta__inner{width:min(calc(100% - 2.5rem),68rem);padding:1.25rem clamp(1.25rem,4vw,3.5rem) clamp(1.75rem,4vw,3.5rem);${WINDOW}}
.wf-cta__inner::before{${BAR};grid-column:1/-1;margin-bottom:-.5rem}
.wf-cta__text{color:var(--color-muted)}
.wf-cta--banner{background:transparent;color:var(--color-text)}
.wf-cta--banner .wf-cta__inner{background:linear-gradient(135deg,var(--color-accent-fill),color-mix(in srgb,var(--color-accent-fill) 70%,var(--color-accent)));color:var(--color-on-accent-fill);border-color:${WHITE(0.6)};box-shadow:${HIGH}}
.wf-cta--banner .wf-cta__inner::before{filter:brightness(0) invert(1);opacity:.9}
.wf-cta--banner .wf-cta__text{color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:var(--color-surface);color:var(--color-accent)}
.wf-cta--banner .wf-btn--secondary{background:transparent;color:var(--color-on-accent-fill);box-shadow:inset 0 0 0 1.5px var(--color-on-accent-fill)}
.wf-cta--banner .wf-btn--secondary:hover{background:rgba(0,0,0,.16)}
.wf-cta--banner .wf-btn:focus-visible{outline-color:var(--color-on-accent-fill)}

/* Video: a window with a thick glass frame. */
.wf-video__frame{border:10px solid ${WHITE(0.75)};border-radius:var(--radius);box-shadow:${NEAR}}
.wf-video__play{background:var(--color-accent-fill);color:var(--color-on-accent-fill);box-shadow:0 12px 26px ${mix("var(--color-accent-fill)", 40)};transition:${MOVE}}
.wf-video__frame:hover .wf-video__play{scale:1.08}
.wf-video__note{color:var(--color-muted)}

/* Form: a window of its own. */
.wf-form__form{max-width:38rem;padding:1.25rem clamp(1.25rem,3.5vw,2.25rem) clamp(1.5rem,3.5vw,2.25rem);${WINDOW}}
.wf-form__form::before{${BAR};margin-bottom:-.25rem}
.wf-form__label{font-weight:500}
.wf-form__input{border:1px solid color-mix(in srgb,var(--color-text) 34%,transparent);border-radius:18px;background:${WHITE(0.92)};padding-inline:1rem}
.wf-form__input:focus-visible{border-color:var(--color-accent);outline:3px solid var(--color-accent);outline-offset:1px}
.wf-form__form .wf-btn{justify-self:start}
.wf-form__form .wf-btn:disabled{translate:0 0}
.wf-form__status:empty{display:none}
.wf-form__status{padding:.625rem 1rem;border-radius:18px;background:color-mix(in srgb,var(--color-accent-2) 24%,var(--color-surface))}
@media (min-width:768px){
.wf-form--simple .wf-form__inner{justify-items:center;text-align:center}
.wf-form--simple .wf-form__form{text-align:left}
}

/* Footer: a glass dock. */
.wf-footer{padding-block:1.25rem 1.5rem;background:transparent;color:var(--color-muted)}
.wf-footer__inner{width:min(calc(100% - 1.25rem),71rem);padding:1.25rem 1.5rem;${GLASS};box-shadow:${FAR}}
.wf-footer__links{gap:.25rem .5rem}
.wf-footer__links a{display:inline-block;padding:.35rem .8rem;border-radius:99px;transition:${MOVE}}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{background:color-mix(in srgb,var(--color-accent-fill) 14%,transparent);text-decoration:none}
.wf-footer--columns{padding-block:2rem}
.wf-footer--columns .wf-footer__inner{padding-block:2.25rem}

main.wf-404{min-height:0;width:min(34rem,calc(100% - 2rem));margin:auto;padding:1.25rem 2rem 2.5rem;${WINDOW}}
main.wf-404::before{${BAR};align-self:flex-start}
main.wf-404 h1{font-size:clamp(1.875rem,1.2rem + 3vw,2.75rem);line-height:1.15}
main.wf-404 a{padding:.7rem 1.4rem;border-radius:99px;background:var(--color-accent-fill);color:var(--color-on-accent-fill);text-decoration:none}
main.wf-404 a:hover{filter:brightness(.95)}

@media (max-width:767px){
.wf-hero__title{font-size:clamp(1.875rem,.6rem + 6.4vw,2.75rem)}
}
@supports ((-webkit-backdrop-filter:blur(1px)) or (backdrop-filter:blur(1px))){
.wf-hero--split .wf-hero__content,.wf-hero--centered .wf-hero__content,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__content,.wf-hero--split .wf-hero__media,.wf-hero--centered .wf-hero__media,.wf-hero--editorial .wf-hero__deck,.wf-hero--editorial .wf-hero__figure,.wf-text__inner,.wf-text-image__content,.wf-text-image__media,.wf-cards__item,.wf-testimonials__item,.wf-testimonials--grid .wf-testimonials__item,.wf-gallery__item,.wf-cta--split .wf-cta__inner,.wf-cta--centered .wf-cta__inner,.wf-form__form,.wf-footer__inner,main.wf-404{background:${WHITE(0.7)};-webkit-backdrop-filter:blur(26px) saturate(150%);backdrop-filter:blur(26px) saturate(150%)}
.wf-navbar__inner{background:${WHITE(0.72)};-webkit-backdrop-filter:blur(18px) saturate(150%);backdrop-filter:blur(18px) saturate(150%)}
}
@media (min-width:768px){
.wf-hero--split .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.125rem, 5.05vw, 3.7rem))}
}
@media (max-width:767px){
.wf-hero--editorial .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.75rem, 10.4vw, 4rem))}
}
`;
