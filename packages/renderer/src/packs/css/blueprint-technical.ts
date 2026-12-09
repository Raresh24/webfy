// Blueprint Technical, ported from the Forme atlas demo (demos/blueprint-technical.html):
// a cyanotype drawing sheet. Blueprint-blue ground with the demo's graph paper (64px major and
// 8px minor white hairlines at 8% / 4%), 1px white hairline frames with square corners,
// Barlow Condensed uppercase titles and Share Tech Mono body, dashed yellow dimension lines (with
// end ticks) under every section heading, grid-cell cards with a yellow reference label notched
// into the top edge (A1, A2 ...), a drawing-sheet frame with a "SHEET 1/1" tag on the hero image,
// a title-block cartouche as the footer, and a yellow highlight on hover/press. Motion is linear.
// Colours only through theme variables (color-mix of them) plus white/black rgba. Yellow
// (--color-accent-fill) and cyan (--color-accent-2) are used for fills, lines and ticks; text in
// yellow uses --color-accent, which packTokens guarantees at >= 4.5:1 on the ground.
// Grid hairlines are faint (8% / 4%) and sit under all content so text stays legible.

const INK = "var(--color-text)";
const YEL = "var(--color-accent-fill)";
const CYAN = "var(--color-accent-2)";
const mix = (c: string, a: number) => `color-mix(in srgb,${c} ${a}%,transparent)`;
const FRAME = `1px solid ${INK}`;
const SOFT = `1px solid ${mix(INK, 40)}`;
const MOVE = "background-color var(--dur) var(--ease),color var(--dur) var(--ease),border-color var(--dur) var(--ease)";
const H = "font-family:var(--font-heading);font-weight:600;text-transform:uppercase;letter-spacing:.04em";
const LABEL = "font-size:.75rem;letter-spacing:.1em;text-transform:uppercase";
// Graph paper: 64px major lines over 8px minor lines (the demo's four gradients).
const GRAPH = [
  "linear-gradient(rgba(255,255,255,.08) 1px,transparent 1px)",
  "linear-gradient(90deg,rgba(255,255,255,.08) 1px,transparent 1px)",
  "linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px)",
  "linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px)",
].join(",");
// Dimension line: dashed yellow rule with a tick at each end.
const DASH = `repeating-linear-gradient(90deg,${YEL} 0 4px,transparent 4px 7px) center/100% 1px no-repeat`;
const DIM = [
  `linear-gradient(${YEL},${YEL}) left center/1px 100% no-repeat`,
  `linear-gradient(${YEL},${YEL}) right center/1px 100% no-repeat`,
  DASH,
].join(",");
// A label notched into the top edge of a frame (the demo's .cell::before).
const NOTCH = `position:absolute;top:-.6rem;left:.5rem;padding:0 .4rem;background:var(--color-bg);color:var(--color-accent);font-family:var(--font-body);font-size:.6875rem;line-height:1.2;letter-spacing:.06em`;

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

