// Memphis Pop, ported from the Forme atlas demo (demos/memphis-pop.html):
// a pink ground with floating geometric shapes (a teal disc, a red ring, a triangle,
// a zigzag band and a dot screen), 3px navy borders, hard offset shadows (yellow by
// default, navy on buttons), pill buttons and nav links that tilt and spring upright
// on hover, tilted "pattern block" cards, a tilted plate behind the hero title and
// zigzag dividers. Bowlby One uppercase headings over Work Sans text.
// Colours only through theme variables. The ornaments are SVG data URIs used as masks
// over a var(--color-…) background, so no colour literal appears.
// The raw inks (red, teal, purple, yellow) are used for fills, borders, shadows and
// shapes; text on them uses the matching on-colour. The hero title is white on the
// purple plate (5.5:1), not the demo's navy (3.1:1).

const INK = "var(--color-text)";
const YEL = "var(--color-x1)";
const PUR = "var(--color-x2)";
const RED = "var(--color-accent-fill)";
const TEAL = "var(--color-accent-2)";
const LINE = `3px solid ${INK}`;
const SH_Y = `8px 8px 0 ${YEL}`;
const SH_INK = `6px 6px 0 ${INK}`;
const SH_INK_SM = `3px 3px 0 ${INK}`;
const SPRING = "transform var(--dur) var(--ease),box-shadow var(--dur) var(--ease),background-color var(--dur) ease";

const svg = (body: string, w: number, h: number) =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'%3E${body}%3C/svg%3E")`;
// Zigzag, squiggle and dot screen: alpha masks; the colour comes from the layer's background.
const ZIG = svg("%3Cpolyline points='0,13 10,3 20,13 30,3 40,13' fill='none' stroke='black' stroke-width='4'/%3E", 40, 16);
const SQUIG = svg("%3Cpath d='M0 8 Q10 0 20 8 T40 8' fill='none' stroke='black' stroke-width='4'/%3E", 40, 16);
const DOTS = svg("%3Ccircle cx='8' cy='8' r='3' fill='black'/%3E", 16, 16);
const mask = (u: string, size: string, repeat = "repeat") =>
  `-webkit-mask:${u} 0 0/${size} ${repeat};mask:${u} 0 0/${size} ${repeat}`;

const H2 = [".wf-text__heading", ".wf-text-image__heading", ".wf-cards__heading", ".wf-gallery__heading", ".wf-testimonials__heading", ".wf-video__heading", ".wf-form__heading"];

