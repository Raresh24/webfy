// Dopamine Playful, ported from the Forme atlas demo (demos/dopamine-playful.html):
// a cream-yellow ground, white pill nav links with a 3px under-shadow that tilt and
// grow on hover, Lilita One headings, pill buttons on a chunky coloured "0 6px 0" shadow
// that hop 3px on hover and sink (shadow gone) when pressed with the springy --ease,
// white 28px-radius lesson cards standing on a 8px coloured ledge (pink, blue, yellow),
// a quiz-like panel with a segmented progress bar (used as the heading accent) and bouncing
// floating shapes in the hero art. Where the scope table says 3px borders the demo has none
// on cards and buttons, so only inputs, the lightbox and focus rings carry a line.
// Colours only through theme variables. Ornaments are SVG data URIs used as masks over a
// var(--color-...) background, so no colour literal appears. Raw inks (pink, blue, yellow,
// green) are used for fills and shadows only; text on them uses the on-colours.

const INK = "var(--color-text)";
const PINK = "var(--color-accent-fill)";
const BLUE = "var(--color-accent-2)";
const YEL = "var(--color-x1)";
const GREEN = "var(--color-x2)";
const SURF = "var(--color-surface)";
const LEDGE = "0 8px 0";
const SH_PINK = `0 6px 0 color-mix(in srgb,${PINK} 72%,${INK})`;
const SH_BLUE = `0 6px 0 color-mix(in srgb,${BLUE} 72%,${INK})`;
const SH_SOFT = `0 3px 0 color-mix(in srgb,${INK} 14%,transparent)`;
const HAIR = `3px solid color-mix(in srgb,var(--color-muted) 70%,${SURF})`;
const POP = "transform var(--dur) var(--ease),box-shadow var(--dur) var(--ease),background-color var(--dur) ease,border-color var(--dur) ease";
const HOP = "transform .15s var(--ease),box-shadow .15s var(--ease),background-color .15s ease";
const H = "font-family:var(--font-heading);font-weight:400;letter-spacing:0;line-height:1.02;overflow-wrap:anywhere";

const svg = (body: string, w: number, h: number) =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'%3E${body}%3C/svg%3E")`;
// Five pills: the quiz's progress bar, an alpha mask.
const PILLS = svg(
  [0, 24, 48, 72, 96].map((x) => `%3Crect x='${x}' y='0' width='20' height='12' rx='6' fill='black'/%3E`).join(""),
  116,
  12,
);
const mask = (u: string, size: string, repeat = "no-repeat") =>
  `-webkit-mask:${u} 0 0/${size} ${repeat};mask:${u} 0 0/${size} ${repeat}`;

const HEADINGS = [".wf-text__heading", ".wf-text-image__heading", ".wf-cards__heading", ".wf-gallery__heading", ".wf-testimonials__heading", ".wf-video__heading", ".wf-form__heading"];
const CARD_ITEMS = ".wf-cards__item,.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item,.wf-cards--numbered .wf-cards__item";

