// Organic Fluid, ported from the Forme atlas demo (demos/organic-fluid.html): aqua ground, big
// gradient blobs that drift behind the hero, nothing with a straight corner (the asymmetric blob
// radius --radius on cards, pictures and gallery links, a second blob shape the corners morph to
// over 700ms on hover), SVG wave dividers between bands, a floating pill navbar whose hover is a
// coral blob, Fraunces titles, pill buttons with a springy grow and a ripple.
// Colours only through theme variables, plus white/black rgba. Wave dividers are an SVG data URI
// used as a mask over a layer filled with a theme colour. Raw inks (--color-accent-fill,
// --color-accent-2, --color-x1) are only fills, shadows and gradients; text over a blob sits on
// a blob at most 55% opaque (navy ink stays >= 4.5:1) and the subtitle of the centred hero uses
// the ink colour for that reason. Wide plates (testimonials, video) use a fixed-size blob radius
// because the percentage blob would clip their corners. No backdrop-filter.

const PILL = "999px";
const GUT = "clamp(1.25rem,5vw,3rem)";
const PLATE = "rgba(255,255,255,.8)";
const LINE = "color-mix(in srgb,var(--color-text) 14%,transparent)";
const BTN_SHADOW = "0 10px 24px color-mix(in srgb,var(--color-accent-2) 40%,transparent)";
const SOFT = "0 10px 30px color-mix(in srgb,var(--color-accent-fill) 18%,transparent)";
const SPRING = "cubic-bezier(.3,1.5,.5,1)";
const MOVE = `transform .3s ${SPRING},background-color var(--dur) var(--ease),box-shadow var(--dur) var(--ease),border-color var(--dur) var(--ease),color var(--dur) var(--ease),border-radius var(--dur) var(--ease)`;
const MORPH = "border-radius var(--dur) var(--ease),transform .4s var(--ease),box-shadow var(--dur) var(--ease)";
const H = "font-family:var(--font-heading);font-weight:var(--heading-weight)";
const MUTED = "var(--color-muted)";
const WAVE_H = "clamp(2.5rem,6vw,5rem)";
// Fixed-size blob for wide boxes.
const BLOB_S = "2.25rem 3.5rem 2.75rem 3rem / 2.75rem 2.5rem 3.25rem 2.5rem";
const WAVE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1440 80' preserveAspectRatio='none'%3E%3Cpath d='M0 40C240 90 480 0 720 40S1200 80 1440 30V80H0Z'/%3E%3C/svg%3E")`;
const WAVE_MASK = `-webkit-mask:${WAVE} 0 0/100% 100% no-repeat;mask:${WAVE} 0 0/100% 100% no-repeat`;

/** Bands drawn as a plain surface with a wave above and below. */
const BANDS = [".wf-testimonials", ".wf-form", ".wf-bg-surface", ".wf-bg-accent-soft"];
const BAND = BANDS.join(",");
const BAND_B = BANDS.map((s) => `${s}::before`).join(",");
const BAND_A = BANDS.map((s) => `${s}::after`).join(",");
const BLOBBED = [".wf-cards__item", ".wf-gallery__link", ".wf-cards__img", ".wf-text-image__img", ".wf-text-image__art", ".wf-hero__img", ".wf-hero__art"];
const HOVER_MORPH = BLOBBED.filter((s) => s !== ".wf-cards__img").map((s) => `${s}:hover`).join(",");

