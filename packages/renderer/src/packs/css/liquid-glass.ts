// Liquid Glass, ported from the Forme atlas demo (demos/liquid-glass.html):
// a deep navy page with four large soft colour orbs fixed behind the content
// (accent, accent-2, x1, x2), every block of content on a frosted glass panel
// (white 10% fill, 24px blur with 160% saturation, 1px white 28% edge, inner
// top highlight, 28px radius), a floating glass pill for the navbar, pill
// buttons with the orange-to-pink gradient, and slow, soft easing.
// Colours only through theme variables, plus white/black rgba for glass.
// Every backdrop-filter sits in the @supports block at the end; outside it the
// panels are the opaque --color-surface, so text stays legible without blur.

const EDGE = "rgba(255,255,255,.28)"; // the demo's glass border
const HAIR = "rgba(255,255,255,.12)"; // the demo's row divider
const FILL = "rgba(255,255,255,.12)"; // the demo's ghost button / switch track
const PILL = "999px";
const R_IN = "calc(var(--radius) - 8px)"; // pictures and fields inside a 28px panel
const GUT = "clamp(1.25rem,5vw,3rem)"; // = .wf-container padding, so panels line up with the content
const PAD = "clamp(1.75rem,4vw,3.5rem) clamp(1.25rem,4vw,2.75rem)"; // demo hero: 56px 44px
// Muted text sits on glass over moving orbs, so it is lifted toward the text colour.
const MUTED = "color-mix(in srgb,var(--color-muted) 55%,var(--color-text))";
const GRAD = "linear-gradient(135deg,var(--color-accent-fill),var(--color-x1))";
const GLOW = "0 10px 30px color-mix(in srgb,var(--color-accent-fill) 45%,transparent)";
const MOVE = "transform var(--dur) var(--ease),filter var(--dur) var(--ease),box-shadow var(--dur) var(--ease),background-color var(--dur) var(--ease),border-color var(--dur) var(--ease),color var(--dur) var(--ease)";
const H = "font-family:var(--font-heading);font-weight:var(--heading-weight);letter-spacing:-.02em";
const GRAD_TEXT = `background:linear-gradient(90deg,var(--color-accent-fill),var(--color-x1));-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none`;

/** Content panels. Opaque surface here; the glass itself is in the @supports block. */
const PANELS = [
  ".wf-hero--split .wf-hero__inner",
  ".wf-hero--centered .wf-hero__inner",
  ".wf-hero--editorial .wf-hero__inner",
  ".wf-hero--fullbleed .wf-hero__content",
  ".wf-text__inner",
  ".wf-text-image__inner",
  ".wf-cards__item",
  ".wf-testimonials__item",
  ".wf-cta--centered .wf-cta__inner",
  ".wf-cta--split .wf-cta__inner",
  ".wf-video__inner",
  ".wf-form__inner",
  ".wf-footer__inner",
  ".wf-navbar__inner::before",
  "main.wf-404",
].join(",");
/** Panels that are a .wf-container: inset by the container gutter so they never touch the screen edge. */
const BOXES = [
  ".wf-hero--split .wf-hero__inner",
  ".wf-hero--centered .wf-hero__inner",
  ".wf-hero--editorial .wf-hero__inner",
  ".wf-text__inner",
  ".wf-text-image__inner",
  ".wf-cta--centered .wf-cta__inner",
  ".wf-cta--split .wf-cta__inner",
  ".wf-video__inner",
  ".wf-form__inner",
  ".wf-footer__inner",
].join(",");
/** Panels that hover-lift 4px (dna: "the panel lifts 4px"). */
const LIFT = [".wf-hero--centered .wf-hero__inner", ".wf-cards__item", ".wf-testimonials__item"].join(",");

// The four orbs. Positions and sizes follow the demo's .orbs i boxes, as soft radial gradients.
const orb = (color: string, r: string, x: string, y: string) =>
  `radial-gradient(circle ${r} at ${x} ${y},color-mix(in srgb,${color} 90%,transparent),color-mix(in srgb,${color} 35%,transparent) 45%,transparent)`;
