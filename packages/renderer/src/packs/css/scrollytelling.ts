// Scrollytelling, ported from the Forme atlas demo (demos/scrollytelling.html):
// a quiet dark story. Near-black ground, warm off-white Newsreader headlines, Public Sans at a slow
// 1.7 line height, amber and teal inks, 4px corners, hairlines, 500ms motion, tracked uppercase
// labels and amber outline buttons. The ground tint shifts from section to section (amber, teal);
// each section heading carries a roman chapter number; the first hero is a full opening screen with a
// "Scroll" cue; a 3px amber line at the top shows reading progress; cards, quotes and pictures light up
// as they enter; on wide screens pictures stay pinned while their text scrolls past, and numbered
// cards become chapters read beside a pinned heading.
// Everything scroll-driven is CSS only, behind @supports and no-preference. Without them (older
// browsers, reduced motion, the full-height editor preview) all text is at full strength and the
// progress line is absent. Items only brighten while entering, over a range that ends once they are
// fully on screen, and never fade out again (a tall text is full after 14rem of scrolling).
// Deviations: the demo's SVG figure, its warming simulator and chart are not ported; chapter tints
// belong to sections (no script watches which one is in view).
// Colours only through theme variables (plus black rgba). Teal is decoration and large type only.

const AMBER = "var(--color-accent-fill)";
const ON_AMBER = "var(--color-on-accent-fill)";
const TEAL = "var(--color-accent-2)";
const INK = "var(--color-text)";
const LINE = "1px solid color-mix(in srgb,var(--color-text) 18%,transparent)";
const LABEL = "font-family:var(--font-body);font-size:.75rem;font-weight:600;letter-spacing:.3em;text-transform:uppercase";
const H = "font-family:var(--font-heading);font-weight:600;letter-spacing:-.01em";
const MOVE = "background-color var(--dur) var(--ease),color var(--dur) var(--ease),border-color var(--dur) var(--ease),transform var(--dur) var(--ease)";
const tint = (ink: string, amount: number) => {
  const mid = `color-mix(in srgb,${ink} ${amount}%,var(--color-bg))`;
  return `linear-gradient(180deg,var(--color-bg),${mid} 24%,${mid} 76%,var(--color-bg))`;
};

const SECTION_HEADINGS = [
  ".wf-text__heading",
  ".wf-text-image__heading",
  ".wf-cards__heading",
  ".wf-gallery__heading",
  ".wf-testimonials__heading",
  ".wf-video__heading",
  ".wf-form__heading",
  ".wf-cta__heading",
];
const HEADINGS = SECTION_HEADINGS.join(",");
const HEADINGS_BEFORE = `${SECTION_HEADINGS.join("::before,")}::before`;

// What lights up as it arrives. The carousel is its own scroller, so its slides are left alone.
const STEPS = [
  ".wf-cards__item",
  ".wf-testimonials__item",
  ".wf-gallery--grid .wf-gallery__item",
  ".wf-gallery--masonry .wf-gallery__item",
  ".wf-text__body",
  ".wf-text-image__content",
].join(",");

