// Wabi-Sabi Minimal, ported from the Forme atlas demo (demos/wabi-sabi-minimal.html): warm paper
// with a faint fixed SVG grain, wide side margins (10% of the viewport), a calm 17px/1.8 body in
// Karla and light Cormorant Garamond headings (weight 400, tight 1.1 leading). Everything is a
// hairline: no shadows, no fills on buttons, no rounded corners beyond 2px. Buttons are quiet text
// links with a 1px accent underline whose letter-spacing opens over 600ms on hover; the one
// decoration is an imperfect ink line (an SVG path used as a mask) under the hero title, and the
// "stone" (an organic blob) stands in for the picture-less hero and text-image art. Motion is
// slow: colours and opacities move over var(--dur) (900ms). Keyboard focus is a thick (3px)
// underline on text-like controls and a 3px outline on boxes and fields.
// Colours only through theme variables plus black/white rgba. Raw ink (--color-accent-fill) is
// used for the stone, the underline of buttons, the ink line and numerals' ground only; every
// text uses --color-text, --color-muted or --color-accent (AA by packTokens). No raw-ink text.

const INK = "var(--color-text)";
const MUTED = "var(--color-muted)";
const ACC = "var(--color-accent)";
const ACC_FILL = "var(--color-accent-fill)";
const HAIR = "var(--color-border)";
const SLOW = "var(--dur) var(--ease)";
const MIX = (a: string, p: number, b: string) => `color-mix(in srgb,${a} ${p}%,${b})`;
const FIELD = MIX(INK, 55, "var(--color-bg)"); // field underline, >= 3:1 on the paper
const ON = "var(--color-on-scrim)";

// Paper grain: fractal noise turned into an alpha mask; the colour comes from the layer's background.
const GRAIN_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E" +
  "%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E" +
  "%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .9 -.25'/%3E%3C/filter%3E" +
  "%3Crect width='160' height='160' filter='url%28%23n%29'/%3E%3C/svg%3E";
// The imperfect ink line: one hand-drawn stroke, used as a mask over a layer coloured by the theme.
const INK_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 340 14' preserveAspectRatio='none'%3E" +
  "%3Cpath d='M2 8 C60 3 110 11 170 7 S280 4 338 9' fill='none' stroke='black' stroke-width='2.4' stroke-linecap='round'/%3E%3C/svg%3E";
const STONE = "55% 45% 52% 48%/60% 55% 45% 40%";

const SECTION_HEADINGS = [".wf-text__heading", ".wf-text-image__heading", ".wf-cards__heading", ".wf-gallery__heading", ".wf-testimonials__heading", ".wf-video__heading", ".wf-form__heading", ".wf-cta__heading"].join(",");

// Every button context in the base CSS that sets its own colours (fullbleed hero, banner CTA).
const CTX = ["", ".wf-hero--fullbleed ", ".wf-hero--fullbleed:not(.wf-hero--with-image) ", ".wf-cta--banner "];
const BTN = (state: string) => CTX.flatMap((c) => [`${c}.wf-btn${state}`, `${c}.wf-btn--primary${state}`, `${c}.wf-btn--secondary${state}`]).join(",");
const PRI = (state: string) => CTX.map((c) => `${c}.wf-btn--primary${state}`).join(",");
const SEC = (state: string) => CTX.map((c) => `${c}.wf-btn--secondary${state}`).join(",");
const IMG = ".wf-hero--fullbleed.wf-hero--with-image";

