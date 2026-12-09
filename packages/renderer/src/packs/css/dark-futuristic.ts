// Dark Futuristic, ported from the Forme atlas demo (demos/dark-futuristic.html):
// a command-centre HUD. Near-black ground with a teal vignette, 3.5% scanlines and a dotted
// grid over the page; angular panels whose top-left and bottom-right corners are chamfered with
// clip-path (14px; 8px on buttons), 1px teal borders, corner-bracket marks on the other two
// corners and an inner teal glow; Chakra Petch uppercase titles with wide tracking; JetBrains
// Mono body; blinking square status LEDs; every motion in steps() (the demo's steps(6)).
// Colours only through theme variables (color-mix of them for the teal tints) plus black rgba.
// Raw inks are used for fills, borders, glows and LEDs only; text uses --color-accent, which
// packTokens already guarantees at >= 4.5:1. Clipped elements drop clip-path on :focus-visible
// (or keep their padding wider than the cut) so rings and text are never cut.

const TEAL = "var(--color-accent-fill)";
const RED = "var(--color-accent-2)";
const BLUE = "var(--color-x1)";
const mix = (c: string, a: number) => `color-mix(in srgb,${c} ${a}%,transparent)`;
const LINE = mix(TEAL, 40);
const FAINT = mix(TEAL, 20);
const MOVE = "background-color var(--dur) var(--ease),color var(--dur) var(--ease),border-color var(--dur) var(--ease),box-shadow var(--dur) var(--ease),transform var(--dur) var(--ease)";
const chamfer = (n: number) => `clip-path:polygon(0 ${n}px,${n}px 0,100% 0,100% calc(100% - ${n}px),calc(100% - ${n}px) 100%,0 100%)`;
const H = "font-family:var(--font-heading);font-weight:600;text-transform:uppercase;letter-spacing:.08em";
const PANEL_BG = "linear-gradient(180deg,color-mix(in srgb,var(--color-surface) 92%,transparent),color-mix(in srgb,var(--color-bg) 92%,var(--color-surface)))";
// Corner brackets on the two unchamfered corners (top-right, bottom-left).
const BRACKETS = [
  `linear-gradient(${TEAL},${TEAL}) top right/14px 2px no-repeat`,
  `linear-gradient(${TEAL},${TEAL}) top right/2px 14px no-repeat`,
  `linear-gradient(${TEAL},${TEAL}) bottom left/14px 2px no-repeat`,
  `linear-gradient(${TEAL},${TEAL}) bottom left/2px 14px no-repeat`,
].join(",");
const PANEL = `border:1px solid ${LINE};background:${BRACKETS},${PANEL_BG};box-shadow:inset 0 0 24px ${mix(TEAL, 12)};${chamfer(14)};transition:${MOVE}`;
// Square LED, blinking in two steps.
const LED = `content:"";display:inline-block;width:.5rem;height:.5rem;margin-right:.6rem;background:${TEAL};box-shadow:0 0 10px ${TEAL};animation:wf-df-blink 1.2s steps(2) infinite`;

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

const MEDIA = [".wf-text-image__media", ".wf-video__frame", ".wf-hero--split .wf-hero__media", ".wf-hero--centered .wf-hero__media"];

