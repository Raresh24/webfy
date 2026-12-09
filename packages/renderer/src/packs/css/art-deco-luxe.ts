// Art Deco Luxe, ported from the Forme atlas demo (demos/art-deco-luxe.html): night-green ground,
// gold hairlines, axial symmetry. Cinzel uppercase titles with wide tracking (.14em), Josefin Sans
// body, a centred masthead navbar with a gold rule, the hero as a double-framed plate (1px border +
// 1px outline at 8px) with geometric fan ornaments in the four corners, a gold rule with a diamond
// under the title, engraved uppercase buttons whose gold fill slides up in 500ms, bordered service
// grids with hairline dividers, framed cards with the double gold frame shadow, a 760px centred
// column for prose.
// Fans are SVG data URIs used as a mask over a layer painted with a theme variable, so no colour
// literal appears. Raw ink (--color-accent-fill) paints rules, frames, fills and ornaments only;
// gold text uses --color-accent, which packTokens guarantees at >= 4.5:1.

const GOLD = "var(--color-accent-fill)";
const mix = (c: string, a: number) => `color-mix(in srgb,${c} ${a}%,transparent)`;
const INK = (a: number) => mix("var(--color-text)", a);
const RULE = `1px solid ${GOLD}`;
const MOVE = "background-color var(--dur) var(--ease),color var(--dur) var(--ease),border-color var(--dur) var(--ease),opacity var(--dur) var(--ease),transform var(--dur) var(--ease),box-shadow var(--dur) var(--ease)";
const H = "font-family:var(--font-heading);font-weight:var(--heading-weight);text-transform:uppercase;letter-spacing:.14em";
const SANS = "font-family:var(--font-body)";
const FRAME = `box-shadow:0 0 0 4px var(--color-bg),0 0 0 5px ${GOLD}`;

// The demo's fan: quarter arcs, rays and two edges, drawn in the top-left corner; the other
// corners are mirrored copies. Only alpha matters (mask), the colour comes from the layer.
const fan = (t: string) =>
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cg transform='" + t + "' fill='none' stroke='black' stroke-width='1' vector-effect='non-scaling-stroke'%3E" +
  "%3Cpath d='M0 0H100M0 0V100'/%3E%3Cpath d='M0 100A100 100 0 0 0 100 0'/%3E%3Cpath d='M0 70A70 70 0 0 0 70 0'/%3E%3Cpath d='M0 40A40 40 0 0 0 40 0'/%3E" +
  "%3Cpath d='M0 0L71 71M0 0L100 38M0 0L38 100'/%3E%3C/g%3E%3C/svg%3E\")";
const FAN_TL = fan("");
const FAN_TR = fan("translate(100 0) scale(-1 1)");
const FAN_BL = fan("translate(0 100) scale(1 -1)");
const FAN_BR = fan("translate(100 100) scale(-1 -1)");
const FANS = `${FAN_TL} left top/var(--fan) var(--fan) no-repeat,${FAN_TR} right top/var(--fan) var(--fan) no-repeat,${FAN_BL} left bottom/var(--fan) var(--fan) no-repeat,${FAN_BR} right bottom/var(--fan) var(--fan) no-repeat`;

// Divider rule: two fading hairlines and a centred lozenge glyph (decorative, hidden from assistive tech).
const RL = (extra = "") => `content:"\\25C6"/"";display:block;margin:1.25rem auto;${extra}color:${GOLD};font-size:.75rem;line-height:1;letter-spacing:0;text-align:center;background:linear-gradient(90deg,transparent,${GOLD}) left center/calc(50% - 1.25rem) 1px no-repeat,linear-gradient(270deg,transparent,${GOLD}) right center/calc(50% - 1.25rem) 1px no-repeat`;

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

const PANELS = [
  ".wf-cards--boxed .wf-cards__item",
  ".wf-testimonials--grid .wf-testimonials__item",
  ".wf-cta--split .wf-cta__inner",
  ".wf-form--split .wf-form__form",
  ".wf-testimonials--spotlight .wf-testimonials__item:first-child",
];

