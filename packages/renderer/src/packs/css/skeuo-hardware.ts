// Skeuomorphic Hardware, ported from the Forme atlas demo (demos/skeuo-hardware.html): a device
// panel. The page is anthracite brushed metal (a 1px/3px repeating-linear-gradient grain); cards,
// testimonials, the form, the video and the footer are metal "units" (vertical metal gradient, 14px
// radius, black hairline, inset top highlight and bottom shade, deep drop shadow) with a screw
// (radial-gradient) in each top corner; the navbar is the device's front strip with an LED in
// front of the brand; buttons are keycaps with a hard 4px "stem" shadow that sink on :active
// (translateY(2px) here, 3px in the demo; the brief says 2px); the primary key is orange. Status
// boxes and the footer line are green LCD wells. Focus is an orange outline.
// Colours only through theme variables plus black/white rgba. Raw inks (--color-accent-fill,
// --color-accent-2, --color-x1, --color-x2) are fills, borders, LEDs and glows; the one raw-ink
// text use is the LCD readout (--color-accent-2 on a near-black well, > 9:1, see the report).
// Body text, links and eyebrows use --color-text, --color-muted and --color-accent (AA by packTokens).

const INK = "var(--color-text)";
const MUTED = "var(--color-muted)";
const SURF = "var(--color-surface)";
const BG = "var(--color-bg)";
const ORANGE = "var(--color-accent-fill)";
const GREEN = "var(--color-accent-2)";
const MIX = (a: string, p: number, b: string) => `color-mix(in srgb,${a} ${p}%,${b})`;
const EDGE = "rgba(0,0,0,.85)"; // the demo's #111 hairline
const GRAIN = "repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0 1px,transparent 1px 3px)";
// Unit plate: top is the surface (muted text keeps >= 4.5:1), the bottom sinks toward the ground.
const PLATE = `linear-gradient(180deg,${SURF},${MIX(SURF, 55, BG)})`;
const PLATE_G = `${GRAIN},${PLATE}`;
const UNIT_SHADOW = "inset 0 1px 0 rgba(255,255,255,.14),inset 0 -2px 0 rgba(0,0,0,.45),0 14px 30px rgba(0,0,0,.5)";
const SCREW = `radial-gradient(circle at 35% 30%,${MIX(INK, 60, SURF)},${MIX(BG, 80, "rgba(0,0,0,.5)")})`;
const KEY = `linear-gradient(180deg,${MIX(SURF, 82, INK)},${MIX(SURF, 100, BG)})`;
const KEY_HOVER = `linear-gradient(180deg,${MIX(SURF, 74, INK)},${MIX(SURF, 92, BG)})`;
const KEY_ON = `linear-gradient(180deg,${MIX(ORANGE, 82, INK)},${ORANGE})`;
const KEY_ON_HOVER = `linear-gradient(180deg,${MIX(ORANGE, 70, INK)},${MIX(ORANGE, 92, INK)})`;
const STEM = "0 4px 0 rgba(0,0,0,.85),0 5px 6px rgba(0,0,0,.55)";
const STEM_DOWN = "0 2px 0 rgba(0,0,0,.85)";
const HI = "inset 0 1px 0 rgba(255,255,255,.28)";
const WELL = "inset 0 2px 8px rgba(0,0,0,.85),0 1px 0 rgba(255,255,255,.14)";
const LCD = `background:${MIX(GREEN, 8, "rgba(0,0,0,.92)")};color:${GREEN};box-shadow:${WELL};text-shadow:0 0 8px ${MIX(GREEN, 40, "transparent")}`;
const LED_ON = `background:radial-gradient(circle at 35% 30%,${MIX(GREEN, 55, INK)},${GREEN} 55%);box-shadow:0 0 10px ${GREEN},inset 0 0 3px rgba(255,255,255,.55)`;
const LED_RED = `background:radial-gradient(circle at 35% 30%,${MIX(ORANGE, 55, INK)},${ORANGE} 55%);box-shadow:0 0 10px ${ORANGE},inset 0 0 3px rgba(255,255,255,.55)`;
const ENGRAVE = "text-shadow:0 1px 0 rgba(0,0,0,.7)";
const MOVE = "transform .08s var(--ease),box-shadow .08s var(--ease),background-color var(--dur) var(--ease),color var(--dur) var(--ease)";
const H = `font-family:var(--font-heading);font-weight:var(--heading-weight);text-transform:uppercase;letter-spacing:.08em;line-height:1.1;overflow-wrap:anywhere;${ENGRAVE}`;
const FOCUS = `outline:2px solid ${ORANGE};outline-offset:3px`;

