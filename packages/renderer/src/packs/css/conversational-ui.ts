// Conversational UI, ported from the Forme atlas demo (demos/conversational-ui.html):
// the page talks. Mint ground, white chat windows with a soft deep shadow, Onest, bubbles with a
// 20px radius and a 6px tail corner on the sender's side (incoming left, outgoing right and green),
// outlined quick-reply chips, pill buttons that lift 1px, the three bouncing typing dots, an
// avatar with an online dot in the bar, and a form that reads as a chat with a composer.
// Text-only boxed and numbered cards become one thread; cards with pictures stay in columns and
// keep alternating. The split hero without a picture draws a whole chat window from the four art
// shapes; with a picture the frame gets the window's header and a typing bubble.
// Left out: the working assistant (the replies, the message log) and timestamps.

const GREEN = "var(--color-accent-fill)";
const ON_GREEN = "var(--color-on-accent-fill)";
const SURF = "var(--color-surface)";
const INK = "var(--color-text)";
const BG = "var(--color-bg)";
const mix = (a: string, pct: number, b = "transparent") => `color-mix(in srgb,${a} ${pct}%,${b})`;
const LINE = mix(GREEN, 18);
const EDGE = mix(GREEN, 30, SURF);
/** The incoming bubble of the demo (#DCEFE4). */
const PALE = mix(GREEN, 13, SURF);
const ONLINE = mix(GREEN, 62, "rgba(255,255,255,.99)");
const SOFT = `0 6px 20px ${mix(INK, 8)}`;
const DEEP = `0 14px 40px ${mix(INK, 13)}`;
const LIFT = "transform .15s var(--ease),box-shadow .2s,background-color .2s,color .2s";

/** A round avatar with the online dot at its lower right; `at` is the position and size of both layers. */
const avatar = (ring: string, at: string) =>
  `radial-gradient(circle at 82% 82%,${ONLINE} 0 14%,${ring} 15% 21%,transparent 22%) ${at} no-repeat,radial-gradient(circle closest-side,${GREEN} 0 96%,transparent) ${at} no-repeat`;
/** Three typing dots, 1rem apart, centred in the box. */
const dot = (x: string) => `radial-gradient(circle closest-side,var(--color-muted) 0 92%,transparent) ${x} 50%/.45rem .45rem no-repeat`;
const DOTS = `${dot(".95rem")},${dot("1.65rem")},${dot("2.35rem")}`;
const TYPING = "animation:wf-cu-type 1.3s infinite";

/** Selectors of a boxed or numbered list that has no pictures: it reads as one thread. */
const THREAD = ".wf-cards--boxed .wf-cards__list:not(:has(.wf-cards__img)),.wf-cards--numbered .wf-cards__list:not(:has(.wf-cards__img))";
const inThread = (what: string) =>
  THREAD.split("),")
    .map((s, i, all) => `${i < all.length - 1 ? `${s})` : s} ${what}`)
    .join(",");

const SECTION_HEADINGS = [
  ".wf-text__heading",
  ".wf-text-image__heading",
  ".wf-cards__heading",
  ".wf-gallery__heading",
  ".wf-testimonials__heading",
  ".wf-video__heading",
  ".wf-form__heading",
];

