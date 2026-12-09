// Neo-Brutalism, ported from the Forme atlas demo (demos/neo-brutalism.html):
// cream paper with a faint dot grid, 3px ink borders, hard offset shadows that
// shorten on hover and go flat on press, heavy uppercase headings, one flat fill
// per card, a rotated highlight "sticker" eyebrow and pill nav links.
// Colours only through theme variables; the ink is --color-border / --color-text.

const INK = "var(--color-border)";
const LINE = `3px solid ${INK}`;
const THICK = `4px solid ${INK}`;
const SH_SM = `4px 4px 0 ${INK}`;
const SH_LG = `8px 8px 0 ${INK}`;
const MOVE = "transform var(--dur) var(--ease),box-shadow var(--dur) var(--ease),background-color var(--dur) ease";
const STARS = "\\2605\\00a0\\00a0".repeat(80);

export const CSS = `
body{background-color:var(--color-bg);background-image:radial-gradient(rgba(0,0,0,.08) 1.2px,transparent 1.3px);background-size:22px 22px;font-size:1rem;line-height:1.55}
h1,h2,h3{text-transform:uppercase;letter-spacing:-.03em;line-height:1.04}
:focus-visible{outline:3px solid var(--color-accent-2);outline-offset:3px}
.wf-eyebrow{display:inline-block;padding:.2em .55em;border:${LINE};background:var(--color-x1);color:var(--color-text);font-family:var(--font-heading);font-weight:700;font-size:1.0625rem;letter-spacing:-.01em;line-height:1.15;text-transform:uppercase;transform:rotate(-2deg);box-shadow:${SH_SM}}

.wf-btn{min-height:3rem;padding:.75rem 1.375rem;border:${LINE};border-radius:0;font-family:var(--font-heading);font-weight:700;font-size:1rem;letter-spacing:0;text-transform:uppercase;box-shadow:var(--shadow);transition:${MOVE}}
.wf-btn:hover{transform:translate(2px,2px);box-shadow:${SH_SM}}
.wf-btn:active{transform:translate(6px,6px);box-shadow:0 0 0 ${INK}}
.wf-btn--primary,.wf-btn--primary:hover{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-btn--secondary,.wf-btn--secondary:hover{background:var(--color-accent-2);color:var(--color-on-accent-2)}

.wf-prose a{color:var(--color-text);font-weight:700;text-decoration-thickness:3px;text-decoration-color:var(--color-accent-fill);text-underline-offset:.18em}
.wf-prose a:hover{background:var(--color-x1);text-decoration-thickness:3px}
.wf-prose strong{font-weight:700}

.wf-bg-surface{background:var(--color-surface);border-block:${THICK}}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-x1);border-block:${THICK}}

html{scroll-padding-top:4.5rem}
.wf-navbar{position:sticky;top:0;z-index:20;background:var(--color-surface);border-bottom:${THICK}}
.wf-navbar__inner{min-height:4rem}
.wf-navbar__brand{font-size:1.25rem;font-weight:700;letter-spacing:-.02em;text-transform:uppercase}
.wf-navbar__links{gap:.75rem}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{padding:.375rem .875rem;margin:0;border:${LINE};background:var(--color-surface);color:var(--color-text);font-size:.875rem;font-weight:700;line-height:1.3;box-shadow:${SH_SM};transition:${MOVE}}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{background:var(--color-x1);color:var(--color-text);text-decoration:none}
.wf-navbar__links a:active{transform:translate(4px,4px);box-shadow:0 0 0 ${INK}}
.wf-navbar__toggle{min-height:2.75rem;border:${LINE};background:var(--color-surface);font-family:var(--font-heading);font-weight:700;text-transform:uppercase;box-shadow:${SH_SM};transition:${MOVE}}
.wf-navbar__toggle:active{transform:translate(4px,4px);box-shadow:0 0 0 ${INK}}
.wf-navbar__menu[open] .wf-navbar__toggle{background:var(--color-x1)}
.wf-navbar__icon,.wf-navbar__icon::before,.wf-navbar__icon::after{height:3px}
.wf-navbar__panel{display:flex;flex-direction:column;gap:1rem;min-height:calc(100dvh - 4rem);padding-top:1.5rem;padding-bottom:2rem;overflow-y:auto;background-color:var(--color-bg);background-image:radial-gradient(rgba(0,0,0,.08) 1.2px,transparent 1.3px);background-size:22px 22px;border-bottom:${THICK}}
.wf-navbar__panel-links{display:grid;gap:1rem;margin:0}
.wf-navbar__panel-links a{padding:.875rem 1.125rem;border:${LINE};background:var(--color-surface);font-size:1.5rem;line-height:1.1;text-transform:uppercase;box-shadow:var(--shadow)}
.wf-navbar__panel-links a[aria-current="page"]{background:var(--color-x1);color:var(--color-text)}
.wf-navbar__panel .wf-btn{min-height:3.5rem;font-size:1.25rem}
@media (min-width:768px){
.wf-navbar__inner{min-height:4.25rem}
.wf-navbar__cta{min-height:2.5rem;padding:.4rem 1rem;font-size:.875rem;box-shadow:${SH_SM}}
.wf-navbar__cta:hover{transform:translate(2px,2px);box-shadow:2px 2px 0 ${INK}}
.wf-navbar__cta:active{transform:translate(4px,4px);box-shadow:0 0 0 ${INK}}
.wf-navbar--centered .wf-navbar__inner{min-height:5rem}
.wf-navbar--centered .wf-navbar__brand{font-size:1.75rem}
}

.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.5rem, 1rem + 5.6vw, 6rem));line-height:1.04;letter-spacing:-.03em}
.wf-hero__eyebrow{margin-bottom:1.5rem}
.wf-hero__subtitle{max-width:44ch;margin-top:1.5rem;color:var(--color-text);font-size:1.125rem;line-height:1.55}
.wf-hero__actions{gap:1rem;margin-top:2rem}
.wf-hero__img{border:${THICK};border-radius:0;box-shadow:${SH_LG}}
.wf-hero--split{position:relative;overflow-x:clip;padding-bottom:calc(var(--space-section) + 3.75rem)}
.wf-hero--split::after{content:"${STARS}";position:absolute;left:0;bottom:0;width:200%;padding:.45rem 0;overflow:hidden;white-space:nowrap;border-block:${THICK};background:var(--color-x1);color:var(--color-text);font:700 1.375rem/1.2 var(--font-heading);animation:wf-nb-marquee 30s linear infinite}
@keyframes wf-nb-marquee{to{transform:translateX(-50%)}}
.wf-hero--split .wf-hero__media{transform:rotate(2.5deg);margin:.75rem .75rem .75rem .25rem}
.wf-hero.wf-hero--split+.wf-text.wf-section{padding-top:var(--space-section)}
.wf-hero__art{border:${THICK};border-radius:0;background:var(--color-surface);box-shadow:${SH_LG}}
.wf-hero__shape--a{background:var(--color-x1)}
.wf-hero__shape--a::before{background:var(--color-accent-2);border:${LINE}}
.wf-hero__shape--b,.wf-hero__shape--d::before{background:var(--color-text)}
.wf-hero__shape--c::before{background:var(--color-accent-fill)}
.wf-hero__shape--c::after{background:var(--color-x1)}
.wf-hero--centered .wf-hero__eyebrow{transform:rotate(2deg)}
.wf-hero--centered .wf-hero__media{margin-top:var(--space-gap)}
.wf-hero--centered .wf-hero__subtitle{margin-inline:auto}
.wf-hero--fullbleed{border-block:${THICK}}
.wf-hero--fullbleed:not(.wf-hero--with-image){background:var(--color-accent-2);color:var(--color-on-accent-2)}
.wf-hero--fullbleed .wf-hero__subtitle{color:inherit}
.wf-hero--fullbleed .wf-eyebrow{color:var(--color-text)}
.wf-hero--fullbleed .wf-hero__img{border:0;box-shadow:none}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:var(--color-x1);color:var(--color-text)}
.wf-hero--fullbleed .wf-btn--secondary,.wf-hero--fullbleed .wf-btn--secondary:hover{background:var(--color-surface);color:var(--color-text)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__title{text-shadow:4px 4px 0 rgba(0,0,0,.55)}
.wf-hero--editorial .wf-hero__masthead{border-top:${THICK}}
.wf-hero--editorial .wf-hero__deck>*+*{border-left-width:3px;border-left-color:${INK}}
.wf-hero--editorial .wf-hero__img{border:${THICK};box-shadow:${SH_LG}}
.wf-hero__caption{color:var(--color-text);font-size:.8125rem;font-weight:700;text-transform:uppercase}
@media (min-width:900px){
.wf-hero--split .wf-hero__inner{grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);column-gap:clamp(2rem,4vw,3.5rem)}
.wf-hero--editorial .wf-hero__deck>:only-child.wf-hero__subtitle{column-rule:3px solid ${INK}}
}

.wf-text__heading,.wf-text-image__heading,.wf-cards__heading,.wf-gallery__heading,.wf-testimonials__heading,.wf-video__heading,.wf-form__heading{font-size:calc(var(--heading-scale) * clamp(2.125rem, 1.2rem + 3.6vw, 4rem));line-height:1.04}
.wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(2.125rem, 1.2rem + 3.6vw, 4rem));line-height:1.04}
.wf-text__heading{max-width:20ch}
.wf-text__body{line-height:1.65}
.wf-text__body--editorial>p:first-child::first-letter{padding:.06em .12em 0;margin-right:.15em;border:${LINE};background:var(--color-x1);color:var(--color-text);text-transform:uppercase}
@media (min-width:900px){
.wf-text__body--editorial{column-rule:3px solid ${INK}}
}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:var(--color-text)}

.wf-text-image__img,.wf-text-image__art{border:${THICK};border-radius:0;box-shadow:${SH_LG}}
.wf-text-image__media{margin:0 .5rem .5rem 0}
.wf-text-image__shape--a{background:var(--color-accent-2);border:${LINE}}
.wf-text-image__shape--b{background:var(--color-accent-fill);border-top:${LINE};border-left:${LINE}}
.wf-text-image__shape--c{background:var(--color-x1);border-bottom:${LINE};border-left:${LINE}}
.wf-text-image__body{font-size:1.0625rem}

.wf-cards__list{gap:1.5rem}
.wf-cards__item,.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item,.wf-cards--numbered .wf-cards__item{--color-muted:currentColor;position:relative;padding:1.25rem 1.25rem 1.5rem;border:${LINE};border-radius:0;background:var(--color-surface);color:var(--color-text);box-shadow:var(--shadow);transition:${MOVE}}
.wf-cards__item:nth-child(3n+1){background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-cards__item:nth-child(3n+2){background:var(--color-accent-2);color:var(--color-on-accent-2)}
.wf-cards__item:nth-child(3n){background:var(--color-x1);color:var(--color-text)}
.wf-cards__title{font-size:calc(var(--heading-scale) * 1.5rem);line-height:1;overflow-wrap:anywhere}
.wf-cards__text{margin-top:.625rem;color:inherit;font-size:.9375rem;line-height:1.6}
.wf-cards__link{margin-top:1rem;align-self:flex-start;padding:.3rem .75rem;border:${LINE};background:var(--color-surface);color:var(--color-text);font-family:var(--font-heading);font-weight:700;font-size:.875rem;text-transform:uppercase;text-decoration:none;box-shadow:${SH_SM};transition:${MOVE}}
.wf-cards__link:hover{transform:translate(2px,2px);box-shadow:2px 2px 0 ${INK}}
.wf-cards__link:active{transform:translate(4px,4px);box-shadow:0 0 0 ${INK}}
.wf-cards__img,.wf-cards--boxed .wf-cards__img{width:calc(100% + 2.5rem);max-width:none;margin:-1.25rem -1.25rem 1.25rem;border-radius:0;border-bottom:${LINE}}
.wf-cards--grid .wf-cards__img{margin-top:-1.25rem}
.wf-cards--numbered .wf-cards__list{row-gap:2.5rem;padding-top:1rem}
.wf-cards--numbered .wf-cards__item{padding-top:2.25rem}
.wf-cards--numbered .wf-cards__item::before{top:-1.25rem;left:1rem;width:2.75rem;height:2.75rem;border:${LINE};border-radius:0;background:var(--color-surface);color:var(--color-text);font-size:1.375rem;box-shadow:${SH_SM};transform:rotate(-4deg)}

.wf-testimonials__list{gap:1.5rem}
.wf-testimonials__quote{font-size:calc(var(--heading-scale) * 1.25rem);line-height:1.3;letter-spacing:-.01em}
.wf-testimonials__avatar{width:3.25rem;height:3.25rem;border:${LINE};border-radius:0}
.wf-testimonials__name{font-weight:700;text-transform:uppercase}
.wf-testimonials__role{color:var(--color-text);font-size:.875rem}
.wf-testimonials--grid .wf-testimonials__item{padding:1.5rem;border:${LINE};border-radius:0;background:var(--color-surface);box-shadow:var(--shadow)}
.wf-testimonials--grid .wf-testimonials__item:nth-child(3n+2){background:var(--color-x1)}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{padding:clamp(1.5rem,4vw,2.5rem);border:${THICK};background:var(--color-x1);box-shadow:${SH_LG}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{text-transform:uppercase;letter-spacing:-.03em;line-height:1}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{color:var(--color-accent-2)}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding:1.25rem;border:${LINE};background:var(--color-surface);box-shadow:${SH_SM}}

.wf-gallery__link{border:${LINE};border-radius:0;box-shadow:var(--shadow);transition:${MOVE}}
.wf-gallery__link:hover{transform:translate(2px,2px);box-shadow:${SH_SM}}
.wf-gallery__link:active{transform:translate(6px,6px);box-shadow:0 0 0 ${INK}}
.wf-gallery__caption{margin-top:.75rem;color:var(--color-text);font-size:.8125rem;font-weight:700;text-transform:uppercase}
.wf-gallery__placeholder{border:3px dashed ${INK};border-radius:0}
.wf-gallery--grid .wf-gallery__list,.wf-gallery--carousel .wf-gallery__list{gap:1.5rem}
.wf-gallery--masonry .wf-gallery__list{column-gap:1.5rem}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:1.5rem}
.wf-gallery--carousel .wf-gallery__list{padding:0 .5rem 1rem 0}
.wf-gallery__nav{width:3rem;height:3rem;border:${LINE};border-radius:0;background:var(--color-x1);color:var(--color-text);font-weight:700;box-shadow:${SH_SM};transition:${MOVE}}
.wf-gallery__nav:hover{background:var(--color-x1);transform:translate(2px,2px);box-shadow:2px 2px 0 ${INK}}
.wf-gallery__nav:active{transform:translate(4px,4px);box-shadow:0 0 0 ${INK}}
.wf-lightbox__img{border:${THICK};box-shadow:${SH_LG}}
.wf-lightbox__caption{display:inline-block;padding:.25rem .75rem;border:${LINE};background:var(--color-surface);color:var(--color-text);font-weight:700}
.wf-lightbox__count{font-weight:700}
.wf-lightbox__btn{width:3rem;height:3rem;border:${LINE};border-radius:0;background:var(--color-x1);color:var(--color-text);font-weight:700;box-shadow:${SH_SM};transition:${MOVE}}
.wf-lightbox__btn:hover{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-lightbox__btn:active{transform:translate(4px,4px);box-shadow:0 0 0 ${INK}}

.wf-cta--banner{--color-muted:var(--color-text);background:var(--color-x1);color:var(--color-text);border-block:${THICK}}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-cta__heading{overflow-wrap:anywhere}
.wf-cta--centered .wf-cta__heading{max-width:20ch}
.wf-cta--split .wf-cta__inner{width:calc(100% - 2 * clamp(1.25rem,5vw,3rem));border:${THICK};border-radius:0;background:var(--color-accent-2);color:var(--color-on-accent-2);box-shadow:${SH_LG}}
.wf-cta--split .wf-cta__text{color:inherit}
.wf-cta--split .wf-btn--secondary,.wf-cta--split .wf-btn--secondary:hover{background:var(--color-surface);color:var(--color-text)}

.wf-video__frame{border:${THICK};border-radius:0;background:var(--color-surface);box-shadow:${SH_LG}}
.wf-video__frame:not(:has(.wf-video__poster)){background-image:linear-gradient(rgba(0,0,0,.06) 2px,transparent 2px),linear-gradient(90deg,rgba(0,0,0,.06) 2px,transparent 2px);background-size:40px 40px}
.wf-video__play{width:4.5rem;height:4.5rem;border:${LINE};border-radius:0;background:var(--color-accent-fill);color:var(--color-on-accent-fill);box-shadow:${SH_SM};transform:rotate(-3deg)}
.wf-video__note{padding:.2rem .6rem;border:${LINE};background:var(--color-surface);color:var(--color-text);font-size:.8125rem;font-weight:700;text-transform:uppercase}
.wf-video__poster ~ .wf-video__preview{color:var(--color-text)}

.wf-form__form{gap:1.25rem}
.wf-form__label{font-family:var(--font-body);font-weight:700;font-size:.75rem;letter-spacing:.02em;text-transform:uppercase}
.wf-form__input{min-height:3rem;padding:.7rem .8rem;border:${LINE};border-radius:0;background:var(--color-surface);color:var(--color-text);transition:${MOVE}}
.wf-form__input:focus-visible{outline:3px solid var(--color-accent-2);outline-offset:2px;box-shadow:${SH_SM};transform:translate(-2px,-2px)}
.wf-form__form .wf-btn:focus-visible{outline:3px solid var(--color-accent-2);outline-offset:4px}
.wf-form__form .wf-btn:disabled{transform:translate(6px,6px);box-shadow:0 0 0 ${INK}}
.wf-form__status:not(:empty){justify-self:start;padding:.4rem .8rem;border:${LINE};background:var(--color-x1);color:var(--color-text);font-weight:700;box-shadow:${SH_SM}}
.wf-form--split .wf-form__form{padding:clamp(1.25rem,4vw,2rem);border:${LINE};background:var(--color-surface);box-shadow:var(--shadow)}

.wf-footer{--color-muted:var(--color-bg);background:var(--color-text);color:var(--color-bg);border-top:${THICK};font-size:.875rem}
.wf-footer__links{gap:.75rem}
.wf-footer__links a{display:inline-block;padding:.3rem .75rem;border:3px solid var(--color-bg);color:var(--color-bg);font-weight:700;text-decoration:none;transition:${MOVE}}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{background:var(--color-x1);border-color:var(--color-x1);color:var(--color-text);text-decoration:none}
.wf-footer--columns .wf-footer__text{color:var(--color-bg);text-transform:uppercase;letter-spacing:-.03em;line-height:1}
.wf-footer--columns .wf-footer__links{gap:.75rem}

/* The 404 and form-sent CSS comes after the pack, hence main.wf-404. */
main.wf-404 h1{text-transform:uppercase;letter-spacing:-.03em;line-height:1.04}
main.wf-404 a{padding:.75rem 1.375rem;border:${LINE};background:var(--color-accent-fill);color:var(--color-on-accent-fill);font-family:var(--font-heading);font-weight:700;text-transform:uppercase;text-decoration:none;box-shadow:var(--shadow)}

@media (max-width:767px){
.wf-btn,.wf-cards__item,.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item,.wf-cards--numbered .wf-cards__item,.wf-testimonials--grid .wf-testimonials__item,.wf-gallery__link,.wf-form--split .wf-form__form{box-shadow:${SH_SM}}
.wf-btn:active{transform:translate(4px,4px)}
.wf-hero__img,.wf-hero__art,.wf-text-image__img,.wf-text-image__art,.wf-video__frame{box-shadow:6px 6px 0 ${INK}}
.wf-hero--split::after{font-size:1.125rem}
}
`;
