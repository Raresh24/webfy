// Neon Maximalism, ported from the Forme atlas demo (demos/neon-maximalism.html):
// a black club at night. Monoton titles lit with a triple text-shadow glow (lime, magenta,
// cyan tubes), a flickering hero title, 2px neon borders with outer and inner glow, buttons
// that light up (colour invert, flicker) in stepped motion, blurred coloured light blobs
// behind the hero, marquee strips tilted -4deg, and grain plus scanlines over the page.
// Colours only through theme variables, plus black/white rgba for scanlines and shade.
// Raw inks as text appear only in Monoton display titles (>= 24px) and the neon button
// labels; all of them reach >= 4.5:1 on --color-bg (lime 17:1, cyan 12:1, magenta 5.7:1),
// and inside the accent-soft band the magenta ones fall back to --color-text.

const LIME = "var(--color-accent-fill)";
const MAG = "var(--color-accent-2)";
const CYAN = "var(--color-x1)";
const NEON = `2px solid ${LIME}`;
const MOVE = "background-color var(--dur) var(--ease),color var(--dur) var(--ease),box-shadow var(--dur) var(--ease),border-color var(--dur) var(--ease),text-shadow var(--dur) var(--ease),transform var(--dur) var(--ease)";
const H = "font-family:var(--font-heading);font-weight:400;text-transform:uppercase;letter-spacing:.04em";
const mix = (c: string, a: number) => `color-mix(in srgb,${c} ${a}%,transparent)`;
// A lit tube: outer glow plus a faint inner one (the demo's .cd / .btn shadow).
const glow = (c: string) => `0 0 16px ${mix(c, 53)},inset 0 0 16px ${mix(c, 13)}`;
// The demo's .glow: three stacked text-shadows.
const tube = (c: string) => `text-shadow:0 0 6px ${c},0 0 18px ${c},0 0 40px ${c}`;
const PANEL_BG = "color-mix(in srgb,var(--color-surface) 80%,transparent)";

// Film grain: fractal noise turned into an alpha mask; the colour comes from the layer background.
const GRAIN_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E" +
  "%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E" +
  "%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.6 -.6'/%3E%3C/filter%3E" +
  "%3Crect width='160' height='160' filter='url%28%23n%29'/%3E%3C/svg%3E";
const GRAIN = `url("${GRAIN_SVG}")`;

// Marquee strip text: four identical runs so sliding by one run loops without a jump.
const RUN = "★ LOUDER ★ ELECTRIC ★ NO RULES ★ OPEN 24H ";
const MARQUEE = `"${RUN.repeat(4)}"`;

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
];

