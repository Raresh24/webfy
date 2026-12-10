// Aurora Gradient, ported from the Forme atlas demo (demos/aurora-gradient.html): a light lilac
// ground with three huge blurred colour fields (accent, accent-2, x1) drifting slowly behind
// airy, centred content; a 4% noise layer over everything; a floating white pill as navbar; pill
// badges; soft white cards (20px radius, violet soft shadow); pill buttons with a flowing
// violet-to-pink gradient (background-position shifts on hover); Outfit titles with -0.03em tracking.
// Colours only through theme variables, plus white/black rgba for the frosted plates.
// The aurora and the grain are fixed ::before/::after layers of <body> at z-index -1, so they stay
// behind all content (pointer-events:none). Text over the aurora sits on frosted white plates
// (hero content, cards, nav) or uses --color-text/--color-muted on a field that is at most 62%
// opaque; the raw inks (--color-accent-fill, --color-accent-2, --color-x1) are only fills, shadows
// and the gradient. Button gradients end in a darkened pink so white text keeps AA on both ends.
// Every backdrop-filter sits inside the @supports block at the end (opaque-ish plates before it).

const PILL = "999px";
const R_IN = "calc(var(--radius) - 6px)";
const GUT = "clamp(1.25rem,5vw,3rem)";
const PLATE = "rgba(255,255,255,.78)"; // the demo's .card fill
const PLATE_HI = "rgba(255,255,255,.7)"; // pillnav, badge
const LINE = "color-mix(in srgb,var(--color-text) 10%,transparent)"; // = dna border
const SOFT = "0 10px 40px color-mix(in srgb,var(--color-accent-fill) 14%,transparent)"; // = --shadow
const BTN_SHADOW = "0 8px 24px color-mix(in srgb,var(--color-accent-fill) 35%,transparent)";
// Gradient ends: violet and a darkened pink (white text >= 4.5:1 on both ends).
const G2 = "color-mix(in srgb,var(--color-accent-2) 66%,var(--color-text))";
const GRAD = `linear-gradient(110deg,var(--color-accent-fill),${G2},var(--color-accent-fill))`;
const GRAD_SIZE = "background-size:200% 100%;background-position:0 0";
const GRAD_HOVER = "background-position:100% 0";
const MOVE = "transform var(--dur) var(--ease),background-position .6s var(--ease),background-color var(--dur) var(--ease),box-shadow var(--dur) var(--ease),border-color var(--dur) var(--ease),color var(--dur) var(--ease)";
const H = "font-family:var(--font-heading);font-weight:var(--heading-weight);letter-spacing:-.03em";
// Muted copy is pulled toward the ink so it keeps AA over the washes and the grain.
const MUTED = "color-mix(in srgb,var(--color-muted) 70%,var(--color-text))";
const LINK = "color-mix(in srgb,var(--color-accent) 80%,var(--color-text))";
// Soft aurora text plate for copy that sits straight on the colour fields.
const NOISE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url%28%23n%29'/%3E%3C/svg%3E")`;

/** Frosted plates. */
const PLATES = [
  ".wf-cards__item",
  ".wf-testimonials__item",
  ".wf-form__inner",
  ".wf-video__inner",
  ".wf-footer__inner",
  ".wf-navbar__inner::before",
  "main.wf-404",
].join(",");
const LIFT = [".wf-cards__item", ".wf-testimonials__item"].join(",");