export const CSS = `
body{font-size:1.0625rem;line-height:1.8;overflow-x:clip}
body::before{content:"";position:fixed;inset:0;z-index:100;pointer-events:none;background:${INK};opacity:.07;-webkit-mask:url("${GRAIN_SVG}");mask:url("${GRAIN_SVG}")}
h1,h2,h3{font-weight:400;letter-spacing:-.01em;line-height:1.1;overflow-wrap:anywhere}
:focus-visible{outline:3px solid ${ACC};outline-offset:4px}
::selection{background:${MIX(ACC_FILL, 30, "transparent")};color:${INK}}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text)}
.wf-container{max-width:none;padding-inline:clamp(1.25rem,10vw,12rem)}
.wf-section.wf-bg-surface:not(.wf-navbar):not(.wf-footer){background:var(--color-surface)}
.wf-prose a{color:${ACC};text-decoration-thickness:1px;text-underline-offset:.25em;transition:color ${SLOW}}
.wf-prose a:hover{color:${INK};text-decoration-thickness:1px}
.wf-prose a:focus-visible{outline:0;text-decoration-thickness:3px;text-underline-offset:.3em}
.wf-prose strong{font-weight:600}
.wf-eyebrow{font-size:.875rem;font-weight:400;letter-spacing:.14em;text-transform:uppercase;color:${ACC}}

/* Buttons: quiet text links with a hairline underline; letter-spacing opens slowly on hover. */
.wf-btn{min-height:2.75rem;padding:.5rem 0 .25rem;border:0;border-bottom:1px solid ${ACC_FILL};border-radius:0;font-family:var(--font-body);font-size:1.0625rem;font-weight:500;letter-spacing:0;transition:letter-spacing .6s var(--ease),color ${SLOW},border-color ${SLOW},opacity ${SLOW}}
${BTN("")}{background:none;color:${INK};box-shadow:none}
${SEC("")}{color:${MUTED};border-bottom-color:${HAIR}}
${BTN(":hover")}{background:none;color:${ACC};letter-spacing:.08em;border-bottom-color:${ACC_FILL}}
${BTN(":active")}{background:none;color:${ACC};opacity:.7}
${BTN(":focus-visible")}{outline:0;background:none;color:${INK};letter-spacing:.04em;padding-bottom:.125rem;border-bottom:3px solid ${ACC}}
.wf-cta--banner .wf-btn,.wf-cta--banner .wf-btn--primary{color:${INK}}
.wf-form__form .wf-btn:disabled{opacity:.5;background:none;color:${MUTED}}
${IMG} .wf-btn,${IMG} .wf-btn--primary,${IMG} .wf-btn--secondary{color:${ON};border-bottom-color:${ON}}
${IMG} .wf-btn:hover,${IMG} .wf-btn--primary:hover,${IMG} .wf-btn--secondary:hover,${IMG} .wf-btn:active{color:${ON};border-bottom-color:${ON};opacity:.85}
${IMG} .wf-btn:focus-visible,${IMG} .wf-btn--primary:focus-visible,${IMG} .wf-btn--secondary:focus-visible{color:${ON};border-bottom:3px solid ${ON};opacity:1}
${IMG} :focus-visible{outline-color:${ON}}

/* Navbar: nothing but type on the paper. */
.wf-navbar{background:var(--color-bg);border-bottom:0}
.wf-navbar__inner{min-height:5.5rem}
.wf-navbar__brand{font-size:calc(var(--heading-scale) * 1.5rem);font-weight:500;letter-spacing:0;color:${INK}}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{color:${MUTED};font-size:.875rem;font-weight:400;letter-spacing:.1em;transition:color ${SLOW}}
.wf-navbar__links a:hover{color:${ACC}}
.wf-navbar__links a[aria-current="page"]{color:${INK};text-decoration:underline;text-decoration-color:${ACC_FILL};text-decoration-thickness:1px;text-underline-offset:.5em}
.wf-navbar__links a:focus-visible,.wf-navbar__brand:focus-visible{outline:0;color:${INK};text-decoration:underline;text-decoration-color:${ACC};text-decoration-thickness:3px;text-underline-offset:.4em}
.wf-navbar__toggle{border:1px solid ${HAIR};border-radius:var(--radius-control);color:${INK};font-size:.875rem;font-weight:400;letter-spacing:.1em;transition:color ${SLOW},border-color ${SLOW}}
.wf-navbar__toggle:hover{border-color:${ACC_FILL};color:${ACC}}
.wf-navbar__toggle:focus-visible{outline:3px solid ${ACC};outline-offset:3px}
.wf-navbar__panel{background:var(--color-bg);border-top:1px solid ${HAIR};border-bottom:1px solid ${HAIR}}
.wf-navbar__panel-links a{border-bottom:1px solid ${HAIR};font-size:calc(var(--heading-scale) * 1.5rem);font-weight:400;letter-spacing:0;color:${INK};transition:color ${SLOW}}
.wf-navbar__panel-links a[aria-current="page"]{color:${ACC}}
.wf-navbar__panel-links a:hover{color:${ACC}}
.wf-navbar__panel-links a:focus-visible{outline:3px solid ${ACC};outline-offset:-3px}

/* Hero: a lot of air, a light title and one ink line. */
.wf-hero__content{max-width:45rem}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.5rem,1.4rem + 4.2vw,5rem));font-weight:400;line-height:1.1;letter-spacing:-.01em;color:${INK}}
.wf-hero__title::after{content:"";display:block;width:min(21.25rem,70%);height:.875rem;margin-top:.5rem;background:${ACC_FILL};-webkit-mask:url("${INK_SVG}") 0 0/100% 100% no-repeat;mask:url("${INK_SVG}") 0 0/100% 100% no-repeat}
.wf-hero--centered .wf-hero__title::after{margin-inline:auto}
.wf-hero__subtitle{max-width:34ch;margin-top:1.5rem;color:${MUTED};font-size:1.0625rem;line-height:1.8}
.wf-hero--centered .wf-hero__subtitle{margin-inline:auto}
.wf-hero__actions{gap:.75rem 2.25rem;margin-top:2.25rem}
.wf-hero__img{border-radius:var(--radius)}
.wf-hero--fullbleed .wf-hero__img{border:0;border-radius:0}
.wf-hero__art,.wf-text-image__art{display:grid;grid-template:none;place-items:center;border:1px solid ${HAIR};background:transparent;border-radius:var(--radius)}
.wf-hero__shape,.wf-text-image__shape{position:static}
.wf-hero__shape--b,.wf-hero__shape--c,.wf-hero__shape--d,.wf-text-image__shape--b,.wf-text-image__shape--c{display:none}
.wf-hero__shape--a::before,.wf-hero__shape--a::after{content:none}
.wf-hero__shape--a,.wf-text-image__shape--a{width:46%;height:auto;aspect-ratio:4/3;border-radius:${STONE};background:${ACC_FILL};opacity:.75;transition:border-radius ${SLOW},opacity ${SLOW}}
.wf-hero__art:hover .wf-hero__shape--a,.wf-text-image__art:hover .wf-text-image__shape--a{border-radius:48% 52% 40% 60%/50% 60% 40% 50%}
/* Fullbleed without an image: still paper, not the accent colour. */
.wf-hero--fullbleed:not(.wf-hero--with-image){align-items:center;min-height:0;padding-block:var(--space-section);background:var(--color-bg);color:${INK}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-eyebrow{color:${ACC}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__subtitle{color:${MUTED}}
/* With an image: the base scrim stays; type is white on it. */
${IMG} .wf-hero__title{color:${ON};text-shadow:0 1px 3px rgba(0,0,0,.45)}
${IMG} .wf-hero__title::after{background:${ON}}
${IMG} .wf-eyebrow,${IMG} .wf-hero__subtitle{color:${ON}}
.wf-hero--editorial .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.5rem,1.4rem + 4.2vw,5rem));line-height:1.1}
.wf-hero--editorial .wf-hero__title::after{content:none}
.wf-hero--editorial .wf-hero__masthead{border-top:1px solid ${HAIR}}
.wf-hero--editorial .wf-hero__deck>*+*{border-left-color:${HAIR}}
.wf-hero__caption{color:${MUTED}}

/* Sections. */
${SECTION_HEADINGS}{font-size:calc(var(--heading-scale) * clamp(1.75rem,1.2rem + 2vw,2.75rem));font-weight:400;line-height:1.1;color:${INK}}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:${MUTED};font-size:1.0625rem;line-height:1.8}
.wf-text__body,.wf-text-image__body{font-size:1.0625rem;line-height:1.8}
.wf-text__body--editorial>p:first-child::first-letter{font-weight:400;font-size:3.6em;line-height:.8;color:${ACC}}
.wf-text__body--editorial{column-rule:1px solid ${HAIR}}
.wf-text-image__img{border-radius:var(--radius)}
.wf-text-image__content{max-width:34rem}

/* Cards: a quiet list ruled with hairlines; boxed cards are paper on paper. */
.wf-cards__title{font-size:calc(var(--heading-scale) * 1.5rem);font-weight:500;line-height:1.2;color:${INK}}
.wf-cards__text{color:${MUTED}}
.wf-cards__img{border-radius:var(--radius)}
.wf-cards--grid .wf-cards__item{padding-top:1.5rem;border-top:1px solid ${HAIR}}
.wf-cards--boxed .wf-cards__item{border:1px solid ${HAIR};border-radius:var(--radius);background:var(--color-surface)}
.wf-cards--boxed .wf-cards__img{border-radius:var(--radius) var(--radius) 0 0}
.wf-cards__link{color:${ACC};font-weight:500;text-decoration-thickness:1px;transition:color ${SLOW}}
.wf-cards__link:hover{color:${INK};text-decoration-thickness:1px}
.wf-cards__link:focus-visible{outline:0;text-decoration-thickness:3px}
.wf-cards--numbered .wf-cards__item{padding-top:1.5rem;padding-left:4.25rem;border-top:1px solid ${HAIR}}
.wf-cards--numbered .wf-cards__item::before{top:1.375rem;display:block;width:auto;height:auto;border-radius:0;background:none;color:${ACC};font-size:1.875rem;font-weight:400;line-height:1.2}
.wf-testimonials__quote{font-style:italic;font-weight:400;font-size:clamp(1.25rem,1.1rem + .8vw,1.75rem);line-height:1.5;letter-spacing:0;color:${INK}}
.wf-testimonials__name{font-weight:600;color:${INK}}
.wf-testimonials__role{color:${MUTED}}
.wf-testimonials--grid .wf-testimonials__item{padding:1.5rem 0 0;border-left:0;border-top:1px solid ${HAIR};border-radius:0;background:none}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-size:clamp(1.5rem,1.1rem + 1.6vw,2.25rem);line-height:1.4}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{font-style:normal;font-weight:400;color:${ACC}}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){border-top-color:${HAIR}}
.wf-testimonials__avatar{filter:saturate(.6)}

/* Gallery: pictures fade slowly; rings are drawn outside the link. */
.wf-gallery__link{border-radius:var(--radius)}
.wf-gallery__img{transition:opacity ${SLOW}}
.wf-gallery__link:hover .wf-gallery__img{opacity:.78}
.wf-gallery__link:focus-visible{outline:3px solid ${ACC};outline-offset:4px}
.wf-gallery__caption{color:${MUTED}}
.wf-gallery__placeholder{border:1px dashed ${HAIR};border-radius:var(--radius)}
.wf-gallery--carousel .wf-gallery__list{padding:4px 4px .75rem}
.wf-gallery__nav,.wf-lightbox__btn{border:1px solid ${HAIR};border-radius:50%;background:var(--color-bg);color:${INK};box-shadow:none;transition:background-color ${SLOW},color ${SLOW}}
.wf-gallery__nav:hover{background:var(--color-surface);color:${ACC}}
.wf-gallery__nav:focus-visible{outline:3px solid ${ACC};outline-offset:3px}
.wf-lightbox{background:rgba(0,0,0,.92)}
.wf-lightbox::backdrop{background:rgba(0,0,0,.85)}
.wf-lightbox__img{border-radius:var(--radius)}
.wf-lightbox__caption,.wf-lightbox__count{opacity:1;color:${ON}}
.wf-lightbox__btn{border-color:${ON};background:rgba(0,0,0,.6);color:${ON}}
.wf-lightbox__btn:hover{background:rgba(255,255,255,.18);color:${ON}}
.wf-lightbox__btn:focus-visible{outline:3px solid ${ON};outline-offset:3px}

/* CTA: ruled with hairlines, not a coloured band. */
.wf-cta--banner{background:transparent;color:${INK};border-block:1px solid ${HAIR}}
.wf-cta--banner .wf-cta__text{color:${MUTED}}
.wf-cta--banner .wf-cta__heading{color:${INK}}
.wf-cta--split .wf-cta__inner{border:1px solid ${HAIR};border-radius:var(--radius);background:var(--color-surface)}

/* Video. */
.wf-video__frame{border:1px solid ${HAIR};border-radius:var(--radius)}
.wf-video__play{background:${ACC_FILL};color:var(--color-on-accent-fill);box-shadow:none;transition:opacity ${SLOW}}
.wf-video__frame:hover .wf-video__play{opacity:.8}
.wf-video__note{color:${MUTED}}
.wf-video__poster ~ .wf-video__preview .wf-video__note{color:${ON}}

/* Form: hairline fields on the paper; the status is a line of italic type. */
.wf-form__form{gap:1.5rem}
.wf-form__label{font-size:.875rem;font-weight:400;letter-spacing:.1em;text-transform:uppercase;color:${MUTED}}
.wf-form__input{padding:.625rem .125rem;border:0;border-bottom:1px solid ${FIELD};border-radius:0;background:transparent;color:${INK};transition:border-color ${SLOW}}
.wf-form__textarea{min-height:8rem;border:1px solid ${FIELD};padding:.75rem}
.wf-form__input::placeholder{color:${MUTED};opacity:1}
.wf-form__input:hover{border-color:${INK}}
.wf-form__input:focus-visible{outline:3px solid ${ACC};outline-offset:3px;border-color:${ACC}}
.wf-form__status:empty{display:none}
.wf-form__status:not(:empty){padding:.75rem 0 0;border-top:1px solid ${HAIR};font-family:var(--font-heading);font-size:1.25rem;font-style:italic;font-weight:400;line-height:1.4;color:${INK}}

/* Footer: the same paper, a hairline above. */
.wf-footer{background:var(--color-bg);border-top:1px solid ${HAIR};color:${MUTED};font-size:.9375rem}
.wf-footer__links a{color:${MUTED};font-size:.875rem;font-weight:400;letter-spacing:.1em;text-decoration:none;transition:color ${SLOW}}
.wf-footer__links a:hover{color:${ACC};text-decoration:none}
.wf-footer__links a[aria-current="page"]{color:${INK};text-decoration:underline;text-decoration-color:${ACC_FILL};text-decoration-thickness:1px;text-underline-offset:.5em}
.wf-footer__links a:focus-visible{outline:0;color:${INK};text-decoration:underline;text-decoration-color:${ACC};text-decoration-thickness:3px;text-underline-offset:.4em}
.wf-footer--columns .wf-footer__text{font-weight:400;line-height:1.2;color:${INK}}
.wf-footer--columns .wf-footer__links{font-size:.9375rem}

/* The 404 and form-sent pages come after the pack, hence main.wf-404: plain type on the paper. */
main.wf-404{gap:1.75rem;padding:3rem clamp(1.25rem,10vw,12rem)}
main.wf-404 h1{font-size:calc(var(--heading-scale) * clamp(2.5rem,1.4rem + 4.4vw,5rem));font-weight:400;line-height:1.1;color:${INK}}
main.wf-404 a{padding-bottom:.25rem;border-bottom:1px solid ${ACC_FILL};color:${INK};font-weight:500;text-decoration:none;transition:letter-spacing .6s var(--ease),color ${SLOW}}
main.wf-404 a:hover{color:${ACC};letter-spacing:.08em}
main.wf-404 a:focus-visible{outline:0;border-bottom:3px solid ${ACC};padding-bottom:.125rem}
`;