export const CSS = `
body{background:var(--color-bg);color:var(--color-text);font-weight:700}
body::before{content:"";position:fixed;inset:0;z-index:50;pointer-events:none;background:var(--color-text);opacity:.07;-webkit-mask:${GRAIN};mask:${GRAIN}}
body::after{content:"";position:fixed;inset:0;z-index:50;pointer-events:none;background:repeating-linear-gradient(transparent 0 2px,rgba(0,0,0,.14) 2px 3px)}
::selection{background:${LIME};color:var(--color-on-accent-fill)}
h1,h2,h3{${H};line-height:1.05;overflow-wrap:anywhere}
:focus-visible{outline:2px solid ${CYAN};outline-offset:3px;box-shadow:0 0 0 3px var(--color-bg),0 0 14px ${CYAN}}
.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
.wf-eyebrow{font-family:var(--font-body);font-weight:700;font-size:.875rem;letter-spacing:.2em;text-transform:uppercase;color:var(--color-accent);text-shadow:0 0 10px ${mix(LIME, 70)}}
.wf-prose a{color:${CYAN};text-decoration-thickness:1px;text-underline-offset:.2em}
.wf-prose a:hover{text-shadow:0 0 10px ${CYAN}}
.wf-prose strong{color:var(--color-text)}

/* Buttons: a neon tube outline that fills (colour invert) and flickers on hover. */
@keyframes wf-nm-flick{0%{opacity:1}33%{opacity:.55}66%{opacity:1}100%{opacity:1}}
@keyframes wf-nm-flicker{0%,19%,21%,23%,100%{opacity:1}20%,22%{opacity:.4}}
@keyframes wf-nm-drift{to{transform:translate(4%,-3%) rotate(8deg)}}
@keyframes wf-nm-run{to{transform:rotate(-4deg) translateX(-25%)}}
@keyframes wf-nm-run-back{from{transform:rotate(3deg) translateX(-25%)}to{transform:rotate(3deg) translateX(0)}}
.wf-btn{min-height:2.875rem;padding:.7rem 2rem;border:${NEON};border-radius:0;background:none;color:var(--color-accent);font-family:var(--font-body);font-size:1.0625rem;font-weight:700;letter-spacing:.18em;text-transform:uppercase;text-shadow:0 0 8px ${LIME};box-shadow:0 0 12px ${LIME},inset 0 0 12px ${mix(LIME, 33)};transition:${MOVE}}
.wf-btn--primary,.wf-btn--secondary{background:none;color:var(--color-accent)}
.wf-btn--primary:hover,.wf-btn--primary:active{background:${LIME};color:var(--color-on-accent-fill);text-shadow:none;box-shadow:0 0 30px ${LIME},0 0 60px ${mix(LIME, 53)};animation:wf-nm-flick var(--dur) steps(3,end) 1}
.wf-btn--secondary{border-color:${MAG};color:${MAG};text-shadow:0 0 8px ${MAG};box-shadow:0 0 12px ${MAG},inset 0 0 12px ${mix(MAG, 33)}}
.wf-btn--secondary:hover,.wf-btn--secondary:active{background:${MAG};color:var(--color-on-accent-2);text-shadow:none;box-shadow:0 0 30px ${MAG},0 0 60px ${mix(MAG, 53)};animation:wf-nm-flick var(--dur) steps(3,end) 1}
.wf-btn:active{transform:translateY(1px)}
.wf-bg-accent-soft .wf-btn--secondary{color:var(--color-text)}
.wf-bg-accent-soft .wf-btn--secondary:hover{color:var(--color-on-accent-2)}

/* Navbar: black bar with a magenta glow line, lime Monoton brand. */
.wf-navbar{background:color-mix(in srgb,var(--color-bg) 92%,transparent);border-bottom:2px solid ${MAG};box-shadow:0 0 18px ${MAG}}
.wf-navbar__brand{${H};font-size:1.625rem;letter-spacing:.04em;color:var(--color-accent);text-shadow:0 0 12px ${LIME}}
.wf-navbar__links a{color:var(--color-text);font-size:.875rem;letter-spacing:.14em;text-transform:uppercase;text-decoration:none;transition:${MOVE}}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{color:${CYAN};text-shadow:0 0 10px ${CYAN}}
.wf-navbar__cta{min-height:0;padding:.5rem 1.1rem;font-size:.8125rem}
.wf-navbar__toggle{border:2px solid ${MAG};border-radius:0;color:var(--color-text);box-shadow:0 0 12px ${MAG}}
.wf-navbar__panel{background:var(--color-bg);border:2px solid ${MAG};border-top:0;box-shadow:0 0 18px ${MAG}}
.wf-navbar__panel-links a{font-size:1rem;letter-spacing:.14em;text-transform:uppercase;color:var(--color-text);border-bottom:1px solid ${mix(MAG, 40)};transition:${MOVE}}
.wf-navbar__panel-links a:hover,.wf-navbar__panel-links a[aria-current="page"]{color:${CYAN};text-shadow:0 0 10px ${CYAN}}

/* Hero: drifting blurred light blobs, a flickering Monoton title, a tilted marquee strip at the foot. */
.wf-hero{position:relative;isolation:isolate;overflow:clip;padding-bottom:calc(var(--space-section) + 5.5rem);background:var(--color-bg)}
.wf-hero::before{content:"";position:absolute;z-index:-2;inset:-30%;background:radial-gradient(circle at 20% 30%,${mix(MAG, 40)},transparent 30%),radial-gradient(circle at 80% 60%,${mix(CYAN, 33)},transparent 30%),radial-gradient(circle at 50% 100%,${mix(LIME, 27)},transparent 35%);filter:blur(30px);animation:wf-nm-drift 12s ease-in-out infinite alternate}
.wf-hero::after,.wf-footer::before{content:${MARQUEE};content:${MARQUEE} / "";position:absolute;z-index:1;left:-10%;width:max-content;padding:.5rem 0;border-block:2px solid ${CYAN};background:var(--color-bg);box-shadow:0 0 14px ${CYAN};color:${CYAN};font-family:var(--font-heading);font-size:1.875rem;line-height:1.2;white-space:nowrap;pointer-events:none;${tube(CYAN)}}
.wf-hero::after{bottom:2.25rem;transform:rotate(-4deg);animation:wf-nm-run 18s steps(60,end) infinite}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2rem, .5rem + 4.4vw, 5.5rem));line-height:1.18;letter-spacing:.04em;color:var(--color-accent);${tube(LIME)};animation:wf-nm-flicker 5s infinite;text-wrap:balance}
.wf-hero--centered .wf-hero__title,.wf-hero--fullbleed .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2rem, .5rem + 6.4vw, 7.5rem))}
.wf-hero .wf-eyebrow{margin-bottom:1.75rem}
.wf-hero__subtitle{color:var(--color-text);font-weight:700;text-shadow:0 0 10px rgba(255,255,255,.4),0 1px 10px rgba(0,0,0,.9)}
.wf-hero__content{position:relative;z-index:1}
.wf-hero__media{z-index:1}
.wf-hero--split .wf-hero__media,.wf-hero--centered .wf-hero__media{border:2px solid ${CYAN};border-radius:6px;box-shadow:${glow(CYAN)};background:var(--color-surface);overflow:hidden}
.wf-hero--split .wf-hero__img,.wf-hero--centered .wf-hero__img,.wf-hero__art{border-radius:0}
.wf-hero__shape--a{background:var(--color-accent-soft)}
.wf-hero__shape--a::before{background:${MAG}}
.wf-hero__shape--b{background:${CYAN}}
.wf-hero__shape--c::before{background:${LIME}}
.wf-hero__shape--c::after{background:${MAG}}
.wf-hero__shape--d::before{background:var(--color-x2)}
.wf-hero--centered .wf-hero__title{margin-inline:auto}
.wf-hero--fullbleed{background:var(--color-bg);color:var(--color-text)}
.wf-hero--fullbleed .wf-eyebrow{color:var(--color-accent)}
.wf-hero--fullbleed .wf-hero__subtitle{color:var(--color-text)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:none;color:var(--color-accent)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:${LIME};color:var(--color-on-accent-fill)}
.wf-hero--fullbleed.wf-hero--with-image{background:var(--color-bg);color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image::before{display:none}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__media::after{background:linear-gradient(to top,var(--color-scrim),transparent 70%),linear-gradient(var(--color-scrim),var(--color-scrim))}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial{background:var(--color-bg)}
.wf-hero--editorial .wf-hero__masthead{border-top:3px double ${MAG}}
.wf-hero--editorial .wf-hero__figure{border:2px solid ${CYAN};box-shadow:${glow(CYAN)}}
.wf-hero--editorial .wf-hero__deck>*+*{border-left-color:${mix(MAG, 50)}}
.wf-hero__caption{color:var(--color-muted)}

/* Section titles: Monoton, lit lime (magenta for the card series, as the demo), triple glow. */
${SECTION_HEADINGS.join(",")}{font-size:calc(var(--heading-scale) * clamp(2rem, 1rem + 4vw, 4rem));line-height:1.2;color:var(--color-accent);${tube(LIME)}}
.wf-cards__heading,.wf-cta__heading,.wf-testimonials__heading{color:${MAG};${tube(MAG)}}
.wf-bg-accent-soft .wf-cards__heading,.wf-bg-accent-soft .wf-cta__heading,.wf-bg-accent-soft .wf-testimonials__heading{color:var(--color-accent-fill);${tube(LIME)}}
.wf-text__body--editorial>p:first-child::first-letter{font-family:var(--font-heading);color:${LIME};${tube(LIME)}}
.wf-text__body{line-height:1.6}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text,.wf-text__body,.wf-text-image__body{font-weight:500}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:var(--color-muted)}

.wf-text-image__media{border:2px solid ${CYAN};border-radius:6px;box-shadow:${glow(CYAN)};background:var(--color-surface);overflow:hidden}
.wf-text-image__shape--a{background:${MAG}}
.wf-text-image__shape--b{background:${CYAN}}
.wf-text-image__shape--c{background:${LIME}}

/* Panels: each in its own tube colour (cyan, magenta, lime in turn); lift and tilt on hover. */
.wf-cards__item,.wf-testimonials__item{--nm:${CYAN}}
.wf-cards__item:nth-child(3n+2),.wf-testimonials__item:nth-child(3n+2){--nm:${MAG}}
.wf-cards__item:nth-child(3n),.wf-testimonials__item:nth-child(3n){--nm:${LIME}}
${PANELS.join(",")}{border:2px solid var(--nm,${CYAN});border-radius:6px;background:${PANEL_BG};box-shadow:0 0 16px color-mix(in srgb,var(--nm,${CYAN}) 53%,transparent),inset 0 0 16px color-mix(in srgb,var(--nm,${CYAN}) 13%,transparent);transition:${MOVE}}
.wf-cards--boxed .wf-cards__item:hover,.wf-testimonials--grid .wf-testimonials__item:hover{transform:translateY(-6px) rotate(-1deg);box-shadow:0 0 30px var(--nm),inset 0 0 20px color-mix(in srgb,var(--nm) 27%,transparent)}
.wf-cards--boxed .wf-cards__img{border-radius:4px 4px 0 0;border-bottom:2px solid var(--nm)}
.wf-cards__title{${H};font-size:1.875rem;letter-spacing:.04em;color:var(--nm);${tube("var(--nm)")}}
.wf-bg-accent-soft .wf-cards__item:nth-child(3n+2){--nm:${LIME}}
.wf-cards__text{color:var(--color-text);font-weight:500;opacity:.88}
.wf-cards__link{color:var(--color-text);font-weight:700;letter-spacing:.12em;text-transform:uppercase;text-shadow:0 0 8px ${mix(CYAN, 60)}}
.wf-cards--grid .wf-cards__item{border-top:2px solid var(--nm);box-shadow:0 -6px 14px -8px var(--nm)}
.wf-cards--numbered .wf-cards__item::before{border:2px solid var(--nm);background:${PANEL_BG};color:var(--color-text);${tube("var(--nm)")};box-shadow:${glow(CYAN)};font-family:var(--font-heading)}

.wf-testimonials__quote{font-family:var(--font-body);font-weight:700;letter-spacing:0;text-transform:none;color:var(--color-text)}
.wf-testimonials__name{font-family:var(--font-body);font-size:.9375rem;letter-spacing:.14em;text-transform:uppercase;color:${CYAN};text-shadow:0 0 8px ${mix(CYAN, 50)}}
.wf-testimonials__role{color:var(--color-muted)}
.wf-testimonials__avatar{border:2px solid ${MAG};box-shadow:0 0 14px ${mix(MAG, 60)}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{padding:clamp(1.25rem,3vw,2rem);border:2px solid ${MAG};border-radius:6px;background:${PANEL_BG};box-shadow:${glow(MAG)}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{${H};font-size:calc(var(--heading-scale) * clamp(1.5rem, 1rem + 2vw, 2.5rem));line-height:1.15;${tube(MAG)}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{color:${MAG}}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){border-top:1px solid ${mix(MAG, 40)}}

.wf-gallery__link{border:2px solid ${CYAN};border-radius:6px;box-shadow:${glow(CYAN)};overflow:hidden;transition:${MOVE}}
.wf-gallery__item:nth-child(3n+2) .wf-gallery__link{border-color:${MAG};box-shadow:${glow(MAG)}}
.wf-gallery__item:nth-child(3n) .wf-gallery__link{border-color:${LIME};box-shadow:${glow(LIME)}}
.wf-gallery__link:hover{transform:translateY(-4px) rotate(-1deg);box-shadow:0 0 30px ${CYAN}}
.wf-gallery__caption{color:var(--color-muted)}
.wf-gallery__placeholder{border:2px dashed ${MAG};background:var(--color-surface)}
.wf-gallery__nav,.wf-lightbox__btn{border:2px solid ${LIME};border-radius:0;background:var(--color-bg);color:var(--color-text);box-shadow:0 0 12px ${LIME};transition:${MOVE}}
.wf-gallery__nav:hover,.wf-lightbox__btn:hover{background:${LIME};color:var(--color-on-accent-fill)}
.wf-lightbox{background:var(--color-bg);color:var(--color-text)}
.wf-lightbox::backdrop{background:color-mix(in srgb,var(--color-bg) 94%,transparent)}
.wf-lightbox__img{border:2px solid ${CYAN};box-shadow:${glow(CYAN)}}
.wf-lightbox__caption{color:var(--color-text)}
.wf-lightbox__count{color:${CYAN};opacity:1}
.wf-lightbox__btn:focus-visible{outline:2px solid ${CYAN}}

.wf-cta--banner{position:relative;isolation:isolate;overflow:clip;background:linear-gradient(135deg,var(--color-surface),var(--color-accent-soft));color:var(--color-text);border-block:2px solid ${MAG};box-shadow:0 0 22px ${mix(MAG, 60)}}
.wf-cta--banner::before{content:"";position:absolute;z-index:-1;inset:-40%;background:radial-gradient(circle at 15% 40%,${mix(MAG, 33)},transparent 30%),radial-gradient(circle at 85% 70%,${mix(CYAN, 27)},transparent 30%);filter:blur(30px)}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:none;color:var(--color-accent)}
.wf-cta--banner .wf-btn--primary:hover{background:${LIME};color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-cta__text{color:var(--color-text)}
.wf-cta--banner .wf-cta__heading{color:${LIME};${tube(LIME)}}
.wf-cta--split .wf-cta__inner{--nm:${MAG};background:${PANEL_BG}}

.wf-video__frame{border:2px solid ${CYAN};border-radius:6px;box-shadow:${glow(CYAN)};background:var(--color-surface);overflow:hidden}
.wf-video__frame:not(:has(.wf-video__poster)){background-image:repeating-linear-gradient(transparent 0 3px,rgba(0,0,0,.2) 3px 4px)}
.wf-video__play{border:2px solid ${LIME};border-radius:0;background:${mix("var(--color-bg)", 70)};color:var(--color-accent);box-shadow:0 0 14px ${LIME},inset 0 0 12px ${mix(LIME, 33)};transition:${MOVE}}
.wf-video__frame:hover .wf-video__play{background:${LIME};color:var(--color-on-accent-fill)}
.wf-video__note{color:var(--color-muted)}

.wf-form__form{gap:1rem}
.wf-form__label{font-family:var(--font-body);font-size:.8125rem;letter-spacing:.12em;text-transform:uppercase;color:var(--color-text)}
.wf-form__input{min-height:2.75rem;border:2px solid ${MAG};border-radius:4px;background:rgba(0,0,0,.55);color:var(--color-text);caret-color:${LIME};font-weight:700;box-shadow:0 0 10px ${mix(MAG, 40)};transition:${MOVE}}
.wf-form__input:hover{border-color:${LIME}}
.wf-form__input:focus-visible{border-color:${CYAN};outline:2px solid ${CYAN};outline-offset:0;box-shadow:0 0 18px ${CYAN}}
.wf-form__input::placeholder{color:var(--color-muted)}
.wf-form__status{color:var(--color-accent);font-weight:700;${tube(LIME)}}

/* Footer: cyan hairline glow with a second marquee strip crossing the other way. */
.wf-footer{position:relative;isolation:isolate;overflow:clip;padding-top:calc(clamp(2.5rem,6vw,4rem) + 5rem);background:var(--color-bg);color:var(--color-muted);border-top:2px solid ${CYAN};box-shadow:0 -4px 22px -6px ${CYAN}}
.wf-footer::before{top:1.25rem;border-color:${MAG};box-shadow:0 0 14px ${MAG};color:${MAG};${tube(MAG)};transform:rotate(3deg);animation:wf-nm-run-back 24s steps(80,end) infinite}
.wf-footer__links a{color:var(--color-text);transition:${MOVE}}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{color:${CYAN};text-shadow:0 0 10px ${CYAN}}
.wf-footer--columns .wf-footer__text{${H};font-size:1.5rem;color:var(--color-accent);text-shadow:0 0 12px ${LIME}}

main.wf-404 h1{font-size:clamp(3rem,1.5rem + 7vw,7rem);color:var(--color-accent);${tube(LIME)};animation:wf-nm-flicker 5s infinite}
main.wf-404 a{padding:.7rem 2rem;border:${NEON};border-radius:0;color:var(--color-accent);font-weight:700;letter-spacing:.18em;text-transform:uppercase;text-decoration:none;box-shadow:0 0 12px ${LIME},inset 0 0 12px ${mix(LIME, 33)};transition:${MOVE}}
main.wf-404 a:hover{background:${LIME};color:var(--color-on-accent-fill)}

@media (max-width:767px){
.wf-hero__title,.wf-hero--centered .wf-hero__title,.wf-hero--fullbleed .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.75rem, .4rem + 8.5vw, 3rem))}
.wf-btn{letter-spacing:.12em;padding-inline:1.25rem}
.wf-hero::after,.wf-footer::before{font-size:1.375rem}
.wf-hero::before{opacity:.8}
}
`;