export const CSS = `
body{background-color:var(--color-bg);background-image:radial-gradient(color-mix(in srgb,${PINK} 16%,transparent) 3px,transparent 3.5px),radial-gradient(color-mix(in srgb,${BLUE} 16%,transparent) 3px,transparent 3.5px);background-position:0 0,36px 36px;background-size:72px 72px;font-size:1.0625rem;line-height:1.5;overflow-x:clip}
h1,h2,h3{${H}}
:focus-visible{outline:3px solid ${INK};outline-offset:3px;border-radius:var(--radius)}
.wf-eyebrow{display:inline-block;padding:.2em .85em;border-radius:999px;background:${YEL};color:${INK};font-family:var(--font-heading);font-size:.9375rem;line-height:1.3;letter-spacing:.02em;text-transform:none;box-shadow:${SH_SOFT}}

.wf-btn{min-height:3.25rem;padding:.75rem 2rem;border:0;border-radius:999px;font-family:var(--font-heading);font-weight:400;font-size:1.375rem;letter-spacing:0;line-height:1.1;box-shadow:var(--shadow);transition:${HOP}}
.wf-btn:hover{transform:translateY(-3px) rotate(-2deg)}
.wf-btn:active{transform:translateY(6px);box-shadow:none}
.wf-btn--primary,.wf-btn--primary:hover{background:${PINK};color:var(--color-on-accent-fill);box-shadow:${SH_PINK}}
.wf-btn--secondary,.wf-btn--secondary:hover{background:${BLUE};color:var(--color-on-accent-2);box-shadow:${SH_BLUE}}
.wf-btn--primary:active,.wf-btn--secondary:active{box-shadow:none}
.wf-btn:focus-visible{border-radius:999px;outline-offset:4px}

.wf-prose a{color:var(--color-accent);font-weight:700;text-decoration-thickness:3px;text-decoration-color:${YEL};text-underline-offset:.18em;transition:${POP}}
.wf-prose a:hover{text-decoration-color:${PINK}}
.wf-prose strong{font-weight:700}

/* Bands: white and pale bands become rounded sheets with a ledge, like the quiz panel. */
.wf-bg-surface,.wf-bg-accent-soft{position:relative}
.wf-bg-surface{background:${SURF}}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:color-mix(in srgb,${BLUE} 16%,transparent)}
.wf-bg-surface,.wf-bg-accent-soft{border-radius:var(--radius);box-shadow:0 8px 0 ${YEL}}

html{scroll-padding-top:5rem}
.wf-navbar{position:sticky;top:0;z-index:20;background:var(--color-bg);border-bottom:0}
.wf-navbar__inner{min-height:4.5rem}
.wf-navbar__brand{color:var(--color-accent);font-size:1.75rem;font-weight:400;letter-spacing:0}
.wf-navbar__links{gap:.875rem}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{padding:.4rem 1rem;margin:0;border-radius:999px;background:${SURF};color:${INK};font-size:1rem;font-weight:700;line-height:1.4;text-decoration:none;box-shadow:${SH_SOFT};transition:transform .2s var(--ease),background-color .2s ease}
.wf-navbar__links a:hover{transform:rotate(-4deg) scale(1.1);text-decoration:none}
.wf-navbar__links a[aria-current="page"]{background:${YEL};text-decoration:none}
.wf-navbar__toggle{min-height:2.75rem;padding-inline:1rem;border:0;border-radius:999px;background:${SURF};color:${INK};font-family:var(--font-heading);font-weight:400;box-shadow:${SH_SOFT};transition:${HOP}}
.wf-navbar__toggle:active{transform:translateY(3px);box-shadow:none}
.wf-navbar__menu[open] .wf-navbar__toggle{background:${PINK};color:var(--color-on-accent-fill)}
.wf-navbar__icon,.wf-navbar__icon::before,.wf-navbar__icon::after{height:3px;border-radius:99px}
.wf-navbar__panel{display:flex;flex-direction:column;gap:1rem;min-height:calc(100dvh - 4.5rem);padding-top:1.5rem;padding-bottom:2rem;overflow-y:auto;background:var(--color-bg)}
.wf-navbar__panel-links{display:grid;gap:.875rem;margin:0}
.wf-navbar__panel-links a{display:block;padding:.75rem 1.25rem;border-radius:var(--radius);background:${SURF};font-family:var(--font-heading);font-size:1.5rem;line-height:1.1;box-shadow:${LEDGE} ${YEL};transition:${POP}}
.wf-navbar__panel-links li:nth-child(3n+2) a{box-shadow:${LEDGE} ${BLUE}}
.wf-navbar__panel-links li:nth-child(3n) a{box-shadow:${LEDGE} ${PINK}}
.wf-navbar__panel-links a:active{transform:translateY(8px);box-shadow:none}
.wf-navbar__panel-links a[aria-current="page"]{background:${YEL}}
.wf-navbar__panel .wf-btn{min-height:3.5rem;font-size:1.375rem}
@media (min-width:768px){
.wf-navbar__cta{min-height:2.75rem;padding:.4rem 1.4rem;font-size:1.125rem}
.wf-navbar--centered .wf-navbar__inner{min-height:5.25rem}
.wf-navbar--centered .wf-navbar__brand{font-size:2rem}
}

/* Hero: the demo's .mas shapes: a pink disc, a blue squircle, a tilted yellow square, a green dot, all bobbing. */
.wf-hero{position:relative;overflow:clip}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.75rem, 1rem + 6.4vw, 6.25rem));line-height:1;letter-spacing:0;transition:transform .3s var(--ease)}
.wf-hero__title:hover{transform:translateY(-6px) rotate(-1deg)}
.wf-hero__eyebrow{margin-bottom:1rem}
.wf-hero__subtitle{max-width:32ch;margin-top:1rem;color:var(--color-muted);font-size:1.1875rem;line-height:1.45}
.wf-hero__actions{gap:.875rem;margin-top:1.5rem}
.wf-hero__img{border-radius:var(--radius);box-shadow:${LEDGE} ${PINK}}
.wf-hero--split .wf-hero__media{margin:0 0 .75rem}
.wf-hero__art{position:relative;display:block;width:100%;height:100%;overflow:visible;border-radius:0;background:none}
.wf-hero__shape{position:absolute;overflow:visible;animation:wf-dp-bob 4s ease-in-out infinite alternate}
.wf-hero__shape::before,.wf-hero__shape::after{display:none}
.wf-hero__shape--a{left:4%;top:4%;width:56%;height:56%;border-radius:50%;background:${PINK}}
.wf-hero__shape--b{right:4%;top:20%;width:40%;height:40%;border-radius:30%;background:${BLUE};animation-delay:-1s}
.wf-hero__shape--c{left:26%;bottom:4%;width:34%;height:34%;border-radius:8px;background:${YEL};transform:rotate(20deg);animation-delay:-2s}
.wf-hero__shape--d{right:12%;bottom:14%;width:18%;height:18%;border-radius:50%;background:${GREEN};animation-delay:-3s}
@keyframes wf-dp-bob{to{transform:translateY(-14px) rotate(8deg) scale(1.04)}}
.wf-hero--centered .wf-hero__content{margin-inline:auto}
.wf-hero--centered .wf-hero__subtitle{margin-inline:auto}
.wf-hero--centered .wf-hero__media{margin-top:var(--space-gap)}
.wf-hero--centered .wf-hero__art{max-width:22rem;margin-inline:auto}
.wf-hero--fullbleed:not(.wf-hero--with-image){background:var(--color-bg);color:${INK}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-eyebrow{color:${INK}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__subtitle{color:var(--color-muted)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:${PINK};color:var(--color-on-accent-fill)}
.wf-hero--fullbleed .wf-hero__img{border-radius:0;box-shadow:none}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__title{display:inline-block;max-width:100%;padding:.05em .3em .1em;border-radius:var(--radius);background:${SURF};color:${INK};box-shadow:${LEDGE} ${PINK}}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{display:inline-block;padding:.4rem 1rem;border-radius:999px;background:${SURF};color:${INK}}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial .wf-hero__masthead{border-top:3px solid ${INK}}
.wf-hero--editorial .wf-hero__deck>*+*{border-left:3px solid ${YEL}}
.wf-hero--editorial .wf-hero__img{box-shadow:${LEDGE} ${BLUE}}
.wf-hero__caption{color:var(--color-muted);font-size:.875rem;font-weight:700}
@media (min-width:900px){
.wf-hero--split .wf-hero__inner{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);column-gap:clamp(1.5rem,3vw,2.5rem)}
}
@media (max-width:767px){
.wf-hero__art{max-width:18.75rem;margin-inline:auto}
}

${HEADINGS.join(",")}{font-size:calc(var(--heading-scale) * clamp(2.125rem, 1.2rem + 3.4vw, 3.5rem));line-height:1.02}
${HEADINGS.map((s) => s + "::after").join(",")}{content:"";display:block;width:7.25rem;height:.75rem;margin-top:.9rem;background:linear-gradient(90deg,${GREEN} 0 40%,${PINK} 40% 60%,color-mix(in srgb,${BLUE} 25%,${SURF}) 60%);${mask(PILLS, "100% 100%")}}
.wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(2.125rem, 1.2rem + 3.4vw, 3.5rem));line-height:1}
.wf-text__heading{max-width:20ch}
.wf-text__body{line-height:1.6}
.wf-text__body--editorial>p:first-child::first-letter{padding:.02em .14em .04em;margin-right:.1em;border-radius:.3em;background:${PINK};color:var(--color-on-accent-fill);font-family:var(--font-heading)}
@media (min-width:900px){
.wf-text__body--editorial{column-rule:3px dotted ${YEL}}
}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:var(--color-muted)}

.wf-text-image__img,.wf-text-image__art{border-radius:var(--radius);box-shadow:${LEDGE} ${BLUE}}
.wf-text-image__media{margin:0 0 .75rem;transition:${POP}}
.wf-text-image__media:hover{transform:rotate(1.5deg) translateY(-4px)}
.wf-text-image__shape--a{background:${PINK}}
.wf-text-image__shape--b{background:${BLUE}}
.wf-text-image__shape--c{background:${YEL}}
.wf-text-image__body{font-size:1.125rem}

/* Cards: the demo's .cd lesson cards: white, 28px, a coloured ledge, a hop and tilt on hover. */
.wf-cards__list{gap:1.125rem}
${CARD_ITEMS}{position:relative;padding:1.375rem;border:0;border-radius:28px;background:${SURF};color:${INK};box-shadow:${LEDGE} ${PINK};transition:${POP}}
.wf-cards__item:nth-child(3n+2){box-shadow:${LEDGE} ${BLUE}}
.wf-cards__item:nth-child(3n){box-shadow:${LEDGE} ${YEL}}
.wf-cards__item:hover{transform:translateY(-6px) rotate(1.5deg)}
.wf-cards__title{font-size:calc(var(--heading-scale) * 1.625rem);line-height:1.1}
.wf-cards__text{margin-top:.375rem;color:var(--color-muted);font-size:1rem;line-height:1.5}
.wf-cards__link{margin-top:1rem;align-self:flex-start;padding:.3rem 1rem;border-radius:999px;background:${YEL};color:${INK};font-family:var(--font-heading);font-size:1.0625rem;text-decoration:none;box-shadow:${SH_SOFT};transition:${HOP}}
.wf-cards__link:hover{transform:translateY(-3px) rotate(-2deg);text-decoration:none}
.wf-cards__link:active{transform:translateY(3px);box-shadow:none}
.wf-cards__img,.wf-cards--boxed .wf-cards__img{width:calc(100% + 2.75rem);max-width:none;margin:-1.375rem -1.375rem 1.125rem;border-radius:28px 28px 0 0}
.wf-cards--numbered .wf-cards__list{row-gap:2.5rem;padding-top:1rem}
.wf-cards--numbered .wf-cards__item{padding-top:2.5rem}
.wf-cards--numbered .wf-cards__item::before{top:-1.5rem;left:1.25rem;width:3.25rem;height:3.25rem;border-radius:50%;background:${PINK};color:var(--color-on-accent-fill);font-size:1.5rem;box-shadow:${SH_PINK};transform:rotate(-8deg)}
.wf-cards--numbered .wf-cards__item:nth-child(3n+2)::before{background:${BLUE};color:var(--color-on-accent-2);box-shadow:${SH_BLUE}}
.wf-cards--numbered .wf-cards__item:nth-child(3n)::before{background:${YEL};color:${INK};box-shadow:${SH_SOFT}}

.wf-testimonials__list{gap:1.125rem}
.wf-testimonials__quote{font-size:calc(var(--heading-scale) * 1.375rem);line-height:1.3}
.wf-testimonials__avatar{width:3.25rem;height:3.25rem;border-radius:50%;box-shadow:0 3px 0 ${PINK}}
.wf-testimonials__name{font-family:var(--font-heading);font-weight:400;font-size:1.125rem}
.wf-testimonials__role{color:var(--color-muted);font-size:.9375rem}
.wf-testimonials--grid .wf-testimonials__item{padding:1.625rem;border-radius:34px;background:${SURF};box-shadow:${LEDGE} ${BLUE};transition:${POP}}
.wf-testimonials--grid .wf-testimonials__item:nth-child(3n+2){box-shadow:${LEDGE} ${PINK}}
.wf-testimonials--grid .wf-testimonials__item:nth-child(3n){box-shadow:${LEDGE} ${YEL}}
.wf-testimonials--grid .wf-testimonials__item:hover{transform:translateY(-6px) rotate(-1deg)}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{padding:clamp(1.5rem,4vw,2.5rem);border-radius:34px;background:${SURF};box-shadow:${LEDGE} ${BLUE}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-family:var(--font-heading);line-height:1.1}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{color:${PINK}}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding:1.25rem;border-radius:var(--radius);background:${SURF};box-shadow:${LEDGE} ${YEL}}

.wf-gallery__link{border-radius:var(--radius);box-shadow:${LEDGE} ${PINK};transition:${POP}}
.wf-gallery__item:nth-child(3n+2) .wf-gallery__link{box-shadow:${LEDGE} ${BLUE}}
.wf-gallery__item:nth-child(3n) .wf-gallery__link{box-shadow:${LEDGE} ${YEL}}
.wf-gallery__link:hover{transform:translateY(-6px) rotate(1.5deg)}
.wf-gallery__link:active{transform:translateY(6px);box-shadow:none}
.wf-gallery__caption{margin-top:.875rem;color:var(--color-muted);font-size:.9375rem;font-weight:700}
.wf-gallery__placeholder{border-radius:var(--radius)}
.wf-gallery--grid .wf-gallery__list,.wf-gallery--carousel .wf-gallery__list{gap:1.375rem}
.wf-gallery--masonry .wf-gallery__list{column-gap:1.375rem}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:1.375rem}
.wf-gallery--carousel .wf-gallery__list{padding:.5rem .5rem 1.25rem 0}
.wf-gallery__nav,.wf-lightbox__btn{width:3.25rem;height:3.25rem;border:0;border-radius:50%;background:${PINK};color:var(--color-on-accent-fill);font-weight:700;box-shadow:${SH_PINK};transition:${HOP}}
.wf-gallery__nav:hover,.wf-lightbox__btn:hover{background:${PINK};transform:translateY(-3px) rotate(-6deg)}
.wf-gallery__nav:active,.wf-lightbox__btn:active{transform:translateY(6px);box-shadow:none}
.wf-lightbox__img{border-radius:var(--radius);box-shadow:${LEDGE} ${YEL}}
.wf-lightbox__caption{display:inline-block;padding:.25rem .9rem;border-radius:999px;background:${SURF};color:${INK};font-weight:700}
.wf-lightbox__count{font-weight:700}

.wf-cta--banner{--color-muted:currentColor;background:${BLUE};color:var(--color-on-accent-2);border-radius:var(--radius);box-shadow:${LEDGE} color-mix(in srgb,${BLUE} 72%,${INK})}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:${YEL};color:${INK};box-shadow:0 6px 0 color-mix(in srgb,${YEL} 70%,${INK})}
.wf-cta--banner .wf-btn--secondary,.wf-cta--banner .wf-btn--secondary:hover{background:${SURF};color:${INK};box-shadow:0 6px 0 color-mix(in srgb,${SURF} 70%,${INK})}
.wf-cta--banner .wf-cta__text,.wf-cta--split .wf-cta__text{color:inherit}
.wf-cta--centered .wf-cta__heading{max-width:20ch}
.wf-cta--split .wf-cta__inner{width:calc(100% - 2 * clamp(1.25rem,5vw,3rem));border-radius:34px;background:${PINK};color:var(--color-on-accent-fill);box-shadow:${LEDGE} color-mix(in srgb,${PINK} 72%,${INK})}
.wf-cta--split .wf-cta__heading{color:inherit}
.wf-cta--split .wf-btn--primary,.wf-cta--split .wf-btn--primary:hover{background:${YEL};color:${INK};box-shadow:0 6px 0 color-mix(in srgb,${YEL} 70%,${INK})}
.wf-cta--split .wf-btn--secondary,.wf-cta--split .wf-btn--secondary:hover{background:${SURF};color:${INK};box-shadow:0 6px 0 color-mix(in srgb,${SURF} 70%,${INK})}

.wf-video__frame{border-radius:34px;background:${SURF};box-shadow:${LEDGE} ${BLUE};overflow:hidden}
.wf-video__frame:not(:has(.wf-video__poster)){background-image:radial-gradient(color-mix(in srgb,${PINK} 22%,transparent) 3px,transparent 3.5px);background-size:28px 28px}
.wf-video__play{width:4.75rem;height:4.75rem;border:0;border-radius:50%;background:${PINK};color:var(--color-on-accent-fill);box-shadow:${SH_PINK};transition:${HOP}}
.wf-video__play:hover{transform:translateY(-3px) scale(1.06) rotate(-4deg)}
.wf-video__play:active{transform:translateY(6px);box-shadow:none}
.wf-video__note{padding:.2rem .85rem;border-radius:999px;background:${SURF};color:${INK};font-size:.875rem;font-weight:700}
.wf-video__poster ~ .wf-video__preview{color:${INK}}

.wf-form__form{gap:1.125rem}
.wf-form__label{font-family:var(--font-body);font-weight:700;font-size:.9375rem;letter-spacing:0}
.wf-form__input{min-height:3.25rem;padding:.7rem 1.1rem;border:${HAIR};border-radius:18px;background:${SURF};color:${INK};font-weight:700;transition:${HOP}}
.wf-form__input:hover:not(:disabled){transform:scale(1.02);border-color:${BLUE}}
.wf-form__input:focus-visible{outline:3px solid ${INK};outline-offset:2px;border-color:${BLUE}}
.wf-form__form .wf-btn:focus-visible{outline:3px solid ${INK};outline-offset:4px}
.wf-form__form .wf-btn:disabled{transform:translateY(6px);box-shadow:none}
.wf-form__status:not(:empty){justify-self:start;padding:.4rem 1.1rem;border-radius:999px;background:${YEL};color:${INK};font-weight:700}
.wf-form--split .wf-form__form{padding:clamp(1.25rem,4vw,1.75rem);border-radius:34px;background:${SURF};box-shadow:${LEDGE} ${BLUE}}

.wf-footer{--color-muted:var(--color-bg);background:${INK};color:var(--color-bg);border-radius:var(--radius) var(--radius) 0 0;font-size:.9375rem}
.wf-footer :focus-visible{outline-color:${YEL}}
.wf-footer__links{gap:.75rem}
.wf-footer__links a{display:inline-block;padding:.3rem 1rem;border-radius:999px;background:${SURF};color:${INK};font-weight:700;text-decoration:none;box-shadow:0 3px 0 ${PINK};transition:transform .2s var(--ease)}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{background:${YEL};text-decoration:none;transform:rotate(-4deg) scale(1.08)}
.wf-footer--columns .wf-footer__text{color:var(--color-bg);font-family:var(--font-heading);font-size:1.25rem;line-height:1.1}

/* The 404 and form-sent CSS comes after the pack, hence main.wf-404. */
main.wf-404 h1{${H}}
main.wf-404 a{padding:.75rem 2rem;border-radius:999px;background:${PINK};color:var(--color-on-accent-fill);font-family:var(--font-heading);font-size:1.375rem;text-decoration:none;box-shadow:${SH_PINK}}
`;
