// Grainy Gradient, ported from the Forme atlas demo (demos/grainy-gradient.html): warm gradients
// (radial peach and violet blooms over a coral-to-violet linear sweep) under film grain, Instrument
// Serif display type at -0.01em, white pill buttons with a springy lift, a frosted ghost button,
// 24px radius, soft coral shadow, gradient cards with white type at the bottom.
// Colours only through theme variables, plus white/black rgba. The page itself is cream with faint
// warm radial washes (fixed ::before); a fixed grain layer (::after of <body>, an feTurbulence SVG
// used as a mask over the text colour, 12%, pointer-events:none) sits over everything. Gradient
// panels (hero without image, centred hero, banner CTA, boxed text cards) carry white type: their
// first stop is the coral accent darkened with the ink so white text keeps AA on every pixel, and
// their own extra grain is a 14% dark mask (a white overlay blend would lighten the panel). Raw inks are only fills, shadows and gradients.
// The marquee strip is a mask of sparkles over a gradient on the footer's ::before; it scrolls
// by animating mask-position (stopped by the global prefers-reduced-motion rule).
// Every backdrop-filter sits inside the @supports block at the end.

const PILL = "999px";
const R_IN = "calc(var(--radius) - 6px)";
const GUT = "clamp(1.25rem,5vw,3rem)";
const PLATE = "rgba(255,255,255,.72)";
const LINE = "color-mix(in srgb,var(--color-text) 12%,transparent)";
const BTN_SHADOW = "0 10px 30px color-mix(in srgb,var(--color-accent-fill) 32%,transparent)";
const SPRING = "cubic-bezier(.3,1.4,.5,1)";
const MOVE = `transform .25s ${SPRING},background-color var(--dur) var(--ease),box-shadow var(--dur) var(--ease),border-color var(--dur) var(--ease),color var(--dur) var(--ease)`;
const H = "font-family:var(--font-heading);font-weight:var(--heading-weight);letter-spacing:-.01em";
// Muted copy is pulled toward the ink so it keeps AA over the washes and the grain.
const MUTED = "color-mix(in srgb,var(--color-muted) 70%,var(--color-text))";
const LINK = "color-mix(in srgb,var(--color-accent) 80%,var(--color-text))";
// The demo's gradient trio: g1 = accent (darkened for AA with white type), g2 = accent-2, g3 = x1.
const G1 = "color-mix(in srgb,var(--color-accent-fill) 84%,var(--gg-ink))";
const G2 = "color-mix(in srgb,var(--color-accent-2) 92%,var(--gg-ink))";
const G3 = "color-mix(in srgb,var(--color-x1) 88%,var(--gg-ink))";
// A soft dark veil (centre for heroes, bottom for cards, left for the banner) keeps white type AA while the
// edges stay as vivid as the demo.
const VEIL_C = "radial-gradient(ellipse 78% 62% at 50% 52%,rgba(0,0,0,.46),rgba(0,0,0,.36) 55%,transparent 100%)";
const VEIL_B = "linear-gradient(to top,rgba(0,0,0,.55),rgba(0,0,0,.4) 50%,rgba(0,0,0,.1) 95%)";
const VEIL_L = "linear-gradient(90deg,rgba(0,0,0,.4),rgba(0,0,0,.3) 55%,rgba(0,0,0,.08))";
const gradient = (g1: string, g2: string, g3: string, ang = "135deg", veil = VEIL_C) =>
  `${veil},radial-gradient(ellipse at 20% 20%,${g3},transparent 55%),radial-gradient(ellipse at 85% 30%,${g2},transparent 55%),linear-gradient(${ang},${g1},${g2})`;
const GRAD = gradient(G1, G2, G3);
const GRAD_L = gradient(G1, G2, G3, "135deg", VEIL_L);
const NOISE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url%28%23n%29'/%3E%3C/svg%3E")`;
// One sparkle per 48px tile.
const SPARK = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='24' viewBox='0 0 48 24'%3E%3Cpath d='M24 1 26.6 9.4 35 12 26.6 14.6 24 23 21.4 14.6 13 12 21.4 9.4z'/%3E%3C/svg%3E")`;

