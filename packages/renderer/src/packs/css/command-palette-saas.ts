// Command-Palette SaaS, ported from the Forme atlas demo (demos/command-palette-saas.html): a cool
// white page, hairline borders, a blurred sticky bar with a small indigo square beside the name,
// monospace `kbd` chips (eyebrows, numbers, links), white "windows" with three grey dots, a centred
// hero with tight Inter Tight type, compact 8px buttons and 140ms motion.
// Left out: the ⌘K palette itself and its activity log (a Webfy site has no commands to run), so no
// chip pretends to be a shortcut that works. The demo's gradient words are a gradient hairline here.

const GUT = "clamp(1.25rem,5vw,3rem)";
const LINE = "color-mix(in srgb,var(--color-text) 11%,transparent)";
const SOFT_LINE = "color-mix(in srgb,var(--color-text) 7%,transparent)";
const HOVER = "color-mix(in srgb,var(--color-text) 5%,var(--color-surface))";
const DOT = "color-mix(in srgb,var(--color-text) 16%,var(--color-surface))";
const SHADOW = "0 18px 50px color-mix(in srgb,var(--color-text) 8%,transparent)";
const EDGE = "inset 0 1px 0 var(--color-surface)";
const R = "var(--radius)";
const R_WIN = "12px";
const BAR = "2.25rem";
const MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace";
const MOVE = "color var(--dur) var(--ease),background-color var(--dur) var(--ease),border-color var(--dur) var(--ease),box-shadow var(--dur) var(--ease),transform var(--dur) var(--ease)";
const H = "font-family:var(--font-heading);font-weight:var(--heading-weight);letter-spacing:-.025em";
const KBD = `font-family:${MONO};font-size:.75rem;font-weight:500;letter-spacing:0;text-transform:none;line-height:1.5;background:color-mix(in srgb,var(--color-text) 6%,var(--color-surface));border:1px solid var(--color-border);border-bottom-width:2px;border-radius:5px;color:var(--color-muted)`;
const RING = "0 0 0 3px color-mix(in srgb,var(--color-accent-fill) 16%,transparent)";
const HAIR = "linear-gradient(90deg,var(--color-accent-fill),var(--color-accent-2))";
// The window bar: three dots, painted as one background.
const DOTS = [19, 35, 51].map((x) => `radial-gradient(circle at ${x}px 50%,${DOT} 5px,transparent 5.5px)`).join(",");

