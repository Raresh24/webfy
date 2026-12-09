// Swiss Grid, ported from the Forme atlas demo (demos/swiss-grid.html):
// warm-white paper under a visible 12-column hairline grid, everything flush
// left, huge tight Archivo headings, small uppercase Inter labels, 2px rules
// between sections and 1px rules between rows, sections numbered 01, 02… with a
// CSS counter, one signal red used sparingly, no shadows, no rounding, and
// black-and-white photography. Motion is almost static: colour changes only.
// Colours only through theme variables; ink is --color-text.

const INK = "var(--color-text)";
const RULE = `2px solid ${INK}`;
const HAIR = `1px solid ${INK}`;
const GUT = "24px"; // 12-column gutter on desktop
const GUT_M = "16px"; // 4-column gutter on phones
const COLOUR = "color var(--dur) var(--ease),background-color var(--dur) var(--ease),border-color var(--dur) var(--ease),text-decoration-color var(--dur) var(--ease)";
// The demo's `.k` label: 600 12px uppercase, wide tracking.
const LABEL = "font-family:var(--font-body);font-weight:600;font-size:.75rem;line-height:1.3;letter-spacing:.12em;text-transform:uppercase";
const H_TIGHT = "letter-spacing:-.035em;line-height:1";
// Column hairlines: each column is (100% - 11 gutters) / 12 wide; a line on both of its edges.
const grid = (cols: number, gut: string) => {
  const c = `calc((100% - ${cols - 1} * ${gut}) / ${cols})`;
  const line = "rgba(0,0,0,.07)";
  return `repeating-linear-gradient(90deg,${line} 0 1px,transparent 1px calc(${c} - 1px),${line} calc(${c} - 1px) ${c},transparent ${c} calc(${c} + ${gut}))`;
};
// Left edge of .wf-container content inside a full-width box.
const EDGE = "calc(max(0px, (100% - 74rem) / 2) + clamp(1.25rem,5vw,3rem))";
const SECTIONS = ".wf-section:not(.wf-navbar):not(.wf-footer)";

