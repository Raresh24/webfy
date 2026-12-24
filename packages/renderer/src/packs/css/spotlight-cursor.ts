// Spotlight Cursor, ported from the Forme atlas demo (demos/spotlight-cursor.html): a near-black
// page where a warm light follows the pointer. Taken over: the warm radial light over the page; the
// headline that is brighter where the light falls; cards whose border and fill light up around the
// pointer; ghost pill buttons with a light spot and an amber border on hover; 120ms motion; 18px
// card corners; Familjen Grotesk headings; pink second accent.
// Left out: the "hunt in the dark" game and the radius slider (they need script).
// Unlike the demo, nothing starts out hidden: without a pointer (touch, keyboard, editor preview)
// the light rests at the top centre, and every text is at AA contrast outside it. The light is part
// of the body background, behind all content, and weak enough that muted text stays readable inside
// it. Card borders are lit by the same fixed light, so neighbours of the hovered card glow too.

const mix = (c: string, a: number) => `color-mix(in srgb,${c} ${a}%,transparent)`;
const GLOW = "var(--color-accent-fill)";
const PINK = "var(--color-accent-2)";
/** The pointer in viewport pixels; top centre without one. */
const AT = "var(--wf-px,50vw) var(--wf-py,12vh)";
const FAINT = "color-mix(in srgb,var(--color-text) 10%,transparent)";
const MOVE = "border-color var(--dur) var(--ease),background-color var(--dur) var(--ease),color var(--dur) var(--ease),box-shadow .25s var(--ease),filter .25s var(--ease)";
/** A dark plate whose 1px border lights up near the pointer. */
const lit = (fill: string) =>
  `border:1px solid transparent;border-radius:18px;background:linear-gradient(${fill},${fill}) padding-box,radial-gradient(circle 20rem at ${AT},${GLOW},${mix(GLOW, 30)} 45%,transparent 100%) fixed border-box,linear-gradient(${FAINT},${FAINT}) border-box,var(--color-bg)`;
const PLATE = lit("var(--color-surface)");
const TITLE_SIZE = "font-size:calc(var(--heading-scale) * clamp(1.875rem, 1.2rem + 2.6vw, 3.25rem));line-height:1.12";

const LIT = [".wf-cards__item", ".wf-testimonials__item"];