export const CSS = `
:root{--b2:40% 60% 45% 55% / 60% 40% 60% 40%}
body{font-size:1.0625rem;line-height:1.6;overflow-x:clip}
h1,h2,h3{${H};line-height:1.1;overflow-wrap:anywhere}
:focus-visible{outline:2px solid var(--color-text);outline-offset:3px}
::selection{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
.wf-prose a{color:var(--color-accent);text-decoration:underline;text-underline-offset:.22em;transition:${MOVE}}
.wf-prose a:hover{color:var(--color-text)}
.wf-prose strong{font-weight:700;color:var(--color-text)}

/* Wave dividers: a theme-coloured layer masked by the demo's wave path, above and below a band. */
${BAND}{position:relative;background:var(--color-surface);margin-block:clamp(1.5rem,4vw,3rem)}
.wf-bg-accent-soft{background:var(--color-accent-soft)}
${BAND_B},${BAND_A}{content:"";position:absolute;left:0;right:0;height:${WAVE_H};pointer-events:none;background:inherit;${WAVE_MASK}}
${BAND_B}{bottom:calc(100% - 1px)}
${BAND_A}{top:calc(100% - 1px);transform:scaleY(-1)}
.wf-bg-surface .wf-cards__item,.wf-testimonials .wf-testimonials__item{background:var(--color-bg)}

/* Eyebrow: a small white pill with a coral dot. */
.wf-eyebrow{display:inline-flex;align-items:center;gap:.5rem;width:fit-content;max-width:100%;padding:.375rem .9375rem;border-radius:${PILL};background:${PLATE};color:var(--color-accent);font-size:.875rem;font-weight:600;line-height:1.3;box-shadow:0 4px 16px color-mix(in srgb,var(--color-accent-fill) 16%,transparent)}
.wf-eyebrow::before{content:"";flex:none;width:.5rem;height:.5rem;border-radius:var(--b2);background:var(--color-accent-2)}

/* Buttons: pill, springy grow on hover, a white ripple that spreads from the middle. */
.wf-btn{position:relative;overflow:hidden;isolation:isolate;min-height:3rem;padding:.875rem 2rem;border:2px solid transparent;border-radius:${PILL};font-weight:700;transition:${MOVE}}
.wf-btn::after{content:"";position:absolute;z-index:-1;left:50%;top:50%;width:150%;aspect-ratio:1;border-radius:50%;background:rgba(255,255,255,.4);opacity:0;transform:translate(-50%,-50%) scale(0);pointer-events:none}
.wf-btn:hover::after,.wf-btn:focus-visible::after{animation:wf-of-ripple .7s ease-out}
@keyframes wf-of-ripple{from{opacity:.7;transform:translate(-50%,-50%) scale(0)}to{opacity:0;transform:translate(-50%,-50%) scale(1)}}
.wf-btn:hover,.wf-btn:focus-visible{transform:scale(1.05)}
.wf-btn:active{transform:scale(.97)}
.wf-btn--primary,.wf-btn--primary:hover,.wf-btn--primary:focus-visible,.wf-btn--primary:active{background:var(--color-accent-fill);color:var(--color-on-accent-fill);box-shadow:${BTN_SHADOW}}
.wf-btn--secondary,.wf-btn--secondary:hover,.wf-btn--secondary:focus-visible,.wf-btn--secondary:active{background:transparent;color:var(--color-accent);border-color:var(--color-accent);box-shadow:none}
.wf-btn--secondary:hover,.wf-btn--secondary:focus-visible,.wf-btn--secondary:active{background:var(--color-accent);color:var(--color-on-accent)}
.wf-btn:focus-visible{outline:2px solid var(--color-text);outline-offset:3px}
.wf-bg-accent-soft .wf-btn--secondary{color:var(--color-text);border-color:var(--color-text)}
.wf-bg-accent-soft .wf-btn--secondary:hover,.wf-bg-accent-soft .wf-btn--secondary:focus-visible{background:var(--color-text);color:var(--color-bg)}

/* Navbar: a floating white pill with a soft aqua shadow; hover and current link are a coral blob. */
.wf-navbar{padding:.75rem ${GUT} 0;background:transparent;border-bottom:0}
.wf-navbar__inner{position:relative;width:100%;max-width:70rem;min-height:3.5rem;margin-inline:auto;padding:.375rem .5rem .375rem 1.5rem;border-radius:${PILL};background:${PLATE};box-shadow:0 10px 30px color-mix(in srgb,var(--color-accent-fill) 20%,transparent)}
.wf-navbar__brand{${H};font-size:1.5rem;line-height:1.2}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{margin:0;padding:.5rem 1rem;border-radius:var(--radius);color:var(--color-text);font-weight:600;transition:${MOVE}}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{background:color-mix(in srgb,var(--color-accent-2) 40%,transparent);color:var(--color-text);text-decoration:none}
.wf-navbar__toggle{border:0;border-radius:${PILL};background:var(--color-bg);color:var(--color-text);transition:${MOVE}}
.wf-navbar__menu[open] .wf-navbar__toggle{background:color-mix(in srgb,var(--color-accent-2) 40%,transparent)}
.wf-navbar__panel{top:calc(100% + .625rem);padding:1rem 1.75rem 1.5rem;border:0;border-radius:2rem 2.75rem 2.25rem 2.5rem;background:var(--color-surface);box-shadow:var(--shadow)}
.wf-navbar__panel-links a{${H};border-bottom:1px solid ${LINE};font-size:1.5rem;line-height:1.2}
.wf-navbar__panel-links a[aria-current="page"]{color:var(--color-accent)}
.wf-navbar__cta{margin-left:.25rem}

/* Hero: a big gradient blob drifts behind the picture (split) or the title (centred). */
.wf-hero{position:relative;isolation:isolate;overflow-x:clip}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.625rem, 1.2rem + 5.2vw, 5.75rem));line-height:1.1;letter-spacing:-.01em}
.wf-hero__subtitle{font-size:1.1875rem}
.wf-hero__eyebrow{margin-bottom:1.25rem}
.wf-hero__img,.wf-hero__art{border-radius:var(--radius);box-shadow:var(--shadow);transition:${MORPH}}
.wf-hero__art{background:var(--color-surface)}
.wf-hero--split .wf-hero__media::before,.wf-hero--centered .wf-hero__inner::before{content:"";position:absolute;z-index:-1;pointer-events:none;border-radius:var(--radius);background:radial-gradient(circle at 30% 30%,var(--color-x1),var(--color-accent-fill) 85%);opacity:.5;animation:wf-of-drift 16s ease-in-out infinite alternate}
.wf-hero--split .wf-hero__media::before{inset:-9%}
.wf-hero--centered .wf-hero__inner{position:relative}
.wf-hero--centered .wf-hero__inner::before{left:50%;top:0;width:min(88vw,38rem);aspect-ratio:1;margin-left:calc(min(88vw,38rem) / -2);margin-top:-1rem}
.wf-hero--centered .wf-hero__subtitle{color:var(--color-text)}
.wf-hero--centered .wf-btn--secondary{color:var(--color-text);border-color:var(--color-text)}
.wf-hero--centered .wf-btn--secondary:hover,.wf-hero--centered .wf-btn--secondary:focus-visible,.wf-hero--centered .wf-btn--secondary:active{background:var(--color-text);color:var(--color-bg);border-color:var(--color-text)}
@keyframes wf-of-drift{0%{border-radius:var(--radius);transform:none}100%{border-radius:var(--b2);transform:translate(3%,-3%) rotate(18deg)}}
.wf-hero__shape--a{background:color-mix(in srgb,var(--color-x1) 60%,var(--color-surface))}
.wf-hero__shape--a::before{background:var(--color-accent-fill)}
.wf-hero__shape--b{background:var(--color-accent-2)}
.wf-hero__shape--c::before{background:var(--color-x1)}
.wf-hero__shape--c::after{background:var(--color-accent-fill)}
.wf-hero__shape--d::before{background:var(--color-accent-2)}
/* Fullbleed: teal pool (no image) or the picture under a scrim; a wave in the page colour closes it. */
.wf-hero--fullbleed{overflow:hidden;padding-bottom:calc(var(--space-section) * 1.2 + 2.5rem)}
.wf-hero--fullbleed::after{content:"";position:absolute;z-index:1;left:0;right:0;bottom:-1px;height:${WAVE_H};pointer-events:none;background:var(--color-bg);${WAVE_MASK}}
.wf-hero--fullbleed:not(.wf-hero--with-image){background:radial-gradient(circle at 85% 15%,color-mix(in srgb,var(--color-x1) 28%,transparent),transparent 55%),var(--color-accent)}
.wf-hero--fullbleed .wf-hero__inner{z-index:2}
.wf-hero--fullbleed .wf-eyebrow,.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow{background:rgba(0,0,0,.3);color:var(--color-on-scrim)}
.wf-hero--fullbleed .wf-eyebrow::before{background:var(--color-on-scrim)}
.wf-hero--fullbleed .wf-hero__title{text-shadow:0 2px 24px rgba(0,0,0,.25)}
.wf-hero--fullbleed .wf-btn--secondary,.wf-hero--fullbleed .wf-btn--secondary:hover,.wf-hero--fullbleed .wf-btn--secondary:focus-visible,.wf-hero--fullbleed .wf-btn--secondary:active{background:rgba(0,0,0,.28);border-color:rgba(255,255,255,.75);color:var(--color-on-scrim)}
.wf-hero--fullbleed .wf-btn--secondary:hover,.wf-hero--fullbleed .wf-btn--secondary:focus-visible,.wf-hero--fullbleed .wf-btn--secondary:active{background:rgba(0,0,0,.42)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:focus-visible,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:active{background:var(--color-on-accent);color:var(--color-accent)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--primary,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--primary:hover,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--primary:focus-visible,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--primary:active{background:var(--color-surface);color:var(--color-text)}
.wf-hero--fullbleed :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial .wf-hero__title{line-height:1.1}
.wf-hero--editorial .wf-hero__masthead{border-top:3px double var(--color-text)}
.wf-hero__caption{color:${MUTED}}

/* Section headings and text. */
.wf-text__heading,.wf-text-image__heading,.wf-cards__heading,.wf-gallery__heading,.wf-testimonials__heading,.wf-video__heading,.wf-form__heading,.wf-cta__heading{line-height:1.1;overflow-wrap:anywhere}
.wf-cards__head,.wf-gallery__head{margin-bottom:clamp(1.75rem,4vw,2.75rem)}
.wf-text__body--editorial>p:first-child::first-letter{color:var(--color-accent);line-height:.9}
.wf-text-image__img,.wf-text-image__art{border-radius:var(--radius);transition:${MORPH}}
.wf-text-image__img{box-shadow:var(--shadow)}
.wf-text-image__art{background:var(--color-surface);box-shadow:var(--shadow)}
.wf-text-image__shape--a{background:linear-gradient(135deg,var(--color-accent-fill),var(--color-accent-2))}
.wf-text-image__shape--b{background:var(--color-accent-fill)}
.wf-text-image__shape--c{background:var(--color-x1)}

/* Cards: blob plates, padding on the item (generous, the blob eats the corners); the second card morphs ahead and offsets, as in the demo. */
.wf-cards__list{--cpad:clamp(1.75rem,3.5vw,2.5rem);gap:clamp(1.25rem,2.5vw,1.75rem)}
.wf-cards--boxed .wf-cards__item{padding:var(--cpad);border:0;border-radius:var(--radius);background:var(--color-surface);box-shadow:var(--shadow);overflow:hidden;transition:${MORPH}}
.wf-cards--boxed .wf-cards__item:nth-child(even){border-radius:var(--b2)}
.wf-cards--boxed .wf-cards__item:not(:has(.wf-cards__img)){justify-content:center;min-height:11rem;padding:calc(var(--cpad) + 1.25rem) calc(var(--cpad) + .75rem)}
.wf-cards--boxed .wf-cards__img{width:calc(100% + 2 * var(--cpad));max-width:none;margin:calc(-1 * var(--cpad)) calc(-1 * var(--cpad)) 1.25rem;border-radius:0;aspect-ratio:3/2}
.wf-cards--boxed .wf-cards__item:has(.wf-cards__img){padding-bottom:calc(var(--cpad) + 2rem)}
.wf-cards--boxed .wf-cards__item:has(.wf-cards__img)>:not(.wf-cards__img){margin-inline:.75rem}
.wf-cards--grid .wf-cards__item{padding:0;border-top:0}
.wf-cards--grid .wf-cards__img{margin:0 0 1.25rem;border-radius:var(--radius);box-shadow:var(--shadow);aspect-ratio:4/3;transition:${MORPH}}
.wf-cards--grid .wf-cards__item:nth-child(even) .wf-cards__img{border-radius:var(--b2)}
.wf-cards--grid .wf-cards__item:hover .wf-cards__img{border-radius:var(--b2);transform:translateY(-4px)}
.wf-cards--grid .wf-cards__item:nth-child(even):hover .wf-cards__img{border-radius:var(--radius)}
.wf-cards--boxed .wf-cards__item:hover{border-radius:var(--b2);transform:translateY(-6px)}
.wf-cards--boxed .wf-cards__item:nth-child(even):hover{border-radius:var(--radius)}
.wf-cards__title{line-height:1.15;overflow-wrap:anywhere}
.wf-cards__text{color:${MUTED}}
.wf-cards__link{align-self:flex-start;color:var(--color-accent);font-weight:700;text-decoration:underline;text-underline-offset:.22em}
.wf-cards__link::after{content:" \\2192"}
.wf-cards__link:hover{color:var(--color-text)}
.wf-cards--numbered .wf-cards__item::before{width:2.75rem;height:2.75rem;border-radius:var(--radius);background:var(--color-accent-fill);color:var(--color-on-accent-fill);font-size:1.375rem;box-shadow:${BTN_SHADOW}}

/* Testimonials sit on a white band; each quote is a soft aqua blob. */
.wf-testimonials__item,.wf-testimonials--grid .wf-testimonials__item{padding:clamp(1.75rem,3.5vw,2.25rem);border:0;border-radius:${BLOB_S};background:var(--color-bg);box-shadow:var(--shadow)}
.wf-testimonials__item:nth-child(even),.wf-testimonials--grid .wf-testimonials__item:nth-child(even){border-radius:3.25rem 2.5rem 3.5rem 2.75rem / 2.5rem 3.5rem 2.75rem 3.25rem}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){border-top:0}
.wf-testimonials__quote{line-height:1.3}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{color:var(--color-accent)}
.wf-testimonials__avatar{box-shadow:0 0 0 3px var(--color-surface),0 4px 14px color-mix(in srgb,var(--color-accent-fill) 30%,transparent)}
.wf-testimonials__role{color:${MUTED}}

/* Gallery: pictures clipped by blobs, alternating shapes; they morph on hover. Rings sit outside the link. */
.wf-gallery__link{border-radius:var(--radius);box-shadow:var(--shadow);transition:${MORPH}}
.wf-gallery__item:nth-child(even) .wf-gallery__link{border-radius:var(--b2)}
.wf-gallery__link:hover{border-radius:var(--b2);transform:translateY(-6px)}
.wf-gallery__item:nth-child(even) .wf-gallery__link:hover{border-radius:var(--radius)}
.wf-gallery__link:focus-visible{outline:3px solid var(--color-text);outline-offset:5px}
.wf-gallery__img{transition:transform var(--dur) var(--ease)}
.wf-gallery__link:hover .wf-gallery__img{transform:scale(1.04)}
.wf-gallery__caption{color:${MUTED}}
.wf-gallery__placeholder{border-radius:var(--radius);background:var(--color-surface)}
.wf-gallery__nav{width:3rem;height:3rem;border:0;background:var(--color-surface);color:var(--color-text);box-shadow:${SOFT};transition:${MOVE}}
.wf-gallery__nav:hover{background:var(--color-surface);transform:scale(1.1)}
.wf-gallery__nav:focus-visible{outline:2px solid var(--color-text);outline-offset:3px}
.wf-lightbox{background:color-mix(in srgb,var(--color-text) 88%,transparent);color:var(--color-on-scrim)}
.wf-lightbox::backdrop{background:color-mix(in srgb,var(--color-text) 80%,transparent)}
.wf-lightbox__img{border-radius:var(--radius)}
.wf-lightbox__btn{border:0;background:var(--color-surface);color:var(--color-text);transition:${MOVE}}
.wf-lightbox__btn:hover{background:var(--color-x1);transform:scale(1.08)}
.wf-lightbox__btn:focus-visible{outline:3px solid var(--color-on-scrim);outline-offset:3px}

/* CTA: the banner is a teal pool under a wave; split is a white blob plate. */
.wf-cta--banner{position:relative;margin-top:clamp(2.5rem,6vw,5rem);background:var(--color-accent)}
.wf-cta--banner::before{content:"";position:absolute;left:0;right:0;bottom:calc(100% - 1px);height:${WAVE_H};pointer-events:none;background:var(--color-accent);${WAVE_MASK}}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover,.wf-cta--banner .wf-btn--primary:focus-visible,.wf-cta--banner .wf-btn--primary:active{background:var(--color-on-accent);color:var(--color-accent)}
.wf-cta--banner .wf-btn--secondary,.wf-cta--banner .wf-btn--secondary:hover,.wf-cta--banner .wf-btn--secondary:focus-visible,.wf-cta--banner .wf-btn--secondary:active{background:transparent;border-color:var(--color-on-accent);color:var(--color-on-accent)}
.wf-cta--banner .wf-btn--secondary:hover,.wf-cta--banner .wf-btn--secondary:focus-visible{background:rgba(0,0,0,.18)}
.wf-cta--banner :focus-visible{outline-color:var(--color-on-accent)}
.wf-cta--split .wf-cta__inner{border:0;border-radius:${BLOB_S};box-shadow:var(--shadow)}
.wf-cta__text{opacity:1}

/* Video: a soft blob frame. */
.wf-video__frame{border:0;border-radius:${BLOB_S};box-shadow:var(--shadow);background:var(--color-surface)}
.wf-video__play{width:4.5rem;height:4.5rem;border-radius:var(--radius);background:var(--color-accent-fill);color:var(--color-on-accent-fill);box-shadow:${BTN_SHADOW};transition:${MOVE}}
.wf-video__frame:hover .wf-video__play{transform:scale(1.1);border-radius:var(--b2)}
.wf-video__text,.wf-video__note{color:${MUTED}}
.wf-video__poster ~ .wf-video__preview .wf-video__note{color:var(--color-on-scrim)}

/* Form on a white band: aqua wells, pill-soft corners. */
.wf-form__label{font-weight:700}
.wf-form__input{border:2px solid transparent;border-radius:1.25rem;background:var(--color-bg);transition:${MOVE}}
.wf-form__input::placeholder{color:${MUTED}}
.wf-form__input:hover{border-color:${LINE}}
.wf-form__input:focus-visible{outline:2px solid var(--color-text);outline-offset:2px;border-color:var(--color-accent)}
.wf-form__form .wf-btn:disabled{opacity:.65;transform:none}
.wf-form__status:empty{display:none}
.wf-form__status:not(:empty){display:inline-flex;align-items:center;gap:.5rem;width:fit-content;padding:.5rem 1rem;border-radius:${PILL};background:var(--color-bg);color:var(--color-text)}
.wf-form__status:not(:empty)::before{content:"";flex:none;width:.5rem;height:.5rem;border-radius:50%;background:var(--color-accent-2)}

/* Footer: a white pool under a wave. */
.wf-footer{position:relative;margin-top:clamp(3rem,7vw,5.5rem);background:var(--color-surface)}
.wf-footer::before{content:"";position:absolute;left:0;right:0;bottom:calc(100% - 1px);height:${WAVE_H};pointer-events:none;background:var(--color-surface);${WAVE_MASK}}
.wf-footer__links a{padding:.25rem .5rem;margin-inline:-.5rem;border-radius:var(--radius);transition:${MOVE}}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{background:color-mix(in srgb,var(--color-accent-2) 35%,transparent);text-decoration:none}
.wf-footer__links a:focus-visible{outline:2px solid var(--color-text);outline-offset:2px}
.wf-footer--columns .wf-footer__text{${H}}

/* The 404 and form-sent CSS comes after the pack, hence main.wf-404: a blob card. */
main.wf-404{width:calc(100% - 2 * ${GUT});max-width:42rem;min-height:0;margin:auto;padding:clamp(2.25rem,5vw,3.5rem) clamp(1.5rem,4vw,3rem);gap:1.5rem;border-radius:var(--radius);background:var(--color-surface);box-shadow:var(--shadow)}
main.wf-404 h1{font-size:clamp(2.5rem,1.4rem + 4vw,4.5rem);line-height:1.1}
main.wf-404 a{display:inline-flex;align-items:center;min-height:3rem;padding:.875rem 2rem;border-radius:${PILL};background:var(--color-accent-fill);color:var(--color-on-accent-fill);font-weight:700;text-decoration:none;box-shadow:${BTN_SHADOW};transition:${MOVE}}
main.wf-404 a:hover,main.wf-404 a:focus-visible{transform:scale(1.05)}
main.wf-404 a:focus-visible{outline:2px solid var(--color-text);outline-offset:3px}

/* Morph: the second blob shape on hover. */
${HOVER_MORPH.split(",").filter((s) => !/wf-cards|wf-gallery/.test(s)).join(",")}{border-radius:var(--b2)}
`;
