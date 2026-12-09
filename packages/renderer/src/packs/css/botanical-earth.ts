// Botanical Earth, ported from the Forme atlas demo (demos/botanical-earth.html): a herbarium
// on sage paper. Young Serif headings over Work Sans, olive pill buttons (the ghost one is an
// inset 1.5px olive ring), cards with the demo's leaf corner (28px 28px 120px 28px) and a
// soft green --shadow that lift 6px on hover, picture wells with the half-oval radius, and a
// hero plant drawn from the shape tiles inside a pale circle. Extras from the scope table:
// fibrous paper (SVG noise stretched into fibres, used as a mask over the ink colour), SVG
// leaf-sprig dividers under headings and above the footer, herbarium label tags for eyebrows
// and numbered cards, olive focus outlines.
// Accessibility: terracotta (--color-accent-2) and the raw olive (--color-accent-fill) are
// used for fills, borders and decorative shapes only; link and label text use --color-accent.

const OLIVE = "var(--color-accent-fill)";
const CLAY = "var(--color-accent-2)";
const LEAF_CARD = "28px 28px 120px 28px";
const LEAF_CARD_SM = "24px 24px 64px 24px";
const WELL = "50% 50% 50% 50% / 60% 60% 40% 40%";
const RING = "3px solid var(--color-accent)";
const LIFT = "transform var(--dur) var(--ease),box-shadow var(--dur) var(--ease),background-color var(--dur) var(--ease),color var(--dur) var(--ease)";
const H = "font-family:var(--font-heading);font-weight:400;letter-spacing:0;line-height:1.05;overflow-wrap:anywhere";

// Paper fibres: noise stretched along one axis, thresholded to thin strands; an alpha mask, so
// the colour comes from the layer that wears it.
const FIBRE_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E" +
  "%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.02 .9' numOctaves='3' seed='7' stitchTiles='stitch'/%3E" +
  "%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2.4 -1.05'/%3E%3C/filter%3E" +
  "%3Crect width='240' height='240' filter='url%28%23f%29'/%3E%3C/svg%3E";
const FIBRE = `url("${FIBRE_SVG}")`;

// A leaf sprig: a stem with paired leaves and a bud at each end (viewBox 120x20), drawn as a mask.
const SPRIG_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='20' viewBox='0 0 120 20'%3E" +
  "%3Cpath d='M2 10H118' stroke='black' stroke-width='1.6' fill='none'/%3E" +
  "%3Cpath d='M60 10C54 2 44 1 38 3C42 9 50 12 60 10Z M60 10C66 18 76 19 82 17C78 11 70 8 60 10Z' fill='black'/%3E" +
  "%3Cpath d='M34 10C30 4 24 3 19 4C22 9 28 11 34 10Z M86 10C90 16 96 17 101 16C98 11 92 9 86 10Z' fill='black'/%3E" +
  "%3Cpath d='M12 10C9 6 5 6 2 7C4 10 8 11 12 10Z M108 10C111 14 115 14 118 13C116 10 112 9 108 10Z' fill='black'/%3E%3C/svg%3E";
const SPRIG = `url("${SPRIG_SVG}")`;
const SPRIG_MASK = `-webkit-mask:${SPRIG} center/100% 100% no-repeat;mask:${SPRIG} center/100% 100% no-repeat`;
// The sprig under a heading.
const DIVIDER = `content:"";display:block;width:7.5rem;height:1.25rem;margin-top:.875rem;background:${OLIVE};${SPRIG_MASK}`;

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

/** The demo's .pc and .pot: surface plates with the leaf corner and soft green shadow. */
const PLATES = [".wf-cards--boxed .wf-cards__item", ".wf-cards--grid .wf-cards__item"];

const FOCUSABLE = ["a", "button", "summary", "input", "select", "textarea", ".wf-btn", ".wf-gallery__link", ".wf-form__input", ".wf-gallery__nav", ".wf-lightbox__btn", ".wf-navbar__toggle"];