export const CSS = `
body{background:radial-gradient(circle 26rem at ${AT},${mix(GLOW, 17)},${mix(GLOW, 6)} 50%,transparent 100%) fixed,var(--color-bg);color:var(--color-text)}
h1,h2,h3{letter-spacing:-.02em;line-height:1.12;overflow-wrap:anywhere}
::selection{background:${GLOW};color:var(--color-on-accent-fill)}
:focus-visible{outline:2px solid ${GLOW};outline-offset:3px}
.wf-bg-surface{background:${mix("var(--color-surface)", 75)}}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
.wf-eyebrow{font-size:.8125rem;font-weight:500;letter-spacing:.22em;text-transform:uppercase}
.wf-prose a{text-underline-offset:.25em;text-decoration-color:${mix(GLOW, 60)}}
.wf-prose a:hover{text-shadow:0 0 18px ${mix(GLOW, 80)}}

/* Buttons: pills with a light spot under the pointer. */
.wf-btn{min-height:2.875rem;padding:.75rem 1.75rem;border-radius:999px;font-weight:500;border:1px solid transparent;transition:${MOVE}}
.wf-btn--primary,.wf-btn--primary:hover{border-color:${GLOW};background:radial-gradient(circle 5rem at var(--wf-mx,50%) var(--wf-my,50%),rgba(255,255,255,.55),transparent) border-box,${GLOW};color:var(--color-on-accent-fill)}
.wf-btn--primary{box-shadow:0 0 28px ${mix(GLOW, 22)}}
.wf-btn--primary:hover{box-shadow:0 0 40px ${mix(GLOW, 48)}}
.wf-btn--secondary{border-color:${mix("var(--color-text)", 24)};background:${mix("var(--color-text)", 5)};color:var(--color-text);box-shadow:none}
.wf-btn--secondary:hover{border-color:${GLOW};background:radial-gradient(circle 5rem at var(--wf-mx,50%) var(--wf-my,50%),${mix(GLOW, 34)},transparent) border-box,${mix("var(--color-text)", 5)}}

/* Navbar */
.wf-navbar{background:transparent;border-bottom:1px solid ${FAINT}}
.wf-navbar__brand{font-size:1.3125rem}
.wf-navbar__brand::before{content:"";display:inline-block;width:.6rem;height:.6rem;margin-right:.6rem;border-radius:50%;background:${GLOW};box-shadow:0 0 14px 3px ${mix(GLOW, 65)}}
.wf-navbar__links a{color:var(--color-muted);transition:${MOVE}}
.wf-navbar__links a:hover{color:var(--color-accent);text-shadow:0 0 16px ${mix(GLOW, 70)}}
.wf-navbar__links a[aria-current="page"]{color:var(--color-text);text-decoration-color:${GLOW}}
.wf-navbar__toggle{border-color:${mix("var(--color-text)", 24)};border-radius:999px;padding-inline:1.125rem}
.wf-navbar__panel{background:var(--color-bg);border-bottom-color:${mix(GLOW, 40)};box-shadow:0 30px 60px rgba(0,0,0,.6)}

/* Hero: the headline catches the light. The clip follows the box, so it is padded for Î above and ț, p below. */
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.5rem, 1.1rem + 5.4vw, 6rem));line-height:1.1;letter-spacing:-.03em;padding-block:.14em;background:radial-gradient(circle 24rem at ${AT},var(--color-accent) 0,var(--color-text) 40%,color-mix(in srgb,var(--color-text) 62%,var(--color-bg)) 100%) fixed color-mix(in srgb,var(--color-text) 62%,var(--color-bg));-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:color-mix(in srgb,var(--color-text) 62%,var(--color-bg))}
.wf-hero__subtitle{color:var(--color-muted)}
.wf-hero--centered{padding-block:calc(var(--space-section) * 1.15)}
.wf-hero--split .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.375rem, 1.05rem + 4vw, 4.5rem))}
.wf-hero__img{border-radius:18px;border:1px solid ${mix("var(--color-text)", 14)}}
.wf-hero__art{gap:10px;border-radius:18px;background:transparent}
.wf-hero__shape{border-radius:18px;${PLATE}}
.wf-hero__shape--a::before{background:radial-gradient(circle at 40% 35%,var(--color-text),${GLOW} 45%,${mix(GLOW, 30)});box-shadow:0 0 60px ${mix(GLOW, 60)}}
.wf-hero__shape--b{border-bottom-left-radius:18px}
.wf-hero__shape--b::before{inset:22%;border-radius:50%;border:2px dashed ${mix("var(--color-text)", 24)}}
.wf-hero__shape--c::before{background:${mix(PINK, 55)}}
.wf-hero__shape--c::after{background:transparent}
.wf-hero__shape--d::before{inset:18% 18% 0 0;background:linear-gradient(315deg,${mix(GLOW, 55)},transparent 75%)}
.wf-hero--fullbleed:not(.wf-hero--with-image){background:radial-gradient(circle 34rem at ${AT},${mix(GLOW, 17)},transparent 100%) fixed,var(--color-bg);color:var(--color-text);border-bottom:1px solid ${FAINT};align-items:center}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__inner{text-align:center}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__content{margin-inline:auto}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__subtitle{margin-inline:auto;color:var(--color-muted)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-eyebrow{color:var(--color-accent)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__actions{justify-content:center}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:radial-gradient(circle 5rem at var(--wf-mx,50%) var(--wf-my,50%),rgba(255,255,255,.55),transparent) border-box,${GLOW};color:var(--color-on-accent-fill)}
.wf-hero--fullbleed.wf-hero--with-image{background:var(--color-bg);color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__title{background:none;-webkit-text-fill-color:currentColor;color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__img{border:0;border-radius:0}
.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow,.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary{color:var(--color-on-scrim);border-color:var(--color-on-scrim);background:rgba(0,0,0,.35)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial .wf-hero__title{line-height:1.12}
.wf-hero--editorial .wf-hero__masthead{border-top:1px solid ${mix(GLOW, 55)}}
.wf-hero--editorial .wf-hero__deck>*+*{border-left-color:${FAINT}}
@media (forced-colors:active){
.wf-hero__title{background:none;-webkit-text-fill-color:currentColor}
}

/* Headings */
.wf-text__heading,.wf-text-image__heading,.wf-cards__heading,.wf-gallery__heading,.wf-testimonials__heading,.wf-video__heading,.wf-form__heading{${TITLE_SIZE}}
.wf-text__body--editorial>p:first-child::first-letter{color:var(--color-accent);text-shadow:0 0 24px ${mix(GLOW, 70)}}
.wf-text--editorial .wf-text__body{column-rule-color:${FAINT}}
@media (min-width:900px){
.wf-text--two-column .wf-text__body{padding-left:2rem;border-left:1px solid ${mix(GLOW, 45)}}
}

/* Text + image: dimmed until looked at. */
.wf-text-image__img,.wf-text-image__art{border-radius:18px;border:1px solid ${mix("var(--color-text)", 14)}}
.wf-text-image__art{${PLATE}}
.wf-text-image__shape--a{background:radial-gradient(circle at 40% 35%,var(--color-text),${GLOW} 45%,${mix(GLOW, 25)});box-shadow:0 0 70px ${mix(GLOW, 55)}}
.wf-text-image__shape--b{background:linear-gradient(315deg,${mix(PINK, 75)},transparent 75%)}
.wf-text-image__shape--c{background:${FAINT}}

/* Cards and testimonials: border and fill light up around the pointer. */
.wf-cards__list,.wf-testimonials__list{gap:clamp(.875rem,1.6vw,1.25rem)}
.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item,.wf-cards--numbered .wf-cards__item,.wf-testimonials__item,.wf-testimonials--grid .wf-testimonials__item,.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){position:relative;isolation:isolate;padding:1.5rem;${PLATE}}
${LIT.join("::after,")}::after{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none;background:radial-gradient(circle 11rem at var(--wf-mx,50%) var(--wf-my,50%),${mix(GLOW, 15)},transparent 100%);opacity:0;transition:opacity .25s}
${LIT.join(":focus-within::after,")}:focus-within::after{opacity:1}
@media (hover:hover){
${LIT.join(":hover::after,")}:hover::after{opacity:1}
}
.wf-cards--boxed .wf-cards__img{width:calc(100% + 3rem);margin:-1.5rem -1.5rem 1.25rem;border-radius:17px 17px 0 0}
.wf-cards--grid .wf-cards__img{margin:-.5rem -.5rem 1.25rem;width:calc(100% + 1rem);max-width:none;border-radius:12px}
.wf-cards__title{font-size:1.375rem;line-height:1.2}
.wf-cards--numbered .wf-cards__item{padding:1.5rem}
.wf-cards--numbered .wf-cards__item::before{position:static;margin-bottom:1.25rem;border:1px solid ${mix(GLOW, 60)};background:transparent;color:var(--color-accent);box-shadow:0 0 22px ${mix(GLOW, 30)},inset 0 0 12px ${mix(GLOW, 22)}}
.wf-cards__link{align-self:flex-start;margin-top:auto;padding-top:1rem;text-decoration:none}
.wf-cards__link::after{content:" \\2192"}
.wf-cards__link:hover{text-shadow:0 0 16px ${mix(GLOW, 80)};text-decoration:underline}
.wf-testimonials__quote{font-size:1.25rem;font-weight:500;line-height:1.45}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{text-shadow:0 0 30px ${mix(GLOW, 70)}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{justify-self:center}
.wf-testimonials__avatar{border:1px solid ${mix(GLOW, 60)}}
@media (hover:hover){
.wf-gallery__img,.wf-text-image__img,.wf-cards__img{filter:brightness(.78) saturate(.85);transition:filter .3s var(--ease)}
.wf-gallery__link:hover .wf-gallery__img,.wf-gallery__link:focus-visible .wf-gallery__img,.wf-text-image__media:hover .wf-text-image__img,.wf-cards__item:hover .wf-cards__img,.wf-cards__item:focus-within .wf-cards__img{filter:none}
}

/* Gallery */
.wf-gallery__link{border-radius:18px;border:1px solid ${mix("var(--color-text)", 14)};transition:${MOVE}}
.wf-gallery__link:hover{border-color:${GLOW};box-shadow:0 0 34px ${mix(GLOW, 35)}}
.wf-gallery__placeholder{${PLATE}}
.wf-gallery--carousel .wf-gallery__list{padding:.25rem .25rem .75rem}
.wf-gallery__nav,.wf-lightbox__btn{border:1px solid ${mix("var(--color-text)", 30)};background:var(--color-surface);color:var(--color-text);transition:${MOVE}}
.wf-gallery__nav:hover,.wf-lightbox__btn:hover{border-color:${GLOW};background:var(--color-surface);color:var(--color-accent);box-shadow:0 0 24px ${mix(GLOW, 40)}}
.wf-lightbox{background:var(--color-bg);color:var(--color-text)}
.wf-lightbox::backdrop{background:${mix("var(--color-bg)", 94)}}
.wf-lightbox__img{border-radius:12px;box-shadow:0 0 60px ${mix(GLOW, 20)}}

/* Call to action: plates in the dark; the banner is lit from above. */
.wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(2rem, 1.2rem + 3vw, 3.75rem))}
.wf-cta .wf-cta__heading{line-height:1.12}
.wf-cta--banner{background:radial-gradient(60% 130% at 50% 0,${mix(GLOW, 17)},transparent 70%),radial-gradient(45% 90% at 90% 100%,${mix(PINK, 12)},transparent 70%),var(--color-surface);color:var(--color-text);border-block:1px solid ${mix(GLOW, 35)}}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:radial-gradient(circle 5rem at var(--wf-mx,50%) var(--wf-my,50%),rgba(255,255,255,.55),transparent) border-box,${GLOW};color:var(--color-on-accent-fill)}
.wf-cta--split .wf-cta__inner{${PLATE}}
.wf-cta__text{color:var(--color-muted)}

/* Video */
.wf-video__frame{border-color:${mix("var(--color-text)", 14)};border-radius:18px;box-shadow:0 0 80px ${mix(GLOW, 12)}}
.wf-video__play{background:${GLOW};color:var(--color-on-accent-fill);box-shadow:0 0 44px ${mix(GLOW, 55)};transition:box-shadow .25s}
.wf-video__frame:hover .wf-video__play{box-shadow:0 0 70px ${mix(GLOW, 85)}}

/* Form */
.wf-form__form{padding:clamp(1.25rem,3vw,2rem);${PLATE}}
.wf-form__input{border:1px solid ${mix("var(--color-text)", 24)};border-radius:10px;background:var(--color-bg);transition:${MOVE}}
.wf-form__input:hover{border-color:${mix(GLOW, 60)}}
.wf-form__input:focus-visible{border-color:${GLOW};outline:2px solid ${GLOW};outline-offset:1px;box-shadow:0 0 24px ${mix(GLOW, 30)}}
.wf-form__status:empty{display:none}
.wf-form__status{padding:.625rem 1rem;border:1px solid ${mix(GLOW, 50)};border-radius:10px;color:var(--color-accent)}

/* Footer */
.wf-footer{background:transparent;border-top:1px solid ${FAINT}}
.wf-footer__links a{color:var(--color-muted);transition:${MOVE}}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{color:var(--color-accent);text-decoration:none;text-shadow:0 0 16px ${mix(GLOW, 70)}}
.wf-footer--columns .wf-footer__text{color:var(--color-text)}

main.wf-404 h1{font-size:clamp(2.5rem,1rem + 6vw,5rem);line-height:1.12;max-width:16ch;text-shadow:0 0 40px ${mix(GLOW, 45)}}
main.wf-404 a{padding:.75rem 1.75rem;border:1px solid ${mix(GLOW, 70)};border-radius:999px;text-decoration:none;transition:${MOVE}}
main.wf-404 a:hover{box-shadow:0 0 34px ${mix(GLOW, 45)}}

@media (max-width:767px){
.wf-hero__title,.wf-hero--split .wf-hero__title{font-size:clamp(2rem,.6rem + 7.4vw,3rem)}
}
@media (max-width:767px){
.wf-hero--editorial .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.75rem, 10.4vw, 4rem))}
}
`;