export const CSS = `
body{background:${BG};color:${INK}}
::selection{background:${GREEN};color:${ON_GREEN}}
h1,h2,h3{font-family:var(--font-heading);font-weight:700;letter-spacing:-.02em;overflow-wrap:anywhere}
:focus-visible{outline:2px solid var(--color-accent);outline-offset:3px;box-shadow:0 0 0 6px ${mix(GREEN, 22)}}
.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
@keyframes wf-cu-type{0%,60%,100%{background-position:.95rem 50%,1.65rem 50%,2.35rem 50%}15%{background-position:.95rem 25%,1.65rem 50%,2.35rem 50%}30%{background-position:.95rem 50%,1.65rem 25%,2.35rem 50%}45%{background-position:.95rem 50%,1.65rem 50%,2.35rem 25%}}
@keyframes wf-cu-pop{from{opacity:0;transform:translateY(8px) scale(.96)}to{opacity:1;transform:none}}
.wf-eyebrow{display:inline-flex;align-items:center;gap:.55rem;padding:.35rem .85rem;border-radius:999px;background:${SURF};font-size:.875rem;color:var(--color-accent);box-shadow:inset 0 0 0 1px ${LINE}}
.wf-eyebrow::before{content:"";flex:none;width:.55rem;height:.55rem;border-radius:50%;background:${ONLINE};box-shadow:0 0 0 3px ${mix(ONLINE, 25)}}
.wf-prose a{color:var(--color-accent);text-underline-offset:.2em}
.wf-prose strong{font-weight:700}

/* Buttons: pills that lift 1px. */
.wf-btn{min-height:3rem;padding:.75rem 1.5rem;border-radius:999px;transition:${LIFT}}
.wf-btn--primary,.wf-btn--primary:hover{background:${GREEN};color:${ON_GREEN}}
.wf-btn--secondary{background:${SURF};color:${INK};box-shadow:inset 0 0 0 1px ${EDGE}}
.wf-btn--secondary:hover{background:${PALE}}
.wf-btn:hover{transform:translateY(-1px)}
.wf-btn--primary:hover{box-shadow:0 6px 16px ${mix(GREEN, 38)}}
.wf-btn:active{transform:translateY(1px)}
.wf-btn:focus-visible{outline:2px solid var(--color-accent);outline-offset:3px}

/* Bar: an avatar with the online dot before the brand. */
.wf-navbar{background:${BG};border-bottom:0}
.wf-navbar__brand{display:inline-flex;align-items:center;gap:.6rem}
.wf-navbar__brand::before{content:"";flex:none;width:1.875rem;height:1.875rem;background:${avatar(BG, "0 0/100% 100%")}}
.wf-navbar__links a{border-radius:999px;padding:.5rem .95rem;transition:${LIFT}}
.wf-navbar__links a:hover{background:${mix(SURF, 70)};color:${INK}}
.wf-navbar__links a[aria-current="page"]{background:${SURF};color:${INK};box-shadow:${SOFT};text-decoration:none}
.wf-navbar--centered .wf-navbar__links a{padding-inline:.75rem;margin-right:.375rem}
.wf-navbar__toggle{border:1px solid ${EDGE};border-radius:999px;background:${SURF};padding-inline:1rem}
.wf-navbar__panel{background:${SURF};border:0;border-radius:0 0 24px 24px;box-shadow:${DEEP}}
.wf-navbar__panel-links a{border-bottom:1px solid ${LINE};font-size:1.125rem}
.wf-navbar__panel-links a[aria-current="page"]{color:var(--color-accent)}

/* Hero: the headline, then what follows is said in a bubble. */
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.375rem, 1.2rem + 4.4vw, 4.25rem));line-height:1.1;text-wrap:balance}
.wf-hero__subtitle{width:fit-content;padding:.875rem 1.25rem;border-radius:20px;border-bottom-left-radius:6px;background:${SURF};box-shadow:${SOFT};color:${INK};font-size:1.0625rem;animation:wf-cu-pop .28s var(--ease)}
.wf-hero__actions{margin-top:1.5rem}
.wf-hero--centered .wf-hero__subtitle{text-align:left}
.wf-hero--split .wf-hero__media,.wf-hero--centered .wf-hero__media{display:flex;flex-direction:column;border-radius:24px;background:${SURF};box-shadow:${DEEP}}
.wf-hero--split.wf-hero--with-image .wf-hero__media,.wf-hero--centered.wf-hero--with-image .wf-hero__media{padding:.75rem}
.wf-hero--with-image.wf-hero--split .wf-hero__media::before,.wf-hero--with-image.wf-hero--centered .wf-hero__media::before{content:"";flex:none;height:3.25rem;margin-bottom:.25rem;background:${avatar(SURF, ".25rem 40%/2.25rem 2.25rem")},linear-gradient(${INK},${INK}) 3.25rem 26%/7.5rem .55rem no-repeat,linear-gradient(${EDGE},${EDGE}) 3.25rem 62%/4.5rem .45rem no-repeat,linear-gradient(${LINE},${LINE}) bottom/100% 1px no-repeat}
.wf-hero--with-image.wf-hero--split .wf-hero__media::after,.wf-hero--with-image.wf-hero--centered .wf-hero__media::after{content:"";position:absolute;left:1.5rem;bottom:1.5rem;width:3.75rem;height:2.25rem;border-radius:20px;border-bottom-left-radius:6px;background:${DOTS},${PALE};box-shadow:${SOFT};pointer-events:none;${TYPING}}
.wf-hero--split.wf-hero--with-image .wf-hero__img,.wf-hero--centered.wf-hero--with-image .wf-hero__img{flex:1;min-height:0;border-radius:16px}

/* The art: header, two bubbles, typing dots and a composer. */
.wf-hero__art{display:flex;flex-direction:column;gap:.75rem;padding-bottom:4.25rem;background:${SURF};border-radius:24px}
.wf-hero__shape{position:static;flex:none;overflow:visible}
.wf-hero__shape.wf-hero__shape--a{height:4rem;background:${avatar(SURF, "1rem 50%/2.25rem 2.25rem")},linear-gradient(${INK},${INK}) 4rem 34%/8rem .6rem no-repeat,linear-gradient(var(--color-muted),var(--color-muted)) 4rem 66%/5rem .45rem no-repeat,linear-gradient(${LINE},${LINE}) bottom/100% 1px no-repeat;border-radius:0}
.wf-hero__shape.wf-hero__shape--b{align-self:flex-start;width:70%;height:4.25rem;margin:auto 0 0 1rem;border-radius:20px;border-bottom-left-radius:6px;background:linear-gradient(${mix(INK, 45)},${mix(INK, 45)}) 1rem 34%/80% .55rem no-repeat,linear-gradient(${mix(INK, 45)},${mix(INK, 45)}) 1rem 68%/55% .55rem no-repeat,${PALE}}
.wf-hero__shape.wf-hero__shape--c{align-self:flex-end;width:52%;height:3rem;margin-right:1rem;border-radius:20px;border-bottom-right-radius:6px;background:linear-gradient(${ON_GREEN},${ON_GREEN}) 1rem 50%/70% .55rem no-repeat,${GREEN}}
.wf-hero__shape.wf-hero__shape--d{align-self:flex-start;width:3.75rem;height:2.5rem;margin-left:1rem;border-radius:20px;border-bottom-left-radius:6px;background:${DOTS},${PALE};${TYPING}}
.wf-hero__shape.wf-hero__shape--a::before,.wf-hero__shape.wf-hero__shape--a::after,.wf-hero__shape.wf-hero__shape--b::before,.wf-hero__shape.wf-hero__shape--c::before,.wf-hero__shape.wf-hero__shape--c::after,.wf-hero__shape.wf-hero__shape--d::before{content:none}
.wf-hero__art::after{content:"";position:absolute;left:.75rem;right:.75rem;bottom:.75rem;height:2.75rem;background:radial-gradient(circle closest-side,${ON_GREEN} 0 22%,transparent 26%) right center/2.75rem 2.75rem no-repeat,radial-gradient(circle closest-side,${GREEN} 0 96%,transparent) right center/2.75rem 2.75rem no-repeat,linear-gradient(${BG},${BG}) left/calc(100% - 3.5rem) 100% no-repeat;border-radius:999px 0 0 999px}
.wf-hero--fullbleed:not(.wf-hero--with-image){background:${GREEN};color:${ON_GREEN}}
.wf-hero--fullbleed .wf-hero__subtitle{color:${INK}}
.wf-hero--fullbleed .wf-eyebrow{color:var(--color-accent)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:${SURF};color:${INK}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--secondary{background:transparent;color:${ON_GREEN};box-shadow:inset 0 0 0 1.5px ${ON_GREEN}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--secondary:hover{background:${mix(ON_GREEN, 15)}}
.wf-hero--fullbleed:not(.wf-hero--with-image) :focus-visible{outline-color:${ON_GREEN}}
.wf-hero--fullbleed.wf-hero--with-image{background:${INK};color:var(--color-on-scrim)}
.wf-hero--fullbleed .wf-hero__img{border-radius:0}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial .wf-hero__masthead{border-top:1px solid ${EDGE}}
.wf-hero--editorial .wf-hero__title{line-height:1.1;font-size:calc(var(--heading-scale) * clamp(2.375rem, 1.2rem + 5.2vw, 5.5rem))}
.wf-hero--editorial .wf-hero__img{border-radius:24px}
.wf-hero--editorial .wf-hero__deck>*+*{border-left:0}
.wf-hero--editorial .wf-hero__deck>:only-child.wf-hero__subtitle{width:auto}

${SECTION_HEADINGS.join(",")}{font-size:calc(var(--heading-scale) * clamp(1.75rem, 1.2rem + 2vw, 2.5rem));line-height:1.12}

/* Text: each paragraph is a message from the same sender. */
.wf-text__body:not(.wf-text__body--editorial)>p{width:fit-content;max-width:100%;padding:.875rem 1.25rem;border-radius:20px;border-top-left-radius:6px;background:${SURF};box-shadow:${SOFT};font-size:1.0625rem;line-height:1.65}
.wf-text__body:not(.wf-text__body--editorial)>p:first-child{border-top-left-radius:20px}
.wf-text__body:not(.wf-text__body--editorial)>p:last-child{border-bottom-left-radius:6px}
.wf-text__body:not(.wf-text__body--editorial)>*+*{margin-top:.375rem}
.wf-text__body--editorial>p:first-child::first-letter{color:var(--color-accent)}

.wf-text-image__img{border-radius:24px;border-bottom-left-radius:6px;box-shadow:${DEEP}}
.wf-text-image--image-right .wf-text-image__img{border-bottom-left-radius:24px;border-bottom-right-radius:6px}
.wf-text-image__art{background:${SURF};border-radius:24px;box-shadow:${DEEP}}
.wf-text-image__shape--a{top:14%;left:8%;width:66%;height:20%;aspect-ratio:auto;border-radius:20px;border-bottom-left-radius:6px;background:${PALE}}
.wf-text-image__shape--b{right:8%;bottom:34%;width:52%;height:15%;border-radius:20px;border-bottom-right-radius:6px;background:${GREEN}}
.wf-text-image__shape--c{top:auto;right:auto;left:8%;bottom:14%;width:3.75rem;height:2.5rem;border-radius:20px;border-bottom-left-radius:6px;background:${DOTS},${PALE};${TYPING}}

/* Cards: bubbles, incoming white on the left, outgoing green on the right, turn by turn. */
.wf-cards__list{gap:1.25rem;align-items:start}
.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item,.wf-cards--numbered .wf-cards__item{padding:1.25rem 1.375rem;border:0;border-radius:20px;border-bottom-left-radius:6px;background:${SURF};box-shadow:${SOFT};animation:wf-cu-pop .28s var(--ease) backwards}
.wf-cards--grid .wf-cards__item:nth-child(even),.wf-cards--boxed .wf-cards__item:nth-child(even),.wf-cards--numbered .wf-cards__item:nth-child(even){border-bottom-left-radius:20px;border-bottom-right-radius:6px;background:${GREEN};color:${ON_GREEN};--color-muted:var(--color-on-accent-fill);--color-accent:var(--color-on-accent-fill)}
.wf-cards__item:nth-child(even) :focus-visible{outline-color:${ON_GREEN}}
.wf-cards--grid .wf-cards__img,.wf-cards--boxed .wf-cards__img,.wf-cards--numbered .wf-cards__img{width:calc(100% + 1.75rem);max-width:none;margin:-.375rem -.875rem 1rem;border-radius:16px}
.wf-cards__title{font-size:1.1875rem}
.wf-cards__text{margin-top:.375rem}
.wf-cards__link{align-self:flex-start;margin-top:.875rem;padding:.375rem .875rem;border-radius:999px;box-shadow:inset 0 0 0 1px currentColor;font-size:.875rem;text-decoration:none;transition:${LIFT}}
.wf-cards__link:hover{background:var(--color-accent);color:${SURF}}
.wf-cards__item:nth-child(even) .wf-cards__link:hover{background:${ON_GREEN};color:${GREEN}}
.wf-cards--numbered .wf-cards__item{padding-left:4rem}
.wf-cards--numbered .wf-cards__item::before{top:1.125rem;left:1.125rem;width:2.125rem;height:2.125rem;background:${GREEN};color:${ON_GREEN};font-size:.9375rem}
.wf-cards--numbered .wf-cards__item:nth-child(even)::before{background:${ON_GREEN};color:${GREEN}}
.wf-cards--numbered .wf-cards__img{width:100%;margin:0 0 1rem}
${THREAD}{grid-template-columns:minmax(0,1fr);gap:.875rem;max-width:52rem;margin-inline:auto}
${inThread(".wf-cards__item")}{justify-self:start;width:fit-content;max-width:min(36rem,92%)}
${inThread(".wf-cards__item:nth-child(even)")}{justify-self:end}
.wf-cards--boxed:not(:has(.wf-cards__img)) .wf-cards__head,.wf-cards--numbered:not(:has(.wf-cards__img)) .wf-cards__head{max-width:52rem;margin-inline:auto}

/* Testimonials: what people wrote back. */
.wf-testimonials__list{align-items:start}
.wf-testimonials--grid .wf-testimonials__item,.wf-testimonials--spotlight .wf-testimonials__item{gap:1rem;padding:1.25rem 1.375rem;border:0;border-radius:20px;border-bottom-left-radius:6px;background:${SURF};box-shadow:${SOFT}}
.wf-testimonials--grid .wf-testimonials__item:nth-child(even),.wf-testimonials--spotlight .wf-testimonials__item:nth-child(even){border-bottom-left-radius:20px;border-bottom-right-radius:6px;background:${GREEN};color:${ON_GREEN};--color-muted:var(--color-on-accent-fill)}
.wf-testimonials__item:nth-child(even) :focus-visible{outline-color:${ON_GREEN}}
.wf-testimonials--spotlight .wf-testimonials__list{gap:1.25rem}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding-top:1.25rem;border-top:0}
.wf-testimonials__quote{font-family:var(--font-body);font-weight:400;font-size:1.0625rem;letter-spacing:0;line-height:1.55}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-family:var(--font-heading);font-weight:700;font-size:calc(var(--heading-scale) * clamp(1.375rem, 1rem + 1.6vw, 2rem));line-height:1.3}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{content:none}
.wf-testimonials__avatar{width:2.5rem;height:2.5rem}

.wf-gallery__link{border-radius:20px;border-bottom-left-radius:6px;box-shadow:${SOFT};transition:${LIFT}}
.wf-gallery__item:nth-child(even) .wf-gallery__link{border-bottom-left-radius:20px;border-bottom-right-radius:6px}
.wf-gallery__link:hover{transform:translateY(-3px);box-shadow:${DEEP}}
.wf-gallery__link:focus-visible{outline:3px solid var(--color-accent)}
.wf-gallery__caption{width:fit-content;padding:.3rem .8rem;border-radius:999px;background:${SURF};color:var(--color-muted);font-size:.875rem}
.wf-gallery__item:nth-child(even) .wf-gallery__caption{margin-left:auto}
.wf-gallery__placeholder{border:0;border-radius:20px;border-bottom-left-radius:6px;background:${SURF};box-shadow:${SOFT}}
.wf-gallery__nav{border:0;background:${SURF};box-shadow:${DEEP}}
.wf-gallery__nav:hover{background:${PALE}}
.wf-lightbox{background:${BG};color:${INK}}
.wf-lightbox::backdrop{background:${mix(BG, 94)}}
.wf-lightbox__img{border-radius:20px;box-shadow:${DEEP}}
.wf-lightbox__btn{border:0;background:${SURF};color:${INK};box-shadow:${SOFT}}
.wf-lightbox__btn:hover{background:${GREEN};color:${ON_GREEN}}
.wf-lightbox__btn:focus-visible{outline:3px solid var(--color-accent)}

/* Calls to action: the other side is typing. */
.wf-cta .wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(1.75rem, 1.2rem + 2.4vw, 3rem));line-height:1.12}
.wf-cta__content::before{content:"";display:block;width:3.75rem;height:2.25rem;margin-bottom:1.25rem;border-radius:20px;border-bottom-left-radius:6px;background:${DOTS},${PALE};${TYPING}}
.wf-cta--centered .wf-cta__content::before{margin-inline:auto;background:${DOTS},${SURF};box-shadow:${SOFT}}
.wf-cta--banner{background:${GREEN};color:${ON_GREEN}}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:${SURF};color:${INK}}
.wf-cta--banner .wf-btn--secondary{background:transparent;color:${ON_GREEN};box-shadow:inset 0 0 0 1.5px ${ON_GREEN}}
.wf-cta--banner .wf-btn--secondary:hover{background:${mix(ON_GREEN, 15)}}
.wf-cta--banner :focus-visible{outline-color:${ON_GREEN}}
.wf-cta--split .wf-cta__inner{border:0;border-radius:24px;border-bottom-left-radius:6px;background:${SURF};box-shadow:${DEEP}}

.wf-video__frame{border:0;border-radius:24px;box-shadow:${DEEP}}
.wf-video__play{background:${GREEN};color:${ON_GREEN};box-shadow:0 0 0 8px ${mix(GREEN, 22)}}

/* Form: a chat window; the fields are the composer and the button sends. */
.wf-form__form{gap:1rem;padding:0 clamp(1rem,3vw,1.5rem) 1.25rem;border-radius:24px;background:${SURF};box-shadow:${DEEP}}
.wf-form__form::before{content:"";height:4.25rem;margin:0 calc(-1 * clamp(1rem,3vw,1.5rem));background:${avatar(SURF, "1.125rem 50%/2.25rem 2.25rem")},linear-gradient(${INK},${INK}) 4.125rem 36%/8rem .6rem no-repeat,linear-gradient(var(--color-muted),var(--color-muted)) 4.125rem 66%/5rem .45rem no-repeat,linear-gradient(${LINE},${LINE}) bottom/100% 1px no-repeat}
.wf-form__label{padding-left:1rem;font-size:.875rem}
.wf-form__input{padding-inline:1.125rem;border:1px solid ${EDGE};border-radius:22px;background:${BG}}
.wf-form__input:focus-visible{outline:2px solid var(--color-accent);outline-offset:1px;box-shadow:none}
.wf-form__textarea{border-bottom-right-radius:6px}
.wf-form__form .wf-btn{justify-self:end}
.wf-form__form .wf-btn::after{content:"\\27A4";margin-left:.6rem;font-size:.875em}
.wf-form__status:empty{display:none}
.wf-form__status{justify-self:start;padding:.625rem 1rem;border-radius:20px;border-bottom-left-radius:6px;background:${PALE}}

.wf-footer{background:${SURF};border-radius:24px 24px 0 0}
.wf-footer__links a{display:inline-block;padding:.4rem .95rem;border-radius:999px;box-shadow:inset 0 0 0 1px var(--color-accent);color:var(--color-accent);font-size:.875rem;text-decoration:none;transition:${LIFT}}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{background:var(--color-accent);color:${SURF};text-decoration:none}
.wf-footer--simple .wf-footer__links{gap:.5rem}

main.wf-404{background:${BG}}
main.wf-404 h1{max-width:18ch;padding:1.25rem 1.75rem;border-radius:28px;border-bottom-left-radius:6px;background:${SURF};box-shadow:${DEEP};font-size:clamp(1.5rem,1rem + 2.5vw,2.5rem);line-height:1.2;text-align:left}
main.wf-404 a{display:inline-block;padding:.8rem 1.5rem;border-radius:999px;border-bottom-right-radius:6px;background:${GREEN};color:${ON_GREEN};text-decoration:none;transform:translateX(3rem)}

@media (min-width:900px){
.wf-cards__list:has(.wf-cards__img):not(.wf-cards__list--1) .wf-cards__item:nth-child(even){margin-top:2rem}
}
@media (max-width:899px){
.wf-hero--split .wf-hero__media:has(.wf-hero__art){aspect-ratio:auto}
.wf-hero__art{height:auto}
}
@media (max-width:767px){
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.875rem, .5rem + 7.5vw, 2.75rem))}
.wf-footer--simple .wf-footer__links{margin-top:.25rem}
}
`;
