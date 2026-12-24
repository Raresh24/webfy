// Kinetic Typography, ported from the Forme atlas demo (demos/kinetic-typography.html):
// words are the picture. Near-black ground, off-white full-width uppercase Bricolage Grotesque,
// DM Sans text, lime and pink inks, pill shapes with 1px off-white outlines, 420ms ease-out motion.
// The weight axis moves: on load (hero title), on scroll (section titles, where the browser has view
// timelines) and with the pointer (hero and card titles thin and fatten and lean from side to side).
// Marquee strips slice the page: after the hero, over the banner and over the footer. Cards flip to
// lime on hover; buttons are pills that turn lime and are pulled toward the pointer.
// Deviations: the demo moves single letters and scrambles card titles with its own script (the site
// script only publishes pointer variables, so whole titles move); the word field and its presets are
// not ported; line-height is 1.12 (not .82) for Ș Ț; the bar is sticky, not blended over the page.
// The strips slide with the scroll, not on their own: endless motion would need a pause button.
// Pointer variables always carry a fallback that gives the resting design.
// Colours only through theme variables (plus black rgba). Lime and pink are fills, borders and big type.

const LIME = "var(--color-accent-fill)";
const ON_LIME = "var(--color-on-accent-fill)";
const PINK = "var(--color-accent-2)";
const INK = "var(--color-text)";
const LINE = `1px solid ${INK}`;
const HAIR = "1px solid color-mix(in srgb,var(--color-text) 45%,transparent)";
const H = "font-family:var(--font-heading);font-weight:800;text-transform:uppercase;letter-spacing:-.035em";
const MOVE = "background-color var(--dur) var(--ease),color var(--dur) var(--ease),border-color var(--dur) var(--ease),transform var(--dur) var(--ease),font-weight var(--dur) var(--ease),letter-spacing var(--dur) var(--ease)";
// The pointer sweeps the weight from 500 (left edge) to 800 (right edge and at rest); tracking makes up
// for the narrower letters so lines keep their length and do not rewrap under the pointer.
const SWAY = "font-weight:calc(650 + var(--wf-tx,1) * 150);letter-spacing:calc(-.035em + (1 - var(--wf-tx,1)) * .008em)";

// Signs, not words: the owner of a site could not change or translate them.
const STRIP_A = "\\2726  \\2192 \\2192 \\2192  ".repeat(16);
const STRIP_B = "\\2726  \\2014  \\25CF  \\2014  ".repeat(16);
const strip = (s: string) => `content:"${s}${s}";content:"${s}${s}" / "";display:block;width:max-content;white-space:pre;pointer-events:none;${H};font-size:clamp(1.75rem,4.5vw,3.75rem);line-height:1.5`;

const SECTION_HEADINGS = [
  ".wf-text__heading",
  ".wf-text-image__heading",
  ".wf-cards__heading",
  ".wf-gallery__heading",
  ".wf-testimonials__heading",
  ".wf-video__heading",
  ".wf-form__heading",
  ".wf-cta__heading",
].join(",");