const UNITS = [
  ".wf-cards--boxed .wf-cards__item",
  ".wf-testimonials--grid .wf-testimonials__item",
  ".wf-testimonials--spotlight .wf-testimonials__item:first-child",
  ".wf-form__inner",
  ".wf-video__inner",
  ".wf-cta--banner .wf-cta__inner",
  ".wf-cta--split .wf-cta__inner",
].join(",");
const UNITS_B = UNITS.split(",").map((s) => `${s}::before`).join(",");
const UNITS_A = UNITS.split(",").map((s) => `${s}::after`).join(",");

const SECTION_HEADINGS = [".wf-text__heading", ".wf-text-image__heading", ".wf-cards__heading", ".wf-gallery__heading", ".wf-testimonials__heading", ".wf-video__heading", ".wf-form__heading", ".wf-cta__heading"].join(",");

const BTN = (state: string) =>
  ["", ".wf-hero--fullbleed ", ".wf-hero--fullbleed:not(.wf-hero--with-image) ", ".wf-cta--banner "]
    .flatMap((ctx) => [`${ctx}.wf-btn${state}`, `${ctx}.wf-btn--primary${state}`, `${ctx}.wf-btn--secondary${state}`])
    .join(",");
const PRI = (state: string) =>
  ["", ".wf-hero--fullbleed ", ".wf-hero--fullbleed:not(.wf-hero--with-image) ", ".wf-cta--banner "].map((ctx) => `${ctx}.wf-btn--primary${state}`).join(",");