const ORBS_TOP = [
  orb("var(--color-accent-fill)", "30vmax", "6vmax", "4vmax"),
  orb("var(--color-accent-2)", "26vmax", "calc(100% - 14vmax)", "26vmax"),
  "radial-gradient(900px 600px at 80% 10%,color-mix(in srgb,var(--color-x2) 32%,transparent),transparent 60%)",
].join(",");
const ORBS_BOTTOM = [
  orb("var(--color-x1)", "20vmax", "42vmax", "calc(100% - 3vmax)"),
  orb("var(--color-x2)", "16vmax", "calc(100% - 33vmax)", "calc(100% - 7vmax)"),
].join(",");

export const CSS = `
body{font-size:1.0625rem;line-height:1.6}
body::before,body::after{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:.72;animation:wf-lg-drift 24s ease-in-out infinite alternate}
body::before{background:${ORBS_TOP}}
body::after{background:${ORBS_BOTTOM};animation-duration:30s;animation-direction:alternate-reverse}
@keyframes wf-lg-drift{to{transform:translate(4vmax,3vmax) scale(1.08)}}
h1,h2,h3{${H};line-height:1.08;text-shadow:0 1px 14px rgba(0,0,0,.28)}
:focus-visible{outline:2px solid var(--color-accent-2);outline-offset:3px}
::selection{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}

/* Glass panels: shared box, edge, shadow (the demo's .glass). */
${PANELS}{background:var(--color-surface);border:1px solid ${EDGE};border-radius:var(--radius);box-shadow:var(--shadow)}
${BOXES}{width:calc(100% - 2 * ${GUT});max-width:68rem;padding:${PAD}}
${LIFT}{transition:${MOVE}}
${LIFT.split(",").map((s) => `${s}:hover`).join(",")}{transform:translateY(-4px);border-color:rgba(255,255,255,.42)}

/* The demo's .pill: a small glass capsule with an accent-2 dot. */
.wf-eyebrow{display:inline-flex;align-items:center;gap:.5rem;width:fit-content;max-width:100%;padding:.375rem .875rem;border:1px solid ${EDGE};border-radius:${PILL};background:${FILL};color:${MUTED};font-size:.875rem;font-weight:500;line-height:1.3}
.wf-eyebrow::before{content:"";flex:none;width:8px;height:8px;border-radius:50%;background:var(--color-accent-2)}

/* Buttons: gradient pill with a warm glow; ghost glass pill. Lift on hover, press on active. */
.wf-btn{min-height:3rem;padding:.875rem 1.625rem;border:1px solid transparent;border-radius:${PILL};font-family:var(--font-body);font-weight:600;font-size:1rem;transition:${MOVE}}
.wf-btn:hover{transform:translateY(-3px)}
.wf-btn:active{transform:scale(.97)}
.wf-btn--primary,.wf-btn--primary:hover{background:${GRAD};color:var(--color-on-accent-fill);box-shadow:${GLOW}}
.wf-btn--primary:hover{filter:brightness(1.08)}
.wf-btn--secondary{background:${FILL};border-color:rgba(255,255,255,.3);color:var(--color-text);box-shadow:none}
.wf-btn--secondary:hover{background:rgba(255,255,255,.2);border-color:rgba(255,255,255,.45)}

.wf-prose a{color:var(--color-accent);text-underline-offset:.22em;transition:${MOVE}}
.wf-prose a:hover{color:var(--color-text)}
.wf-prose strong{font-weight:600;color:var(--color-text)}

.wf-bg-surface{background:linear-gradient(rgba(255,255,255,.04),rgba(255,255,255,.04));border-block:1px solid rgba(255,255,255,.08)}
.wf-bg-accent-soft{background:radial-gradient(ellipse 70% 60% at 50% 0%,color-mix(in srgb,var(--color-accent-fill) 22%,transparent),transparent 70%)}

/* Navbar: a floating glass pill. Its glass is a ::before layer, so the mobile panel can blur the page itself. */
.wf-navbar{padding:clamp(.75rem,2vw,1.125rem) 0 0;background:transparent;border-bottom:0}
.wf-navbar__inner{position:relative;width:calc(100% - 2 * clamp(.75rem,3vw,2rem));max-width:70rem;min-height:3.75rem;padding:.4375rem .4375rem .4375rem 1.5rem}
.wf-navbar__inner::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:${PILL}}
.wf-navbar__brand{${H};font-size:1.25rem}
.wf-navbar__links{gap:.25rem}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{margin:0;padding:.5rem 1rem;border-radius:${PILL};color:${MUTED};font-size:.9375rem;font-weight:500;transition:${MOVE}}
.wf-navbar__links a:hover{background:${FILL};color:var(--color-text)}
.wf-navbar__links a[aria-current="page"]{background:rgba(255,255,255,.2);color:var(--color-text);text-decoration:none}
.wf-navbar__toggle{min-height:2.75rem;padding:.5rem 1rem;border:1px solid rgba(255,255,255,.3);border-radius:${PILL};background:${FILL};color:var(--color-text);transition:${MOVE}}
.wf-navbar__menu[open] .wf-navbar__toggle{background:rgba(255,255,255,.22)}
.wf-navbar__panel{top:calc(100% + .625rem);padding:.75rem 1.25rem 1.25rem;background:var(--color-surface);border:1px solid ${EDGE};border-radius:var(--radius);box-shadow:var(--shadow)}
.wf-navbar__panel-links a{${H};padding:.875rem .25rem;border-bottom:1px solid ${HAIR};color:var(--color-text);font-size:1.375rem}
.wf-navbar__panel-links a[aria-current="page"]{color:var(--color-accent)}
.wf-navbar__panel .wf-btn{margin-top:.25rem}
@media (min-width:768px){
.wf-navbar__cta{min-height:2.875rem;padding:.625rem 1.375rem;font-size:.9375rem}
.wf-navbar--centered .wf-navbar__inner{min-height:3.75rem}
.wf-navbar--centered .wf-navbar__brand{font-size:1.375rem}
}

/* Hero: content on one large glass panel, like the demo's centred card. */
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.5rem, 1.3rem + 4.4vw, 4.75rem));line-height:1.04;letter-spacing:-.02em}
.wf-hero__eyebrow{margin-bottom:0}
.wf-hero__content>.wf-hero__eyebrow+.wf-hero__title{margin-top:1.25rem}
.wf-hero__subtitle{color:${MUTED};font-size:1.125rem;line-height:1.6}
.wf-hero__actions{gap:.75rem;margin-top:1.75rem}
.wf-hero__img,.wf-hero__art{border-radius:${R_IN}}
.wf-hero__art{background:var(--color-bg)}
.wf-hero__shape--a{background:color-mix(in srgb,var(--color-x2) 40%,var(--color-bg))}
.wf-hero__shape--a::before{background:${GRAD}}
.wf-hero__shape--b{background:var(--color-accent-2)}
.wf-hero__shape--c::before{background:var(--color-x2)}
.wf-hero__shape--c::after{background:var(--color-x1)}
.wf-hero__shape--d::before{background:var(--color-text)}
.wf-hero--split .wf-hero__inner{gap:clamp(1.5rem,4vw,3rem)}
.wf-hero--centered .wf-hero__inner{max-width:55rem;padding-block:clamp(2.25rem,5vw,3.5rem)}
.wf-hero--centered .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.875rem, 1rem + 6vw, 5.75rem));line-height:1.02}
.wf-hero--centered .wf-hero__subtitle{max-width:35rem}
.wf-hero--fullbleed{align-items:center;min-height:min(80vh,44rem);background:radial-gradient(ellipse 60% 70% at 80% 30%,color-mix(in srgb,var(--color-accent-2) 30%,transparent),transparent 70%),radial-gradient(ellipse 50% 60% at 15% 80%,color-mix(in srgb,var(--color-x2) 35%,transparent),transparent 70%);color:var(--color-text)}
.wf-hero--fullbleed.wf-hero--with-image{background:var(--color-bg);color:var(--color-text)}
.wf-hero--fullbleed .wf-hero__content{max-width:46rem;padding:${PAD}}
.wf-hero--fullbleed .wf-hero__subtitle{color:${MUTED}}
.wf-hero--fullbleed .wf-eyebrow{color:${MUTED}}
.wf-hero--fullbleed .wf-hero__media::after{background:linear-gradient(to top,var(--color-scrim),transparent 70%),linear-gradient(rgba(0,0,0,.4),rgba(0,0,0,.4))}
.wf-hero--fullbleed .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary{background:${GRAD};color:var(--color-on-accent-fill)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:${GRAD}}
.wf-hero--editorial .wf-hero__masthead{padding-top:0;border-top:0}
.wf-hero--editorial .wf-hero__masthead .wf-hero__eyebrow{margin-bottom:1.25rem}
.wf-hero--editorial .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.75rem, 1.3rem + 5.4vw, 5.75rem));line-height:1.02}
.wf-hero--editorial .wf-hero__deck>*+*{border-left-color:${HAIR}}
.wf-hero--editorial .wf-hero__deck>:only-child.wf-hero__subtitle{column-rule-color:${HAIR}}
.wf-hero__caption{color:${MUTED}}
@media (min-width:900px){
.wf-hero--split .wf-hero__inner{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)}
.wf-hero--split .wf-hero__media{aspect-ratio:4/5}
}

/* Section headings: Sora 600 on the navy ground; intros in lifted muted. */
.wf-text__heading,.wf-text-image__heading,.wf-cards__heading,.wf-gallery__heading,.wf-testimonials__heading,.wf-video__heading,.wf-form__heading,.wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(1.875rem, 1.2rem + 2.4vw, 3.25rem));line-height:1.08;overflow-wrap:anywhere}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:${MUTED}}
.wf-cards__head,.wf-gallery__head{margin-bottom:clamp(1.75rem,4vw,2.75rem)}
.wf-text__body{color:var(--color-text)}
.wf-text__body--editorial>p:first-child::first-letter{${GRAD_TEXT};font-size:3.6em;line-height:.9}
.wf-text__body--editorial{column-rule-color:${HAIR}}
.wf-section.wf-hero:not(.wf-hero--fullbleed)+.wf-text{padding-top:0}

.wf-text-image__img,.wf-text-image__art{border-radius:${R_IN}}
.wf-text-image__art{background:var(--color-bg)}
.wf-text-image__shape--a{background:${GRAD}}
.wf-text-image__shape--b{background:linear-gradient(135deg,var(--color-accent-2),var(--color-x2))}
.wf-text-image__shape--c{background:var(--color-x1)}
.wf-text-image__body{color:var(--color-text)}

/* Cards: each one a glass card (the demo's .card, 26px padding, 18px title). */
.wf-cards__list{gap:clamp(1rem,2vw,1.25rem)}
.wf-cards__item,.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item{padding:1.625rem;border-top:1px solid ${EDGE}}
.wf-cards__title{font-size:calc(var(--heading-scale) * 1.3125rem);line-height:1.2;overflow-wrap:anywhere}
.wf-cards__text{color:${MUTED}}
.wf-cards__img,.wf-cards--grid .wf-cards__img{aspect-ratio:4/3;margin:0 0 1.25rem;border-radius:${R_IN};background:var(--color-bg)}
.wf-cards--boxed .wf-cards__img{width:calc(100% + 3.25rem);margin:-1.625rem -1.625rem 1.25rem;border-radius:var(--radius) var(--radius) 0 0}
.wf-cards__link{align-self:flex-start;color:var(--color-accent);text-decoration:none;transition:${MOVE}}
.wf-cards__link::after{content:" \\2192"}
.wf-cards__link:hover{color:var(--color-text)}
.wf-cards--numbered .wf-cards__item{padding-left:1.625rem}
.wf-cards--numbered .wf-cards__item::before{position:static;width:2.75rem;height:2.75rem;margin-bottom:1.25rem;background:${GRAD};color:var(--color-on-accent-fill);font-size:1.0625rem;box-shadow:${GLOW}}

/* Testimonials: glass cards, avatars with a light ring. */
.wf-testimonials__list{gap:clamp(1rem,2vw,1.25rem)}
.wf-testimonials__item,.wf-testimonials--grid .wf-testimonials__item{padding:1.625rem;border-left:1px solid ${EDGE};border-radius:var(--radius)}
.wf-testimonials__quote{font-size:calc(var(--heading-scale) * 1.25rem);line-height:1.4;letter-spacing:-.01em}
.wf-testimonials__avatar{box-shadow:0 0 0 2px rgba(255,255,255,.35)}
.wf-testimonials__name{font-weight:600}
.wf-testimonials__role{color:${MUTED}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{padding:${PAD}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-size:calc(var(--heading-scale) * clamp(1.625rem, 1.1rem + 2vw, 2.5rem));line-height:1.25;letter-spacing:-.02em}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{${GRAD_TEXT};width:fit-content;height:.55em}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding-top:1.625rem;border-top:1px solid ${EDGE}}

/* Gallery: rounded pictures with a glass edge; they lift on hover. */
.wf-gallery--grid .wf-gallery__list,.wf-gallery--carousel .wf-gallery__list{gap:clamp(.75rem,2vw,1.25rem)}
.wf-gallery--masonry .wf-gallery__list{column-gap:clamp(.75rem,2vw,1.25rem)}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:clamp(.75rem,2vw,1.25rem)}
.wf-gallery__link{border:1px solid ${EDGE};border-radius:${R_IN};box-shadow:var(--shadow);transition:${MOVE}}
.wf-gallery__link:hover{transform:translateY(-4px);border-color:rgba(255,255,255,.45)}
.wf-gallery__link:focus-visible{outline:2px solid var(--color-accent-2);outline-offset:3px}
.wf-gallery__img{transition:transform var(--dur) var(--ease)}
.wf-gallery__link:hover .wf-gallery__img{transform:scale(1.03)}
.wf-gallery__caption{margin-top:.625rem;color:${MUTED};font-size:.9375rem}
.wf-gallery__placeholder{border:1px dashed ${EDGE};border-radius:${R_IN};background:${FILL}}
.wf-gallery--carousel .wf-gallery__list{padding-bottom:1.5rem}
.wf-gallery__nav{width:3rem;height:3rem;border:1px solid rgba(255,255,255,.3);background:var(--color-surface);color:var(--color-text);box-shadow:var(--shadow);transition:${MOVE}}
.wf-gallery__nav:hover{background:rgba(255,255,255,.24);transform:scale(1.06)}
.wf-gallery__nav:focus-visible{outline:2px solid var(--color-accent-2);outline-offset:2px}
.wf-lightbox{background:color-mix(in srgb,var(--color-bg) 90%,transparent);color:var(--color-text)}
.wf-lightbox::backdrop{background:color-mix(in srgb,var(--color-bg) 70%,transparent)}
.wf-lightbox__img{border-radius:${R_IN};box-shadow:var(--shadow)}
.wf-lightbox__caption{color:var(--color-text)}
.wf-lightbox__count{color:${MUTED};opacity:1}
.wf-lightbox__btn{width:3rem;height:3rem;border:1px solid rgba(255,255,255,.3);background:${FILL};color:var(--color-text);font-size:1.5rem;transition:${MOVE}}
.wf-lightbox__btn:hover{background:rgba(255,255,255,.24);transform:scale(1.06)}
.wf-lightbox__btn:focus-visible{outline:2px solid var(--color-accent-2);outline-offset:2px}

/* CTA: the banner is the demo's lens-lab gradient slab with dark type; the others are glass. */
.wf-cta--banner{padding-block:var(--space-section);background:transparent;color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-cta__inner{width:calc(100% - 2 * ${GUT});max-width:68rem;padding:${PAD};border-radius:var(--radius);background:linear-gradient(120deg,var(--color-accent-fill),var(--color-x1) 45%,var(--color-accent-2));box-shadow:var(--shadow)}
.wf-cta--banner .wf-cta__heading{text-shadow:none;overflow-wrap:anywhere}
.wf-cta--banner .wf-cta__text{color:inherit;font-weight:500}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:var(--color-on-accent-fill);color:var(--color-text);box-shadow:0 10px 30px rgba(0,0,0,.25)}
.wf-cta--banner .wf-btn--secondary{background:rgba(255,255,255,.22);border-color:rgba(255,255,255,.55);color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-btn--secondary:hover{background:rgba(255,255,255,.4)}
.wf-cta--banner .wf-btn:focus-visible{outline-color:var(--color-on-accent-fill)}
.wf-cta--centered .wf-cta__inner{max-width:55rem}

/* Video: glass panel around a rounded frame; gradient play button. */
.wf-video__frame{border:1px solid ${EDGE};border-radius:${R_IN};background:var(--color-bg)}
.wf-video__head{margin-bottom:clamp(1.25rem,3vw,2rem)}
.wf-video--contained .wf-video__inner{max-width:55rem}
.wf-video__play{width:4.5rem;height:4.5rem;background:${GRAD};color:var(--color-on-accent-fill);box-shadow:${GLOW};transition:${MOVE}}
.wf-video__frame:hover .wf-video__play{transform:scale(1.08)}
.wf-video__note{color:${MUTED}}
.wf-video__poster ~ .wf-video__preview .wf-video__note{color:var(--color-on-scrim)}

/* Form: one glass panel; fields are translucent wells with a cyan focus ring. */
.wf-form__label{color:${MUTED};font-size:.9375rem;font-weight:500}
.wf-form__input{min-height:3rem;padding:.75rem 1rem;border:1px solid ${EDGE};border-radius:1rem;background:rgba(255,255,255,.08);color:var(--color-text);transition:${MOVE}}
.wf-form__textarea{min-height:8.5rem}
.wf-form__input::placeholder{color:${MUTED}}
.wf-form__input:hover{border-color:rgba(255,255,255,.45)}
.wf-form__input:focus-visible{outline:2px solid var(--color-accent-2);outline-offset:2px;border-color:rgba(255,255,255,.5);background:rgba(255,255,255,.12)}
.wf-form__form .wf-btn:focus-visible{outline:2px solid var(--color-accent-2);outline-offset:3px}
.wf-form__form .wf-btn:disabled{opacity:.7;transform:none}
.wf-form__status:not(:empty){display:inline-flex;align-items:center;gap:.5rem;width:fit-content;padding:.5rem 1rem;border:1px solid ${EDGE};border-radius:${PILL};background:${FILL};color:var(--color-text)}
.wf-form__status:not(:empty)::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--color-accent-2)}
.wf-form--simple .wf-form__inner{max-width:44rem}

/* Footer: a glass panel at the bottom, like the demo's dock. */
.wf-footer{padding-block:clamp(1.5rem,4vw,2.5rem) clamp(1.25rem,3vw,2rem);background:transparent;color:${MUTED}}
.wf-footer__inner{padding:clamp(1.25rem,3vw,1.75rem) clamp(1.25rem,4vw,2.25rem)}
.wf-footer__links a{padding:.25rem 0;color:var(--color-text);font-weight:500;text-decoration:none;transition:${MOVE}}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{color:var(--color-accent);text-decoration:none}
.wf-footer--columns .wf-footer__inner{padding:${PAD}}
.wf-footer--columns .wf-footer__text{${H};text-shadow:0 1px 14px rgba(0,0,0,.28)}

/* The 404 and form-sent CSS comes after the pack, hence main.wf-404: a centred glass card. */
main.wf-404{width:calc(100% - 2 * ${GUT});max-width:46rem;min-height:0;margin:auto;padding:${PAD};gap:1.5rem}
main.wf-404 h1{${H};font-size:clamp(2.5rem,1.4rem + 4vw,4.5rem);line-height:1.04}
main.wf-404 a{display:inline-flex;align-items:center;min-height:3rem;padding:.875rem 1.625rem;border-radius:${PILL};background:${GRAD};color:var(--color-on-accent-fill);font-weight:600;text-decoration:none;box-shadow:${GLOW};transition:${MOVE}}
main.wf-404 a:hover{transform:translateY(-3px);filter:brightness(1.08)}

/* Glass. Only where the browser can blur the backdrop; elsewhere the opaque surface above stays. */
@supports (backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px)){
${PANELS}{background:linear-gradient(rgba(255,255,255,.1),rgba(255,255,255,.1)),color-mix(in srgb,var(--color-bg) 35%,transparent);-webkit-backdrop-filter:blur(24px) saturate(160%);backdrop-filter:blur(24px) saturate(160%)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__content{background:linear-gradient(rgba(255,255,255,.08),rgba(255,255,255,.08)),color-mix(in srgb,var(--color-bg) 50%,transparent)}
.wf-navbar__panel{background:linear-gradient(rgba(255,255,255,.06),rgba(255,255,255,.06)),color-mix(in srgb,var(--color-bg) 78%,transparent);-webkit-backdrop-filter:blur(24px) saturate(160%);backdrop-filter:blur(24px) saturate(160%)}
.wf-gallery__nav{background:${FILL};-webkit-backdrop-filter:blur(24px) saturate(160%);backdrop-filter:blur(24px) saturate(160%)}
.wf-lightbox{background:color-mix(in srgb,var(--color-bg) 62%,transparent);-webkit-backdrop-filter:blur(24px) saturate(140%);backdrop-filter:blur(24px) saturate(140%)}
@media (max-width:767px){
${PANELS},.wf-navbar__panel,.wf-gallery__nav{-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%)}
}
}
`;