export const CSS = `
html{scroll-padding-top:5rem}
body{font-size:.9375rem;line-height:1.55}
h1,h2,h3{${H};line-height:1.12;overflow-wrap:anywhere}
:focus-visible{outline:2px solid var(--color-accent);outline-offset:2px}
::selection{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
.wf-prose a{color:var(--color-accent);text-decoration:underline;text-underline-offset:.22em}
.wf-prose a:hover{color:var(--color-text)}
.wf-eyebrow{display:inline-block;width:fit-content;max-width:100%;padding:.125rem .5rem;${KBD}}

/* Buttons: compact, 8px, deepen on hover and give on press. */
.wf-btn{min-height:2.75rem;padding:.625rem 1.125rem;border-radius:8px;font-size:.9375rem;font-weight:500;transition:${MOVE}}
.wf-btn:active{transform:scale(.97)}
.wf-btn--primary,.wf-btn--primary:hover{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-btn--primary:hover{background:color-mix(in srgb,var(--color-accent-fill) 86%,var(--color-text))}
.wf-btn--secondary{background:var(--color-surface);color:var(--color-text);box-shadow:inset 0 0 0 1px var(--color-border),0 1px 2px color-mix(in srgb,var(--color-text) 6%,transparent)}
.wf-btn--secondary:hover{background:${HOVER}}

/* Navbar: sticky, translucent, hairline underneath. */
.wf-navbar{position:sticky;top:0;background:var(--color-bg);border-bottom:1px solid ${LINE}}
.wf-navbar__inner{min-height:3.75rem}
.wf-navbar__brand{display:flex;align-items:center;gap:.5rem;${H};font-size:1.0625rem}
.wf-navbar__brand::before{content:"";flex:none;width:1.125rem;height:1.125rem;border-radius:5px;background:var(--color-accent-fill)}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{margin:0;padding:.375rem .625rem;border-radius:6px;font-size:.875rem;font-weight:400;transition:${MOVE}}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{background:color-mix(in srgb,var(--color-text) 6%,transparent);color:var(--color-text);text-decoration:none}
.wf-navbar__toggle{border-color:var(--color-border);border-radius:8px;background:var(--color-surface);color:var(--color-muted);font-weight:500}
.wf-navbar__panel{max-height:calc(100dvh - 3.75rem);overflow:auto;padding-block:.5rem 1.25rem;background:var(--color-surface);border-bottom-color:${LINE};box-shadow:${SHADOW}}
.wf-navbar__panel-links{margin-bottom:1rem}
.wf-navbar__panel-links a{padding:.625rem .75rem;border:0;border-radius:7px;font-family:var(--font-body);font-size:1rem;font-weight:500;letter-spacing:0}
.wf-navbar__panel-links a:hover{background:${HOVER}}
.wf-navbar__panel-links a[aria-current="page"]{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
@media (min-width:768px){
.wf-navbar__cta{min-height:2.25rem;padding:.375rem .875rem;font-size:.875rem}
.wf-navbar--centered .wf-navbar__inner{min-height:4rem}
.wf-navbar--centered .wf-navbar__brand{justify-content:center}
}

/* Hero: big tight type and a gradient hairline; pictures sit in windows. */
.wf-hero{padding-block:clamp(3rem,8vw,6rem)}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.375rem, 1rem + 5vw, 4.75rem));line-height:1.1;letter-spacing:-.03em}
.wf-hero__title::after{content:"";display:block;width:min(11rem,45%);height:2px;margin-top:1.25rem;border-radius:2px;background:${HAIR}}
.wf-hero__subtitle{max-width:34rem;margin-top:1.25rem;font-size:1.0625rem}
.wf-hero__eyebrow{margin-bottom:1.25rem}
.wf-hero__actions{gap:.625rem;margin-top:1.75rem}
.wf-hero--centered .wf-hero__title::after,.wf-hero--fullbleed .wf-hero__title::after{margin-inline:auto}
.wf-hero--centered .wf-hero__subtitle{max-width:42ch}
.wf-hero--split .wf-hero__media,.wf-hero--centered .wf-hero__media,.wf-text-image__media{padding-top:${BAR};overflow:hidden;border:1px solid ${LINE};border-radius:${R_WIN};background:${DOTS},linear-gradient(${SOFT_LINE},${SOFT_LINE}) 0 calc(${BAR} - 1px)/100% 1px no-repeat,var(--color-surface);background-size:100% ${BAR},100% ${BAR},100% ${BAR},100% 1px,auto;background-repeat:no-repeat;box-shadow:${SHADOW}}
.wf-hero--split .wf-hero__img,.wf-hero--centered .wf-hero__img,.wf-hero__art,.wf-text-image__img,.wf-text-image__art{border-radius:0}
.wf-hero--centered .wf-hero__media{max-width:61rem;margin-top:1rem}
.wf-hero__art{gap:.625rem;padding:.625rem;background:var(--color-surface)}
.wf-hero__shape{border:1px solid ${LINE};border-radius:8px;background:var(--color-bg)}
.wf-hero__shape--a::before{height:34%;border-radius:8px;background:var(--color-accent-fill)}
.wf-hero__shape--b{background:var(--color-bg)}
/* A list of rows with a status dot each, the first one selected. */
.wf-hero__shape--b::before,.wf-hero__shape--c::before{inset:14% 10% auto;height:14%;border-radius:6px;background:radial-gradient(circle at 12px 50%,var(--color-on-accent-fill) 4px,transparent 4.5px),var(--color-accent-fill);box-shadow:0 1.9rem 0 ${DOT},0 3.8rem 0 ${SOFT_LINE}}
.wf-hero__shape--c::before{inset:14% 10% auto;background:radial-gradient(circle at 12px 50%,var(--color-accent-2) 4px,transparent 4.5px),${DOT}}
.wf-hero__shape--c::after{inset:auto 10% 12%;height:2px;background:${HAIR}}
.wf-hero__shape--d::before{inset:auto;top:50%;left:50%;padding:.5rem 1.25rem;border:1px solid var(--color-border);border-bottom-width:3px;border-radius:8px;background:var(--color-surface);color:var(--color-muted);content:"\\21B5";font-family:${MONO};font-size:1.5rem;line-height:1.3;transform:translate(-50%,-50%)}

/* Fullbleed: centred like the demo's hero. */
.wf-hero--fullbleed{align-items:center;text-align:center}
.wf-hero--fullbleed .wf-hero__content{display:flex;flex-direction:column;align-items:center;margin-inline:auto}
.wf-hero--fullbleed .wf-hero__actions{justify-content:center}
.wf-hero--fullbleed .wf-eyebrow{color:var(--color-muted)}
.wf-hero--fullbleed:not(.wf-hero--with-image){min-height:min(70vh,36rem);background:radial-gradient(${DOT} 1px,transparent 1.5px) 0 0/24px 24px,var(--color-bg);border-bottom:1px solid ${LINE};color:var(--color-text)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__subtitle{color:var(--color-muted)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:color-mix(in srgb,var(--color-accent-fill) 86%,var(--color-text))}
.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow{background:var(--color-surface)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary{color:var(--color-text)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial{padding-block:clamp(2.5rem,6vw,4.5rem)}
.wf-hero--editorial .wf-hero__masthead{border-top:1px solid ${LINE}}
.wf-hero--editorial .wf-hero__title{max-width:20ch;font-size:calc(var(--heading-scale) * clamp(2.5rem, 1.2rem + 5vw, 5rem));line-height:1.1}
.wf-hero--editorial .wf-hero__deck>*+*,.wf-hero--editorial .wf-hero__deck>:only-child.wf-hero__subtitle{border-color:${LINE};column-rule-color:${LINE}}
.wf-hero--editorial .wf-hero__figure{padding:.375rem;border:1px solid ${LINE};border-radius:${R_WIN};background:var(--color-surface);box-shadow:${SHADOW}}
.wf-hero--editorial .wf-hero__img{border-radius:8px}
.wf-hero__caption{margin:.5rem .375rem .125rem;font-family:${MONO};font-size:.75rem}

/* Section headings: 24 to 36px, the demo's scale. */
.wf-text,.wf-text-image,.wf-cards,.wf-testimonials,.wf-gallery,.wf-video,.wf-form,.wf-cta{padding-block:clamp(2.5rem,6vw,4.5rem)}
.wf-text__heading,.wf-text-image__heading,.wf-cards__heading,.wf-gallery__heading,.wf-testimonials__heading,.wf-video__heading,.wf-form__heading,.wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(1.75rem, 1.2rem + 1.8vw, 2.5rem));line-height:1.15}
.wf-cards__head,.wf-gallery__head{margin-bottom:1.5rem}
.wf-testimonials__heading{margin-bottom:1.5rem}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{margin-top:.625rem;font-size:1rem}
.wf-text__body,.wf-text-image__body{font-size:1rem}
.wf-text--two-column .wf-text__heading,.wf-text--two-column .wf-text__body{padding-top:1.25rem;border-top:1px solid ${LINE}}
@media (max-width:899.98px){.wf-text--two-column .wf-text__body{padding-top:0;border-top:0}}
.wf-text__body--editorial{column-rule-color:${LINE}}
.wf-text__body--editorial>p:first-child::first-letter{color:var(--color-accent)}
.wf-text-image__art{background:var(--color-surface)}
.wf-text-image__shape--a{top:14%;left:8%;width:56%;height:14%;aspect-ratio:auto;border-radius:6px;background:var(--color-accent-fill);box-shadow:0 2.5rem 0 ${DOT},0 5rem 0 ${SOFT_LINE}}
.wf-text-image__shape--b{right:8%;bottom:10%;width:34%;height:34%;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg)}
.wf-text-image__shape--c{top:14%;right:8%;width:18%;height:14%;border:1px solid var(--color-border);border-bottom-width:2px;border-radius:5px;background:var(--color-bg)}

/* Cards: hairline boxes; boxed cards are little windows. */
.wf-cards__list{gap:.875rem}
.wf-cards .wf-cards__item{padding:1.25rem;border:1px solid ${LINE};border-radius:${R};background:var(--color-surface);box-shadow:${EDGE};transition:${MOVE}}
.wf-cards .wf-cards__item:hover{border-color:color-mix(in srgb,var(--color-accent-fill) 55%,var(--color-surface));box-shadow:${RING}}
.wf-cards__title{font-size:1.0625rem;line-height:1.3;letter-spacing:-.015em}
.wf-cards__text{margin-top:.375rem}
.wf-cards__img,.wf-cards--grid .wf-cards__img{margin:0 0 1rem;border:1px solid ${SOFT_LINE};border-radius:6px}
.wf-cards--boxed .wf-cards__item{border-radius:${R_WIN};box-shadow:${SHADOW}}
.wf-cards--boxed .wf-cards__item::before{content:"";flex:none;height:${BAR};margin:-1.25rem -1.25rem 1rem;border-bottom:1px solid ${SOFT_LINE};background:${DOTS}}
.wf-cards--boxed .wf-cards__item:hover{box-shadow:${RING},${SHADOW}}
.wf-cards--boxed .wf-cards__img{width:calc(100% + 2.5rem);max-width:none;margin:-1rem -1.25rem 1rem;border:0;border-bottom:1px solid ${SOFT_LINE};border-radius:0}
.wf-cards__link{display:inline-flex;align-items:center;gap:.5rem;align-self:flex-start;margin-top:auto;padding-top:1rem;font-size:.875rem;font-weight:500;text-decoration:none}
.wf-cards__link::after{content:"\\21B5";padding:0 .375rem;${KBD}}
.wf-cards__link:hover{text-decoration:underline}
.wf-cards--numbered .wf-cards__item{padding-left:1.25rem}
.wf-cards--numbered .wf-cards__item::before{position:static;display:block;width:fit-content;min-width:1.75rem;height:auto;margin-bottom:1rem;padding:.125rem .5rem;text-align:center;${KBD}}

/* Testimonials: the grid is hairline boxes, the spotlight a window over a list. */
.wf-testimonials__list{gap:.875rem}
.wf-testimonials .wf-testimonials__item{gap:1.25rem;padding:1.25rem;border:1px solid ${LINE};border-radius:${R};background:var(--color-surface);box-shadow:${EDGE}}
.wf-testimonials__quote{font-family:var(--font-body);font-size:1rem;font-weight:400;line-height:1.6;letter-spacing:0}
.wf-testimonials__avatar{width:2.25rem;height:2.25rem}
.wf-testimonials__name{font-size:.875rem}
.wf-testimonials__role{font-size:.8125rem}
.wf-testimonials--spotlight .wf-testimonials__list{gap:.625rem}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{max-width:none;padding:0 clamp(1.25rem,4vw,2rem) clamp(1.25rem,4vw,2rem);border-radius:${R_WIN};box-shadow:${SHADOW}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child::before{content:"";height:${BAR};margin:0 calc(-1 * clamp(1.25rem,4vw,2rem));border-bottom:1px solid ${SOFT_LINE};background:${DOTS}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-family:var(--font-heading);font-weight:var(--heading-weight);font-size:clamp(1.375rem,1rem + 1.6vw,2.125rem);line-height:1.3;letter-spacing:-.02em}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{content:none}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding-top:1.25rem;border-top:1px solid ${LINE}}

/* Gallery: framed pictures with monospace captions. */
.wf-gallery--grid .wf-gallery__list,.wf-gallery--carousel .wf-gallery__list{gap:.875rem}
.wf-gallery--masonry .wf-gallery__list{column-gap:.875rem}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:.875rem}
.wf-gallery__link{padding:.25rem;border:1px solid ${LINE};border-radius:${R};background:var(--color-surface);transition:${MOVE}}
.wf-gallery__link:hover{border-color:var(--color-accent);box-shadow:${RING}}
.wf-gallery__link:focus-visible{outline:2px solid var(--color-accent);outline-offset:2px}
.wf-gallery__img{border-radius:6px}
.wf-gallery__caption{font-family:${MONO};font-size:.75rem}
.wf-gallery__placeholder{border-color:var(--color-border);border-radius:${R}}
.wf-gallery__nav{border-color:var(--color-border);border-radius:8px;box-shadow:${SHADOW}}
.wf-lightbox{background:color-mix(in srgb,var(--color-bg) 96%,transparent);color:var(--color-text)}
.wf-lightbox::backdrop{background:color-mix(in srgb,var(--color-text) 34%,transparent)}
.wf-lightbox__img{border:1px solid ${LINE};border-radius:${R}}
.wf-lightbox__btn{border-color:var(--color-border);border-radius:8px;background:var(--color-surface);color:var(--color-text);font-size:1.5rem}
.wf-lightbox__btn:hover{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-lightbox__btn:focus-visible{outline:2px solid var(--color-accent)}

/* CTA: an indigo band, or a centred palette-like window. */
.wf-cta--banner{padding-block:clamp(2.5rem,6vw,4rem);background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:var(--color-surface);color:var(--color-text)}
.wf-cta--banner .wf-btn--secondary{background:transparent;color:inherit;box-shadow:inset 0 0 0 1px currentColor}
.wf-cta--banner .wf-btn--secondary:hover{background:color-mix(in srgb,var(--color-text) 24%,transparent)}
.wf-cta--banner :focus-visible{outline-color:var(--color-on-accent-fill)}
.wf-cta--centered .wf-cta__inner,.wf-cta--split .wf-cta__inner{width:calc(100% - 2 * ${GUT});max-width:62rem;padding:clamp(1.75rem,5vw,3rem);border:1px solid ${LINE};border-radius:14px;background:linear-gradient(90deg,var(--color-accent-fill),var(--color-accent-2)) 0 0/100% 2px no-repeat,var(--color-surface);box-shadow:${SHADOW};overflow:hidden}
.wf-cta .wf-cta__heading{line-height:1.15}

/* Video: a window. The bar sits above the picture, which keeps its 16:9. */
.wf-video__frame{aspect-ratio:auto;padding-top:calc(56.25% + ${BAR});border-color:${LINE};border-radius:${R_WIN};background:${DOTS},var(--color-surface);background-size:100% ${BAR},100% ${BAR},100% ${BAR},auto;background-repeat:no-repeat;box-shadow:${SHADOW}}
.wf-video__frame iframe,.wf-video__poster,.wf-video__preview{top:${BAR};height:calc(100% - ${BAR});border-top:1px solid ${SOFT_LINE}}
.wf-video__play{width:3.5rem;height:3.5rem;border-radius:12px;background:var(--color-accent-fill);color:var(--color-on-accent-fill)}

/* Form: a window with compact fields and an indigo focus ring. */
.wf-form__form{gap:1rem;max-width:34rem;padding:0 clamp(1.25rem,3vw,1.75rem) clamp(1.25rem,3vw,1.75rem);border:1px solid ${LINE};border-radius:${R_WIN};background:var(--color-surface);box-shadow:${SHADOW}}
.wf-form__form::before{content:"";height:${BAR};margin:0 calc(-1 * clamp(1.25rem,3vw,1.75rem));border-bottom:1px solid ${SOFT_LINE};background:${DOTS}}
.wf-form__row{gap:.375rem}
.wf-form__label{font-size:.8125rem;font-weight:500}
.wf-form__input{min-height:2.75rem;border-color:var(--color-border);border-radius:8px;background:var(--color-surface);transition:${MOVE}}
.wf-form__input:hover{border-color:var(--color-muted)}
.wf-form__input:focus-visible{outline:2px solid var(--color-accent);outline-offset:1px;border-color:var(--color-accent);box-shadow:${RING}}
.wf-form__form .wf-btn:focus-visible{outline:2px solid var(--color-accent);outline-offset:2px}
.wf-form__status:empty{display:none}
.wf-form__status:not(:empty){padding:.5rem .75rem;border:1px solid ${LINE};border-radius:8px;background:var(--color-bg);font-weight:500}

/* Footer: a hairline and small type, like the palette's hint row. */
.wf-footer{padding-block:2rem;background:var(--color-bg);border-top:1px solid ${LINE};font-size:.875rem}
.wf-footer__links a{color:var(--color-muted);font-weight:400}
.wf-footer__links a:hover{color:var(--color-text)}
.wf-footer--columns{padding-block:clamp(2.5rem,6vw,4rem)}
.wf-footer--columns .wf-footer__text{${H};font-size:clamp(1.25rem,1rem + 1vw,1.75rem)}

/* 404 and form-sent: a small window in the middle. */
main.wf-404{width:calc(100% - 2 * ${GUT});max-width:36rem;min-height:0;margin:auto;padding:0 1.5rem 2.5rem;overflow:hidden;border:1px solid ${LINE};border-radius:${R_WIN};background:var(--color-surface);box-shadow:${SHADOW}}
main.wf-404::before{content:"";align-self:stretch;height:${BAR};margin:0 -1.5rem .75rem;border-bottom:1px solid ${SOFT_LINE};background:${DOTS}}
main.wf-404 h1{${H};font-size:clamp(1.875rem,1.4rem + 2.2vw,2.75rem);line-height:1.15}
main.wf-404 a{display:inline-flex;align-items:center;min-height:2.75rem;padding:.625rem 1.125rem;border-radius:8px;background:var(--color-accent-fill);color:var(--color-on-accent-fill);font-weight:500;text-decoration:none;transition:${MOVE}}
main.wf-404 a:hover{background:color-mix(in srgb,var(--color-accent-fill) 86%,var(--color-text))}

/* The translucent bar, only where the browser can blur what is behind it. */
@supports (backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px)){
.wf-navbar{background:color-mix(in srgb,var(--color-bg) 85%,transparent);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
}
@media (min-width:768px){
.wf-hero--split .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.375rem, 5.75vw, 4.375rem))}
}
`;