export const CSS = `
body{background-color:var(--color-bg);font-size:1rem;line-height:1.55;overflow-x:clip}
h1,h2,h3{text-transform:uppercase;line-height:1.08;letter-spacing:0;overflow-wrap:anywhere}
:focus-visible{outline:3px solid ${INK};outline-offset:3px}
.wf-eyebrow{display:inline-block;padding:.2em .7em;border:${LINE};background:${YEL};color:${INK};font-family:var(--font-heading);font-size:.9375rem;line-height:1.2;text-transform:uppercase;transform:rotate(-2deg);box-shadow:${SH_INK_SM}}

.wf-btn{min-height:3rem;padding:.7rem 1.5rem;border:${LINE};border-radius:0;font-family:var(--font-heading);font-weight:400;font-size:1.0625rem;letter-spacing:.01em;text-transform:uppercase;box-shadow:${SH_INK};transition:${SPRING}}
.wf-btn:hover{transform:translate(-2px,-2px) rotate(-1deg);box-shadow:8px 8px 0 ${INK}}
.wf-btn:active{transform:translate(5px,5px);box-shadow:1px 1px 0 ${INK}}
.wf-btn--primary,.wf-btn--primary:hover{background:${RED};color:var(--color-on-accent-fill)}
.wf-btn--secondary,.wf-btn--secondary:hover{background:${TEAL};color:var(--color-on-accent-2)}

.wf-prose a{color:${INK};font-weight:700;text-decoration-thickness:3px;text-decoration-color:${RED};text-underline-offset:.18em}
.wf-prose a:hover{background:${YEL};text-decoration-thickness:3px}
.wf-prose strong{font-weight:800}

/* Sections: a zigzag edge on the white and pink bands. */
.wf-bg-surface,.wf-bg-accent-soft{position:relative;border-block:${LINE}}
.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-surface);background-image:radial-gradient(color-mix(in srgb,${INK} 14%,transparent) 2px,transparent 2.5px);background-size:20px 20px}
.wf-bg-surface::before,.wf-bg-accent-soft::before{content:"";position:absolute;left:0;right:0;top:0;height:16px;background:${RED};${mask(ZIG, "40px 16px", "repeat-x")}}
.wf-bg-surface>*,.wf-bg-accent-soft>*{position:relative}

html{scroll-padding-top:4.5rem}
.wf-navbar{position:sticky;top:0;z-index:20;background:${YEL};border-bottom:${LINE}}
.wf-navbar__inner{min-height:4rem}
.wf-navbar__brand{font-size:1.375rem;font-weight:400;text-transform:uppercase;letter-spacing:0}
.wf-navbar__links{gap:.75rem}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{padding:.25rem .9rem;margin:0;border:${LINE};border-radius:0;background:var(--color-surface);color:${INK};font-size:.9375rem;font-weight:700;line-height:1.4;box-shadow:${SH_INK_SM};transform:rotate(-2deg);transition:${SPRING}}
.wf-navbar__links li:nth-child(even) a{transform:rotate(2deg)}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{background:${TEAL};color:var(--color-on-accent-2);text-decoration:none;transform:rotate(0) scale(1.06)}
.wf-navbar__toggle{min-height:2.75rem;border:${LINE};border-radius:0;background:var(--color-surface);color:${INK};font-family:var(--font-heading);font-weight:400;text-transform:uppercase;box-shadow:${SH_INK_SM};transition:${SPRING}}
.wf-navbar__toggle:active{transform:translate(3px,3px);box-shadow:none}
.wf-navbar__menu[open] .wf-navbar__toggle{background:${RED};color:var(--color-on-accent-fill)}
.wf-navbar__icon,.wf-navbar__icon::before,.wf-navbar__icon::after{height:3px}
.wf-navbar__panel{display:flex;flex-direction:column;gap:1rem;min-height:calc(100dvh - 4rem);padding-top:1.5rem;padding-bottom:2rem;overflow-y:auto;background:var(--color-bg);border-bottom:${LINE}}
.wf-navbar__panel-links{display:grid;gap:1rem;margin:0}
.wf-navbar__panel-links a{padding:.75rem 1.125rem;border:${LINE};background:var(--color-surface);font-size:1.5rem;line-height:1.1;text-transform:uppercase;box-shadow:${SH_Y};transform:rotate(-1.5deg)}
.wf-navbar__panel-links li:nth-child(even) a{transform:rotate(1.5deg)}
.wf-navbar__panel-links a[aria-current="page"]{background:${TEAL};color:var(--color-on-accent-2)}
.wf-navbar__panel .wf-btn{min-height:3.5rem;font-size:1.25rem}
@media (min-width:768px){
.wf-navbar__inner{min-height:4.25rem}
.wf-navbar__cta{min-height:2.5rem;padding:.4rem 1.1rem;font-size:.9375rem;box-shadow:${SH_INK_SM}}
.wf-navbar--centered .wf-navbar__inner{min-height:5rem}
.wf-navbar--centered .wf-navbar__brand{font-size:1.75rem}
}

/* Hero: floating shapes sit behind the content (z-index:-1) and never take pointer events. */
.wf-hero{position:relative;isolation:isolate;overflow:clip}
.wf-hero::before,.wf-hero::after,.wf-hero__inner::before,.wf-hero__inner::after,.wf-hero__content::after{content:"";position:absolute;z-index:-1;pointer-events:none;transition:transform calc(var(--dur) * 2.5) var(--ease)}
.wf-hero::before{width:min(30vw,260px);aspect-ratio:1;left:-6%;top:6%;border:${LINE};border-radius:50%;background:${TEAL}}
.wf-hero::after{width:min(20vw,180px);aspect-ratio:1;right:3%;bottom:5%;border:12px solid ${RED};border-radius:50%}
.wf-hero__inner::before{width:0;height:0;right:5%;top:8%;border-left:44px solid transparent;border-right:44px solid transparent;border-bottom:76px solid ${RED};filter:drop-shadow(4px 4px 0 ${INK});transform:rotate(18deg)}
.wf-hero__inner::after{left:3%;bottom:4%;width:200px;height:32px;background:${INK};${mask(ZIG, "40px 16px")}}
.wf-hero__content::after{right:34%;bottom:-3rem;width:120px;height:90px;background:${INK};${mask(DOTS, "16px 16px")}}
.wf-hero:hover::before{transform:rotate(25deg) scale(1.04)}
.wf-hero:hover::after{transform:rotate(-45deg)}
.wf-hero:hover .wf-hero__inner::before{transform:rotate(-12deg) scale(1.08)}
.wf-hero:hover .wf-hero__inner::after{transform:rotate(-4deg)}
.wf-hero:hover .wf-hero__content::after{transform:rotate(8deg)}
.wf-hero--fullbleed.wf-hero--with-image::before,.wf-hero--fullbleed.wf-hero--with-image::after,.wf-hero--fullbleed.wf-hero--with-image .wf-hero__inner::before,.wf-hero--fullbleed.wf-hero--with-image .wf-hero__inner::after,.wf-hero--fullbleed.wf-hero--with-image .wf-hero__content::after{display:none}
.wf-hero--editorial::before,.wf-hero--editorial::after,.wf-hero--editorial .wf-hero__inner::before,.wf-hero--editorial .wf-hero__inner::after,.wf-hero--editorial .wf-hero__content::after{display:none}
.wf-hero__title{display:inline-block;max-width:100%;padding:.04em .2em .08em;border:${LINE};background:${PUR};color:var(--color-surface);font-size:calc(var(--heading-scale) * clamp(2rem, .8rem + 5vw, 4.75rem));line-height:1.14;letter-spacing:0;transform:rotate(-2deg);box-shadow:6px 6px 0 ${RED}}
.wf-hero__eyebrow{margin-bottom:1.5rem}
.wf-hero__subtitle{max-width:44ch;margin-top:2.25rem;color:${INK};font-size:1.125rem;line-height:1.55}
.wf-hero__actions{gap:1rem;margin-top:2rem}
.wf-hero__img{border:${LINE};border-radius:0;box-shadow:${SH_Y}}
.wf-hero--split .wf-hero__media{transform:rotate(2deg);margin:.5rem .75rem .75rem .25rem}
.wf-hero__art{border:${LINE};border-radius:0;background:var(--color-surface);box-shadow:${SH_Y}}
.wf-hero__shape--a{background:${YEL}}
.wf-hero__shape--a::before{background:${TEAL};border:${LINE}}
.wf-hero__shape--b,.wf-hero__shape--d::before{background:${INK}}
.wf-hero__shape--c::before{background:${RED}}
.wf-hero__shape--c::after{background:${PUR}}
.wf-hero--centered .wf-hero__content{margin-inline:auto}
.wf-hero--centered .wf-hero__title{transform:rotate(-2deg)}
.wf-hero--centered .wf-hero__subtitle{margin-inline:auto}
.wf-hero--centered .wf-hero__media{margin-top:var(--space-gap)}
.wf-hero--fullbleed{border-block:${LINE}}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--fullbleed:not(.wf-hero--with-image){background:var(--color-bg)}
.wf-hero--fullbleed .wf-hero__img{border:0;box-shadow:none}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__title{box-shadow:6px 6px 0 ${INK}}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{display:inline-block;padding:.4rem .75rem;border:${LINE};background:var(--color-surface);color:${INK}}
.wf-hero--editorial .wf-hero__masthead{border-top:4px solid ${INK}}
.wf-hero--editorial .wf-hero__deck>*+*{border-left:3px solid ${INK}}
.wf-hero--editorial .wf-hero__img{border:${LINE};box-shadow:${SH_Y}}
.wf-hero__caption{color:${INK};font-size:.8125rem;font-weight:700;text-transform:uppercase}
@media (min-width:900px){
.wf-hero--split .wf-hero__inner{grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);column-gap:clamp(2rem,4vw,3.5rem)}
}
@media (max-width:767px){
.wf-hero::before{left:-14%;top:2%}
.wf-hero__inner::before{right:2%;top:1%;transform:rotate(18deg) scale(.6)}
.wf-hero__inner::after{width:120px}
.wf-hero__content::after{display:none}
}

${H2.join(",")}{font-size:calc(var(--heading-scale) * clamp(2rem, 1.1rem + 3.8vw, 4rem));line-height:1.08;text-shadow:3px 3px 0 ${RED}}
${H2.map((s) => s + "::after").join(",")}{content:"";display:block;width:5.5rem;height:.9rem;margin-top:.9rem;background:${RED};${mask(SQUIG, "40px 16px", "repeat-x")}}
.wf-text-image__heading::after{margin-top:.75rem}
.wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(2rem, 1.1rem + 3.8vw, 4rem));line-height:.98;overflow-wrap:anywhere}
.wf-text__heading{max-width:20ch}
.wf-text__body{line-height:1.65}
.wf-text__body--editorial>p:first-child::first-letter{padding:.04em .14em 0;margin-right:.12em;border:${LINE};background:${YEL};color:${INK};font-family:var(--font-heading);text-transform:uppercase}
@media (min-width:900px){
.wf-text__body--editorial{column-rule:3px solid ${INK}}
}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:${INK}}

.wf-text-image__img,.wf-text-image__art{border:${LINE};border-radius:0;box-shadow:${SH_Y}}
.wf-text-image__media{margin:0 .5rem .5rem 0;transform:rotate(-1.5deg);transition:${SPRING}}
.wf-text-image__media:hover{transform:rotate(0)}
.wf-text-image__shape--a{background:${TEAL};border:${LINE}}
.wf-text-image__shape--b{background:${RED};border-top:${LINE};border-left:${LINE}}
.wf-text-image__shape--c{background:${YEL};border-bottom:${LINE};border-left:${LINE}}
.wf-text-image__body{font-size:1.0625rem}

/* Cards: the demo's three pattern blocks (stripes, solid, dots), each tilted. */
.wf-cards__list{gap:1.75rem}
.wf-cards__item,.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item,.wf-cards--numbered .wf-cards__item{--color-muted:currentColor;--r:-2deg;position:relative;padding:1.375rem 1.375rem 1.625rem;border:${LINE};border-radius:0;background:var(--color-surface);color:${INK};box-shadow:${SH_Y};transform:rotate(var(--r));transition:${SPRING}}
.wf-cards__item:nth-child(3n+1){background:var(--color-surface) repeating-linear-gradient(45deg,transparent 0 10px,color-mix(in srgb,${RED} 14%,transparent) 10px 20px)}
.wf-cards__item:nth-child(3n+2){--r:1.5deg;background:${TEAL};color:var(--color-on-accent-2);box-shadow:8px 8px 0 ${RED}}
.wf-cards__item:nth-child(3n){--r:-1deg;background:${YEL} radial-gradient(rgba(0,0,0,.2) 3px,transparent 3.5px) 0 0/18px 18px;color:${INK};box-shadow:8px 8px 0 ${TEAL}}
.wf-cards__item:hover{transform:rotate(0) translateY(-4px)}
.wf-cards__title{font-size:calc(var(--heading-scale) * 1.625rem);line-height:1;overflow-wrap:anywhere}
.wf-cards__text{margin-top:.625rem;color:inherit;font-size:.9375rem;line-height:1.6}
.wf-cards__link{margin-top:1rem;align-self:flex-start;padding:.3rem .9rem;border:${LINE};border-radius:0;background:var(--color-surface);color:${INK};font-family:var(--font-heading);font-size:.9375rem;text-transform:uppercase;text-decoration:none;box-shadow:${SH_INK_SM};transition:${SPRING}}
.wf-cards__link:hover{transform:rotate(-3deg) scale(1.06);background:${YEL}}
.wf-cards__link:active{transform:translate(3px,3px);box-shadow:none}
.wf-cards__img,.wf-cards--boxed .wf-cards__img{width:calc(100% + 2.75rem);max-width:none;margin:-1.375rem -1.375rem 1.25rem;border-radius:0;border-bottom:${LINE}}
.wf-cards--numbered .wf-cards__list{row-gap:2.75rem;padding-top:1rem}
.wf-cards--numbered .wf-cards__item{padding-top:2.5rem}
.wf-cards--numbered .wf-cards__item::before{top:-1.5rem;left:1rem;width:3rem;height:3rem;border:${LINE};border-radius:50%;background:${PUR};color:var(--color-surface);font-size:1.375rem;box-shadow:${SH_INK_SM};transform:rotate(-8deg)}

.wf-testimonials__list{gap:1.75rem}
.wf-testimonials__quote{font-size:calc(var(--heading-scale) * 1.1875rem);line-height:1.3;text-transform:none}
.wf-testimonials__avatar{width:3.25rem;height:3.25rem;border:${LINE};border-radius:50%}
.wf-testimonials__name{font-weight:800;text-transform:uppercase}
.wf-testimonials__role{color:${INK};font-size:.875rem}
.wf-testimonials--grid .wf-testimonials__item{padding:1.5rem;border:${LINE};border-radius:0;background:var(--color-surface);box-shadow:${SH_Y};transform:rotate(-1deg);transition:${SPRING}}
.wf-testimonials--grid .wf-testimonials__item:nth-child(even){transform:rotate(1deg);box-shadow:8px 8px 0 ${TEAL}}
.wf-testimonials--grid .wf-testimonials__item:hover{transform:rotate(0)}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{padding:clamp(1.5rem,4vw,2.5rem);border:${LINE};background:${YEL};box-shadow:8px 8px 0 ${INK};transform:rotate(-1deg)}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-family:var(--font-heading);text-transform:uppercase;line-height:1.05}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{color:${RED}}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding:1.25rem;border:${LINE};background:var(--color-surface);box-shadow:${SH_INK_SM}}

.wf-gallery__link{border:${LINE};border-radius:0;box-shadow:${SH_Y};transform:rotate(-1deg);transition:${SPRING}}
.wf-gallery__item:nth-child(even) .wf-gallery__link{transform:rotate(1deg)}
.wf-gallery__link:hover{transform:rotate(0) translateY(-3px)}
.wf-gallery__link:active{transform:translate(4px,4px);box-shadow:none}
.wf-gallery__caption{margin-top:.75rem;color:${INK};font-size:.8125rem;font-weight:700;text-transform:uppercase}
.wf-gallery__placeholder{border:3px dashed ${INK};border-radius:0}
.wf-gallery--grid .wf-gallery__list,.wf-gallery--carousel .wf-gallery__list{gap:1.75rem}
.wf-gallery--masonry .wf-gallery__list{column-gap:1.75rem}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:1.75rem}
.wf-gallery--carousel .wf-gallery__list{padding:.5rem .75rem 1.25rem 0}
.wf-gallery__nav{width:3rem;height:3rem;border:${LINE};border-radius:50%;background:${YEL};color:${INK};font-weight:700;box-shadow:${SH_INK_SM};transition:${SPRING}}
.wf-gallery__nav:hover{background:${YEL};transform:rotate(-8deg) scale(1.08)}
.wf-gallery__nav:active{transform:translate(3px,3px);box-shadow:none}
.wf-lightbox__img{border:${LINE};box-shadow:${SH_Y}}
.wf-lightbox__caption{display:inline-block;padding:.25rem .75rem;border:${LINE};background:var(--color-surface);color:${INK};font-weight:700}
.wf-lightbox__count{font-weight:700}
.wf-lightbox__btn{width:3rem;height:3rem;border:${LINE};border-radius:50%;background:${YEL};color:${INK};font-weight:700;box-shadow:${SH_INK_SM};transition:${SPRING}}
.wf-lightbox__btn:hover{background:${RED};color:var(--color-on-accent-fill);transform:rotate(-8deg) scale(1.08)}
.wf-lightbox__btn:active{transform:translate(3px,3px);box-shadow:none}

.wf-cta--banner{--color-muted:currentColor;background:${TEAL};color:var(--color-on-accent-2);border-block:${LINE}}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:${YEL};color:${INK}}
.wf-cta--banner .wf-btn--secondary,.wf-cta--banner .wf-btn--secondary:hover{background:var(--color-surface);color:${INK}}
.wf-cta--banner .wf-cta__text,.wf-cta--split .wf-cta__text{color:inherit}
.wf-cta--centered .wf-cta__heading{max-width:20ch}
.wf-cta--split .wf-cta__inner{width:calc(100% - 2 * clamp(1.25rem,5vw,3rem));border:${LINE};border-radius:0;background:${PUR};color:var(--color-surface);box-shadow:${SH_Y};transform:rotate(-1deg)}
.wf-cta--split .wf-btn--secondary,.wf-cta--split .wf-btn--secondary:hover{background:${TEAL};color:var(--color-on-accent-2)}

.wf-video__frame{border:${LINE};border-radius:0;background:var(--color-surface)}
.wf-video__frame{box-shadow:8px 8px 0 ${INK}}
.wf-video__frame:not(:has(.wf-video__poster)){background-image:radial-gradient(color-mix(in srgb,${INK} 20%,transparent) 2px,transparent 2.5px);background-size:20px 20px}
.wf-video__play{width:4.5rem;height:4.5rem;border:${LINE};border-radius:50%;background:${RED};color:var(--color-on-accent-fill);box-shadow:${SH_INK_SM};transition:${SPRING}}
.wf-video__play:hover{transform:rotate(-8deg) scale(1.08)}
.wf-video__note{padding:.2rem .7rem;border:${LINE};border-radius:999px;background:var(--color-surface);color:${INK};font-size:.8125rem;font-weight:700;text-transform:uppercase}
.wf-video__poster ~ .wf-video__preview{color:${INK}}

.wf-form__form{gap:1.25rem}
.wf-form__label{font-family:var(--font-body);font-weight:800;font-size:.75rem;letter-spacing:.04em;text-transform:uppercase}
.wf-form__input{min-height:3rem;padding:.7rem .9rem;border:${LINE};border-radius:0;background:var(--color-surface);color:${INK};transition:${SPRING}}
.wf-form__input:focus-visible{outline:3px solid ${INK};outline-offset:2px;box-shadow:${SH_Y};transform:translate(-2px,-2px)}
.wf-form__form .wf-btn:focus-visible{outline:3px solid ${INK};outline-offset:4px}
.wf-form__form .wf-btn:disabled{transform:translate(5px,5px);box-shadow:1px 1px 0 ${INK}}
.wf-form__status:not(:empty){justify-self:start;padding:.4rem .9rem;border:${LINE};border-radius:999px;background:${YEL};color:${INK};font-weight:800;box-shadow:${SH_INK_SM}}
.wf-form--split .wf-form__form{padding:clamp(1.25rem,4vw,2rem);border:${LINE};background:var(--color-surface);box-shadow:${SH_Y}}

.wf-footer{--color-muted:var(--color-bg);position:relative;background:${INK};color:var(--color-bg);border-top:${LINE};font-size:.875rem}
.wf-footer::before{content:"";position:absolute;left:0;right:0;top:0;height:16px;background:${YEL};${mask(ZIG, "40px 16px", "repeat-x")}}
.wf-footer>*{position:relative}
.wf-footer :focus-visible{outline-color:${YEL}}
.wf-footer__links{gap:.75rem}
.wf-footer__links a{display:inline-block;padding:.3rem .9rem;border:3px solid var(--color-bg);border-radius:999px;color:var(--color-bg);font-weight:700;text-decoration:none;transition:${SPRING}}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{background:${YEL};border-color:${YEL};color:${INK};text-decoration:none;transform:rotate(-2deg) scale(1.06)}
.wf-footer--columns .wf-footer__text{color:var(--color-bg);font-family:var(--font-heading);text-transform:uppercase;line-height:1}

/* The 404 and form-sent CSS comes after the pack, hence main.wf-404. */
main.wf-404 h1{text-transform:uppercase;line-height:1.08;text-shadow:4px 4px 0 ${RED}}
main.wf-404 a{padding:.75rem 1.5rem;border:${LINE};border-radius:0;background:${RED};color:var(--color-on-accent-fill);font-family:var(--font-heading);text-transform:uppercase;text-decoration:none;box-shadow:${SH_INK}}

@media (max-width:767px){
.wf-btn,.wf-cards__item,.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item,.wf-testimonials--grid .wf-testimonials__item,.wf-gallery__link,.wf-form--split .wf-form__form,.wf-hero__img,.wf-hero__art,.wf-text-image__img,.wf-text-image__art,.wf-cta--split .wf-cta__inner{box-shadow:5px 5px 0 ${YEL}}
.wf-btn{box-shadow:4px 4px 0 ${INK}}
.wf-cards__item:nth-child(3n+2){box-shadow:5px 5px 0 ${RED}}
.wf-cards__item:nth-child(3n){box-shadow:5px 5px 0 ${TEAL}}
.wf-hero__title{box-shadow:4px 4px 0 ${RED}}
}
`;