export const CSS = `
body{font-size:1.0625rem;line-height:1.6;overflow-x:clip}
/* The aurora: three radial colour fields (demo .au i, 60x44vmax at the top left, 52x40vmax right, 50x36vmax bottom). */
body::before{content:"";position:fixed;inset:-12vmax;z-index:-1;pointer-events:none;opacity:.26;filter:blur(60px);background:radial-gradient(ellipse 60vmax 44vmax at 18vmax 18vmax,var(--color-accent-fill) 0,transparent 72%),radial-gradient(ellipse 52vmax 40vmax at calc(100% - 16vmax) 26vmax,var(--color-accent-2) 0,transparent 72%),radial-gradient(ellipse 50vmax 36vmax at 52% calc(100% - 4vmax),var(--color-x1) 0,transparent 72%);animation:wf-au-drift 26s ease-in-out infinite alternate}
@keyframes wf-au-drift{to{transform:translate(5vmax,4vmax) scale(1.1) rotate(8deg)}}
/* 4% noise over the page: an SVG turbulence used as a mask over the text colour. */
body::after{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:.05;background:var(--color-text);-webkit-mask:${NOISE};mask:${NOISE}}
h1,h2,h3{${H};line-height:1.1;overflow-wrap:anywhere}
:focus-visible{outline:2px solid var(--color-accent);outline-offset:3px}
::selection{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-bg-surface{background:rgba(255,255,255,.5)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
.wf-prose a{color:${LINK};text-decoration:underline;text-underline-offset:.22em;transition:${MOVE}}
.wf-prose a:hover{color:var(--color-text)}
.wf-prose strong{font-weight:700;color:var(--color-text)}

/* Frosted plates: the demo's .card (white 78%, 20px radius, violet soft shadow). */
${PLATES}{background:${PLATE};border:1px solid ${LINE};border-radius:var(--radius);box-shadow:${SOFT}}
${LIFT}{transition:${MOVE}}
${LIFT.split(",").map((s) => `${s}:hover`).join(",")}{transform:translateY(-4px)}

/* The demo's .badge: a white pill with an accent dot. */
.wf-eyebrow{display:inline-flex;align-items:center;gap:.5rem;width:fit-content;max-width:100%;padding:.375rem .875rem;border-radius:${PILL};background:${PLATE_HI};color:var(--color-text);font-family:var(--font-body);font-size:.875rem;font-weight:500;letter-spacing:0;text-transform:none;line-height:1.3;box-shadow:0 4px 18px color-mix(in srgb,var(--color-accent-fill) 15%,transparent)}
.wf-eyebrow::before{content:"";flex:none;width:.5rem;height:.5rem;border-radius:50%;background:var(--color-accent-fill)}

/* Buttons: the demo's .btn: gradient that flows on hover, 2px lift. */
.wf-btn{min-height:3rem;padding:.875rem 1.5rem;border:1px solid transparent;border-radius:${PILL};font-family:var(--font-body);font-weight:600;font-size:1rem;transition:${MOVE}}
.wf-btn:hover,.wf-btn:focus-visible{transform:translateY(-2px)}
.wf-btn:active{transform:scale(.98)}
.wf-btn--primary,.wf-btn--primary:hover,.wf-btn--primary:focus-visible,.wf-btn--primary:active{background-image:${GRAD};${GRAD_SIZE};background-color:var(--color-accent-fill);color:var(--color-on-accent-fill);box-shadow:${BTN_SHADOW}}
.wf-btn--primary:hover,.wf-btn--primary:focus-visible{${GRAD_HOVER}}
.wf-btn--secondary{background:${PLATE};border-color:${LINE};color:var(--color-text);box-shadow:0 4px 18px color-mix(in srgb,var(--color-accent-fill) 12%,transparent)}
.wf-btn--secondary:hover,.wf-btn--secondary:focus-visible,.wf-btn--secondary:active{background:var(--color-surface);color:var(--color-text);border-color:var(--color-accent)}
.wf-btn:focus-visible{outline:2px solid var(--color-text);outline-offset:3px}

/* Navbar: a floating white pill (the demo's .pillnav). Its plate is a ::before so the mobile panel can blur the page itself. */
.wf-navbar{padding:clamp(.625rem,2vw,.875rem) 0 0;background:transparent;border-bottom:0}
.wf-navbar__inner{position:relative;width:calc(100% - 2 * clamp(.75rem,3vw,1.5rem));max-width:70rem;min-height:3.5rem;padding:.375rem .375rem .375rem 1.25rem}
.wf-navbar__inner::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:${PILL};background:${PLATE_HI};border:0;box-shadow:0 8px 30px color-mix(in srgb,var(--color-accent-fill) 15%,transparent)}
.wf-navbar__brand{${H};font-size:1.25rem;color:var(--color-text)}
.wf-navbar__links{gap:.25rem}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{margin:0;padding:.5rem 1rem;border-radius:${PILL};color:var(--color-text);font-size:.9375rem;font-weight:500;text-decoration:none;transition:${MOVE}}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{background:color-mix(in srgb,var(--color-accent-fill) 12%,transparent);color:var(--color-text);text-decoration:none}
.wf-navbar__toggle{min-height:2.75rem;padding:.5rem 1rem;border:1px solid ${LINE};border-radius:${PILL};background:${PLATE};color:var(--color-text);transition:${MOVE}}
.wf-navbar__menu[open] .wf-navbar__toggle{background:color-mix(in srgb,var(--color-accent-fill) 14%,var(--color-surface))}
.wf-navbar__panel{top:calc(100% + .625rem);padding:.75rem 1.25rem 1.25rem;background:var(--color-surface);border:1px solid ${LINE};border-radius:var(--radius);box-shadow:${SOFT}}
.wf-navbar__panel-links a{${H};padding:.875rem .25rem;border-bottom:1px solid ${LINE};color:var(--color-text);font-size:1.375rem}
.wf-navbar__panel-links a[aria-current="page"]{color:var(--color-accent)}
.wf-navbar__panel .wf-btn{margin-top:.25rem}
@media (min-width:768px){
.wf-navbar__cta{min-height:2.75rem;padding:.5rem 1.25rem;font-size:.9375rem}
}

/* Hero: centred, airy, straight on the aurora. Copy gets a soft white veil so it never loses contrast. */
.wf-hero{position:relative;overflow:clip}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.5rem, 1rem + 5.6vw, 6rem));line-height:1.1;letter-spacing:-.03em}
.wf-hero__eyebrow{margin-bottom:0}
.wf-hero__content>.wf-hero__eyebrow+.wf-hero__title{margin-top:1.25rem}
.wf-hero__subtitle{color:color-mix(in srgb,var(--color-muted) 55%,var(--color-text));font-size:1.1875rem;line-height:1.6}
.wf-hero__actions{gap:.75rem;margin-top:1.75rem}
.wf-hero__img,.wf-hero__art{border-radius:var(--radius);box-shadow:0 20px 60px color-mix(in srgb,var(--color-accent-fill) 20%,transparent)}
.wf-hero__art{background:rgba(255,255,255,.6)}
.wf-hero__shape--a{background:color-mix(in srgb,var(--color-x1) 45%,var(--color-surface))}
.wf-hero__shape--a::before{background:var(--color-accent-fill)}
.wf-hero__shape--b{background:var(--color-accent-2)}
.wf-hero__shape--c::before{background:var(--color-x1)}
.wf-hero__shape--c::after{background:var(--color-x2)}
.wf-hero__shape--d::before{background:var(--color-accent-fill)}
.wf-hero--centered .wf-hero__subtitle,.wf-hero--fullbleed .wf-hero__subtitle{max-width:38rem}
.wf-hero--fullbleed{align-items:center;min-height:min(86vh,46rem);background:transparent;color:var(--color-text)}
.wf-hero--fullbleed .wf-hero__content{max-width:56rem}
.wf-hero--fullbleed .wf-hero__title{color:var(--color-text)}
.wf-hero--fullbleed .wf-eyebrow{color:var(--color-text)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary{background-image:${GRAD};color:var(--color-on-accent-fill)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--secondary{color:var(--color-text)}
/* With an image: the base dark scrim stays (never weaken it), light type, light rings. */
.wf-hero--fullbleed.wf-hero--with-image{background:var(--color-text);color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__title{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--primary,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--primary:hover,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--primary:focus-visible,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--primary:active{color:var(--color-on-accent-fill)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary:hover,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary:focus-visible,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary:active{background:var(--color-surface);color:var(--color-text)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial .wf-hero__masthead{border-top-color:${LINE}}
.wf-hero--editorial .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.75rem, 1.3rem + 5.4vw, 5.75rem));line-height:1.1}
.wf-hero--editorial .wf-hero__deck>*+*{border-left-color:${LINE}}
.wf-hero--editorial .wf-hero__deck>:only-child.wf-hero__subtitle{column-rule-color:${LINE}}
.wf-hero__caption{color:${MUTED}}
@media (min-width:900px){
.wf-hero--split .wf-hero__media{aspect-ratio:4/5}
}

/* Section headings: Outfit 600, -0.03em; intros in muted. */
.wf-text__heading,.wf-text-image__heading,.wf-cards__heading,.wf-gallery__heading,.wf-testimonials__heading,.wf-video__heading,.wf-form__heading,.wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(2rem, 1.2rem + 2.6vw, 3.5rem));line-height:1.1;overflow-wrap:anywhere}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:${MUTED}}
.wf-cards__head,.wf-gallery__head{margin-bottom:clamp(1.75rem,4vw,2.75rem)}
.wf-text__body{color:var(--color-text)}
.wf-text__body--editorial>p:first-child::first-letter{background:${GRAD};-webkit-background-clip:text;background-clip:text;color:transparent;font-size:3.6em;line-height:.9}
.wf-text__body--editorial{column-rule-color:${LINE}}
.wf-text-image__img,.wf-text-image__art{border-radius:var(--radius)}
.wf-text-image__img{box-shadow:${SOFT}}
.wf-text-image__art{background:rgba(255,255,255,.6)}
.wf-text-image__shape--a{background:${GRAD}}
.wf-text-image__shape--b{background:linear-gradient(135deg,var(--color-accent-2),var(--color-x2))}
.wf-text-image__shape--c{background:var(--color-x1)}
.wf-text-image__body{color:var(--color-text)}

/* Cards: soft white cards, 26px padding (demo .card). Padding stays on the item; boxed images bleed with matching negative margins. */
.wf-cards__list{gap:clamp(1rem,2vw,1.125rem)}
.wf-cards__item,.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item{padding:1.625rem}
.wf-cards__title{font-size:calc(var(--heading-scale) * 1.375rem);line-height:1.2;overflow-wrap:anywhere}
.wf-cards__text{color:${MUTED}}
.wf-cards__img,.wf-cards--grid .wf-cards__img{aspect-ratio:4/3;margin:0 0 1.25rem;border-radius:${R_IN};background:var(--color-bg)}
.wf-cards--boxed .wf-cards__img{width:calc(100% + 3.25rem);max-width:none;margin:-1.625rem -1.625rem 1.25rem;border-radius:var(--radius) var(--radius) 0 0}
.wf-cards__link{align-self:flex-start;color:${LINK};font-weight:600;text-decoration:none;transition:${MOVE}}
.wf-cards__link::after{content:" \\2192"}
.wf-cards__link:hover{color:var(--color-text)}
.wf-cards--numbered .wf-cards__item::before{position:static;width:2.75rem;height:2.75rem;margin-bottom:1.25rem;background-image:${GRAD};${GRAD_SIZE};background-color:var(--color-accent-fill);color:var(--color-on-accent-fill);font-size:1.0625rem;box-shadow:${BTN_SHADOW}}

/* Testimonials. */
.wf-testimonials__list{gap:clamp(1rem,2vw,1.125rem)}
.wf-testimonials__item,.wf-testimonials--grid .wf-testimonials__item{padding:1.625rem;border-left:1px solid ${LINE}}
.wf-testimonials__quote{font-size:calc(var(--heading-scale) * 1.25rem);line-height:1.4;letter-spacing:-.01em}
.wf-testimonials__avatar{box-shadow:0 0 0 3px var(--color-surface),0 4px 18px color-mix(in srgb,var(--color-accent-fill) 25%,transparent)}
.wf-testimonials__name{font-weight:700}
.wf-testimonials__role{color:${MUTED}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{padding:clamp(1.75rem,4vw,2.5rem)}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-size:calc(var(--heading-scale) * clamp(1.625rem, 1.1rem + 2vw, 2.5rem));line-height:1.25;letter-spacing:-.02em}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{background:${GRAD};-webkit-background-clip:text;background-clip:text;color:transparent;width:fit-content;height:.55em}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding-top:1.625rem;border-top:1px solid ${LINE}}

/* Gallery: rounded pictures with a violet soft shadow; they lift on hover. Rings sit outside the link. */
.wf-gallery--grid .wf-gallery__list,.wf-gallery--carousel .wf-gallery__list{gap:clamp(.75rem,2vw,1.125rem)}
.wf-gallery--masonry .wf-gallery__list{column-gap:clamp(.75rem,2vw,1.125rem)}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:clamp(.75rem,2vw,1.125rem)}
.wf-gallery__link{border-radius:${R_IN};box-shadow:${SOFT};transition:${MOVE}}
.wf-gallery__link:hover{transform:translateY(-4px)}
.wf-gallery__link:focus-visible{outline:2px solid var(--color-accent);outline-offset:3px}
.wf-gallery__img{transition:transform var(--dur) var(--ease)}
.wf-gallery__link:hover .wf-gallery__img{transform:scale(1.03)}
.wf-gallery__caption{margin-top:.625rem;color:${MUTED};font-size:.9375rem}
.wf-gallery__placeholder{border:1px dashed ${LINE};border-radius:${R_IN};background:rgba(255,255,255,.5)}
.wf-gallery--carousel .wf-gallery__list{padding-bottom:1.5rem}
.wf-gallery__nav{width:3rem;height:3rem;border:1px solid ${LINE};background:${PLATE};color:var(--color-text);box-shadow:${SOFT};transition:${MOVE}}
.wf-gallery__nav:hover{background:var(--color-surface);transform:scale(1.06)}
.wf-gallery__nav:focus-visible{outline:2px solid var(--color-accent);outline-offset:2px}
.wf-lightbox{background:color-mix(in srgb,var(--color-bg) 94%,transparent);color:var(--color-text)}
.wf-lightbox::backdrop{background:color-mix(in srgb,var(--color-text) 55%,transparent)}
.wf-lightbox__img{border-radius:${R_IN};box-shadow:${SOFT}}
.wf-lightbox__caption{color:var(--color-text)}
.wf-lightbox__count{color:${MUTED};opacity:1}
.wf-lightbox__btn{width:3rem;height:3rem;border:1px solid ${LINE};background:${PLATE};color:var(--color-text);font-size:1.5rem;transition:${MOVE}}
.wf-lightbox__btn:hover{background:var(--color-surface);transform:scale(1.06)}
.wf-lightbox__btn:focus-visible{outline:2px solid var(--color-accent);outline-offset:2px}

/* CTA: the banner is a big gradient slab with white type; the others float on the aurora. */
.wf-cta--banner{padding-block:var(--space-section);background:transparent;color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-cta__inner{width:calc(100% - 2 * ${GUT});max-width:68rem;padding:clamp(2rem,5vw,3.5rem) clamp(1.25rem,4vw,3rem);border-radius:var(--radius);background:linear-gradient(120deg,var(--color-accent-fill),${G2});box-shadow:0 20px 60px color-mix(in srgb,var(--color-accent-fill) 30%,transparent)}
.wf-cta--banner .wf-cta__heading{color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-cta__text{color:inherit;font-weight:500}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover,.wf-cta--banner .wf-btn--primary:focus-visible{background:var(--color-surface);background-image:none;color:var(--color-text);box-shadow:0 8px 24px rgba(0,0,0,.2)}
.wf-cta--banner .wf-btn--secondary{background:rgba(0,0,0,.22);border-color:rgba(255,255,255,.7);color:var(--color-on-accent-fill);box-shadow:none}
.wf-cta--banner .wf-btn--secondary:hover,.wf-cta--banner .wf-btn--secondary:focus-visible{background:rgba(0,0,0,.32);color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-btn:focus-visible{outline-color:var(--color-on-accent-fill)}
.wf-cta--split .wf-cta__inner,.wf-cta--centered .wf-cta__inner{padding:clamp(1.75rem,4vw,3rem) clamp(1.25rem,4vw,2.5rem)}

/* Video: soft frame; gradient play button. */
.wf-video__frame{border-radius:var(--radius);background:var(--color-surface);box-shadow:0 20px 60px color-mix(in srgb,var(--color-accent-fill) 20%,transparent)}
.wf-video__inner{padding:clamp(1.25rem,3vw,2rem)}
.wf-video__head{margin-bottom:clamp(1.25rem,3vw,2rem)}
.wf-video__play{width:4.5rem;height:4.5rem;background-image:${GRAD};${GRAD_SIZE};background-color:var(--color-accent-fill);color:var(--color-on-accent-fill);box-shadow:${BTN_SHADOW};transition:${MOVE}}
.wf-video__frame:hover .wf-video__play{transform:scale(1.08);${GRAD_HOVER}}
.wf-video__note{color:${MUTED}}
.wf-video__poster ~ .wf-video__preview .wf-video__note{color:var(--color-on-scrim)}

/* Form: a white plate; fields are pill-ish white wells (the demo's .form). */
.wf-form__inner{padding:clamp(1.5rem,4vw,2.5rem)}
.wf-form__label{color:var(--color-text);font-size:.9375rem;font-weight:600}
.wf-form__input{min-height:3rem;padding:.75rem 1rem;border:1px solid ${LINE};border-radius:1rem;background:var(--color-surface);color:var(--color-text);transition:${MOVE}}
.wf-form__textarea{min-height:8.5rem}
.wf-form__input::placeholder{color:${MUTED}}
.wf-form__input:hover{border-color:var(--color-accent)}
.wf-form__input:focus-visible{outline:2px solid var(--color-accent);outline-offset:2px;border-color:var(--color-accent)}
.wf-form__form .wf-btn:focus-visible{outline:2px solid var(--color-text);outline-offset:3px}
.wf-form__form .wf-btn:disabled{opacity:.7;transform:none}
.wf-form__status:empty{display:none}
.wf-form__status:not(:empty){display:inline-flex;align-items:center;gap:.5rem;width:fit-content;padding:.5rem 1rem;border-radius:${PILL};background:var(--color-surface);box-shadow:0 4px 18px color-mix(in srgb,var(--color-accent-fill) 15%,transparent);color:var(--color-text)}
.wf-form__status:not(:empty)::before{content:"";width:.5rem;height:.5rem;border-radius:50%;background:var(--color-accent-fill)}

/* Footer: a soft white plate at the bottom. */
.wf-footer{padding-block:clamp(1.5rem,4vw,2.5rem) clamp(1.25rem,3vw,2rem);background:transparent;color:${MUTED}}
.wf-footer__inner{padding:clamp(1.25rem,3vw,1.75rem) clamp(1.25rem,4vw,2.25rem)}
.wf-footer__links a{padding:.25rem 0;color:var(--color-text);font-weight:500;text-decoration:none;transition:${MOVE}}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{color:var(--color-accent);text-decoration:underline}
.wf-footer--columns .wf-footer__inner{padding:clamp(1.75rem,4vw,2.5rem)}
.wf-footer--columns .wf-footer__text{${H}}

/* The 404 and form-sent CSS comes after the pack, hence main.wf-404: a centred soft card. */
main.wf-404{width:calc(100% - 2 * ${GUT});max-width:46rem;min-height:0;margin:auto;padding:clamp(1.75rem,4vw,3rem) clamp(1.25rem,4vw,2.5rem);gap:1.5rem}
main.wf-404 h1{${H};font-size:clamp(2.5rem,1.4rem + 4vw,4.5rem);line-height:1.1}
main.wf-404 a{display:inline-flex;align-items:center;min-height:3rem;padding:.875rem 1.5rem;border-radius:${PILL};background-image:${GRAD};${GRAD_SIZE};background-color:var(--color-accent-fill);color:var(--color-on-accent-fill);font-weight:600;text-decoration:none;box-shadow:${BTN_SHADOW};transition:${MOVE}}
main.wf-404 a:hover,main.wf-404 a:focus-visible{transform:translateY(-2px);${GRAD_HOVER}}
main.wf-404 a:focus-visible{outline:2px solid var(--color-text);outline-offset:3px}

/* Frosted glass. Only where the browser can blur the backdrop; elsewhere the plates above stay. */
@supports (backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px)){
${PLATES}{-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.wf-navbar__inner::before{-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.wf-navbar__panel{background:rgba(255,255,255,.92);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.wf-gallery__nav{-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
}
`;