export const CSS = `
body{background-color:var(--color-bg);background-image:${GRAPH};background-size:64px 64px,64px 64px,8px 8px,8px 8px;color:var(--color-text);overflow-x:clip}
::selection{background:${YEL};color:var(--color-on-accent-fill)}
h1,h2,h3{${H};overflow-wrap:anywhere}
:focus-visible{outline:2px solid ${YEL};outline-offset:3px}
.wf-bg-surface{background:color-mix(in srgb,var(--color-surface) 70%,transparent)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:color-mix(in srgb,var(--color-accent-soft) 85%,transparent)}
.wf-eyebrow{font-family:var(--font-body);font-size:.75rem;font-weight:400;letter-spacing:.14em;text-transform:uppercase;color:var(--color-accent)}
.wf-eyebrow::before{content:"[ ";opacity:.7}
.wf-eyebrow::after{content:" ]";opacity:.7}
.wf-prose a{color:var(--color-accent);text-decoration-style:dashed;text-decoration-thickness:1px;text-underline-offset:.25em}
.wf-prose a:hover{background:${YEL};color:var(--color-on-accent-fill)}
.wf-prose strong{color:var(--color-text);font-weight:400;border-bottom:1px solid ${mix(INK, 60)}}

/* Buttons: white hairline frames that invert on hover; secondary is dashed and fills yellow; pressed = yellow. */
.wf-btn{min-height:2.75rem;padding:.6rem 1.5rem;border:${FRAME};border-radius:0;background:transparent;color:var(--color-text);box-shadow:none;font-family:var(--font-body);font-size:.875rem;font-weight:400;letter-spacing:.1em;text-transform:uppercase;transition:${MOVE}}
.wf-btn--primary{background:transparent;color:var(--color-text);border-color:${INK}}
.wf-btn--primary:hover,.wf-btn--primary:focus-visible{background:${INK};color:var(--color-bg)}
.wf-btn--secondary{background:transparent;color:var(--color-text);border-style:dashed}
.wf-btn--secondary:hover,.wf-btn--secondary:focus-visible{background:${YEL};border-color:${YEL};border-style:solid;color:var(--color-on-accent-fill)}
.wf-btn:active,.wf-btn--primary:active,.wf-btn--secondary:active{background:${YEL};border-color:${YEL};color:var(--color-on-accent-fill)}
.wf-bg-accent-soft .wf-btn--primary:hover,.wf-bg-accent-soft .wf-btn--primary:focus-visible{background:${INK};color:var(--color-bg)}

/* Navbar: the sheet header; the brand carries the demo's crosshair mark. */
.wf-navbar{background:color-mix(in srgb,var(--color-bg) 93%,transparent);border-bottom:${FRAME};position:sticky;top:0;z-index:20}
html{scroll-padding-top:5rem}
.wf-navbar__inner{min-height:3.5rem}
.wf-navbar__brand{font-family:var(--font-heading);font-size:1.25rem;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--color-text);text-decoration:none}
.wf-navbar__brand::before{content:"\\2316  ";color:var(--color-accent)}
.wf-navbar__links a{padding:.35rem .25rem;border-radius:0;border-bottom:1px dashed transparent;color:var(--color-text);font-size:.8125rem;text-decoration:none;transition:${MOVE}}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{color:var(--color-accent);border-bottom-color:var(--color-accent);text-decoration:none;background:transparent}
.wf-navbar__cta{min-height:0;padding:.4rem 1rem;font-size:.8125rem}
.wf-navbar__toggle{border:${FRAME};border-radius:0;color:var(--color-text);font-family:var(--font-body);font-size:.75rem;letter-spacing:.1em;text-transform:uppercase}
.wf-navbar__toggle:hover{background:${INK};color:var(--color-bg)}
.wf-navbar__panel{background:var(--color-bg);background-image:${GRAPH};background-size:64px 64px,64px 64px,8px 8px,8px 8px;border:${FRAME};border-top:0}
.wf-navbar__panel-links a{font-size:.9375rem;letter-spacing:.08em;border-bottom:1px dashed ${mix(INK, 45)};color:var(--color-text)}
.wf-navbar__panel-links a:hover,.wf-navbar__panel-links a[aria-current="page"]{color:var(--color-on-accent-fill);background:${YEL};text-decoration:none}

/* Hero: oversized condensed title; the media is a drawing sheet with a title tag. */
.wf-hero{position:relative;isolation:isolate;overflow:clip;background:transparent}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.25rem, .5rem + 7.5vw, 6rem));line-height:1.12;letter-spacing:.04em;text-wrap:balance;overflow-wrap:anywhere}
.wf-hero__subtitle{color:var(--color-muted);font-size:1rem;line-height:1.55;max-width:40ch}
.wf-hero__actions{gap:.75rem}
.wf-hero__media{z-index:1}
.wf-hero--split .wf-hero__media,.wf-hero--centered .wf-hero__media{border:${FRAME};background:color-mix(in srgb,var(--color-surface) 35%,transparent);padding:0;overflow:visible}
.wf-hero--split .wf-hero__img,.wf-hero--centered .wf-hero__img,.wf-hero__art{border-radius:0}
.wf-hero--split .wf-hero__media::after,.wf-hero--centered .wf-hero__media::after{content:"SHEET 1/1 \\00B7  A3 \\00B7  1:2";position:absolute;right:-1px;bottom:-1px;padding:.25rem .65rem;border:${FRAME};background:var(--color-bg);color:var(--color-text);font-family:var(--font-body);font-size:.6875rem;letter-spacing:.1em;white-space:nowrap}
.wf-hero__shape--a{background:transparent;border:1px dashed ${YEL}}
.wf-hero__shape--a::before{background:${YEL}}
.wf-hero__shape--b{background:transparent;border:1px solid ${mix(INK, 60)}}
.wf-hero__shape--c::before{background:transparent;border:1px solid ${INK}}
.wf-hero__shape--c::after{background:${CYAN}}
.wf-hero__shape--d::before{background:${CYAN}}
.wf-hero--fullbleed{background:transparent;color:var(--color-text)}
.wf-hero--fullbleed .wf-eyebrow{color:var(--color-accent)}
.wf-hero--fullbleed .wf-hero__subtitle{color:var(--color-muted)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:active{background:transparent;color:var(--color-text);border-color:${INK}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:focus-visible{background:${INK};color:var(--color-bg)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:active{background:${YEL};border-color:${YEL};color:var(--color-on-accent-fill)}
.wf-hero--fullbleed.wf-hero--with-image{background:var(--color-bg);color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__media::after{content:"";position:absolute;inset:0;border:0;padding:0;background:linear-gradient(to top,var(--color-scrim),transparent 70%),linear-gradient(var(--color-scrim),var(--color-scrim))}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle,.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn{color:var(--color-on-scrim);border-color:var(--color-on-scrim);background:transparent}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn:hover,.wf-hero--fullbleed.wf-hero--with-image .wf-btn:focus-visible,.wf-hero--fullbleed.wf-hero--with-image .wf-btn:active{background:var(--color-on-scrim);color:var(--color-scrim);border-color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial{background:transparent}
.wf-hero--editorial .wf-hero__masthead{border-top:${FRAME};border-bottom:1px dashed ${YEL}}
.wf-hero--editorial .wf-hero__figure{padding:0;border:${FRAME};background:color-mix(in srgb,var(--color-surface) 35%,transparent)}
.wf-hero--editorial .wf-hero__deck>*+*{border-left:1px dashed ${mix(INK, 50)}}
.wf-hero__caption{color:var(--color-muted);font-size:.75rem;letter-spacing:.08em;text-transform:uppercase}

/* Section titles: condensed caps with a dashed yellow dimension line underneath. */
${SECTION_HEADINGS.join(",")}{font-size:calc(var(--heading-scale) * clamp(1.625rem, 1rem + 2.6vw, 2.375rem));line-height:1.05;letter-spacing:.04em}
${SECTION_HEADINGS.join("::after,")}::after{content:"";display:block;width:min(11rem,100%);height:9px;margin-top:.7rem;background:${DIM}}
.wf-cta__heading::after,.wf-video__heading::after{margin-inline:auto}
.wf-text__body--editorial>p:first-child::first-letter{font-family:var(--font-heading);font-weight:600;color:var(--color-accent)}
.wf-text__body,.wf-text-image__body{line-height:1.65;font-size:1rem}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:var(--color-muted);font-size:.9375rem}
.wf-text--two-column .wf-text__body{border-left:1px dashed ${mix(INK, 50)};padding-left:1.25rem}

.wf-text-image__media{border:${FRAME};background:color-mix(in srgb,var(--color-surface) 35%,transparent);padding:0;overflow:visible;position:relative}
.wf-text-image__img{border-radius:0}
.wf-text-image__shape--a{background:transparent;border:1px dashed ${YEL}}
.wf-text-image__shape--b{background:${CYAN}}
.wf-text-image__shape--c{background:transparent;border:1px solid ${mix(INK, 60)}}

/* Cards: grid cells with a reference label notched into the top edge. */
.wf-cards__list{counter-reset:wf-bp}
.wf-cards--boxed .wf-cards__item,.wf-cards--grid .wf-cards__item{position:relative;counter-increment:wf-bp}
.wf-cards--boxed .wf-cards__item::before,.wf-cards--grid .wf-cards__item::before{content:"A" counter(wf-bp);${NOTCH}}
.wf-cards--boxed .wf-cards__item{border:${FRAME};border-radius:0;background:color-mix(in srgb,var(--color-surface) 55%,transparent);transition:${MOVE}}
.wf-cards--boxed .wf-cards__item:hover,.wf-cards--grid .wf-cards__item:hover{border-color:${YEL}}
.wf-cards--boxed .wf-cards__img{border-radius:0;border-bottom:${FRAME}}
.wf-cards--grid .wf-cards__item{padding-top:1.5rem;border-top:${FRAME};transition:${MOVE}}
.wf-cards--grid .wf-cards__img{margin-top:0;border-radius:0;border:${SOFT}}
.wf-cards__title{${H};font-size:calc(var(--heading-scale) * 1.625rem);line-height:1.1}
.wf-cards__text{color:var(--color-muted);font-size:.9375rem}
.wf-cards__link{color:var(--color-accent);${LABEL};text-decoration:none;border-bottom:1px dashed currentColor}
.wf-cards__link::after{content:" \\2192"}
.wf-cards__link:hover{background:${YEL};color:var(--color-on-accent-fill);border-bottom-color:${YEL}}
.wf-cards--numbered .wf-cards__item::before{border:${FRAME};border-radius:0;background:var(--color-bg);color:var(--color-accent);font-family:var(--font-heading);font-weight:600}

/* Testimonials: a dashed leader line with a dot starts each callout. */
.wf-testimonials--grid .wf-testimonials__item{border:${FRAME};border-radius:0;background:color-mix(in srgb,var(--color-surface) 55%,transparent);padding:clamp(1.25rem,3vw,1.75rem);transition:${MOVE}}
.wf-testimonials--grid .wf-testimonials__item:hover{border-color:${YEL}}
.wf-testimonials__quote{font-family:var(--font-body);font-weight:400;font-size:1rem;text-transform:none;letter-spacing:0;line-height:1.6;color:var(--color-text)}
.wf-testimonials__quote::before{content:"";display:block;width:3rem;height:7px;margin-bottom:.9rem;background:radial-gradient(circle at 3px 50%,${YEL} 2.5px,transparent 3px),repeating-linear-gradient(90deg,${YEL} 0 4px,transparent 4px 7px) 0 center/100% 1px no-repeat}
.wf-testimonials__name{font-family:var(--font-heading);font-weight:600;font-size:1rem;letter-spacing:.08em;text-transform:uppercase;color:var(--color-accent)}
.wf-testimonials__role{color:var(--color-muted);font-size:.8125rem}
.wf-testimonials__avatar{border:${FRAME};border-radius:0}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{${H};font-size:calc(var(--heading-scale) * clamp(1.5rem, 1rem + 1.8vw, 2.25rem));line-height:1.1}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){border-top:1px dashed ${mix(INK, 50)}}

/* Gallery: framed plates. */
.wf-gallery__link{border:${FRAME};padding:4px;background:color-mix(in srgb,var(--color-surface) 55%,transparent);transition:${MOVE}}
.wf-gallery__link:hover{border-color:${YEL};outline:1px dashed ${YEL};outline-offset:3px}
.wf-gallery__img{border-radius:0}
.wf-gallery__caption{color:var(--color-muted);font-size:.75rem;letter-spacing:.06em;text-transform:uppercase}
.wf-gallery__placeholder{border:1px dashed ${mix(INK, 60)};background:color-mix(in srgb,var(--color-surface) 55%,transparent)}
.wf-gallery__nav,.wf-lightbox__btn{border:${FRAME};border-radius:0;background:var(--color-bg);color:var(--color-text);transition:${MOVE}}
.wf-gallery__nav:hover,.wf-lightbox__btn:hover{background:${YEL};border-color:${YEL};color:var(--color-on-accent-fill)}
.wf-lightbox{background:var(--color-bg);color:var(--color-text)}
.wf-lightbox::backdrop{background:color-mix(in srgb,var(--color-bg) 94%,transparent)}
.wf-lightbox__img{border:${FRAME}}
.wf-lightbox__caption{color:var(--color-text);letter-spacing:.06em;text-transform:uppercase;font-size:.8125rem}
.wf-lightbox__count{color:var(--color-accent);opacity:1;font-variant-numeric:tabular-nums}

/* CTA: a ruled band; the split variant is a framed cell. */
.wf-cta--banner{position:relative;background:color-mix(in srgb,var(--color-surface) 80%,transparent);color:var(--color-text);border-block:${FRAME}}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:active{color:var(--color-text)}
.wf-cta--banner .wf-btn--primary:hover,.wf-cta--banner .wf-btn--primary:focus-visible{background:${INK};color:var(--color-bg)}
.wf-cta--banner .wf-btn--primary:active{background:${YEL};color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-cta__text{color:var(--color-text)}
.wf-cta--split .wf-cta__inner{border:${FRAME};background:color-mix(in srgb,var(--color-surface) 55%,transparent);padding:clamp(1.25rem,3vw,2rem)}

.wf-video__frame{border:${FRAME};background:color-mix(in srgb,var(--color-surface) 55%,transparent);overflow:hidden}
.wf-video__frame:not(:has(.wf-video__poster)){background-image:repeating-linear-gradient(90deg,${YEL} 0 4px,transparent 4px 7px),linear-gradient(90deg,rgba(255,255,255,.08) 1px,transparent 1px),linear-gradient(rgba(255,255,255,.08) 1px,transparent 1px);background-size:100% 1px,16px 16px,16px 16px;background-position:center,0 0,0 0;background-repeat:no-repeat,repeat,repeat}
.wf-video__play{border:${FRAME};border-radius:0;background:var(--color-bg);color:var(--color-text);transition:${MOVE}}
.wf-video__frame:hover .wf-video__play{background:${YEL};border-color:${YEL};color:var(--color-on-accent-fill)}
.wf-video__note{color:var(--color-muted);font-size:.75rem}

/* Form: ruled fields on the drawing ground. */
.wf-form__form{gap:1rem}
.wf-form--split .wf-form__form{border:${FRAME};background:color-mix(in srgb,var(--color-surface) 55%,transparent);padding:clamp(1.25rem,3vw,1.75rem)}
.wf-form__label{font-family:var(--font-body);font-size:.75rem;font-weight:400;letter-spacing:.1em;text-transform:uppercase;color:var(--color-accent)}
.wf-form__input{min-height:2.75rem;border:${FRAME};border-radius:0;background:var(--color-bg);color:var(--color-text);caret-color:${YEL};font-family:var(--font-body);font-size:.9375rem;transition:${MOVE}}
.wf-form__input:hover{border-color:${YEL}}
.wf-form__input:focus-visible{border-color:${YEL};outline:2px solid ${YEL};outline-offset:2px}
.wf-form__input::placeholder{color:var(--color-muted)}
.wf-form__status:empty{display:none}
.wf-form__status{color:var(--color-text);font-family:var(--font-body);letter-spacing:.04em;padding:.5rem .75rem;border:1px dashed ${YEL}}

/* Footer: the title-block cartouche, a ruled frame divided into cells. */
.wf-footer{background:transparent;color:var(--color-muted);font-size:.875rem;padding-block:clamp(2rem,5vw,3rem)}
.wf-footer__inner{position:relative;margin-top:.75rem;padding:1.5rem clamp(1rem,3vw,1.75rem);border:${FRAME};background:var(--color-bg);gap:1rem}
.wf-footer__inner::before{content:"SHEET 1/1 \\00B7  A3 \\00B7  1:2";${NOTCH};left:auto;right:.75rem;color:var(--color-text);${LABEL};font-size:.6875rem}
.wf-footer--simple .wf-footer__inner{flex-wrap:wrap}
.wf-footer__text{color:var(--color-text)}
.wf-footer__links{padding-left:0}
.wf-footer--simple .wf-footer__links{padding-left:1.25rem;border-left:${FRAME}}
.wf-footer__links a{color:var(--color-text);${LABEL};text-decoration:none;border-bottom:1px dashed transparent;transition:${MOVE}}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{color:var(--color-accent);border-bottom-color:var(--color-accent);text-decoration:none}
.wf-footer--columns .wf-footer__inner{border-bottom-width:1px}
.wf-footer--columns .wf-footer__text{${H};font-size:calc(var(--heading-scale) * clamp(1.25rem, 1rem + 1vw, 1.625rem));max-width:24ch;color:var(--color-text)}
.wf-footer--columns .wf-footer__links{padding-left:1.5rem;border-left:${FRAME}}

main.wf-404 h1{font-size:clamp(3.5rem,1.5rem + 9vw,8rem);line-height:.9;color:var(--color-text)}
main.wf-404 p{color:var(--color-muted)}
main.wf-404 a{display:inline-block;padding:.6rem 1.5rem;border:${FRAME};color:var(--color-text);${LABEL};text-decoration:none;transition:${MOVE}}
main.wf-404 a:hover,main.wf-404 a:focus-visible{background:${INK};color:var(--color-bg)}

@media (max-width:767px){
.wf-footer__inner{width:calc(100% - 2rem);margin-inline:auto}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2rem, .5rem + 9vw, 3rem))}
.wf-footer--simple .wf-footer__links,.wf-footer--columns .wf-footer__links{padding-left:0;border-left:0;padding-top:1rem;border-top:${FRAME}}
}
`;