export const CSS = `
body{background:radial-gradient(1200px 600px at 70% -10%,color-mix(in srgb,${TEAL} 16%,var(--color-bg)) 0,var(--color-bg) 60%) fixed,var(--color-bg);color:var(--color-text);letter-spacing:.01em}
body::before{content:"";position:fixed;inset:0;z-index:49;pointer-events:none;background-image:radial-gradient(${mix(TEAL, 22)} 1px,transparent 1.5px);background-size:24px 24px}
body::after{content:"";position:fixed;inset:0;z-index:50;pointer-events:none;background:repeating-linear-gradient(0deg,${mix(TEAL, 4)} 0 1px,transparent 1px 3px)}
::selection{background:${TEAL};color:var(--color-on-accent-fill)}
h1,h2,h3{${H};overflow-wrap:anywhere}
:focus-visible{outline:2px solid ${BLUE};outline-offset:3px;box-shadow:0 0 14px ${mix(BLUE, 60)}}
.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
@keyframes wf-df-blink{50%{opacity:.25}}
@keyframes wf-df-scan{from{transform:translateY(0)}to{transform:translateY(calc(100% + 6rem))}}
.wf-eyebrow{font-family:var(--font-body);font-size:.75rem;font-weight:400;letter-spacing:.2em;text-transform:uppercase;color:var(--color-accent)}
.wf-eyebrow::before{${LED}}
.wf-prose a{color:var(--color-accent);text-decoration-style:dashed;text-decoration-thickness:1px;text-underline-offset:.25em}
.wf-prose a:hover{background:${mix(TEAL, 12)}}
.wf-prose strong{color:var(--color-text);font-weight:700}

/* Buttons: clipped teal-outline HUD keys that fill in 4 steps; pressed = white flash. */
.wf-btn{min-height:2.75rem;padding:.65rem 1.5rem;border:1px solid ${TEAL};border-radius:0;background:transparent;color:var(--color-accent);font-family:var(--font-heading);font-size:.8125rem;font-weight:600;letter-spacing:.16em;text-transform:uppercase;${chamfer(8)};transition:background-color var(--dur) steps(4),color var(--dur) steps(4),border-color var(--dur) steps(4)}
.wf-btn--primary,.wf-btn--secondary{background:transparent;color:var(--color-accent)}
.wf-btn--primary:hover,.wf-btn--primary:focus-visible{background:${TEAL};color:var(--color-on-accent-fill)}
.wf-btn--secondary{border-color:${mix(TEAL, 55)};box-shadow:none}
.wf-btn--secondary:hover,.wf-btn--secondary:focus-visible{background:${TEAL};color:var(--color-on-accent-fill)}
.wf-btn:active{background:var(--color-text);color:var(--color-bg);border-color:var(--color-text)}
.wf-btn:focus-visible{clip-path:none;outline:2px solid ${BLUE};outline-offset:3px}
.wf-bg-accent-soft .wf-btn--secondary{color:var(--color-text);border-color:var(--color-text)}
.wf-bg-accent-soft .wf-btn--secondary:hover{color:var(--color-on-accent-fill)}

/* Navbar: the status bar, with a blinking LED before the brand. */
.wf-navbar{background:color-mix(in srgb,var(--color-bg) 90%,transparent);border-bottom:1px solid ${LINE};position:sticky;top:0;z-index:20}
html{scroll-padding-top:5rem}
.wf-navbar__inner{min-height:3.5rem}
.wf-navbar__brand{${H};font-size:.9375rem;letter-spacing:.2em;color:var(--color-accent)}
.wf-navbar__brand::before{${LED}}
.wf-navbar__links a{padding:.5rem .75rem;border-radius:0;color:var(--color-muted);font-size:.75rem;letter-spacing:.12em;text-transform:uppercase;transition:${MOVE}}
.wf-navbar__links a::before{content:"\\25B8  ";font-size:.625rem;opacity:.6}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{color:var(--color-accent);background:${mix(TEAL, 7)};text-decoration:none}
.wf-navbar__cta{min-height:0;padding:.45rem 1rem;font-size:.75rem}
.wf-navbar__toggle{border:1px solid ${TEAL};border-radius:0;color:var(--color-accent);font-family:var(--font-heading);font-size:.75rem;letter-spacing:.16em;text-transform:uppercase}
.wf-navbar__icon,.wf-navbar__icon::before,.wf-navbar__icon::after{transition:none}
.wf-navbar__panel{background:var(--color-bg);border:1px solid ${LINE};border-top:0;box-shadow:0 12px 24px ${mix(TEAL, 10)}}
.wf-navbar__panel-links a{font-size:.9375rem;letter-spacing:.12em;border-bottom:1px dashed ${FAINT};color:var(--color-muted)}
.wf-navbar__panel-links a::before{content:"\\25B8  ";font-size:.75rem}
.wf-navbar__panel-links a:hover,.wf-navbar__panel-links a[aria-current="page"]{color:var(--color-accent);background:${mix(TEAL, 7)}}

/* Hero: the demo's "Operations Command" headline over a teal vignette; a scan bar sweeps it. */
.wf-hero{position:relative;isolation:isolate;overflow:clip;background:transparent}
.wf-hero::after{content:"";position:absolute;z-index:-1;left:0;right:0;top:-6rem;height:6rem;pointer-events:none;background:linear-gradient(transparent,${mix(TEAL, 9)} 90%,${mix(TEAL, 35)} 100%);animation:wf-df-scan 6s steps(40) infinite}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.875rem, .6rem + 4.6vw, 4.25rem));line-height:1.15;letter-spacing:.08em;text-shadow:0 0 22px ${mix(TEAL, 30)};text-wrap:balance;overflow-wrap:anywhere}
.wf-hero__subtitle{color:var(--color-muted);font-size:1rem;line-height:1.65}
.wf-hero__actions{gap:.75rem}
.wf-hero__content{position:relative;padding-left:1rem;border-left:2px solid ${TEAL}}
.wf-hero--centered .wf-hero__content{padding-left:0;border-left:0}
.wf-hero__media{z-index:1}
.wf-hero--split .wf-hero__media,.wf-hero--centered .wf-hero__media{padding:6px;overflow:hidden}
.wf-hero--split .wf-hero__img,.wf-hero--centered .wf-hero__img,.wf-hero__art{border-radius:0}
.wf-hero__shape--a{background:var(--color-accent-soft)}
.wf-hero__shape--a::before{background:${TEAL};box-shadow:0 0 24px ${TEAL}}
.wf-hero__shape--b{background:${mix(TEAL, 30)}}
.wf-hero__shape--c::before{background:var(--color-accent-soft)}
.wf-hero__shape--c::after{background:${RED}}
.wf-hero__shape--d::before{background:${BLUE}}
.wf-hero--fullbleed{background:transparent;color:var(--color-text)}
.wf-hero--fullbleed .wf-eyebrow{color:var(--color-accent)}
.wf-hero--fullbleed .wf-hero__subtitle{color:var(--color-muted)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:transparent;color:var(--color-accent)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:focus-visible{background:${TEAL};color:var(--color-on-accent-fill)}
.wf-hero--fullbleed.wf-hero--with-image{background:var(--color-bg);color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__media::after{background:linear-gradient(to top,var(--color-scrim),transparent 70%),linear-gradient(var(--color-scrim),var(--color-scrim))}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__content{border-left-color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle,.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn{color:var(--color-on-scrim);border-color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn:hover,.wf-hero--fullbleed.wf-hero--with-image .wf-btn:focus-visible,.wf-hero--fullbleed.wf-hero--with-image .wf-btn:active{background:var(--color-on-scrim);color:var(--color-scrim);border-color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial{background:transparent}
.wf-hero--editorial .wf-hero__masthead{border-top:1px solid ${TEAL};box-shadow:0 -4px 0 -3px ${TEAL}}
.wf-hero--editorial .wf-hero__figure{padding:6px;border:1px solid ${LINE};box-shadow:inset 0 0 24px ${mix(TEAL, 12)}}
.wf-hero--editorial .wf-hero__deck>*+*{border-left:1px dashed ${LINE}}
.wf-hero__caption{color:var(--color-muted);font-size:.75rem;letter-spacing:.08em;text-transform:uppercase}

/* Section titles: small wide-tracked HUD headings with a status rule underneath. */
${SECTION_HEADINGS.join(",")}{font-size:calc(var(--heading-scale) * clamp(1.5rem, 1rem + 2vw, 2.25rem));line-height:1.1;letter-spacing:.08em}
${SECTION_HEADINGS.join("::after,")}::after{content:"";display:block;width:4.5rem;height:2px;margin-top:.9rem;background:${TEAL};box-shadow:0 0 12px ${TEAL}}
.wf-cta__heading::after{margin-inline:auto}
.wf-text__body--editorial>p:first-child::first-letter{font-family:var(--font-heading);color:var(--color-accent);text-shadow:0 0 14px ${mix(TEAL, 55)}}
.wf-text__body,.wf-text-image__body{line-height:1.7;font-size:1rem}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:var(--color-muted)}
.wf-text--two-column .wf-text__body{border-left:1px dashed ${LINE};padding-left:1.25rem}

.wf-text-image__media{padding:6px;border:1px solid ${LINE};box-shadow:inset 0 0 24px ${mix(TEAL, 12)};background:var(--color-surface);overflow:hidden}
.wf-text-image__img{border-radius:0}
.wf-text-image__shape--a{background:${mix(TEAL, 50)}}
.wf-text-image__shape--b{background:${BLUE}}
.wf-text-image__shape--c{background:${TEAL}}

/* Panels: the demo's .panel. */
${PANELS.join(",")}{${PANEL};padding:1.25rem 1.25rem 1.5rem}
.wf-cards--boxed .wf-cards__item:hover,.wf-testimonials--grid .wf-testimonials__item:hover{border-color:${TEAL};box-shadow:inset 0 0 32px ${mix(TEAL, 22)}}
.wf-cards--boxed .wf-cards__item{padding:1.25rem 0}
.wf-cards--boxed .wf-cards__body,.wf-cards--boxed .wf-cards__item>*:not(.wf-cards__img){padding-inline:1.25rem}
.wf-cards--boxed .wf-cards__img{width:100%;border-radius:0;border-bottom:1px solid ${LINE};margin:-1.25rem 0 .25rem}
.wf-cards__title{${H};font-size:1rem;letter-spacing:.1em;color:var(--color-accent)}
.wf-cards__text{color:var(--color-text);font-size:.9375rem}
.wf-cards__link{color:var(--color-accent);font-family:var(--font-heading);font-size:.75rem;font-weight:600;letter-spacing:.16em;text-transform:uppercase;text-decoration:none}
.wf-cards__link::after{content:" \\2192"}
.wf-cards__link:hover{background:${mix(TEAL, 10)}}
.wf-cards--grid .wf-cards__item{padding-top:.9rem;border-top:1px solid ${LINE};box-shadow:0 -6px 12px -8px ${mix(TEAL, 60)}}
.wf-cards--grid .wf-cards__item:hover{border-top-color:${TEAL}}
.wf-cards--numbered .wf-cards__item::before{border:1px solid ${TEAL};border-radius:0;background:${mix(TEAL, 8)};color:var(--color-accent);font-family:var(--font-heading);font-weight:600;${chamfer(6)}}

.wf-testimonials__quote{font-family:var(--font-body);font-weight:400;font-size:1rem;text-transform:none;letter-spacing:0;line-height:1.65;color:var(--color-text)}
.wf-testimonials__name{font-family:var(--font-heading);font-size:.8125rem;letter-spacing:.14em;text-transform:uppercase;color:var(--color-accent)}
.wf-testimonials__role{color:var(--color-muted);font-size:.75rem}
.wf-testimonials__avatar{border:1px solid ${TEAL};border-radius:0;box-shadow:0 0 12px ${mix(TEAL, 45)}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{${H};font-size:calc(var(--heading-scale) * clamp(1.25rem, 1rem + 1.4vw, 1.875rem));line-height:1.25;letter-spacing:.05em}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){border-top:1px dashed ${LINE}}

.wf-gallery__link{border:1px solid ${LINE};padding:4px;background:var(--color-surface);${chamfer(10)};transition:${MOVE}}
.wf-gallery__link:hover{border-color:${TEAL};box-shadow:inset 0 0 20px ${mix(TEAL, 25)}}
.wf-gallery__link:focus-visible{clip-path:none}
.wf-gallery__img{border-radius:0}
.wf-gallery__caption{color:var(--color-muted);font-size:.75rem;letter-spacing:.06em;text-transform:uppercase}
.wf-gallery__placeholder{border:1px dashed ${LINE};background:var(--color-surface)}
.wf-gallery__nav,.wf-lightbox__btn{border:1px solid ${TEAL};border-radius:0;background:var(--color-bg);color:var(--color-accent);transition:background-color var(--dur) steps(4),color var(--dur) steps(4)}
.wf-gallery__nav:hover,.wf-lightbox__btn:hover{background:${TEAL};color:var(--color-on-accent-fill)}
.wf-lightbox{background:var(--color-bg);color:var(--color-text)}
.wf-lightbox::backdrop{background:color-mix(in srgb,var(--color-bg) 94%,transparent)}
.wf-lightbox__img{border:1px solid ${TEAL};box-shadow:0 0 24px ${mix(TEAL, 25)}}
.wf-lightbox__caption{color:var(--color-text);letter-spacing:.06em;text-transform:uppercase;font-size:.8125rem}
.wf-lightbox__count{color:var(--color-accent);opacity:1;font-variant-numeric:tabular-nums}

.wf-cta--banner{position:relative;isolation:isolate;overflow:clip;background:linear-gradient(135deg,var(--color-surface),var(--color-accent-soft));color:var(--color-text);border-block:1px solid ${LINE};box-shadow:inset 0 0 40px ${mix(TEAL, 10)}}
.wf-cta--banner::before{content:"";position:absolute;z-index:-1;inset:0;background:repeating-linear-gradient(90deg,${mix(TEAL, 5)} 0 1px,transparent 1px 48px)}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:transparent;color:var(--color-accent)}
.wf-cta--banner .wf-btn--primary:hover,.wf-cta--banner .wf-btn--primary:focus-visible{background:${TEAL};color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-cta__text{color:var(--color-text)}
.wf-cta--split .wf-cta__inner{padding:clamp(1.25rem,3vw,2rem)}

.wf-video__frame{padding:6px;border:1px solid ${LINE};box-shadow:inset 0 0 24px ${mix(TEAL, 12)};background:var(--color-surface);overflow:hidden}
.wf-video__frame:not(:has(.wf-video__poster)){background-image:repeating-linear-gradient(0deg,${mix(TEAL, 6)} 0 1px,transparent 1px 4px)}
.wf-video__play{border:1px solid ${TEAL};border-radius:0;background:${mix("var(--color-bg)", 75)};color:var(--color-accent);box-shadow:0 0 16px ${mix(TEAL, 45)};transition:background-color var(--dur) steps(4),color var(--dur) steps(4)}
.wf-video__frame:hover .wf-video__play{background:${TEAL};color:var(--color-on-accent-fill)}
.wf-video__note{color:var(--color-muted);font-size:.75rem}

.wf-form__form{gap:1rem}
.wf-form__label{font-family:var(--font-heading);font-size:.75rem;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--color-accent)}
.wf-form__input{min-height:2.75rem;border:1px solid ${LINE};border-radius:0;background:rgba(0,0,0,.55);color:var(--color-accent);caret-color:${TEAL};font-family:var(--font-body);font-size:.875rem;transition:${MOVE}}
.wf-form__input:hover{border-color:${TEAL}}
.wf-form__input:focus-visible{border-color:${BLUE};outline:2px solid ${BLUE};outline-offset:0;box-shadow:0 0 16px ${mix(BLUE, 45)}}
.wf-form__input::placeholder{color:var(--color-muted)}
.wf-form__status:empty{display:none}
.wf-form__status{color:var(--color-accent);font-family:var(--font-body);letter-spacing:.06em;padding:.5rem .75rem;border:1px dashed ${TEAL}}
.wf-form__status::before{${LED};margin-right:.5rem}

/* Footer: the bottom status line. */
.wf-footer{background:var(--color-bg);color:var(--color-muted);border-top:1px solid ${LINE};box-shadow:0 -8px 24px -12px ${mix(TEAL, 40)};font-size:.8125rem;letter-spacing:.04em}
.wf-footer__links a{color:var(--color-muted);font-size:.75rem;letter-spacing:.12em;text-transform:uppercase;text-decoration:none;transition:${MOVE}}
.wf-footer__links a::before{content:"\\25B8  ";font-size:.625rem}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{color:var(--color-accent);text-decoration:none;background:${mix(TEAL, 7)}}
.wf-footer--columns .wf-footer__text{${H};font-size:1rem;letter-spacing:.1em;color:var(--color-accent)}

main.wf-404 h1{font-size:clamp(3rem,1.5rem + 7vw,6.5rem);color:var(--color-accent);text-shadow:0 0 24px ${mix(TEAL, 45)}}
main.wf-404 a{display:inline-block;padding:.65rem 1.5rem;border:1px solid ${TEAL};color:var(--color-accent);font-family:var(--font-heading);font-weight:600;letter-spacing:.16em;text-transform:uppercase;text-decoration:none;${chamfer(8)};transition:background-color var(--dur) steps(4),color var(--dur) steps(4)}
main.wf-404 a:hover{background:${TEAL};color:var(--color-on-accent-fill)}
main.wf-404 a:focus-visible{clip-path:none}

@media (max-width:767px){
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.5rem, .4rem + 7.5vw, 2.5rem))}
.wf-hero__content{padding-left:.75rem}
}
`;