export const CSS = `
body{position:relative;font-weight:400;line-height:1.65}
body::before{content:"";position:fixed;inset:0;z-index:50;pointer-events:none;background:var(--color-text);opacity:.03;-webkit-mask:${FIBRE};mask:${FIBRE}}
h1,h2,h3{${H}}
${FOCUSABLE.map((s) => `${s}:focus-visible`).join(",")}{outline:${RING};outline-offset:3px}
/* Herbarium label tag: a small paper label with a punched hole. */
.wf-eyebrow{position:relative;display:inline-block;padding:.2rem .75rem .2rem 1.5rem;border:1px solid var(--color-border);border-radius:4px 10px 10px 4px;background:var(--color-surface);color:var(--color-accent);font-size:.8125rem;font-weight:500;letter-spacing:.08em;text-transform:uppercase;line-height:1.5}
.wf-eyebrow::before{content:"";position:absolute;left:.5rem;top:50%;width:.45rem;height:.45rem;margin-top:-.225rem;border:1px solid var(--color-border);border-radius:50%;background:var(--color-bg)}
.wf-prose a{color:var(--color-accent);text-decoration-thickness:1.5px;text-underline-offset:.2em}
.wf-prose a:hover{text-decoration-thickness:3px}
.wf-prose strong{font-weight:600}

.wf-btn{min-height:3rem;padding:.8125rem 1.75rem;border-radius:999px;font-weight:500;font-size:1rem;letter-spacing:0;transition:${LIFT}}
.wf-btn--primary{background:${OLIVE};color:var(--color-on-accent-fill)}
.wf-btn--primary:hover{background:color-mix(in srgb,${OLIVE} 86%,var(--color-text));transform:translateY(-2px)}
.wf-btn--secondary{background:transparent;color:var(--color-accent);box-shadow:inset 0 0 0 1.5px var(--color-accent)}
.wf-btn--secondary:hover{background:color-mix(in srgb,${OLIVE} 12%,transparent);transform:translateY(-2px)}
.wf-btn:active{transform:translateY(0)}

.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
.wf-bg-accent-soft .wf-btn--primary{background:var(--color-text);color:var(--color-bg)}

.wf-navbar{background:transparent;border-bottom:0}
.wf-navbar__inner{min-height:4.75rem}
.wf-navbar__brand{font-family:var(--font-heading);font-size:1.5rem;font-weight:400;letter-spacing:0;color:var(--color-accent)}
.wf-navbar__links{gap:1.625rem}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{margin:0;padding:.25rem 0;color:var(--color-text);font-size:.9375rem;text-decoration:none;text-underline-offset:.35em;text-decoration-thickness:1.5px}
.wf-navbar__links a:hover{color:var(--color-accent);text-decoration:underline}
.wf-navbar__links a[aria-current="page"]{color:var(--color-accent);text-decoration:underline}
.wf-navbar__toggle{min-height:2.75rem;padding:.5rem 1.125rem;border:1.5px solid var(--color-accent);border-radius:999px;background:transparent;color:var(--color-accent);font-weight:500;transition:${LIFT}}
.wf-navbar__menu[open] .wf-navbar__toggle{background:${OLIVE};color:var(--color-on-accent-fill)}
.wf-navbar__panel{padding-top:1rem;padding-bottom:1.5rem;background:var(--color-surface);border-bottom:0;border-radius:0 0 28px 28px;box-shadow:${"var(--shadow)"}}
.wf-navbar__panel-links{display:grid;gap:.25rem;margin:0 0 1rem}
.wf-navbar__panel-links a{display:block;padding:.75rem .25rem;border-bottom:1px solid var(--color-border);font-family:var(--font-heading);font-size:1.25rem;text-decoration:none}
.wf-navbar__panel-links a[aria-current="page"]{color:var(--color-accent)}
@media (min-width:768px){
.wf-navbar__cta{min-height:2.75rem;padding:.5rem 1.25rem}
}

.wf-hero{padding-block:clamp(2rem,5vw,3.5rem)}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.5rem, 1rem + 6vw, 5.25rem));line-height:1.05}
.wf-hero__subtitle{max-width:36ch;margin-top:1.125rem;color:var(--color-muted)}
.wf-hero--centered .wf-hero__subtitle{margin-inline:auto}
.wf-hero__actions{margin-top:1.75rem}
.wf-hero__img,.wf-text-image__img{border-radius:${LEAF_CARD_SM};box-shadow:var(--shadow)}
@media (min-width:640px){.wf-hero__img,.wf-text-image__img{border-radius:${LEAF_CARD}}}
.wf-hero--fullbleed .wf-hero__img{border-radius:0;box-shadow:none}
/* The demo's plant in a pale circle, from the four shape tiles: three leaves and the terracotta pot. */
.wf-hero__art{align-self:center;justify-self:center;width:100%;max-width:30rem;height:auto;aspect-ratio:1;border-radius:50%;background:var(--color-accent-soft);box-shadow:none}
.wf-hero__shape{background:transparent;overflow:visible}
.wf-hero__shape::before,.wf-hero__shape::after{content:"";position:absolute;inset:auto;border-radius:0;background:none}
.wf-hero__shape--a::before{inset:22% 6% 4% 22%;border-radius:0 100% 0 100%;background:${OLIVE};transform:none}
.wf-hero__shape--b::before{inset:22% 22% 4% 6%;border-radius:100% 0 100% 0;background:color-mix(in srgb,${OLIVE} 78%,var(--color-bg));transform:none}
.wf-hero__shape--c::before{inset:14% 6% 10% 22%;border-radius:0 100% 0 100%;background:color-mix(in srgb,${OLIVE} 78%,var(--color-bg))}
.wf-hero__shape--c::after{inset:auto}
.wf-hero__shape--d::before{inset:6% 22% 10% 22%;border-radius:0;background:${CLAY};clip-path:polygon(0 0,100% 0,84% 100%,16% 100%);transform:none}
.wf-hero__shape--b{border-radius:0}
.wf-hero--fullbleed{overflow:clip;min-height:min(70vh,36rem);background:var(--color-bg);color:var(--color-text)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__title{color:var(--color-text)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__subtitle{color:var(--color-muted)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-eyebrow{color:var(--color-accent)}
.wf-hero--fullbleed:not(.wf-hero--with-image)::before{content:"";position:absolute;z-index:-1;right:-6rem;top:50%;width:min(34rem,90vw);aspect-ratio:1;margin-top:calc(min(34rem,90vw) / -2);border-radius:50%;background:var(--color-accent-soft)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary{background:${OLIVE};color:var(--color-on-accent-fill)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:color-mix(in srgb,${OLIVE} 86%,var(--color-text))}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--secondary{color:var(--color-accent)}
.wf-hero--fullbleed.wf-hero--with-image{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow{color:var(--color-accent)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary{color:var(--color-on-scrim);box-shadow:inset 0 0 0 1.5px var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial .wf-hero__masthead{border-top:3px double var(--color-accent)}
.wf-hero--editorial .wf-hero__deck>*+*{border-left-color:var(--color-border)}
.wf-hero__caption{color:var(--color-muted)}

${SECTION_HEADINGS.join(",")}{${H};font-size:calc(var(--heading-scale) * clamp(1.875rem, 1.2rem + 2.2vw, 3rem))}
${SECTION_HEADINGS.map((s) => `${s}::after`).join(",")}{${DIVIDER}}
.wf-cta__heading::after{margin-inline:auto}
.wf-cards__head,.wf-gallery__head,.wf-video__head{margin-bottom:1.75rem}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:var(--color-muted)}
.wf-text__body--editorial>p:first-child::first-letter{margin:.04em .12em 0 0;color:var(--color-accent);font-size:3.6em;line-height:.85}
.wf-text-image__link{color:var(--color-accent);font-weight:500}
.wf-text-image__shape--a{background:var(--color-accent-soft);border-radius:${WELL}}
.wf-text-image__shape--b{background:${CLAY};border-radius:${WELL};opacity:.85}
.wf-text-image__shape--c{background:${OLIVE};border-radius:0 100% 0 100%}

${PLATES.join(",")}{padding:1.375rem 1.375rem 1.625rem;border:0;border-radius:${LEAF_CARD_SM};background:var(--color-surface);box-shadow:var(--shadow);transition:${LIFT}}
@media (min-width:640px){${PLATES.join(",")}{border-radius:${LEAF_CARD}}}
.wf-cards__list,.wf-testimonials__list{gap:clamp(1.25rem,3vw,1.5rem)}
.wf-cards__item:hover{transform:translateY(-6px)}
.wf-cards__title{${H};font-size:1.5rem}
.wf-cards__text{margin-top:.25rem;color:var(--color-muted);font-size:.9375rem}
.wf-cards__link{color:var(--color-accent);font-weight:500}
.wf-cards__img{width:100%;margin:0 0 1rem;border-radius:${WELL};box-shadow:none}
/* Specimen cards: a tag with the specimen number replaces the plain disc. */
.wf-cards--numbered .wf-cards__item{padding:.25rem 0 .25rem 4.5rem;background:transparent;box-shadow:none;border-radius:0}
.wf-cards--numbered .wf-cards__item:hover{transform:none}
.wf-cards--numbered .wf-cards__item::before{width:3.25rem;height:3.25rem;border:1.5px solid var(--color-accent);border-radius:4px 18px 18px 4px;background:var(--color-surface);color:var(--color-accent);font-family:var(--font-heading);font-weight:400;box-shadow:var(--shadow)}

.wf-testimonials__item{position:relative}
.wf-testimonials--grid .wf-testimonials__item{padding:1.5rem 1.5rem 1.625rem;border-radius:${LEAF_CARD_SM};background:var(--color-surface);box-shadow:var(--shadow)}
@media (min-width:640px){.wf-testimonials--grid .wf-testimonials__item{border-radius:${LEAF_CARD}}}
.wf-testimonials__quote{font-weight:400;font-style:normal;font-size:1.3125rem;letter-spacing:0}
.wf-testimonials__avatar{border:2px solid var(--color-surface);box-shadow:0 0 0 1.5px ${OLIVE}}
.wf-testimonials__name{font-weight:600}
.wf-testimonials__role{color:var(--color-muted)}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{${H};line-height:1.2}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{color:var(--color-accent)}

.wf-gallery__link{border-radius:var(--radius);box-shadow:var(--shadow);transition:${LIFT}}
.wf-gallery__link:hover{transform:translateY(-4px)}
.wf-gallery__img{border-radius:var(--radius)}
.wf-gallery__caption{color:var(--color-muted)}
.wf-gallery__placeholder{border-radius:var(--radius);background:var(--color-accent-soft)}
.wf-gallery__nav{width:3rem;height:3rem;border:1.5px solid var(--color-accent);border-radius:50%;background:var(--color-surface);color:var(--color-accent);box-shadow:var(--shadow);transition:${LIFT}}
.wf-gallery__nav:hover{transform:translateY(-2px)}
/* The lightbox: dark olive-black paper, the picture in a framed plate, round olive controls. */
.wf-lightbox{background:var(--color-scrim);color:var(--color-on-scrim);font-family:var(--font-body)}
.wf-lightbox__img{border-radius:${LEAF_CARD_SM};box-shadow:0 12px 40px rgba(0,0,0,.5)}
.wf-lightbox__btn{width:3rem;height:3rem;border:1.5px solid var(--color-on-scrim);border-radius:50%;background:rgba(0,0,0,.35);color:var(--color-on-scrim);transition:${LIFT}}
.wf-lightbox__btn:hover{background:rgba(255,255,255,.18);transform:translateY(-2px)}
.wf-lightbox__btn:focus-visible,.wf-lightbox :focus-visible{outline:3px solid var(--color-on-scrim);outline-offset:3px}

.wf-cta--banner{background:var(--color-bg);color:var(--color-text)}
.wf-cta--banner .wf-cta__inner{width:calc(100% - 2 * clamp(1.25rem,5vw,3rem));max-width:calc(74rem - 2 * clamp(1.25rem,5vw,3rem));grid-template-columns:minmax(0,1fr);padding:clamp(1.75rem,4vw,3rem);border-radius:${LEAF_CARD_SM};background:var(--color-surface);box-shadow:var(--shadow)}
@media (min-width:640px){.wf-cta--banner .wf-cta__inner{border-radius:${LEAF_CARD}}}
@media (min-width:900px){.wf-cta--banner .wf-cta__inner{grid-template-columns:minmax(0,1fr) auto}}
.wf-cta--split .wf-cta__inner{padding:clamp(1.5rem,4vw,2.25rem);border-radius:var(--radius);background:var(--color-surface);box-shadow:var(--shadow)}

.wf-video__frame{border-radius:${LEAF_CARD_SM};box-shadow:var(--shadow)}
@media (min-width:640px){.wf-video__frame{border-radius:${LEAF_CARD}}}
.wf-video__poster,.wf-video__preview{border-radius:inherit}
.wf-video__play{width:4.5rem;height:4.5rem;border:0;background:${OLIVE};color:var(--color-on-accent-fill);box-shadow:var(--shadow);transition:${LIFT}}
.wf-video__frame:hover .wf-video__play{transform:translateY(-2px)}
.wf-video__note{color:var(--color-muted)}
.wf-video__poster ~ .wf-video__preview{background:linear-gradient(to top,rgba(0,0,0,.72),transparent 70%)}
.wf-video__poster ~ .wf-video__preview .wf-video__note{color:var(--color-on-scrim)}

.wf-form__form{gap:1.25rem}
.wf-form--split .wf-form__form{padding:1.75rem;border-radius:${LEAF_CARD_SM};background:var(--color-surface);box-shadow:var(--shadow)}
.wf-form__label{color:var(--color-text);font-weight:500}
.wf-form__input{min-height:3rem;padding:.75rem 1rem;border:1.5px solid var(--color-muted);border-radius:var(--radius);background:var(--color-surface);color:var(--color-text);transition:${LIFT}}
.wf-form--split .wf-form__input{background:var(--color-bg)}
.wf-form__textarea{min-height:9rem}
.wf-form__input::placeholder{color:var(--color-muted);opacity:1}
.wf-form__input:focus-visible{outline:${RING};outline-offset:2px;border-color:var(--color-accent)}
.wf-form__status:not(:empty){padding:.875rem 1.125rem;border:1px solid var(--color-border);border-left:5px solid ${OLIVE};border-radius:var(--radius);background:var(--color-surface);box-shadow:var(--shadow);font-weight:500}

.wf-footer{position:relative;padding-top:calc(clamp(2.5rem,6vw,4rem) + .75rem);background:var(--color-surface);color:var(--color-muted)}
.wf-footer::before{content:"";position:absolute;left:50%;top:1.25rem;width:9rem;height:1.5rem;margin-left:-4.5rem;background:${OLIVE};${SPRIG_MASK}}
.wf-footer__links a{color:var(--color-text);font-weight:500;text-decoration-thickness:1px;text-underline-offset:.25em}
.wf-footer__links a:hover{color:var(--color-accent);text-decoration:underline;text-decoration-thickness:2px}
.wf-footer__links a[aria-current="page"]{color:var(--color-accent);text-decoration:underline}
.wf-footer--columns .wf-footer__text{${H};color:var(--color-text)}

/* The 404 and form-sent CSS comes after the pack, hence main.wf-404. */
main.wf-404 h1{${H}}
main.wf-404 a{padding:.8125rem 1.75rem;border-radius:999px;background:${OLIVE};color:var(--color-on-accent-fill);font-weight:500;text-decoration:none;transition:${LIFT}}
main.wf-404 a:hover{transform:translateY(-2px)}
`;