export const CSS = `
body{background-color:${BG};background-image:${GRAIN};font-size:.9375rem;line-height:1.6;overflow-x:clip}
h1,h2,h3{${H}}
:focus-visible{${FOCUS}}
::selection{background:${ORANGE};color:var(--color-on-accent-fill)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text)}
.wf-section.wf-bg-surface:not(.wf-navbar):not(.wf-footer){background:${PLATE_G};box-shadow:inset 0 1px 0 rgba(255,255,255,.1),inset 0 -2px 0 rgba(0,0,0,.5),0 -1px 0 rgba(0,0,0,.85),0 1px 0 rgba(0,0,0,.85)}
.wf-section.wf-bg-accent-soft:not(.wf-navbar):not(.wf-footer){background:${MIX("var(--color-accent-soft)", 100, "transparent")};box-shadow:inset 0 1px 0 rgba(255,255,255,.1),inset 0 -2px 0 rgba(0,0,0,.4)}
.wf-prose a{color:var(--color-accent);text-decoration:underline;text-underline-offset:.2em}
.wf-prose a:hover{color:${INK}}
.wf-prose strong{font-weight:700}
.wf-eyebrow{display:inline-flex;align-items:center;gap:.625rem;font-family:var(--font-heading);font-size:.9375rem;font-weight:700;letter-spacing:.16em;text-transform:uppercase;line-height:1.4;color:var(--color-accent);${ENGRAVE}}
.wf-eyebrow::before{content:"";flex:none;width:.625rem;height:.625rem;border-radius:50%;${LED_RED}}
.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow::before{${LED_RED}}

/* Units: metal plates with a screw in each top corner. Padding and the card image bleed are the base ones. */
${UNITS}{position:relative;background:${PLATE_G};border:1px solid ${EDGE};border-radius:14px;box-shadow:${UNIT_SHADOW}}
${UNITS_B},${UNITS_A}{content:"";position:absolute;top:10px;width:9px;height:9px;border-radius:50%;background:${SCREW};box-shadow:inset 0 0 0 1px ${EDGE};z-index:2;pointer-events:none}
${UNITS_B}{left:10px}
${UNITS_A}{right:10px}
.wf-cards--boxed .wf-cards__item{padding-top:clamp(1.75rem,3.5vw,2.25rem)}
.wf-cards--boxed .wf-cards__img{margin-top:calc(-1 * clamp(1.75rem,3.5vw,2.25rem));border-radius:13px 13px 0 0}
.wf-testimonials--grid .wf-testimonials__item,.wf-testimonials--spotlight .wf-testimonials__item:first-child{padding:clamp(1.75rem,3.5vw,2.25rem) clamp(1.25rem,3vw,1.75rem) clamp(1.25rem,3vw,1.75rem);border-left:1px solid ${EDGE}}
.wf-form__inner,.wf-video__inner,.wf-cta--banner .wf-cta__inner{padding:clamp(1.75rem,4vw,2.5rem) clamp(1.25rem,4vw,2.5rem) clamp(1.25rem,4vw,2.5rem)}
.wf-cta--split .wf-cta__inner{padding:clamp(1.75rem,4vw,2.5rem) clamp(1.25rem,4vw,2.5rem) clamp(1.25rem,4vw,2.5rem)}
.wf-form__inner,.wf-cta--banner .wf-cta__inner,.wf-cta--split .wf-cta__inner,.wf-video__inner{width:calc(100% - 2 * clamp(1.25rem,5vw,3rem))}
.wf-form__inner,.wf-cta--banner .wf-cta__inner,.wf-cta--split .wf-cta__inner{max-width:calc(74rem - 2 * clamp(1.25rem,5vw,3rem))}

/* Buttons: keycaps with a hard stem; they sink on :active; primary is lit orange. */
.wf-btn{min-height:2.875rem;padding:.6875rem 1.5rem;border:1px solid ${EDGE};border-radius:8px;font-family:var(--font-heading);font-size:1.0625rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;line-height:1.2;transition:${MOVE}}
${BTN("")}{background:${KEY};color:${INK};box-shadow:${HI},${STEM};text-decoration:none;${ENGRAVE}}
${PRI("")}{background:${KEY_ON};color:var(--color-on-accent-fill);text-shadow:none}
${BTN(":hover")}{background:${KEY_HOVER};color:${INK};transform:none}
${PRI(":hover")}{background:${KEY_ON_HOVER};color:var(--color-on-accent-fill)}
${BTN(":focus-visible")}{${FOCUS}}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn:focus-visible{outline-color:var(--color-on-scrim)}
${BTN(":active")}{transform:translateY(2px);box-shadow:${HI},${STEM_DOWN}}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary{background:${KEY};color:${INK}}

/* Navbar: the front strip; the LED lights the brand and the current page. */
.wf-navbar{background:linear-gradient(180deg,${MIX(SURF, 85, INK)},${MIX(SURF, 60, BG)});border-bottom:2px solid ${EDGE};box-shadow:0 2px 0 rgba(255,255,255,.12),0 8px 18px rgba(0,0,0,.4)}
.wf-navbar__inner{min-height:4rem}
.wf-navbar__brand{display:inline-flex;align-items:center;gap:.625rem;${H};font-size:calc(var(--heading-scale) * 1.5rem);letter-spacing:.14em;color:${INK}}
.wf-navbar__brand::before{content:"";flex:none;width:.75rem;height:.75rem;border-radius:50%;${LED_ON}}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{position:relative;display:inline-flex;align-items:center;gap:.5rem;padding:.5rem .875rem;border-radius:8px;color:${INK};font-size:.8125rem;font-weight:400;letter-spacing:.14em;text-transform:uppercase;text-decoration:none;transition:${MOVE}}
.wf-navbar__links a:hover{color:${INK};background:rgba(0,0,0,.28);box-shadow:inset 0 1px 3px rgba(0,0,0,.7)}
.wf-navbar__links a[aria-current="page"]{color:${INK};text-decoration:none;background:rgba(0,0,0,.35);box-shadow:inset 0 2px 5px rgba(0,0,0,.8),0 1px 0 rgba(255,255,255,.12)}
.wf-navbar__links a[aria-current="page"]::before,.wf-navbar__panel-links a[aria-current="page"]::before{content:"";flex:none;width:.5rem;height:.5rem;border-radius:50%;${LED_ON}}
.wf-navbar__links a:focus-visible{${FOCUS};outline-offset:2px}
.wf-navbar__brand:focus-visible{${FOCUS}}
.wf-navbar__cta{min-height:2.5rem;padding:.4375rem 1.25rem}
.wf-navbar__toggle{min-height:2.75rem;padding:.5rem 1rem;border:1px solid ${EDGE};border-radius:8px;background:${KEY};color:${INK};font-family:var(--font-heading);font-size:1rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;box-shadow:${HI},${STEM};transition:${MOVE}}
.wf-navbar__toggle:active{transform:translateY(2px);box-shadow:${HI},${STEM_DOWN}}
.wf-navbar__toggle:focus-visible{${FOCUS}}
.wf-navbar__menu[open] .wf-navbar__toggle{background:${KEY_ON};color:var(--color-on-accent-fill);text-shadow:none}
.wf-navbar__panel{background:${PLATE_G};border-bottom:2px solid ${EDGE};box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 14px 24px rgba(0,0,0,.6)}
.wf-navbar__panel-links a{display:flex;align-items:center;gap:.625rem;padding:.875rem .25rem;border-bottom:1px solid ${EDGE};box-shadow:0 1px 0 rgba(255,255,255,.08);color:${INK};font-size:calc(var(--heading-scale) * 1.375rem);letter-spacing:.1em;text-transform:uppercase;${ENGRAVE}}
.wf-navbar__panel-links a:hover{color:var(--color-accent)}
.wf-navbar__panel-links a:focus-visible{${FOCUS};outline-offset:-3px}

/* Hero. */
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.75rem,1.6rem + 5.2vw,6rem));line-height:1.1;color:${INK};text-shadow:0 2px 0 rgba(0,0,0,.9)}
.wf-hero__subtitle{color:${MUTED};max-width:38ch;font-size:1rem}
.wf-hero--centered .wf-hero__subtitle{margin-inline:auto}
.wf-hero--editorial .wf-hero__title{line-height:1.1}
.wf-hero__actions{gap:1rem;margin-top:1.75rem}
.wf-hero__img{border:1px solid ${EDGE};border-radius:14px;box-shadow:${UNIT_SHADOW}}
.wf-hero--fullbleed .wf-hero__img{border:0;border-radius:0;box-shadow:none}
.wf-hero__art{border:1px solid ${EDGE};border-radius:14px;box-shadow:${UNIT_SHADOW}}
.wf-hero__shape--a{background:${GREEN};opacity:.9}
.wf-hero__shape--a::before{background:${ORANGE}}
.wf-hero__shape--b{background:${ORANGE}}
.wf-hero__shape--c::before{background:${MIX(SURF, 70, INK)}}
.wf-hero__shape--c::after{background:${ORANGE}}
.wf-hero__shape--d::before{background:${MIX(SURF, 70, INK)}}
/* Fullbleed without an image: a lit device panel, not the accent colour. */
.wf-hero--fullbleed:not(.wf-hero--with-image){align-items:center;min-height:0;padding-block:clamp(3rem,7vw,5.5rem);background:${PLATE_G};color:${INK};box-shadow:inset 0 1px 0 rgba(255,255,255,.1),inset 0 -2px 0 rgba(0,0,0,.5)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-eyebrow{color:var(--color-accent)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__subtitle{color:${MUTED}}
/* With an image: the base scrim stays; type is white on it. */
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__title{color:var(--color-on-scrim);text-shadow:0 2px 0 rgba(0,0,0,.9)}
.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow,.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{color:var(--color-on-scrim);text-shadow:0 1px 2px rgba(0,0,0,.8)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial .wf-hero__masthead{border-top:3px double ${EDGE}}
.wf-hero--editorial .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.5rem,1.4rem + 4.6vw,5rem))}
.wf-hero__caption{color:${MUTED}}

/* Sections. */
${SECTION_HEADINGS}{font-size:calc(var(--heading-scale) * clamp(1.75rem,1.2rem + 2vw,2.75rem));color:${INK}}
.wf-cta .wf-cta__heading{line-height:1.1}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:${MUTED}}
.wf-text__body,.wf-text-image__body{font-size:1rem;line-height:1.7}
.wf-text__body--editorial>p:first-child::first-letter{font-family:var(--font-heading);font-weight:700;color:var(--color-accent);font-size:3.6em;line-height:.85}
.wf-text__body--editorial{column-rule:2px groove ${EDGE}}
.wf-text-image__img,.wf-text-image__art{border:1px solid ${EDGE};border-radius:14px;box-shadow:${UNIT_SHADOW}}
.wf-text-image__shape--a{background:${ORANGE}}
.wf-text-image__shape--b{background:${GREEN}}
.wf-text-image__shape--c{background:${MIX(SURF, 70, INK)}}
.wf-cards__title{${H};font-size:calc(var(--heading-scale) * 1.5rem);letter-spacing:.06em;color:${INK}}
.wf-cards__text{color:${MUTED}}
.wf-cards__img{border-radius:10px;border:1px solid ${EDGE}}
.wf-cards--boxed .wf-cards__img{border:0;border-bottom:1px solid ${EDGE}}
.wf-cards__link{color:var(--color-accent);font-weight:700;text-decoration:underline;text-underline-offset:.2em}
.wf-cards__link:hover{color:${INK}}
.wf-cards--grid .wf-cards__item{padding-top:1rem;border-top:2px groove ${EDGE}}
.wf-cards--numbered .wf-cards__item::before{width:2.5rem;height:2.5rem;border:1px solid ${EDGE};background:conic-gradient(from 0deg,${MIX(SURF, 100, BG)},${MIX(SURF, 62, INK)},${MIX(SURF, 100, BG)},${MIX(SURF, 62, INK)},${MIX(SURF, 100, BG)});color:${INK};font-size:1.25rem;text-shadow:0 1px 2px rgba(0,0,0,.9);box-shadow:inset 0 0 0 3px rgba(0,0,0,.5),0 4px 8px rgba(0,0,0,.6)}
.wf-testimonials__quote{font-family:var(--font-body);font-weight:400;font-size:1rem;letter-spacing:0;line-height:1.65;text-transform:none;text-shadow:none}
.wf-testimonials__name{font-weight:500;color:${INK}}
.wf-testimonials__role{color:${MUTED}}
.wf-testimonials__avatar{border:2px solid ${EDGE};box-shadow:0 0 0 1px rgba(255,255,255,.12)}

/* Gallery: pictures sit in recessed bezels; rings are drawn outside the link. */
.wf-gallery__link{padding:3px;border-radius:10px;background:rgba(0,0,0,.45);box-shadow:${WELL};transition:${MOVE}}
.wf-gallery__link:hover{outline:2px solid ${ORANGE};outline-offset:2px}
.wf-gallery__link:focus-visible{${FOCUS}}
.wf-gallery__caption{color:${MUTED}}
.wf-gallery__placeholder{border:2px dashed ${MIX(INK, 30, "transparent")};background:rgba(0,0,0,.35)}
.wf-gallery--carousel .wf-gallery__list{padding:10px 10px 1.25rem}
.wf-gallery__nav,.wf-lightbox__btn{border:1px solid ${EDGE};border-radius:50%;background:${KEY};color:${INK};box-shadow:${HI},${STEM};transition:${MOVE}}
.wf-gallery__nav:hover,.wf-lightbox__btn:hover{background:${KEY_HOVER};color:${INK}}
.wf-gallery__nav:active,.wf-lightbox__btn:active{transform:translateY(2px);box-shadow:${HI},${STEM_DOWN}}
.wf-gallery__nav:focus-visible,.wf-lightbox__btn:focus-visible{${FOCUS}}
.wf-lightbox{background:rgba(0,0,0,.94);color:var(--color-on-scrim)}
.wf-lightbox::backdrop{background:rgba(0,0,0,.82)}
.wf-lightbox__img{border:1px solid ${EDGE};border-radius:10px;box-shadow:0 14px 30px rgba(0,0,0,.7)}
.wf-lightbox__caption,.wf-lightbox__count{opacity:1;color:var(--color-on-scrim)}
.wf-lightbox__btn:focus-visible{outline-color:var(--color-on-scrim)}

/* CTA: a banner unit, not an orange band. */
.wf-cta--banner{background:transparent;color:${INK}}
.wf-cta--banner .wf-cta__text{color:${MUTED}}
.wf-cta--banner .wf-cta__heading{color:${INK}}

/* Video: an LCD-dark screen in a bezel. */
.wf-video__frame{border:1px solid ${EDGE};border-radius:8px;background:rgba(0,0,0,.6);box-shadow:${WELL}}
.wf-video__play{background:${KEY_ON};color:var(--color-on-accent-fill);box-shadow:${HI},${STEM}}
.wf-video__frame:hover .wf-video__play{background:${KEY_ON_HOVER}}
.wf-video__note{color:${MUTED}}
.wf-video__poster ~ .wf-video__preview .wf-video__note{color:var(--color-on-scrim)}

/* Form: engraved labels, recessed fields, an LCD status. */
.wf-form__form{gap:1.125rem}
.wf-form__label{font-family:var(--font-heading);font-size:.9375rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${INK};${ENGRAVE}}
.wf-form__input{min-height:2.875rem;padding:.625rem .875rem;border:1px solid ${EDGE};border-radius:6px;background:rgba(0,0,0,.4);color:${INK};box-shadow:${WELL};font-family:var(--font-body)}
.wf-form__textarea{min-height:8rem}
.wf-form__input::placeholder{color:${MUTED}}
.wf-form__input:focus-visible{${FOCUS};outline-offset:2px}
.wf-form__form .wf-btn:disabled{opacity:1;background:${KEY};color:${MUTED}}
.wf-form__status:empty{display:none}
.wf-form__status:not(:empty){padding:.625rem .875rem;border-radius:6px;font-family:var(--font-body);font-weight:500;letter-spacing:.06em;${LCD}}

/* Footer: the bottom panel; the line is an LCD readout. */
.wf-footer{background:linear-gradient(180deg,${MIX(SURF, 85, INK)},${MIX(SURF, 60, BG)});border-top:2px solid ${EDGE};box-shadow:inset 0 1px 0 rgba(255,255,255,.14);color:${MUTED}}
.wf-footer__text{display:block;width:fit-content;max-width:100%;padding:.5rem .875rem;border-radius:6px;font-family:var(--font-body);font-size:.875rem;letter-spacing:.1em;overflow-wrap:anywhere;${LCD}}
.wf-footer--columns .wf-footer__text{max-width:100%;font-family:var(--font-body);font-weight:400;letter-spacing:.1em;text-transform:none;font-size:1rem;line-height:1.4;padding:.75rem 1rem}
.wf-footer__links a{color:${INK};font-size:.8125rem;letter-spacing:.14em;text-transform:uppercase;font-weight:400;text-decoration:none}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{color:${INK};text-decoration:underline;text-underline-offset:.3em}
.wf-footer__links a:focus-visible{${FOCUS}}
.wf-footer--columns .wf-footer__links{font-size:.9375rem}

/* The 404 and form-sent pages come after the pack, hence main.wf-404: one unit. */
main.wf-404{position:relative;width:calc(100% - 2.5rem);max-width:34rem;min-height:0;margin:auto;padding:2.5rem clamp(1.25rem,4vw,2.5rem) 2rem;gap:1.25rem;background:${PLATE_G};border:1px solid ${EDGE};border-radius:14px;box-shadow:${UNIT_SHADOW}}
main.wf-404::before,main.wf-404::after{content:"";position:absolute;top:10px;width:9px;height:9px;border-radius:50%;background:${SCREW};box-shadow:inset 0 0 0 1px ${EDGE}}
main.wf-404::before{left:10px}
main.wf-404::after{right:10px}
main.wf-404 h1{font-size:clamp(2.25rem,1.4rem + 4vw,4rem);line-height:1.1;color:${INK}}
main.wf-404 a{display:inline-flex;align-items:center;min-height:2.875rem;padding:.6875rem 1.5rem;border:1px solid ${EDGE};border-radius:8px;background:${KEY_ON};color:var(--color-on-accent-fill);font-family:var(--font-heading);font-size:1.0625rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;text-decoration:none;box-shadow:${HI},${STEM};transition:${MOVE}}
main.wf-404 a:hover{background:${KEY_ON_HOVER}}
main.wf-404 a:active{transform:translateY(2px);box-shadow:${HI},${STEM_DOWN}}
main.wf-404 a:focus-visible{${FOCUS}}
`;