export const CSS = `
body{background:var(--color-bg);color:var(--color-text);line-height:1.5}
::selection{background:${LIME};color:${ON_LIME}}
h1,h2,h3{${H};overflow-wrap:anywhere}
:focus-visible{outline:2px solid ${LIME};outline-offset:3px}
.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
@keyframes wf-kt-mq{to{transform:translateX(-12%)}}
@keyframes wf-kt-mq-back{from{transform:translateX(-12%)}to{transform:translateX(0)}}
@keyframes wf-kt-in{from{font-weight:200;letter-spacing:.005em;transform:translateY(.25em)}}
@keyframes wf-kt-weigh{from{font-weight:250;letter-spacing:0}}
.wf-eyebrow{font-size:.875rem;font-weight:500;letter-spacing:.14em;text-transform:uppercase}
.wf-eyebrow::before{content:"\\2726";margin-right:.6em;color:${PINK}}
.wf-prose a{color:var(--color-accent);text-underline-offset:.25em}
.wf-prose a:hover{background:${LIME};color:${ON_LIME}}
.wf-prose strong{color:var(--color-accent);font-weight:700}

/* Buttons: pills, off-white or outlined, lime on hover, leaning to the pointer. */
.wf-btn{min-height:3rem;max-width:100%;padding:.75rem 1.6rem;border:${LINE};border-radius:999px;font-size:.9375rem;font-weight:700;transition:${MOVE}}
.wf-btn--primary{background:${INK};color:var(--color-bg)}
.wf-btn--secondary{background:transparent;color:inherit;box-shadow:none}
.wf-btn--primary:hover,.wf-btn--secondary:hover{background:${LIME};border-color:${LIME};color:${ON_LIME}}
.wf-btn:hover{transform:translate(calc(var(--wf-tx,0) * 5px),calc(var(--wf-ty,0) * 4px))}
.wf-btn:focus-visible{outline:2px solid ${LIME};outline-offset:4px}

/* Navbar */
.wf-navbar{position:sticky;top:0;z-index:20;background:color-mix(in srgb,var(--color-bg) 92%,transparent);border-bottom:${HAIR}}
html{scroll-padding-top:5.5rem}
.wf-navbar__brand{font-family:var(--font-heading);font-weight:800;font-size:1.25rem;letter-spacing:-.02em}
.wf-navbar__brand::after{content:".";color:var(--color-accent)}
.wf-navbar__links a{border-radius:999px;color:${INK};font-size:.875rem;transition:${MOVE}}
.wf-navbar__links a:hover{background:${LIME};color:${ON_LIME}}
.wf-navbar__links a[aria-current="page"]{color:var(--color-accent)}
.wf-navbar__links a[aria-current="page"]:hover{color:${ON_LIME}}
.wf-navbar__toggle{border:${LINE};border-radius:999px}
.wf-navbar__panel{background:var(--color-bg);border-bottom:${LINE};max-height:calc(100dvh - 4.5rem);overflow:auto}
.wf-navbar__panel-links a{${H};font-size:2rem;line-height:1.2;border-bottom:${HAIR};transition:${MOVE}}
.wf-navbar__panel-links a:hover{color:var(--color-accent);font-weight:400}

/* Between a phone and a wide screen the links can wrap: a tall bar must not cover the page. */
@media (min-width:768px) and (max-width:1099.98px){
.wf-navbar{position:relative}
}

/* Hero: one huge line of type after another, then words and buttons on one baseline, picture last. */
.wf-hero{position:relative;overflow-x:clip}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.75rem, .5rem + 9vw, 9.5rem));line-height:1.12;${SWAY};transform:skewX(calc(var(--wf-tx,0) * -4deg));transition:${MOVE};animation:wf-kt-in 1.2s var(--ease) backwards;text-wrap:balance}
.wf-hero__subtitle{color:var(--color-muted)}
.wf-hero__img,.wf-hero__art{border-radius:2rem}
.wf-hero--split .wf-hero__inner{grid-template-columns:minmax(0,1fr)}
.wf-hero--split .wf-hero__content{max-width:none;display:grid;grid-template-columns:minmax(0,1fr);column-gap:var(--space-gap);align-items:end;justify-items:start}
.wf-hero--split .wf-hero__media{aspect-ratio:4/3;margin-top:1rem}
.wf-hero__shape--a{background:var(--color-surface)}
.wf-hero__shape--a::before{background:${LIME}}
.wf-hero__shape--b{background:${PINK};border-radius:0 0 0 100%}
.wf-hero__shape--c::before{background:${INK}}
.wf-hero__shape--c::after{background:var(--color-surface)}
.wf-hero__shape--d::before{background:var(--color-accent-soft)}
.wf-hero--centered .wf-hero__content,.wf-hero--centered .wf-hero__title{max-width:none}
.wf-hero--centered .wf-hero__content{width:100%}
.wf-hero--fullbleed{display:flex;align-items:center;background:var(--color-bg);color:${INK};text-align:center}
.wf-hero--fullbleed .wf-hero__content{max-width:none;margin-inline:auto}
.wf-hero--fullbleed .wf-hero__subtitle{margin-inline:auto;color:var(--color-muted)}
.wf-hero--fullbleed .wf-hero__actions{justify-content:center}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary{background:${INK};color:var(--color-bg)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:${LIME};color:${ON_LIME}}
.wf-hero--fullbleed.wf-hero--with-image{background:var(--color-bg);color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__img{border-radius:0}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow::before{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--primary{background:var(--color-on-scrim);border-color:var(--color-on-scrim);color:var(--color-bg)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary{border-color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn:hover{background:${LIME};border-color:${LIME};color:${ON_LIME}}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial .wf-hero__masthead{border-top:${LINE}}
.wf-hero--editorial .wf-hero__title{max-width:none;font-size:calc(var(--heading-scale) * clamp(2.75rem, .5rem + 9vw, 9.5rem));line-height:1.12}
@media (min-width:900px){
.wf-hero--editorial .wf-hero__deck>*+*{border-left:${HAIR}}
}
.wf-hero__caption{color:var(--color-muted)}
.wf-hero:not(.wf-hero--fullbleed){padding-bottom:calc(var(--space-section) + 6rem)}
.wf-hero:not(.wf-hero--fullbleed)::after{${strip(STRIP_A)};position:absolute;left:0;bottom:0;border-block:${LINE}}
.wf-hero:not(.wf-hero--fullbleed)+.wf-text{padding-top:var(--space-section)}

/* Section titles: full width, huge, gaining weight as they arrive. */
${SECTION_HEADINGS}{max-width:none;font-size:calc(var(--heading-scale) * clamp(2.5rem, 1rem + 5.5vw, 6.5rem));line-height:1.12;text-wrap:balance}
.wf-cards__head,.wf-gallery__head,.wf-video__head{max-width:none}
.wf-testimonials__heading{max-width:none}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro{max-width:36rem;color:var(--color-muted)}
.wf-text--two-column .wf-text__heading{font-size:calc(var(--heading-scale) * clamp(2.5rem, 1rem + 3vw, 3.5rem))}
.wf-text__body--editorial{column-rule:${HAIR}}
.wf-text__body--editorial>p:first-child::first-letter{color:var(--color-accent)}
.wf-text-image__heading{font-size:calc(var(--heading-scale) * clamp(2.25rem, 1rem + 3.2vw, 4.25rem))}

/* Cards: outlined, very round; they turn lime under the pointer and their titles sway. */
.wf-cards__list{gap:1rem}
.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item,.wf-cards--numbered .wf-cards__item{padding:2rem;border:${LINE};border-radius:2.75rem;background:var(--color-surface);color:${INK};transition:${MOVE}}
.wf-cards__list>.wf-cards__item:hover{background:${LIME};border-color:${LIME};color:${ON_LIME};--color-muted:var(--color-on-accent-fill);--color-accent:var(--color-on-accent-fill);transform:translate(calc(var(--wf-tx,0) * 4px),calc(var(--wf-ty,0) * 4px - 4px))}
.wf-cards__item :focus-visible{outline-color:currentColor}
.wf-cards--grid .wf-cards__img,.wf-cards--boxed .wf-cards__img{width:calc(100% + 2rem);max-width:none;margin:-1rem -1rem 1.5rem;border-radius:1.75rem}
.wf-cards--numbered .wf-cards__img{border-radius:1.75rem}
.wf-cards__title{font-size:calc(var(--heading-scale) * clamp(1.875rem, 1.4rem + 1.4vw, 2.75rem));line-height:1.12;transition:${MOVE}}
.wf-cards__item:hover .wf-cards__title{${SWAY};transform:skewX(calc(var(--wf-tx,0) * -6deg))}
.wf-cards__text{margin-top:1rem}
.wf-cards__link{display:inline-flex;align-items:center;align-self:flex-start;min-height:2.5rem;margin-top:1.25rem;padding:.35rem 1.1rem;border:1px solid currentColor;border-radius:999px;color:inherit;font-size:.875rem;text-decoration:none}
.wf-cards__link:hover{background:var(--color-bg);border-color:var(--color-bg);color:${INK}}
.wf-cards--numbered .wf-cards__item{padding-top:2rem}
.wf-cards--numbered .wf-cards__item::before{content:counter(wf-card,decimal-leading-zero);position:static;width:auto;height:auto;justify-self:start;align-self:flex-start;margin-bottom:2.5rem;border-radius:0;background:none;color:var(--color-accent);font-size:3.5rem;font-weight:800;letter-spacing:-.04em}
.wf-cards--numbered .wf-cards__item:hover::before{color:${ON_LIME}}

/* Text with picture */
.wf-text-image__img,.wf-text-image__art{border-radius:2rem;background:var(--color-surface)}
.wf-text-image__shape--a{background:${LIME}}
.wf-text-image__shape--b{background:${PINK}}
.wf-text-image__shape--c{background:${INK}}

/* Testimonials */
.wf-testimonials__list{gap:1rem}
.wf-testimonials--grid .wf-testimonials__item,.wf-testimonials--spotlight .wf-testimonials__item:first-child{padding:2rem;border:${LINE};border-radius:2.75rem;background:var(--color-surface);transition:${MOVE}}
.wf-testimonials--grid .wf-testimonials__item:hover{border-color:${PINK};transform:translateY(-4px)}
.wf-testimonials__quote{font-family:var(--font-body);font-weight:400;font-size:1.1875rem;line-height:1.5;letter-spacing:0}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{max-width:none;background:${LIME};border-color:${LIME};color:${ON_LIME};--color-muted:var(--color-on-accent-fill)}
.wf-testimonials--spotlight .wf-testimonials__item:first-child:hover .wf-testimonials__quote{${SWAY}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{${H};font-size:calc(var(--heading-scale) * clamp(1.875rem, 1rem + 3vw, 4rem));line-height:1.15;transition:${MOVE}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{color:${ON_LIME}}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){border-top:${LINE}}
.wf-testimonials__name{font-family:var(--font-heading);font-weight:800;text-transform:uppercase;letter-spacing:0}

/* Gallery */
.wf-gallery__link{border-radius:2rem;border:${HAIR};transition:${MOVE}}
.wf-gallery__link:hover{border-color:${LIME};transform:translateY(-4px)}
.wf-gallery__link:focus-visible{outline:2px solid ${LIME};outline-offset:4px}
.wf-gallery__img{border-radius:0}
.wf-gallery__caption{margin-top:.75rem;padding-left:.75rem;font-size:.75rem;letter-spacing:.14em;text-transform:uppercase}
.wf-gallery--carousel .wf-gallery__list{padding-top:.5rem}
.wf-gallery__placeholder{border:${HAIR};border-radius:2rem}
.wf-gallery__nav,.wf-lightbox__btn{border:${LINE};background:var(--color-bg);color:${INK};transition:${MOVE}}
.wf-gallery__nav:hover,.wf-lightbox__btn:hover{background:${LIME};border-color:${LIME};color:${ON_LIME}}
.wf-gallery__nav:focus-visible,.wf-lightbox__btn:focus-visible{outline:2px solid ${LIME};outline-offset:3px}
.wf-lightbox{background:var(--color-bg);color:${INK}}
.wf-lightbox::backdrop{background:var(--color-bg)}
.wf-lightbox__img{border-radius:1.5rem}

/* Call to action: the banner is a lime poster under its own strip. */
.wf-cta .wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(2.5rem, 1rem + 5.5vw, 6.5rem));line-height:1.12}
.wf-cta--banner{overflow-x:clip;padding-top:0;background:${LIME};color:${ON_LIME};--color-muted:var(--color-on-accent-fill);--color-accent:var(--color-on-accent-fill)}
.wf-cta--banner::before{${strip(STRIP_B)};margin-bottom:clamp(2.5rem,6vw,4.5rem);border-bottom:1px solid ${ON_LIME}}
.wf-cta--banner :focus-visible{outline-color:${ON_LIME}}
.wf-cta--banner .wf-btn--primary{background:var(--color-bg);border-color:var(--color-bg);color:${INK}}
.wf-cta--banner .wf-btn--secondary{border-color:${ON_LIME};color:${ON_LIME}}
.wf-cta--banner .wf-btn--primary:hover,.wf-cta--banner .wf-btn--secondary:hover{background:${INK};border-color:${ON_LIME};color:var(--color-bg)}
.wf-cta--centered{border-block:${HAIR}}
.wf-cta--centered .wf-cta__heading{max-width:none}
.wf-cta--split .wf-cta__inner{border:${LINE};border-radius:2.75rem;background:var(--color-surface)}

/* Video */
.wf-video__frame{border:${LINE};border-radius:2.5rem;background:var(--color-surface)}
.wf-video__play{width:5rem;height:5rem;background:${LIME};color:${ON_LIME};transition:${MOVE}}
.wf-video__frame:hover .wf-video__play{transform:scale(1.12)}
.wf-video--contained .wf-video__head{text-align:center}

/* Form: pill fields. */
.wf-form__label{font-size:.75rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase}
.wf-form__input{min-height:3.25rem;padding:.75rem 1.4rem;border:${HAIR};border-radius:999px;background:var(--color-surface);color:${INK};transition:${MOVE}}
.wf-form__textarea{border-radius:1.75rem;padding-block:1rem}
.wf-form__input:hover{border-color:${INK}}
.wf-form__input:focus-visible{border-color:${LIME};outline:2px solid ${LIME};outline-offset:2px}
.wf-form__form .wf-btn:focus-visible{outline:2px solid ${LIME};outline-offset:4px}
.wf-form__status:empty{display:none}
.wf-form__status{padding:.75rem 1.4rem;border:1px dashed ${LIME};border-radius:999px;color:var(--color-accent)}

/* Footer: a last strip, then big words. */
.wf-footer{overflow-x:clip;padding-top:0;background:var(--color-bg)}
.wf-footer::before{${strip(STRIP_B)};margin-bottom:clamp(2.5rem,6vw,4rem);border-block:${LINE};color:var(--color-accent)}
.wf-footer__links a{display:inline-block;padding:.25rem .75rem;border-radius:999px;transition:${MOVE}}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{background:${LIME};color:${ON_LIME};text-decoration:none}
.wf-footer--columns .wf-footer__text{max-width:16ch;${H};font-size:calc(var(--heading-scale) * clamp(2.25rem, 1rem + 4vw, 5rem));line-height:1.12}

main.wf-404 h1{max-width:16ch;${H};font-size:clamp(2.75rem,1rem + 8vw,8rem);line-height:1.12;animation:wf-kt-in 1.2s var(--ease) backwards}
main.wf-404 a{padding:.75rem 1.6rem;border:${LINE};border-radius:999px;color:${INK};text-decoration:none;transition:${MOVE}}
main.wf-404 a:hover{background:${LIME};border-color:${LIME};color:${ON_LIME}}

@supports (animation-timeline:view()){
@media (prefers-reduced-motion:no-preference){
.wf-hero:not(.wf-hero--fullbleed)::after,.wf-footer::before{animation:wf-kt-mq linear both;animation-timeline:view()}
.wf-cta--banner::before{animation:wf-kt-mq-back linear both;animation-timeline:view()}
${SECTION_HEADINGS}{animation:wf-kt-weigh linear both;animation-timeline:view();animation-range:entry 0% entry 100%}
}
}
@media (min-width:900px){
.wf-hero--split .wf-hero__content{grid-template-columns:minmax(0,1fr) auto}
.wf-hero--split .wf-hero__content>*{grid-column:1 / -1}
.wf-hero--split .wf-hero__content>.wf-hero__subtitle{grid-column:1}
.wf-hero--split .wf-hero__content>.wf-hero__subtitle+.wf-hero__actions{grid-column:2;justify-content:flex-end}
.wf-hero--split .wf-hero__media{aspect-ratio:21/9}
}
@media (max-width:767px){
.wf-hero__title,.wf-hero--editorial .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.25rem, 11.5vw, 4rem))}
${SECTION_HEADINGS}{font-size:calc(var(--heading-scale) * clamp(2rem, 10vw, 3.25rem))}
.wf-text-image__heading,.wf-text--two-column .wf-text__heading,.wf-cta .wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(2rem, 10vw, 3.25rem))}
.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item,.wf-cards--numbered .wf-cards__item,.wf-testimonials--grid .wf-testimonials__item,.wf-testimonials--spotlight .wf-testimonials__item:first-child{padding:1.5rem;border-radius:2rem}
.wf-cards--grid .wf-cards__img,.wf-cards--boxed .wf-cards__img{width:calc(100% + 1.5rem);margin:-.75rem -.75rem 1.25rem;border-radius:1.5rem}
.wf-cards--numbered .wf-cards__item::before{margin-bottom:1rem}
.wf-hero__img,.wf-hero__art,.wf-video__frame{border-radius:1.5rem}
.wf-form__status{border-radius:1rem}
}
`;