/** Surfaces that are gradient panels with white type. */
const PANELS = [
  ".wf-hero--fullbleed:not(.wf-hero--with-image)",
  ".wf-hero--centered .wf-hero__inner",
  ".wf-cta--banner .wf-cta__inner",
  ".wf-cards--boxed .wf-cards__item:not(:has(.wf-cards__img))",
];
const PANEL = PANELS.join(",");
const PANEL_BTN = (suffix: string) => PANELS.map((p) => `${p} .wf-btn${suffix}`).join(",");
const PANEL_AFTER = PANELS.map((p) => `${p}::after`).join(",");
const PLATES = [
  ".wf-cards--grid .wf-cards__item",
  ".wf-cards--boxed .wf-cards__item:has(.wf-cards__img)",
  ".wf-testimonials__item",
  ".wf-form__inner",
  ".wf-video__inner",
  ".wf-footer__inner",
  ".wf-cta--split .wf-cta__inner",
  "main.wf-404",
].join(",");
const LIFT = [".wf-cards__item", ".wf-testimonials__item"].join(",");

export const CSS = `
:root{--gg-ink:var(--color-text)}
body{font-size:1.0625rem;line-height:1.6;overflow-x:clip}
/* Warm washes behind everything: peach top left, violet haze right, blush at the bottom. */
body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(ellipse 60vmax 40vmax at 8% 0%,color-mix(in srgb,var(--color-x1) 24%,transparent),transparent 70%),radial-gradient(ellipse 50vmax 40vmax at 100% 22%,color-mix(in srgb,var(--color-accent-2) 11%,transparent),transparent 70%),radial-gradient(ellipse 60vmax 36vmax at 60% 100%,color-mix(in srgb,var(--color-x2) 70%,transparent),transparent 70%)}
/* Film grain behind the content (z-index -1, so buttons and links stay at their token contrast): an SVG turbulence as a mask over the ink; 6%, never intercepts the pointer. */
body::after{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:.06;background:var(--color-text);-webkit-mask:${NOISE};mask:${NOISE}}
h1,h2,h3{${H};line-height:1.1;overflow-wrap:anywhere}
:focus-visible{outline:2px solid var(--color-text);outline-offset:3px}
::selection{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-bg-surface{background:rgba(255,255,255,.55)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
.wf-prose a{color:${LINK};text-decoration:underline;text-underline-offset:.22em;transition:${MOVE}}
.wf-prose a:hover{color:var(--color-text)}
.wf-prose strong{font-weight:700;color:var(--color-text)}

/* Gradient panels: the demo's .gr (radial peach and violet blooms over a coral-violet sweep), white type, own extra grain. */
${PANEL}{position:relative;isolation:isolate;--color-text:var(--color-on-scrim);--color-muted:var(--color-on-scrim);--color-accent:var(--color-on-scrim);background:${GRAD};color:var(--color-on-scrim)}
.wf-cards--boxed .wf-cards__item:not(:has(.wf-cards__img)){background:${gradient(G1, G2, G3, "135deg", VEIL_B)}}
.wf-cta--banner .wf-cta__inner{background:${GRAD_L}}
${PANEL_AFTER}{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;border-radius:inherit;opacity:.14;background:var(--color-text);-webkit-mask:${NOISE};mask:${NOISE}}
.wf-cards--boxed .wf-cards__item:nth-child(3n+2):not(:has(.wf-cards__img)){background:${gradient("color-mix(in srgb,var(--color-accent-2) 80%,var(--gg-ink))", "color-mix(in srgb,var(--color-accent-fill) 70%,var(--gg-ink))", "color-mix(in srgb,var(--color-x2) 60%,var(--gg-ink))", "160deg", VEIL_B)}}
.wf-cards--boxed .wf-cards__item:nth-child(3n):not(:has(.wf-cards__img)){background:${gradient("color-mix(in srgb,var(--color-x1) 52%,var(--gg-ink))", "color-mix(in srgb,var(--color-accent-2) 78%,var(--gg-ink))", "color-mix(in srgb,var(--color-x1) 80%,var(--gg-ink))", "120deg", VEIL_B)}}
/* Buttons inside a panel: white pill with ink text; the ghost one is frosted glass. */
${PANEL_BTN("--primary")},${PANEL_BTN("--primary:hover")},${PANEL_BTN("--primary:focus-visible")},${PANEL_BTN("--primary:active")}{background:var(--color-surface);background-image:none;color:var(--gg-ink);border-color:transparent;box-shadow:0 10px 30px rgba(0,0,0,.2)}
${PANEL_BTN("--secondary")},${PANEL_BTN("--secondary:hover")},${PANEL_BTN("--secondary:focus-visible")},${PANEL_BTN("--secondary:active")}{background:rgba(0,0,0,.24);color:var(--color-on-scrim);border-color:rgba(255,255,255,.6);box-shadow:none}
${PANEL_BTN("--secondary:hover")},${PANEL_BTN("--secondary:focus-visible")}{background:rgba(0,0,0,.34)}
${PANELS.map((p) => `${p} :focus-visible`).join(",")}{outline-color:var(--color-on-scrim)}
${PANELS.map((p) => `${p} .wf-eyebrow`).join(",")}{background:rgba(0,0,0,.26);color:var(--color-on-scrim);box-shadow:none}
${PANELS.map((p) => `${p} .wf-eyebrow::before`).join(",")}{background:var(--color-on-scrim)}

/* Plates: white, 24px radius, the soft coral shadow of the demo (--shadow), no border. */
${PLATES}{background:var(--color-surface);border:0;border-radius:var(--radius);box-shadow:var(--shadow)}
${LIFT}{transition:transform .5s cubic-bezier(.2,.8,.2,1)}
${LIFT.split(",").map((s) => `${s}:hover`).join(",")}{transform:translateY(-8px) rotate(-.6deg)}

/* Eyebrow: a small white pill with an accent dot. */
.wf-eyebrow{display:inline-flex;align-items:center;gap:.5rem;width:fit-content;max-width:100%;padding:.375rem .875rem;border-radius:${PILL};background:${PLATE};color:var(--color-text);font-family:var(--font-body);font-size:.875rem;font-weight:500;letter-spacing:0;text-transform:none;line-height:1.3;box-shadow:0 4px 18px color-mix(in srgb,var(--color-accent-fill) 14%,transparent)}
.wf-eyebrow::before{content:"";flex:none;width:.5rem;height:.5rem;border-radius:50%;background:var(--color-accent-fill)}

/* Buttons: the demo's .btn: pill, springy lift + 3% grow on hover. */
.wf-btn{min-height:3rem;padding:.9375rem 2rem;border:1px solid transparent;border-radius:${PILL};font-family:var(--font-body);font-weight:500;font-size:1rem;transition:${MOVE}}
.wf-btn:hover,.wf-btn:focus-visible{transform:translateY(-3px) scale(1.03)}
.wf-btn:active{transform:scale(.98)}
.wf-btn--primary,.wf-btn--primary:hover,.wf-btn--primary:focus-visible,.wf-btn--primary:active{background:var(--color-accent-fill);color:var(--color-on-accent-fill);box-shadow:${BTN_SHADOW}}
.wf-btn--secondary{background:var(--color-surface);border-color:${LINE};color:var(--color-text);box-shadow:0 6px 20px color-mix(in srgb,var(--color-accent-fill) 12%,transparent)}
.wf-btn--secondary:hover,.wf-btn--secondary:focus-visible,.wf-btn--secondary:active{background:var(--color-surface);color:var(--color-text);border-color:var(--color-text)}
.wf-btn:focus-visible{outline:2px solid var(--color-text);outline-offset:3px}

/* Navbar: transparent on the warm ground; serif brand 28px, plain links, a pill toggle. */
.wf-navbar{padding:clamp(.5rem,2vw,.875rem) 0 0;background:transparent;border-bottom:0}
.wf-navbar__inner{position:relative;min-height:3.5rem}
.wf-navbar__brand{${H};font-size:1.75rem;line-height:1.1;color:var(--color-text)}
.wf-navbar__links{gap:.25rem}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{margin:0;padding:.5rem 1rem;border-radius:${PILL};color:var(--color-text);font-size:.9375rem;font-weight:400;text-decoration:none;transition:${MOVE}}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{background:${PLATE};color:var(--color-text);text-decoration:none;box-shadow:0 4px 18px color-mix(in srgb,var(--color-accent-fill) 14%,transparent)}
.wf-navbar__toggle{min-height:2.75rem;padding:.5rem 1.125rem;border:1px solid ${LINE};border-radius:${PILL};background:var(--color-surface);color:var(--color-text);transition:${MOVE}}
.wf-navbar__menu[open] .wf-navbar__toggle{background:color-mix(in srgb,var(--color-x1) 35%,var(--color-surface))}
.wf-navbar__panel{top:calc(100% + .625rem);padding:.75rem 1.25rem 1.25rem;background:var(--color-surface);border:0;border-radius:var(--radius);box-shadow:var(--shadow)}
.wf-navbar__panel-links a{${H};padding:.75rem .25rem;border-bottom:1px solid ${LINE};color:var(--color-text);font-size:1.75rem;line-height:1.15}
.wf-navbar__panel-links a[aria-current="page"]{color:var(--color-accent)}
.wf-navbar__panel .wf-btn{margin-top:.25rem}
@media (min-width:768px){
.wf-navbar__cta{min-height:2.75rem;padding:.5rem 1.375rem;font-size:.9375rem}
}

/* Hero: huge serif title, 19px subtitle; on a gradient panel it is white like the demo's cover. */
.wf-hero{position:relative}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.75rem, 1rem + 6vw, 6rem));line-height:1.1;letter-spacing:-.01em}
.wf-hero__eyebrow{margin-bottom:0}
.wf-hero__content>.wf-hero__eyebrow+.wf-hero__title{margin-top:1.25rem}
.wf-hero__subtitle{color:var(--color-muted);font-size:1.1875rem;line-height:1.6}
.wf-hero__actions{gap:.75rem;margin-top:1.75rem}
.wf-hero__img,.wf-hero__art{border-radius:var(--radius);box-shadow:var(--shadow)}
.wf-hero__art{background:var(--color-surface)}
.wf-hero__shape--a{background:color-mix(in srgb,var(--color-x1) 50%,var(--color-surface))}
.wf-hero__shape--a::before{background:var(--color-accent-fill)}
.wf-hero__shape--b{background:var(--color-accent-2)}
.wf-hero__shape--c::before{background:var(--color-x1)}
.wf-hero__shape--c::after{background:var(--color-x2)}
.wf-hero__shape--d::before{background:var(--color-accent-fill)}
.wf-hero--centered .wf-hero__subtitle,.wf-hero--fullbleed .wf-hero__subtitle{max-width:40ch}
.wf-hero--centered{padding-inline:${GUT}}
.wf-hero--centered .wf-hero__inner{max-width:68rem;margin-inline:auto;padding:clamp(2.5rem,7vw,5.5rem) clamp(1.25rem,5vw,3.5rem);border-radius:var(--radius)}
.wf-hero--centered .wf-hero__subtitle,.wf-hero__subtitle{text-shadow:0 1px 12px rgba(0,0,0,.12)}
.wf-hero--centered .wf-hero__title,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__title{text-shadow:0 2px 40px rgba(0,0,0,.2)}
.wf-hero--centered .wf-hero__media,.wf-hero--centered .wf-hero__img{border-radius:calc(var(--radius) - 4px)}
.wf-hero--fullbleed{align-items:center;justify-content:center;min-height:min(88vh,46rem);text-align:center}
.wf-hero--fullbleed .wf-hero__inner{width:100%}
.wf-hero--fullbleed .wf-hero__content{max-width:60rem;margin-inline:auto;display:flex;flex-direction:column;align-items:center}
.wf-hero--fullbleed .wf-hero__actions{justify-content:center}
.wf-hero--fullbleed .wf-hero__title{color:var(--color-text)}
.wf-hero--fullbleed .wf-eyebrow{color:var(--color-text)}
/* With an image: dark scrim, light type, light rings. */
.wf-hero--fullbleed.wf-hero--with-image{background:var(--color-text);color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__title,.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{color:var(--color-on-scrim);text-shadow:0 2px 30px rgba(0,0,0,.35)}
.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow{color:var(--color-on-scrim);background:rgba(0,0,0,.3)}
.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow::before{background:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--primary,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--primary:hover,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--primary:focus-visible,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--primary:active{background:var(--color-surface);color:var(--gg-ink)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary:hover,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary:focus-visible,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary:active{background:rgba(0,0,0,.28);border-color:rgba(255,255,255,.65);color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial .wf-hero__masthead{border-top:1px solid ${LINE}}
.wf-hero--editorial .wf-hero__masthead>.wf-eyebrow{margin-bottom:1rem}
.wf-hero--editorial .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.75rem, 1.3rem + 5.4vw, 5.75rem));line-height:1.1}
.wf-hero--editorial .wf-hero__deck>*+*{border-left-color:${LINE}}
.wf-hero--editorial .wf-hero__deck>:only-child.wf-hero__subtitle{column-rule-color:${LINE}}
.wf-hero__caption{color:${MUTED}}
@media (min-width:900px){
.wf-hero--split .wf-hero__media{aspect-ratio:4/5}
}

/* Section headings: Instrument Serif; intros in muted. */
.wf-text__heading,.wf-text-image__heading,.wf-cards__heading,.wf-gallery__heading,.wf-testimonials__heading,.wf-video__heading,.wf-form__heading,.wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(2.25rem, 1.2rem + 3.4vw, 3.75rem));line-height:1.1;overflow-wrap:anywhere}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:${MUTED}}
.wf-cards__head,.wf-gallery__head{margin-bottom:clamp(1.75rem,4vw,2.75rem)}
.wf-text__body{color:var(--color-text)}
.wf-text__body--editorial>p:first-child::first-letter{color:var(--color-accent);font-family:var(--font-heading);font-size:3.9em;line-height:.9}
.wf-text__body--editorial{column-rule-color:${LINE}}
.wf-text-image__img,.wf-text-image__art{border-radius:var(--radius)}
.wf-text-image__img{box-shadow:var(--shadow)}
.wf-text-image__art{background:var(--color-surface)}
.wf-text-image__shape--a{background:linear-gradient(135deg,var(--color-accent-fill),var(--color-accent-2))}
.wf-text-image__shape--b{background:linear-gradient(135deg,var(--color-x1),var(--color-x2))}
.wf-text-image__shape--c{background:var(--color-x1)}
.wf-text-image__body{color:var(--color-text)}

/* Cards: text-only boxed cards are the demo's gradient cards (white type at the bottom); the rest are white plates. Padding stays on the item; boxed images bleed with matching negative margins. */
.wf-cards__list{gap:clamp(1rem,2vw,1.25rem)}
.wf-cards__item,.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item{padding:1.625rem}
.wf-cards--boxed .wf-cards__item:not(:has(.wf-cards__img)){min-height:13rem;justify-content:flex-end;border:0;border-radius:calc(var(--radius) - 2px)}
.wf-cards__title{font-size:calc(var(--heading-scale) * 1.875rem);line-height:1.1;overflow-wrap:anywhere}
.wf-cards__text{color:${MUTED};font-size:.9375rem}
.wf-cards--boxed .wf-cards__item:not(:has(.wf-cards__img)) .wf-cards__text{opacity:.95}
.wf-cards__img,.wf-cards--grid .wf-cards__img{aspect-ratio:4/3;margin:0 0 1.25rem;border-radius:${R_IN};background:var(--color-bg)}
.wf-cards--boxed .wf-cards__img{width:calc(100% + 3.25rem);max-width:none;margin:-1.625rem -1.625rem 1.25rem;border-radius:var(--radius) var(--radius) 0 0}
.wf-cards__link{align-self:flex-start;color:${LINK};font-weight:500;text-decoration:underline;text-underline-offset:.22em;transition:${MOVE}}
.wf-cards__link::after{content:" \\2192"}
.wf-cards__link:hover{color:var(--color-text)}
.wf-cards--numbered .wf-cards__item::before{position:static;width:2.75rem;height:2.75rem;margin-bottom:1.25rem;background:var(--color-accent-fill);color:var(--color-on-accent-fill);font-family:var(--font-heading);font-size:1.5rem;box-shadow:${BTN_SHADOW}}

/* Testimonials: serif quotes. */
.wf-testimonials__list{gap:clamp(1rem,2vw,1.25rem)}
.wf-testimonials__item,.wf-testimonials--grid .wf-testimonials__item{padding:1.75rem;border-left:0}
.wf-testimonials__quote{font-size:calc(var(--heading-scale) * 1.625rem);line-height:1.25;letter-spacing:-.01em}
.wf-testimonials__avatar{box-shadow:0 0 0 3px var(--color-surface),0 4px 18px color-mix(in srgb,var(--color-accent-fill) 25%,transparent)}
.wf-testimonials__name{font-weight:600}
.wf-testimonials__role{color:${MUTED}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{padding:clamp(1.75rem,4vw,2.75rem)}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-size:calc(var(--heading-scale) * clamp(1.875rem, 1.1rem + 2.6vw, 3rem));line-height:1.15;letter-spacing:-.01em}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{width:fit-content;height:.55em;color:var(--color-accent)}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding-top:1.75rem;border-top:0}

/* Gallery: rounded pictures with the soft shadow. Rings sit outside the link. */
.wf-gallery--grid .wf-gallery__list,.wf-gallery--carousel .wf-gallery__list{gap:clamp(.75rem,2vw,1.25rem)}
.wf-gallery--masonry .wf-gallery__list{column-gap:clamp(.75rem,2vw,1.25rem)}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:clamp(.75rem,2vw,1.25rem)}
.wf-gallery__link{border-radius:var(--radius);box-shadow:var(--shadow);transition:transform .5s cubic-bezier(.2,.8,.2,1)}
.wf-gallery__link:hover{transform:translateY(-8px) rotate(-.6deg)}
.wf-gallery__link:focus-visible{outline:2px solid var(--color-text);outline-offset:4px}
.wf-gallery__img{transition:transform var(--dur) var(--ease)}
.wf-gallery__link:hover .wf-gallery__img{transform:scale(1.03)}
.wf-gallery__caption{margin-top:.625rem;color:${MUTED};font-size:.9375rem}
.wf-gallery__placeholder{border:1px dashed ${LINE};border-radius:var(--radius);background:rgba(255,255,255,.5)}
.wf-gallery--carousel .wf-gallery__list{padding-bottom:1.5rem}
.wf-gallery__nav{width:3rem;height:3rem;border:0;background:var(--color-surface);color:var(--color-text);box-shadow:var(--shadow);transition:${MOVE}}
.wf-gallery__nav:hover{transform:scale(1.08)}
.wf-gallery__nav:focus-visible{outline:2px solid var(--color-text);outline-offset:2px}
.wf-lightbox{background:color-mix(in srgb,var(--color-bg) 94%,transparent);color:var(--color-text)}
.wf-lightbox::backdrop{background:color-mix(in srgb,var(--color-text) 60%,transparent)}
.wf-lightbox__img{border-radius:var(--radius);box-shadow:var(--shadow)}
.wf-lightbox__caption{color:var(--color-text)}
.wf-lightbox__count{color:${MUTED};opacity:1}
.wf-lightbox__btn{width:3rem;height:3rem;border:0;background:var(--color-surface);color:var(--color-text);font-size:1.5rem;box-shadow:var(--shadow);transition:${MOVE}}
.wf-lightbox__btn:hover{transform:scale(1.08)}
.wf-lightbox__btn:focus-visible{outline:2px solid var(--color-text);outline-offset:2px}

/* CTA: the banner is a gradient panel (above), a centred 960px one. Split sits on a white plate. */
.wf-cta--banner{padding-block:var(--space-section);background:transparent;color:var(--color-on-scrim)}
.wf-cta--banner .wf-cta__inner{width:calc(100% - 2 * ${GUT});max-width:60rem;padding:clamp(2.25rem,6vw,4rem) clamp(1.25rem,5vw,3.5rem);border-radius:var(--radius);box-shadow:var(--shadow)}
.wf-cta--banner .wf-cta__heading{color:var(--color-on-scrim)}
.wf-cta--banner .wf-cta__text{color:var(--color-on-scrim)}
.wf-cta--centered .wf-cta__inner{max-width:60rem}
.wf-cta--split .wf-cta__inner,.wf-cta--centered .wf-cta__inner{padding:clamp(1.75rem,4vw,3rem) clamp(1.25rem,4vw,2.5rem)}

/* Video: soft frame; white play button. */
.wf-video__frame{border-radius:var(--radius);background:var(--color-surface);box-shadow:var(--shadow)}
.wf-video__inner{padding:clamp(1.25rem,3vw,2rem)}
.wf-video__head{margin-bottom:clamp(1.25rem,3vw,2rem)}
.wf-video__play{width:4.5rem;height:4.5rem;background:var(--color-surface);color:var(--gg-ink);box-shadow:0 10px 30px rgba(0,0,0,.25);transition:${MOVE}}
.wf-video__frame:hover .wf-video__play{transform:scale(1.08)}
.wf-video__note{color:${MUTED}}
.wf-video__poster ~ .wf-video__preview .wf-video__note{color:var(--color-on-scrim)}

/* Form: a white plate; fields are soft cream wells. */
.wf-form__inner{padding:clamp(1.5rem,4vw,2.5rem)}
.wf-form__label{color:var(--color-text);font-size:.9375rem;font-weight:500}
.wf-form__input{min-height:3rem;padding:.75rem 1.125rem;border:1px solid ${LINE};border-radius:1rem;background:var(--color-bg);color:var(--color-text);transition:${MOVE}}
.wf-form__textarea{min-height:8.5rem}
.wf-form__input::placeholder{color:${MUTED}}
.wf-form__input:hover{border-color:var(--color-text)}
.wf-form__input:focus-visible{outline:2px solid var(--color-text);outline-offset:2px;border-color:var(--color-text)}
.wf-form__form .wf-btn:disabled{opacity:.7;transform:none}
.wf-form__status:empty{display:none}
.wf-form__status:not(:empty){display:inline-flex;align-items:center;gap:.5rem;width:fit-content;padding:.5rem 1rem;border-radius:${PILL};background:var(--color-bg);color:var(--color-text)}
.wf-form__status:not(:empty)::before{content:"";width:.5rem;height:.5rem;border-radius:50%;background:var(--color-accent-fill)}

/* Footer: a white plate, topped by the marquee strip (sparkles masking a gradient, drifting sideways). */
.wf-footer{padding-block:0 clamp(1.25rem,3vw,2rem);background:transparent;color:${MUTED}}
.wf-footer::before{content:"";display:block;height:1.5rem;margin-bottom:clamp(1.5rem,4vw,2.5rem);background:linear-gradient(90deg,var(--color-accent-fill),var(--color-accent-2),var(--color-x1),var(--color-accent-fill));-webkit-mask:${SPARK} 0 0/48px 24px repeat-x;mask:${SPARK} 0 0/48px 24px repeat-x;animation:wf-gg-marquee 24s linear infinite}
@keyframes wf-gg-marquee{to{-webkit-mask-position:-480px 0;mask-position:-480px 0}}
.wf-footer__inner{padding:clamp(1.25rem,3vw,1.75rem) clamp(1.25rem,4vw,2.25rem)}
.wf-footer__links a{padding:.25rem 0;color:var(--color-text);font-weight:500;text-decoration:none;transition:${MOVE}}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{color:var(--color-accent);text-decoration:underline}
.wf-footer--columns .wf-footer__inner{padding:clamp(1.75rem,4vw,2.5rem)}
.wf-footer--columns .wf-footer__text{${H}}

/* The 404 and form-sent CSS comes after the pack, hence main.wf-404: a centred soft card. */
main.wf-404{width:calc(100% - 2 * ${GUT});max-width:46rem;min-height:0;margin:auto;padding:clamp(1.75rem,4vw,3rem) clamp(1.25rem,4vw,2.5rem);gap:1.5rem}
main.wf-404 h1{${H};font-size:clamp(3rem,1.6rem + 5vw,5.5rem);line-height:1.1}
main.wf-404 a{display:inline-flex;align-items:center;min-height:3rem;padding:.9375rem 2rem;border-radius:${PILL};background:var(--color-accent-fill);color:var(--color-on-accent-fill);font-weight:500;text-decoration:none;box-shadow:${BTN_SHADOW};transition:${MOVE}}
main.wf-404 a:hover,main.wf-404 a:focus-visible{transform:translateY(-3px) scale(1.03)}
main.wf-404 a:focus-visible{outline:2px solid var(--color-text);outline-offset:3px}

/* Frosted glass: the ghost button on a panel, as in the demo. Only where the browser can blur the backdrop. */
@supports (backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px)){
${PANEL_BTN("--secondary")}{-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary{-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
}
`;