export const CSS = `
body{position:relative;counter-reset:wf-sg;font-size:1.0625rem;line-height:1.45}
body::before{content:"";position:absolute;top:0;bottom:0;left:50%;z-index:-1;width:min(100%,74rem);padding-inline:clamp(1.25rem,5vw,3rem);transform:translateX(-50%);background-image:${grid(4, GUT_M)};background-origin:content-box;background-clip:content-box;pointer-events:none}
h1,h2,h3{${H_TIGHT}}
:focus-visible{outline:2px solid var(--color-accent);outline-offset:3px}
.wf-eyebrow{${LABEL};color:var(--color-accent)}

.wf-btn{min-height:2.875rem;padding:.625rem 1.125rem;border:${RULE};border-radius:0;font-family:var(--font-body);font-weight:700;font-size:.875rem;letter-spacing:.06em;line-height:1.2;text-transform:uppercase;box-shadow:none;transition:${COLOUR}}
.wf-btn--primary{background:${INK};color:var(--color-bg)}
.wf-btn--primary:hover,.wf-btn--primary:active{background:var(--color-accent-fill);border-color:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-btn--secondary{background:transparent;color:inherit;border-color:currentColor;box-shadow:none}
.wf-btn--secondary:hover,.wf-btn--secondary:active{background:${INK};border-color:${INK};color:var(--color-bg)}

.wf-prose a{color:inherit;text-decoration-thickness:1px;text-underline-offset:.22em;transition:${COLOUR}}
.wf-prose a:hover{color:var(--color-accent);text-decoration-color:var(--color-accent);text-decoration-thickness:2px}
.wf-prose strong{font-weight:700}

.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}

/* Sections: a 2px rule on top and an index number 01, 02… flush with the grid. */
${SECTIONS}{position:relative;counter-increment:wf-sg;border-top:${RULE}}
${SECTIONS}::before{content:counter(wf-sg,decimal-leading-zero);position:absolute;top:clamp(1rem,2.5vw,1.5rem);left:${EDGE};${LABEL};font-weight:700;color:inherit;font-variant-numeric:tabular-nums}
.wf-navbar+.wf-section{border-top:0}
.wf-section.wf-hero+.wf-text.wf-section{padding-top:var(--space-section)}

.wf-navbar{background:var(--color-bg);border-bottom:${RULE}}
.wf-navbar__inner{min-height:4.25rem}
.wf-navbar__brand{font-family:var(--font-heading);font-weight:800;font-size:1.125rem;letter-spacing:-.02em}
.wf-navbar__links{gap:.25rem 1.75rem;counter-reset:wf-sg-nav}
.wf-navbar__links li,.wf-navbar__panel-links li{counter-increment:wf-sg-nav}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{padding:.5rem 0;margin:0;border-radius:0;${LABEL};color:var(--color-muted);transition:${COLOUR}}
.wf-navbar__links a::before,.wf-navbar__panel-links a::before{content:counter(wf-sg-nav,decimal-leading-zero);margin-right:.6em;color:var(--color-muted);font-variant-numeric:tabular-nums;transition:${COLOUR}}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{color:${INK};text-decoration:none}
.wf-navbar__links a[aria-current="page"]::before,.wf-navbar__panel-links a[aria-current="page"]::before{color:var(--color-accent)}
.wf-navbar__toggle{min-height:2.75rem;padding:.5rem .875rem;border:${RULE};border-radius:0;background:transparent;${LABEL};color:${INK};transition:${COLOUR}}
.wf-navbar__toggle:hover,.wf-navbar__menu[open] .wf-navbar__toggle{background:${INK};color:var(--color-bg)}
.wf-navbar__panel{display:flex;flex-direction:column;gap:1.5rem;min-height:calc(100dvh - 4.25rem);padding-top:0;padding-bottom:2rem;overflow-y:auto;background:var(--color-bg);border-bottom:${RULE}}
.wf-navbar__panel-links{counter-reset:wf-sg-nav;margin:0;border-top:${HAIR}}
.wf-navbar__panel-links a{display:flex;align-items:baseline;min-height:3.5rem;padding:.875rem 0;border-bottom:${HAIR};color:${INK};font-family:var(--font-heading);font-weight:800;font-size:1.625rem;${H_TIGHT};transition:${COLOUR}}
.wf-navbar__panel-links a::before{min-width:2.25rem;${LABEL};letter-spacing:.06em}
.wf-navbar__panel-links a:hover{color:var(--color-accent)}
.wf-navbar__panel-links a[aria-current="page"]{color:${INK}}
.wf-navbar__panel .wf-btn{min-height:3.5rem}
@media (min-width:768px){
.wf-navbar__cta{min-height:2.5rem;padding:.5rem 1rem;background:transparent;color:${INK};font-size:.8125rem}
.wf-navbar__cta:hover{background:${INK};border-color:${INK};color:var(--color-bg)}
.wf-navbar--centered .wf-navbar__brand{font-size:1.5rem}
}

/* Hero: huge tight headline, small flush-left deck, grayscale picture snapped to the grid. */
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(3rem, .5rem + 7.2vw, 8.5rem));${H_TIGHT}}
.wf-hero__eyebrow{margin-bottom:1.5rem}
.wf-hero__subtitle{max-width:36ch;margin-top:clamp(2rem,4vw,3rem);color:inherit;font-size:1.0625rem;line-height:1.45}
.wf-hero__actions{gap:.75rem;margin-top:2rem}
.wf-hero__img,.wf-hero__art{border-radius:0}
.wf-hero__img{filter:grayscale(1)}
.wf-hero__art{background:var(--color-surface);border:${HAIR}}
.wf-hero__shape--a{background:var(--color-bg)}
.wf-hero__shape--a::before{background:var(--color-accent-fill)}
.wf-hero__shape--b,.wf-hero__shape--d::before{background:${INK}}
.wf-hero__shape--c::before{background:var(--color-bg)}
.wf-hero__shape--c::after{background:${INK}}
.wf-hero--split .wf-hero__inner{align-items:end}
.wf-hero--centered .wf-hero__inner{justify-items:start;text-align:left}
.wf-hero--centered .wf-hero__content{align-items:flex-start;max-width:none}
.wf-hero--centered .wf-hero__actions{justify-content:flex-start}
.wf-hero--centered .wf-hero__subtitle{margin-inline:0}
.wf-hero--centered .wf-hero__inner::after{content:counter(wf-sg,decimal-leading-zero);font-family:var(--font-heading);font-weight:800;font-size:clamp(4rem,2rem + 5vw,5.25rem);line-height:1;letter-spacing:-.04em;font-variant-numeric:tabular-nums}
.wf-hero--fullbleed{align-items:flex-end}
.wf-hero--fullbleed:not(.wf-hero--with-image){background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-hero--fullbleed .wf-eyebrow{color:inherit}
.wf-hero--fullbleed .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary{background:${INK};border-color:${INK};color:var(--color-bg)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:var(--color-bg);border-color:var(--color-bg);color:${INK}}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--primary{background:var(--color-accent-fill);border-color:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--primary:hover{background:var(--color-on-scrim);border-color:var(--color-on-scrim);color:${INK}}
.wf-hero--fullbleed .wf-btn--secondary:hover{background:var(--color-on-scrim);border-color:var(--color-on-scrim);color:${INK}}
.wf-hero--fullbleed .wf-hero__media::after{background:linear-gradient(to top,var(--color-scrim),transparent 70%),linear-gradient(var(--color-scrim),var(--color-scrim))}
.wf-hero--editorial .wf-hero__masthead{border-top:${HAIR}}
.wf-hero--editorial .wf-hero__title{max-width:none}
.wf-hero--editorial .wf-hero__deck>*+*{border-left-color:${INK}}
.wf-hero--editorial .wf-hero__deck>:only-child.wf-hero__subtitle{max-width:none}
.wf-hero__caption{margin-top:.75rem;${LABEL};color:var(--color-muted)}
@media (min-width:900px){
.wf-hero--split .wf-hero__inner,.wf-hero--centered .wf-hero__inner{grid-template-columns:repeat(12,minmax(0,1fr));column-gap:${GUT}}
.wf-hero--split .wf-hero__content{grid-column:1 / span 8;max-width:none}
.wf-hero--split .wf-hero__media{grid-column:9 / span 4}
.wf-hero--centered .wf-hero__content{grid-column:1 / span 9;grid-row:1}
.wf-hero--centered .wf-hero__media{grid-column:1 / -1}
.wf-hero--centered .wf-hero__inner::after{grid-column:10 / span 3;grid-row:1;justify-self:end;align-self:end}
.wf-hero--editorial .wf-hero__deck>:only-child.wf-hero__subtitle{column-rule:${HAIR}}
}

/* Section headings: the demo's h2, 34-64px, tight, flush left. */
.wf-text__heading,.wf-text-image__heading,.wf-cards__heading,.wf-gallery__heading,.wf-testimonials__heading,.wf-video__heading,.wf-form__heading,.wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(2.125rem, 1.1rem + 3.6vw, 4rem));${H_TIGHT};overflow-wrap:anywhere}
.wf-text__heading{max-width:16ch}
.wf-text__body{max-width:52ch;font-size:1.0625rem;line-height:1.55}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{max-width:52ch;color:inherit;font-size:1.0625rem;line-height:1.45}
.wf-cards__head,.wf-gallery__head{max-width:none}
.wf-text__body--editorial{max-width:none}
.wf-text__body--editorial>p:first-child::first-letter{margin:.04em .08em 0 0;color:${INK};font-size:3.6em;line-height:.82;letter-spacing:-.04em}
@media (min-width:900px){
.wf-text--two-column .wf-text__inner{grid-template-columns:repeat(12,minmax(0,1fr));column-gap:${GUT}}
.wf-text--two-column .wf-text__heading{grid-column:1 / span 5}
.wf-text--two-column .wf-text__body{grid-column:7 / span 6;max-width:none;padding-top:.375rem}
.wf-text__body--editorial{column-gap:${GUT};column-rule:${HAIR}}
.wf-video--contained .wf-video__frame{width:calc(200% / 3 - 8px)}
}

.wf-text-image__img,.wf-text-image__art{border-radius:0}
.wf-text-image__img{filter:grayscale(1)}
.wf-text-image__art{background:var(--color-surface);border:${HAIR}}
.wf-text-image__shape--a{background:var(--color-accent-fill)}
.wf-text-image__shape--b{background:${INK}}
.wf-text-image__shape--c{background:var(--color-bg);border-bottom:${HAIR};border-left:${HAIR}}
.wf-text-image__body{font-size:1.0625rem;line-height:1.55}
@media (min-width:900px){
.wf-text-image__inner{grid-template-columns:repeat(2,minmax(0,1fr));column-gap:${GUT};align-items:start}
.wf-text-image__media{aspect-ratio:4/3}
}

/* Cards: ruled index columns, no boxes or shadows; numbered cards show huge numerals. */
.wf-cards__list{gap:2.5rem ${GUT}}
.wf-cards__item,.wf-cards--grid .wf-cards__item,.wf-cards--numbered .wf-cards__item{padding-top:1rem;border-top:${RULE};border-radius:0;transition:${COLOUR}}
.wf-cards__item:hover{border-top-color:var(--color-accent-fill)}
.wf-cards--boxed .wf-cards__item{padding:1.25rem;border:${HAIR};border-top:${RULE};border-radius:0;background:var(--color-surface)}
.wf-cards__title{font-size:calc(var(--heading-scale) * 1.5rem);letter-spacing:-.025em;line-height:1.05;overflow-wrap:anywhere}
.wf-cards__text{color:inherit;font-size:1rem;line-height:1.5}
.wf-cards__img,.wf-cards--boxed .wf-cards__img{aspect-ratio:4/3;border-radius:0;filter:grayscale(1)}
.wf-cards--grid .wf-cards__img{margin:0 0 1rem}
.wf-cards--boxed .wf-cards__img{width:calc(100% + 2.5rem);margin:-1.25rem -1.25rem 1.25rem;border-bottom:${HAIR}}
.wf-cards__link{align-self:flex-start;${LABEL};font-weight:700;color:${INK};text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:.35em;transition:${COLOUR}}
.wf-cards__link:hover{color:var(--color-accent);text-decoration-color:var(--color-accent)}
.wf-cards--numbered .wf-cards__item{padding-left:0;padding-top:1rem}
.wf-cards--numbered .wf-cards__item::before{content:counter(wf-card,decimal-leading-zero);position:static;display:block;width:auto;height:auto;margin-bottom:1.25rem;border-radius:0;background:none;color:${INK};font-size:clamp(4rem,2.5rem + 3vw,5.25rem);line-height:1;letter-spacing:-.04em;font-variant-numeric:tabular-nums;transition:${COLOUR}}
.wf-cards--numbered .wf-cards__item:hover::before{color:var(--color-accent)}

/* Testimonials: ruled columns; the spotlight quote is a headline. */
.wf-testimonials__heading{max-width:none}
.wf-testimonials__list{gap:2.5rem ${GUT}}
.wf-testimonials__item,.wf-testimonials--grid .wf-testimonials__item{padding:1rem 0 0;border:0;border-top:${RULE};border-radius:0;background:none}
.wf-testimonials__quote{font-size:calc(var(--heading-scale) * 1.375rem);letter-spacing:-.025em;line-height:1.15}
.wf-testimonials__avatar{width:3rem;height:3rem;border-radius:0;filter:grayscale(1)}
.wf-testimonials__name{${LABEL};font-weight:700;color:${INK}}
.wf-testimonials__role{margin-top:.25rem;font-size:.875rem}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-size:calc(var(--heading-scale) * clamp(2rem, 1.1rem + 3.2vw, 3.75rem));${H_TIGHT}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{height:.55em;color:var(--color-accent);font-size:2em}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding-top:1rem;border-top:${HAIR}}

/* Gallery: grayscale pictures on the grid, numbered captions, colour on hover. */
.wf-gallery__list{counter-reset:wf-sg-img}
.wf-gallery__item{counter-increment:wf-sg-img}
.wf-gallery--grid .wf-gallery__list,.wf-gallery--carousel .wf-gallery__list{gap:${GUT}}
.wf-gallery--masonry .wf-gallery__list{column-gap:${GUT}}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:${GUT}}
.wf-gallery__link,.wf-gallery__placeholder{border-radius:0}
.wf-gallery__img{filter:grayscale(1);transition:filter var(--dur) var(--ease)}
.wf-gallery__link:hover .wf-gallery__img{filter:none}
.wf-gallery__link:focus-visible{outline:2px solid var(--color-accent);outline-offset:3px}
.wf-gallery__caption{margin-top:.625rem;padding-top:.5rem;border-top:${HAIR};${LABEL};color:${INK}}
.wf-gallery__caption::before{content:counter(wf-sg-img,decimal-leading-zero);margin-right:.75em;color:var(--color-muted)}
.wf-gallery__placeholder{border:1px dashed ${INK}}
.wf-gallery__nav{width:3rem;height:3rem;border:${RULE};border-radius:0;background:var(--color-bg);color:${INK};font-size:1.25rem;transition:${COLOUR}}
.wf-gallery__nav:hover{background:${INK};color:var(--color-bg)}
.wf-gallery__nav--prev{left:0}
.wf-gallery__nav--next{right:0}
.wf-lightbox{background:var(--color-scrim)}
.wf-lightbox__img{filter:grayscale(1)}
.wf-lightbox__caption{${LABEL};font-size:.8125rem}
.wf-lightbox__count{${LABEL};opacity:1}
.wf-lightbox__btn{width:3rem;height:3rem;border:2px solid var(--color-on-scrim);border-radius:0;background:transparent;color:var(--color-on-scrim);font-size:1.5rem;transition:${COLOUR}}
.wf-lightbox__btn:hover{background:var(--color-accent-fill);border-color:var(--color-accent-fill);color:var(--color-on-accent-fill)}

/* CTA: the banner is a black band; centred variants stay flush left. */
.wf-cta--banner{--color-muted:var(--color-bg);background:${INK};color:var(--color-bg)}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:var(--color-accent-fill);border-color:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-btn--primary:hover{background:var(--color-bg);border-color:var(--color-bg);color:${INK}}
.wf-cta--banner .wf-btn--secondary:hover{background:var(--color-bg);border-color:var(--color-bg);color:${INK}}
.wf-cta--centered .wf-cta__inner{justify-items:start;text-align:left}
.wf-cta--centered .wf-cta__heading{max-width:16ch}
.wf-cta--centered .wf-cta__text{margin-inline:0}
.wf-cta--centered .wf-cta__actions{justify-content:flex-start}
.wf-cta--split .wf-cta__inner{width:calc(100% - 2 * clamp(1.25rem,5vw,3rem));padding:clamp(1.5rem,4vw,2.5rem);border:${HAIR};border-top:${RULE};border-radius:0;background:var(--color-surface)}

/* Video: hard frame, square black play button that turns red. */
.wf-video__frame{border:${RULE};border-radius:0;background:var(--color-surface)}
.wf-video__poster{filter:grayscale(1)}
.wf-video--contained .wf-video__inner{max-width:74rem}
.wf-video--contained .wf-video__head{margin-inline:0;text-align:left}
.wf-video__play{width:4rem;height:4rem;border-radius:0;background:${INK};color:var(--color-bg);transition:${COLOUR}}
.wf-video__frame:hover .wf-video__play{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-video__note{${LABEL}}

/* Form: label/value rows like the demo's controls; hairline fields. */
.wf-form__form{gap:1.25rem}
.wf-form__label{${LABEL}}
.wf-form__input{min-height:3rem;padding:.65rem .8rem;border:${HAIR};border-radius:0;background:var(--color-surface);color:${INK};transition:${COLOUR}}
.wf-form__input:hover{border-color:var(--color-accent-fill)}
.wf-form__input:focus-visible{outline:2px solid var(--color-accent);outline-offset:0;border-color:var(--color-accent)}
.wf-form__form .wf-btn:focus-visible{outline:2px solid var(--color-accent);outline-offset:3px}
.wf-form__form .wf-btn:disabled{opacity:1;background:var(--color-muted);border-color:var(--color-muted)}
.wf-form__status:not(:empty){padding-left:.75rem;border-left:2px solid var(--color-accent-fill);font-weight:600}
.wf-form--split .wf-form__form{max-width:none;padding-top:1rem;border-top:${RULE}}
@media (min-width:768px){
.wf-form--split .wf-form__inner{grid-template-columns:repeat(12,minmax(0,1fr));column-gap:${GUT}}
.wf-form--split .wf-form__content{grid-column:1 / span 5}
.wf-form--split .wf-form__form{grid-column:7 / span 6}
}

/* Footer: a ruled colophon on the paper, small labels, numbered link index. */
.wf-footer{background:var(--color-bg);color:var(--color-muted);border-top:${RULE};font-size:.875rem}
.wf-footer__links{gap:.5rem 1.75rem;counter-reset:wf-sg-nav}
.wf-footer__links li{counter-increment:wf-sg-nav}
.wf-footer__links a{${LABEL};color:${INK};transition:${COLOUR}}
.wf-footer__links a::before{content:counter(wf-sg-nav,decimal-leading-zero);margin-right:.6em;color:var(--color-muted)}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{color:var(--color-accent);text-decoration:none}
.wf-footer--columns .wf-footer__text{max-width:none;font-size:calc(var(--heading-scale) * clamp(2rem, 1.2rem + 3vw, 3.5rem));${H_TIGHT}}
.wf-footer--columns .wf-footer__links{gap:0 ${GUT}}
.wf-footer--columns .wf-footer__links a{display:block;padding:.75rem 0;border-bottom:${HAIR}}

/* The 404 and form-sent CSS comes after the pack, hence main.wf-404. */
main.wf-404{align-items:flex-start;justify-content:flex-end;gap:2rem;padding:clamp(1.25rem,5vw,3rem) ${EDGE} clamp(3rem,8vw,6rem);text-align:left}
main.wf-404 h1{max-width:12ch;font-size:clamp(3rem,1rem + 8vw,8.5rem);${H_TIGHT}}
main.wf-404 a{padding:.625rem 1.125rem;border:${RULE};background:${INK};color:var(--color-bg);font-weight:700;font-size:.875rem;letter-spacing:.06em;text-transform:uppercase;text-decoration:none;transition:${COLOUR}}
main.wf-404 a:hover{background:var(--color-accent-fill);border-color:var(--color-accent-fill);color:var(--color-on-accent-fill)}

@media (min-width:768px){
body::before{background-image:${grid(12, GUT)}}
}
`;