export const CSS = `
body{background:var(--color-bg);color:var(--color-text);${SANS}}
html{overflow-x:clip}
::selection{background:${GOLD};color:var(--color-on-accent-fill)}
h1,h2,h3{${H};color:var(--color-accent);overflow-wrap:anywhere;hyphens:auto}
:focus-visible{outline:2px solid var(--color-accent);outline-offset:4px}
.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
.wf-eyebrow{${SANS};font-size:.75rem;font-weight:600;letter-spacing:.3em;text-transform:uppercase;color:var(--color-accent)}
.wf-prose a{color:var(--color-accent);text-decoration-thickness:1px;text-underline-offset:.25em}
.wf-prose a:hover{color:var(--color-text)}
.wf-prose strong{color:var(--color-text);font-weight:700}

/* Buttons: engraved gold hairline, uppercase tracked Josefin; the gold fill slides up from below. */
.wf-btn{position:relative;overflow:hidden;z-index:0;min-height:2.75rem;padding:.85rem 2.25rem;border:${RULE};border-radius:0;background:none;color:var(--color-accent);${SANS};font-size:.8125rem;font-weight:600;letter-spacing:.3em;text-transform:uppercase;text-decoration:none;transition:color .5s}
.wf-btn::before{content:"";position:absolute;inset:0;z-index:-1;background:${GOLD};transform:translateY(100%);transition:transform .5s cubic-bezier(.5,0,.1,1)}
.wf-btn--primary,.wf-btn--secondary{background:none;color:var(--color-accent)}
.wf-btn--secondary{border-color:${mix(GOLD, 60)}}
.wf-btn:hover,.wf-btn:focus-visible,.wf-btn:active{color:var(--color-on-accent-fill)}
.wf-btn:hover::before,.wf-btn:focus-visible::before,.wf-btn:active::before{transform:none}
.wf-btn:focus-visible{outline:2px solid var(--color-text);outline-offset:4px}
.wf-bg-accent-soft .wf-btn--secondary{color:var(--color-text);border-color:var(--color-text)}
.wf-bg-accent-soft .wf-btn--primary,.wf-bg-accent-soft .wf-btn--secondary{color:var(--color-text)}
.wf-bg-accent-soft .wf-btn:hover,.wf-bg-accent-soft .wf-btn:focus-visible,.wf-bg-accent-soft .wf-btn:active{color:var(--color-on-accent-fill)}

/* Navbar: brand centred over the links, a gold rule underneath (the demo's .nav). */
.wf-navbar{background:var(--color-bg);border-bottom:${RULE}}
.wf-navbar__inner,.wf-navbar--centered .wf-navbar__inner{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.5rem 2.25rem;min-height:0;padding-block:1.25rem}
.wf-navbar__brand,.wf-navbar--centered .wf-navbar__brand{order:-1;flex:1 0 100%;margin:0;text-align:center;${H};font-size:calc(var(--heading-scale) * 1.375rem);letter-spacing:.3em;line-height:1.3;color:var(--color-accent)}
.wf-navbar--centered .wf-navbar__nav,.wf-navbar--simple .wf-navbar__nav{margin:0;grid-column:auto;justify-self:auto}
.wf-navbar__links{justify-content:center;gap:.25rem 2.25rem}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{margin:0;padding:.35rem 0;border-radius:0;border-bottom:1px solid transparent;${SANS};color:var(--color-text);font-size:.8125rem;font-weight:400;letter-spacing:.22em;text-transform:uppercase;transition:color .4s,border-color .4s}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{color:var(--color-accent);border-bottom-color:${GOLD};text-decoration:none}
.wf-navbar__cta,.wf-navbar--centered .wf-navbar__cta{grid-column:auto;justify-self:auto;min-height:0;padding:.5rem 1.4rem;font-size:.75rem}
.wf-navbar__menu{flex:0 0 auto}
.wf-navbar__toggle{border:${RULE};border-radius:0;color:var(--color-accent);${SANS};font-size:.75rem;letter-spacing:.25em;text-transform:uppercase}
.wf-navbar__panel{background:var(--color-bg);border-bottom:${RULE};text-align:center}
.wf-navbar__panel-links a{${H};font-size:1rem;letter-spacing:.2em;color:var(--color-text);border-bottom:1px solid ${mix(GOLD, 35)};transition:color .4s}
.wf-navbar__panel-links a:hover,.wf-navbar__panel-links a[aria-current="page"]{color:var(--color-accent)}
.wf-navbar__panel :focus-visible{outline-color:var(--color-accent)}
html{scroll-padding-top:7rem}

/* Hero: night plate, fans in the four corners, double-framed centred block. */
.wf-hero{--fan:clamp(5rem,12vw,9.5rem);position:relative;isolation:isolate;overflow:clip;display:grid;place-items:center;text-align:center;padding-block:clamp(3.5rem,8vw,6rem);min-height:min(84vh,48rem);background:var(--color-bg)}
.wf-hero::before{content:"";position:absolute;z-index:-1;inset:.75rem;pointer-events:none;background:${GOLD};opacity:.85;-webkit-mask:${FANS};mask:${FANS}}
.wf-hero__inner{width:100%;position:relative}
.wf-hero__content{position:relative;max-width:40rem;margin-inline:auto;padding:clamp(2.25rem,6vw,3.75rem) clamp(1.25rem,4vw,2.125rem);border:${RULE};outline:${RULE};outline-offset:8px;background:var(--color-bg);text-align:center;display:flex;flex-direction:column;align-items:center}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.875rem, 1rem + 4.2vw, 4.25rem));line-height:1.08;letter-spacing:.18em;color:var(--color-accent);text-wrap:balance;overflow-wrap:anywhere}
.wf-hero__title::after{${RL()}}
.wf-hero .wf-eyebrow{margin-bottom:1rem}
.wf-hero__subtitle{max-width:44ch;margin:0 auto 1.75rem;color:var(--color-text);font-size:1.0625rem;line-height:1.6}
.wf-hero__actions{gap:.9rem;justify-content:center}
.wf-hero--split{--fan:clamp(3.5rem,7vw,6rem);padding-block:calc(var(--fan) + 2.5rem)}
.wf-hero--split .wf-hero__inner{max-width:74rem}
.wf-hero--split .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.5rem, .8rem + 2.6vw, 2.75rem));letter-spacing:.14em}
.wf-hero--split .wf-hero__media{position:relative;border:${RULE};padding:.5rem;background:var(--color-bg);${FRAME}}
.wf-hero--split .wf-hero__img{border-radius:0;display:block;width:100%}
.wf-hero__art{border-radius:0}
.wf-hero__shape--a{background:${mix(GOLD, 22)}}
.wf-hero__shape--a::before{background:${mix(GOLD, 40)}}
.wf-hero__shape--b{background:${mix(GOLD, 16)}}
.wf-hero__shape--c::before{background:${mix(GOLD, 30)}}
.wf-hero__shape--c::after{background:${GOLD}}
.wf-hero__shape--d::before{background:${mix(GOLD, 26)}}
.wf-hero--centered .wf-hero__media{max-width:40rem;margin-top:2.5rem;border:${RULE};padding:.5rem;${FRAME}}
.wf-hero--centered .wf-hero__img{border-radius:0}
.wf-hero--fullbleed,.wf-hero--fullbleed:not(.wf-hero--with-image){background:var(--color-bg);color:var(--color-text);display:grid;align-items:center}
.wf-hero--fullbleed .wf-hero__title{color:var(--color-accent)}
.wf-hero--fullbleed .wf-eyebrow{color:var(--color-accent)}
.wf-hero--fullbleed .wf-hero__subtitle{color:var(--color-text)}
.wf-hero--fullbleed .wf-btn{color:var(--color-accent);border-color:${GOLD}}
.wf-hero--fullbleed .wf-btn--secondary{border-color:${mix(GOLD, 60)}}
.wf-hero--fullbleed .wf-btn:hover,.wf-hero--fullbleed .wf-btn:focus-visible,.wf-hero--fullbleed .wf-btn:active{color:var(--color-on-accent-fill);border-color:${GOLD}}
.wf-hero--fullbleed.wf-hero--with-image{background:var(--color-bg)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__media{z-index:-2}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__media::after{background:linear-gradient(var(--color-scrim),var(--color-scrim))}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__content{background:${mix("var(--color-bg)", 88)}}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__title,.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow{color:var(--color-accent)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{color:var(--color-text)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn{color:var(--color-accent);border-color:${GOLD}}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn:hover,.wf-hero--fullbleed.wf-hero--with-image .wf-btn:focus-visible,.wf-hero--fullbleed.wf-hero--with-image .wf-btn:active{color:var(--color-on-accent-fill)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-text)}
.wf-hero--editorial{display:block;min-height:0;text-align:center}
.wf-hero--editorial::before{content:none}
.wf-hero--editorial .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.75rem, 1rem + 3.6vw, 3.5rem))}
.wf-hero--editorial .wf-hero__masthead{border-top:${RULE};border-bottom:${RULE};padding:1.5rem 0}
.wf-hero--editorial .wf-hero__figure{${FRAME};margin-top:2rem}
.wf-hero--editorial .wf-hero__img{border-radius:0}
.wf-hero--editorial .wf-hero__deck>*+*{border-left:1px solid ${mix(GOLD, 50)}}
.wf-hero__caption{color:var(--color-muted);font-size:.8125rem;letter-spacing:.12em;text-transform:uppercase;text-align:center}

/* Section titles: centred gold Cinzel with a diamond rule beneath. */
${SECTION_HEADINGS.join(",")}{font-size:calc(var(--heading-scale) * clamp(1.5rem, 1rem + 2vw, 2.25rem));line-height:1.2;color:var(--color-accent)}
.wf-cards__heading,.wf-gallery__heading,.wf-testimonials__heading,.wf-video__heading,.wf-cta__heading{text-align:center}
.wf-cards__heading::after,.wf-gallery__heading::after,.wf-testimonials__heading::after,.wf-video__heading::after,.wf-cta__heading::after,.wf-form__heading::after,.wf-text__heading::after,.wf-text-image__heading::after{${RL("max-width:14rem;")}margin-bottom:0}
.wf-text__heading,.wf-text-image__heading,.wf-form__heading{text-align:inherit}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:var(--color-muted)}
.wf-cards__intro,.wf-gallery__intro{text-align:center;margin-inline:auto}

/* Prose: the demo's centred 760px column. */
.wf-text .wf-container{max-width:calc(47.5rem + 2 * clamp(1.25rem,5vw,3rem))}
.wf-text--single .wf-text__heading,.wf-text--single .wf-text__body{text-align:center}
.wf-text__body,.wf-text-image__body{line-height:1.75;font-size:1.0625rem}
.wf-text__body--editorial>p:first-child::first-letter{font-family:var(--font-heading);color:var(--color-accent)}
.wf-text--two-column .wf-container{max-width:74rem}
.wf-text--two-column .wf-text__body{border-left:1px solid ${mix(GOLD, 50)};padding-left:1.25rem}
.wf-text-image__media{border:${RULE};padding:.5rem;${FRAME}}
.wf-text-image__img{border-radius:0;display:block;width:100%}
.wf-text-image__shape--a{background:${mix(GOLD, 24)}}
.wf-text-image__shape--b{background:${mix(GOLD, 16)}}
.wf-text-image__shape--c{background:${GOLD}}

/* Panels: framed in gold with the double frame shadow; diamond glyph above the title. */
${PANELS.join(",")}{position:relative;border:${RULE};border-radius:0;background:var(--color-surface);padding:1.75rem 1.5rem;${FRAME};transition:${MOVE}}
.wf-cards--boxed .wf-cards__item:hover,.wf-testimonials--grid .wf-testimonials__item:hover{background:var(--color-surface);box-shadow:0 0 0 4px var(--color-bg),0 0 0 5px ${GOLD},0 0 0 9px var(--color-bg),0 0 0 10px ${mix(GOLD, 45)}}
.wf-cards--boxed .wf-cards__item{padding:1.5rem 0}
.wf-cards--boxed .wf-cards__item>*:not(.wf-cards__img){padding-inline:1.5rem}
.wf-cards--boxed .wf-cards__img{margin:-1.5rem 0 1.25rem;width:100%}
.wf-cards__item{text-align:center}
.wf-cards__img{border-radius:0;border-bottom:${RULE}}
.wf-cards__title{${H};font-size:1.125rem;letter-spacing:.14em;line-height:1.3;color:var(--color-accent)}
.wf-cards__text{color:var(--color-muted);font-size:.9375rem}
.wf-cards__link{color:var(--color-accent);font-size:.75rem;font-weight:600;letter-spacing:.25em;text-transform:uppercase;text-decoration:none;border-bottom:1px solid transparent;transition:border-color .4s,color .4s}
.wf-cards__link::after{content:" \\25C6";font-size:.6em;vertical-align:.15em}
.wf-cards__link:hover{border-bottom-color:${GOLD}}
/* The demo's service grid: one gold frame, hairline dividers between cells. */
.wf-cards--grid .wf-cards__list{gap:0;border:${RULE}}
.wf-cards--grid .wf-cards__item{padding:2.125rem 1.375rem;border-right:${RULE};transition:background-color .5s}
.wf-cards--grid .wf-cards__item:last-child{border-right:0}
.wf-cards--grid .wf-cards__item:hover{background:var(--color-surface)}
.wf-cards--grid .wf-cards__item::before{content:"\\25C6";display:block;color:var(--color-accent);font-size:1.875rem;line-height:1;margin-bottom:.75rem}
.wf-cards--numbered .wf-cards__item{text-align:center}
.wf-cards--numbered .wf-cards__item::before{width:2.875rem;height:2.875rem;margin-inline:auto;border:${RULE};border-radius:0;background:none;color:var(--color-accent);font-family:var(--font-heading);font-weight:700;letter-spacing:0;transform:rotate(45deg);display:grid;place-items:center}

/* Testimonials: centred serif quotes between gold rules. */
.wf-testimonials__item{text-align:center}
.wf-testimonials__quote{font-family:var(--font-heading);font-weight:400;text-transform:none;font-size:clamp(1.0625rem,.9rem + .8vw,1.375rem);letter-spacing:.04em;line-height:1.6;color:var(--color-text)}
.wf-testimonials__quote::before{content:"\\25C6";display:block;margin-bottom:.75rem;color:var(--color-accent);font-size:.9rem}
.wf-testimonials__author,.wf-testimonials__item footer{justify-content:center}
.wf-testimonials__name{font-size:.8125rem;font-weight:600;letter-spacing:.25em;text-transform:uppercase;color:var(--color-accent)}
.wf-testimonials__role{color:var(--color-muted);font-size:.8125rem;letter-spacing:.1em}
.wf-testimonials__avatar{border-radius:0;border:${RULE};padding:2px}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-size:clamp(1.25rem,1rem + 1.6vw,2rem)}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){border-top:${RULE}}

/* Gallery: framed plates. */
.wf-gallery__link{display:block;position:relative;overflow:hidden;border:${RULE};border-radius:0;padding:.375rem;background:var(--color-bg)}
.wf-gallery__link:focus-visible{outline-offset:2px;outline-color:var(--color-accent)}
.wf-gallery__img{border-radius:0;transition:transform .8s var(--ease),opacity .4s}
.wf-gallery__link:hover .wf-gallery__img,.wf-gallery__link:focus-visible .wf-gallery__img{transform:scale(1.04)}
.wf-gallery__caption{color:var(--color-muted);font-size:.75rem;letter-spacing:.18em;text-transform:uppercase;text-align:center;padding-top:.5rem}
.wf-gallery__placeholder{border:${RULE};background:var(--color-surface)}
.wf-gallery__nav,.wf-lightbox__btn{border:${RULE};border-radius:0;background:var(--color-bg);color:var(--color-accent);transition:background-color .4s,color .4s}
.wf-gallery__nav:hover,.wf-lightbox__btn:hover{background:${GOLD};color:var(--color-on-accent-fill)}
.wf-lightbox{background:var(--color-bg);color:var(--color-text);border:4px double ${GOLD}}
.wf-lightbox::backdrop{background:rgba(0,0,0,.9)}
.wf-lightbox__img{border:${RULE};padding:.375rem}
.wf-lightbox__caption{color:var(--color-text);text-align:center;letter-spacing:.1em}
.wf-lightbox__count{color:var(--color-accent);opacity:1;letter-spacing:.25em}

/* CTA: a framed banner with fans in the corners. */
.wf-cta--banner{--fan:clamp(3.5rem,9vw,7rem);position:relative;isolation:isolate;overflow:clip;text-align:center;background:var(--color-surface);color:var(--color-text);border-block:${RULE}}
.wf-cta--banner::before{content:"";position:absolute;z-index:-1;inset:.625rem;pointer-events:none;background:${GOLD};opacity:.7;-webkit-mask:${FANS};mask:${FANS}}
.wf-cta--banner .wf-cta__heading{color:var(--color-accent)}
.wf-cta--banner .wf-btn--primary{color:var(--color-accent)}
.wf-cta--banner .wf-btn--primary:hover,.wf-cta--banner .wf-btn--primary:focus-visible{color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-cta__text{color:var(--color-muted)}
.wf-cta--split .wf-cta__inner{padding:clamp(1.5rem,3vw,2.25rem)}

/* Video: a gold-framed plate with an engraved play button. */
.wf-video__frame{border:${RULE};padding:.5rem;background:var(--color-surface);${FRAME};border-radius:0}
.wf-video__frame:not(:has(.wf-video__poster)){background-image:repeating-linear-gradient(135deg,transparent 0 12px,${mix(GOLD, 14)} 12px 13px)}
.wf-video__poster{border-radius:0}
.wf-video__play{border:${RULE};border-radius:0;background:${mix("var(--color-bg)", 80)};color:var(--color-accent);transform:rotate(45deg);transition:background-color .4s,color .4s}
.wf-video__play>*{transform:rotate(-45deg)}
.wf-video__frame:hover .wf-video__play{background:${GOLD};color:var(--color-on-accent-fill)}
.wf-video__note{color:var(--color-muted);font-size:.8125rem;text-align:center}

/* Form: the demo's reservation card (surface, gold frame, outline at 6px); labels in gold caps. */
.wf-form--simple .wf-form__form{max-width:38rem;margin-inline:auto;border:4px double ${GOLD};background:var(--color-surface);padding:clamp(1.25rem,4vw,1.875rem)}
.wf-form__form{gap:.9rem}
.wf-form__label{font-size:.75rem;font-weight:400;letter-spacing:.2em;text-transform:uppercase;color:var(--color-accent)}
.wf-form__input{min-height:2.75rem;border:${RULE};border-radius:0;background:var(--color-bg);color:var(--color-text);padding:.75rem .875rem;${SANS};transition:border-color .3s,box-shadow .3s}
.wf-form__input:hover{box-shadow:0 0 0 1px ${GOLD}}
.wf-form__input:focus-visible{outline:2px solid var(--color-accent);outline-offset:2px;box-shadow:0 0 0 1px ${GOLD}}
.wf-form__input::placeholder{color:var(--color-muted)}
.wf-form__status:empty{display:none}
.wf-form__status{color:var(--color-text);letter-spacing:.06em;text-align:center;padding:.65rem .9rem;border:${RULE};background:var(--color-bg)}

/* Footer: gold rule on top, centred, tracked caps links. */
.wf-footer{background:var(--color-bg);color:var(--color-muted);border-top:${RULE};text-align:center;font-size:.8125rem;letter-spacing:.1em}
.wf-footer__inner{justify-content:center;text-align:center}
.wf-footer__links{justify-content:center}
.wf-footer__links a{color:var(--color-text);font-size:.75rem;letter-spacing:.22em;text-transform:uppercase;text-decoration:none;border-bottom:1px solid transparent;transition:color .4s,border-color .4s}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{color:var(--color-accent);border-bottom-color:${GOLD}}
.wf-footer--columns .wf-footer__text{${H};font-size:1.125rem;letter-spacing:.3em;color:var(--color-accent)}

main.wf-404{text-align:center}
main.wf-404 h1{font-size:clamp(4rem,2rem + 12vw,10rem);letter-spacing:.14em;color:var(--color-accent)}
main.wf-404 a{display:inline-block;padding:.85rem 2.25rem;border:${RULE};color:var(--color-accent);font-size:.8125rem;font-weight:600;letter-spacing:.3em;text-transform:uppercase;text-decoration:none;transition:background-color .5s,color .5s}
main.wf-404 a:hover,main.wf-404 a:focus-visible{background:${GOLD};color:var(--color-on-accent-fill)}

@media (max-width:767px){
.wf-hero{--fan:3.5rem}
.wf-hero__content{outline-offset:6px;margin-inline:.5rem}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.5rem, .6rem + 6vw, 2.25rem));letter-spacing:.12em}
.wf-navbar__brand,.wf-navbar--centered .wf-navbar__brand{letter-spacing:.2em;font-size:calc(var(--heading-scale) * 1.125rem)}
.wf-btn{letter-spacing:.2em;padding-inline:1.4rem}
.wf-cards--grid .wf-cards__item{border-right:0;border-bottom:${RULE}}
.wf-cards--grid .wf-cards__item:last-child{border-bottom:0}
.wf-text--two-column .wf-text__body{border-left:0;padding-left:0}
}
`;