export const CSS = `
body{counter-reset:wf-chapter;background:var(--color-bg);color:var(--color-text);line-height:1.7}
body::after{content:"";position:fixed;top:0;left:0;right:0;z-index:40;height:3px;background:${AMBER};transform:scaleX(0);transform-origin:left;pointer-events:none}
::selection{background:${AMBER};color:${ON_AMBER}}
h1,h2,h3{${H};overflow-wrap:anywhere}
:focus-visible{outline:2px solid ${AMBER};outline-offset:3px}
:where(.wf-section):nth-of-type(4n+2){background:${tint(AMBER, 7)}}
:where(.wf-section):nth-of-type(4n+3){background:${tint(TEAL, 7)}}
.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
@keyframes wf-sy-progress{to{transform:scaleX(1)}}
@keyframes wf-sy-light{from{opacity:.4;translate:0 1.5rem}}
@keyframes wf-sy-bob{50%{translate:0 8px}}
.wf-eyebrow{${LABEL};color:var(--color-accent)}
.wf-prose a{color:var(--color-accent);text-underline-offset:.2em}
.wf-prose a:hover{background:color-mix(in srgb,${AMBER} 16%,transparent)}
.wf-prose strong{color:${INK};font-weight:700}

/* Buttons: thin amber outlines with tracked capitals that fill on hover. */
.wf-btn{min-height:3rem;max-width:100%;padding:.75rem 1.75rem;border:1px solid ${AMBER};border-radius:var(--radius-control);font-size:.8125rem;font-weight:600;letter-spacing:.16em;text-transform:uppercase;transition:${MOVE}}
.wf-btn--primary{background:transparent;color:var(--color-accent)}
.wf-btn--secondary{border-color:color-mix(in srgb,var(--color-text) 45%,transparent);background:transparent;color:inherit;box-shadow:none}
.wf-btn--primary:hover{background:${AMBER};color:${ON_AMBER}}
.wf-btn--secondary:hover{border-color:${INK};background:${INK};color:var(--color-bg)}
.wf-btn:focus-visible{outline:2px solid ${AMBER};outline-offset:4px}

/* Navbar: the story's running head. */
.wf-navbar{position:sticky;top:0;z-index:20;background:color-mix(in srgb,var(--color-bg) 92%,transparent);border-bottom:0}
html{scroll-padding-top:5.5rem}
.wf-navbar__brand{font-family:var(--font-body);font-size:.8125rem;font-weight:600;letter-spacing:.2em;text-transform:uppercase}
.wf-navbar--centered .wf-navbar__brand{font-family:var(--font-body);font-size:.9375rem}
.wf-navbar__links a{color:${INK};font-size:.75rem;font-weight:500;letter-spacing:.14em;text-transform:uppercase}
.wf-navbar__links a:hover{color:var(--color-accent)}
.wf-navbar__links a[aria-current="page"]{color:var(--color-accent)}
.wf-navbar__toggle{border:${LINE};font-size:.75rem;letter-spacing:.14em;text-transform:uppercase}
.wf-navbar__panel{background:var(--color-bg);border-bottom:${LINE};max-height:calc(100dvh - 4.5rem);overflow:auto}
.wf-navbar__panel-links a{border-bottom:${LINE};font-size:1.5rem}

/* Hero: a serif title given a whole quiet screen. */
.wf-hero{position:relative}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.625rem, 1rem + 4.8vw, 5.25rem));line-height:1.1;text-wrap:balance}
.wf-hero__subtitle{color:var(--color-muted)}
.wf-hero__eyebrow{margin-bottom:1.5rem}
.wf-hero__shape--a{background:var(--color-surface)}
.wf-hero__shape--a::before{background:${AMBER}}
.wf-hero__shape--b{background:color-mix(in srgb,${TEAL} 30%,var(--color-bg))}
.wf-hero__shape--c::before{background:var(--color-accent-soft)}
.wf-hero__shape--c::after{background:${TEAL}}
.wf-hero__shape--d::before{background:color-mix(in srgb,${INK} 14%,var(--color-bg))}
.wf-hero--centered .wf-hero__title,.wf-hero--fullbleed .wf-hero__title{max-width:13ch;margin-inline:auto;font-size:calc(var(--heading-scale) * clamp(2.75rem, .8rem + 7.4vw, 7.5rem))}
.wf-hero--centered .wf-hero__subtitle{max-width:32rem}
.wf-hero--fullbleed{display:flex;align-items:center;text-align:center;background:radial-gradient(ellipse at 50% 100%,color-mix(in srgb,${AMBER} 14%,var(--color-bg)),var(--color-bg) 70%);color:${INK}}
.wf-hero--fullbleed .wf-hero__content{max-width:60rem;margin-inline:auto}
.wf-hero--fullbleed .wf-hero__title{max-width:14ch}
.wf-hero--fullbleed .wf-eyebrow{color:var(--color-accent)}
.wf-hero--fullbleed .wf-hero__subtitle{margin-inline:auto;color:var(--color-muted)}
.wf-hero--fullbleed .wf-hero__actions{justify-content:center}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary{background:transparent;color:var(--color-accent)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:${AMBER};color:${ON_AMBER}}
.wf-hero--fullbleed.wf-hero--with-image{background:var(--color-bg);color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow,.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn{border-color:var(--color-on-scrim);color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn:hover{background:var(--color-on-scrim);color:var(--color-bg)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
/* Between a phone and a wide screen the links can wrap: a tall bar must not cover the page. */
@media (min-width:768px) and (max-width:1099.98px){
.wf-navbar{position:relative}
}
.wf-navbar+.wf-hero--split,.wf-navbar+.wf-hero--centered,.wf-navbar+.wf-hero--fullbleed{display:flex;flex-direction:column;justify-content:center;min-height:min(calc(100vh - 4.5rem),50rem);padding-bottom:calc(var(--space-section) + 3rem)}
.wf-navbar+.wf-hero--split::after,.wf-navbar+.wf-hero--centered::after,.wf-navbar+.wf-hero--fullbleed::after{content:"\\2193";content:"\\2193" / "";position:absolute;left:0;right:0;bottom:1.5rem;width:fit-content;margin-inline:auto;${LABEL};color:var(--color-muted);pointer-events:none;animation:wf-sy-bob 1.6s ease-in-out 3}
.wf-navbar+.wf-hero--fullbleed.wf-hero--with-image::after{color:var(--color-on-scrim)}
.wf-hero--editorial{text-align:left}
.wf-hero--editorial .wf-hero__masthead{border-top:${LINE};padding-top:2rem}
.wf-hero--editorial .wf-hero__title{max-width:16ch;font-size:calc(var(--heading-scale) * clamp(2.75rem, .8rem + 7.4vw, 7.5rem));line-height:1.1}
@media (min-width:900px){
.wf-hero--editorial .wf-hero__deck>*+*{border-left:${LINE}}
}
.wf-hero__caption{color:var(--color-muted)}

/* Section headings: a roman chapter number, then the serif title. */
${HEADINGS}{font-size:calc(var(--heading-scale) * clamp(2rem, 1.2rem + 2.8vw, 3.25rem));line-height:1.15}
${HEADINGS_BEFORE}{counter-increment:wf-chapter;content:counter(wf-chapter,upper-roman);content:counter(wf-chapter,upper-roman) / "";display:block;margin-bottom:1rem;${LABEL};line-height:1.4;color:var(--color-accent)}
/* One section of another page is no story, and a label above the heading is enough. */
${SECTION_HEADINGS.map((h) => `[data-wf-look] ${h}::before`).join(",")},.wf-text-image__eyebrow+.wf-text-image__heading::before{content:none}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro{color:var(--color-muted)}
.wf-text__body--editorial{column-rule:${LINE}}
.wf-text__body--editorial>p:first-child::first-letter{color:var(--color-accent)}
.wf-text__inner,.wf-text-image__inner{row-gap:2rem}
.wf-text-image__eyebrow{margin-bottom:.5rem}

/* Cards: boxed ones are quiet plates, grid ones hang from a hairline, numbered ones are chapters. */
.wf-cards__title{font-size:calc(var(--heading-scale) * 1.625rem);line-height:1.2}
.wf-cards__link{${LABEL};letter-spacing:.16em;text-decoration:none}
.wf-cards__link::after{content:" \\2192";content:" \\2192" / ""}
.wf-cards__link:hover{text-decoration:underline}
.wf-cards--boxed .wf-cards__item{padding:1.75rem;border:${LINE};border-top:3px solid ${AMBER};border-radius:var(--radius);background:var(--color-surface)}
.wf-cards--boxed .wf-cards__list>.wf-cards__item:nth-child(even){border-top-color:${TEAL}}
.wf-cards--boxed .wf-cards__img{width:calc(100% + 3.5rem);max-width:none;margin:-1.75rem -1.75rem 1.5rem;border-radius:0}
.wf-cards--grid .wf-cards__item{padding-top:1.5rem;border-top:${LINE}}
.wf-cards--grid .wf-cards__img{margin-top:0}
.wf-cards--numbered .wf-cards__item{padding-block:1.75rem .5rem;border-top:${LINE}}
.wf-cards--numbered .wf-cards__item::before{content:counter(wf-card,upper-roman);top:1.75rem;width:auto;height:auto;border-radius:0;background:none;color:var(--color-accent);font-size:1.5rem;line-height:1.3}

/* Text with picture */
.wf-text-image__img,.wf-text-image__art{border-radius:var(--radius);background:var(--color-surface)}
.wf-text-image__shape--a{background:${AMBER}}
.wf-text-image__shape--b{background:color-mix(in srgb,${TEAL} 45%,var(--color-bg))}
.wf-text-image__shape--c{background:var(--color-accent-soft)}

/* Testimonials: voices without boxes. */
.wf-testimonials--grid .wf-testimonials__item{padding:1.5rem 0 0;border:0;border-top:${LINE};border-radius:0;background:none}
.wf-testimonials__quote{font-weight:400;font-size:calc(var(--heading-scale) * 1.375rem);line-height:1.5}
.wf-testimonials__quote::before{color:${AMBER}}
.wf-testimonials--grid .wf-testimonials__quote::before{content:"\\201C";display:block;height:2rem;font-size:3.5rem;line-height:1}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{max-width:54rem;margin-inline:auto;align-items:center;text-align:center}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-weight:600;font-size:calc(var(--heading-scale) * clamp(1.875rem, 1.2rem + 2.6vw, 3.25rem));line-height:1.25}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__who{text-align:left}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){border-top:${LINE}}
.wf-testimonials__name{font-size:.9375rem}

/* Gallery */
.wf-gallery__link{border-radius:var(--radius)}
.wf-gallery__img{transition:transform var(--dur) var(--ease)}
.wf-gallery__link:hover .wf-gallery__img{transform:scale(1.04)}
.wf-gallery__link:focus-visible{outline:2px solid ${AMBER};outline-offset:4px}
.wf-gallery__caption{margin-top:.75rem;padding-top:.5rem;border-top:${LINE};font-size:.875rem}
.wf-gallery__placeholder{border:${LINE};background:var(--color-surface)}
.wf-gallery__nav,.wf-lightbox__btn{border:1px solid ${AMBER};background:var(--color-bg);color:var(--color-accent);transition:${MOVE}}
.wf-gallery__nav:hover,.wf-lightbox__btn:hover{background:${AMBER};color:${ON_AMBER}}
.wf-gallery__nav:focus-visible,.wf-lightbox__btn:focus-visible{outline:2px solid ${AMBER};outline-offset:3px}
.wf-lightbox{background:var(--color-bg);color:${INK}}
.wf-lightbox::backdrop{background:var(--color-bg)}

/* Call to action */
.wf-cta{text-wrap:pretty}
.wf-cta .wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(2.25rem, 1.2rem + 3.6vw, 4.25rem));line-height:1.15}
.wf-cta--banner{padding-block:var(--space-section);background:${AMBER};color:${ON_AMBER};--color-accent:var(--color-on-accent-fill)}
.wf-cta--banner :focus-visible{outline-color:${ON_AMBER}}
.wf-cta--banner .wf-btn--primary{border-color:var(--color-bg);background:var(--color-bg);color:${INK}}
.wf-cta--banner .wf-btn--secondary{border-color:${ON_AMBER};color:${ON_AMBER}}
.wf-cta--banner .wf-btn--primary:hover,.wf-cta--banner .wf-btn--secondary:hover{border-color:${ON_AMBER};background:transparent;color:${ON_AMBER}}
.wf-cta--split .wf-cta__inner{border:${LINE};border-left:3px solid ${AMBER};border-radius:var(--radius);background:var(--color-surface)}

/* Video */
.wf-video__frame{border:${LINE};border-radius:var(--radius);background:var(--color-surface)}
.wf-video__play{width:4.5rem;height:4.5rem;border:1px solid ${AMBER};background:var(--color-bg);color:var(--color-accent);transition:${MOVE}}
.wf-video__frame:hover .wf-video__play{background:${AMBER};color:${ON_AMBER}}

/* Form */
.wf-form__label{${LABEL};letter-spacing:.18em;color:var(--color-muted)}
.wf-form__input{min-height:3rem;border:${LINE};border-bottom-color:color-mix(in srgb,var(--color-text) 55%,transparent);border-radius:var(--radius);background:color-mix(in srgb,var(--color-surface) 80%,var(--color-bg));color:${INK};transition:border-color var(--dur) var(--ease)}
.wf-form__input:hover{border-color:color-mix(in srgb,var(--color-text) 45%,transparent)}
.wf-form__input:focus-visible{border-color:${AMBER};outline:2px solid ${AMBER};outline-offset:2px}
.wf-form__form .wf-btn:focus-visible{outline:2px solid ${AMBER};outline-offset:4px}
.wf-form__status:empty{display:none}
.wf-form__status{padding:.75rem 1rem;border-left:3px solid ${TEAL};background:var(--color-surface)}

/* Footer: the colophon. */
.wf-footer{background:var(--color-bg);border-top:${LINE}}
.wf-footer__links a{color:${INK};font-size:.8125rem;letter-spacing:.14em;text-transform:uppercase}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{color:var(--color-accent)}
.wf-footer--columns .wf-footer__text{font-size:calc(var(--heading-scale) * clamp(1.75rem, 1.2rem + 2vw, 3rem));line-height:1.2}

main.wf-404 h1{max-width:14ch;${H};font-size:clamp(2.5rem,1rem + 6vw,6rem);line-height:1.15}
main.wf-404 a{padding:.75rem 1.75rem;border:1px solid ${AMBER};border-radius:var(--radius-control);color:var(--color-accent);font-size:.8125rem;letter-spacing:.16em;text-transform:uppercase;text-decoration:none;transition:${MOVE}}
main.wf-404 a:hover{background:${AMBER};color:${ON_AMBER}}

@media (min-width:900px){
.wf-text--two-column .wf-text__heading{position:sticky;top:7rem}
.wf-text-image__inner{align-items:start}
.wf-text-image__media{position:sticky;top:7rem}
.wf-text-image__content{padding-block:min(18vh,10rem)}
.wf-cards--numbered .wf-container:has(>.wf-cards__head){display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);column-gap:var(--space-gap);align-items:start}
.wf-cards--numbered .wf-cards__head{position:sticky;top:7rem;margin:0}
.wf-cards--numbered .wf-container:has(>.wf-cards__head) .wf-cards__list{grid-template-columns:minmax(0,1fr);gap:0}
.wf-cards--numbered .wf-container:has(>.wf-cards__head) .wf-cards__item{padding-block:2.5rem}
.wf-cards--numbered .wf-container:has(>.wf-cards__head) .wf-cards__item::before{top:2.5rem}
.wf-cards--numbered .wf-container:has(>.wf-cards__head) .wf-cards__title{font-size:calc(var(--heading-scale) * 2.25rem)}
}
@media (max-width:767px){
.wf-hero__title,.wf-hero--centered .wf-hero__title,.wf-hero--fullbleed .wf-hero__title,.wf-hero--editorial .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.375rem, 11.5vw, 3.5rem));line-height:1.12}
}
@media (prefers-reduced-motion:no-preference){
@supports (animation-timeline:view()){
@media (prefers-reduced-motion:no-preference){
body::after{animation:wf-sy-progress linear both;animation-timeline:scroll(root)}
}
@media (prefers-reduced-motion:no-preference){
${STEPS}{animation:wf-sy-light linear both;animation-timeline:view();animation-range:entry 0% entry min(100%,14rem)}
}
}
}
`;
