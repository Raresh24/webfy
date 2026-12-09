// Synthwave Grid, ported from the Forme atlas demo (demos/synthwave-grid.html):
// a purple night sky with a striped sunset sun on the horizon and a cyan neon grid
// floor in perspective running toward the viewer (hero sections), pink 2px neon
// borders with a soft glow on every panel, Orbitron uppercase titles with a chrome
// to pink gradient (hero) or a cyan glow (sections), neon buttons that fill on
// hover, cyan focus rings and faint scanlines over the page.
// Colours only through theme variables, plus black rgba for scanlines and shade.
// Raw inks as text appear only in display titles (>= 24px bold): cyan section
// titles and the pink end of the hero gradient (checked at >= 3:1 on --color-bg).

const PINK = "var(--color-accent-fill)";
const CYAN = "var(--color-accent-2)";
const NEON = "2px solid var(--color-accent-fill)";
const GLOW = "var(--shadow)";
const GLOW_IN = "inset 0 0 12px color-mix(in srgb,var(--color-accent-fill) 30%,transparent)";
const GLOW_CYAN = "0 0 18px color-mix(in srgb,var(--color-accent-2) 60%,transparent)";
const GLOW_CYAN_IN = "inset 0 0 12px color-mix(in srgb,var(--color-accent-2) 30%,transparent)";
const PANEL_BG = "color-mix(in srgb,var(--color-surface) 80%,transparent)";
const MOVE = "background-color var(--dur) var(--ease),color var(--dur) var(--ease),box-shadow var(--dur) var(--ease),border-color var(--dur) var(--ease),text-shadow var(--dur) var(--ease)";
const H = "font-family:var(--font-heading);font-weight:700;text-transform:uppercase;letter-spacing:.06em";
// The demo's section title: cyan with a neon glow.
const T_CYAN = `color:${CYAN};text-shadow:0 0 14px ${CYAN}`;

// The sun is a disc with horizontal slits cut by a mask (alpha only, so it carries no colour).
const SUN_MASK =
  "linear-gradient(rgba(0,0,0,.999) 0 55%,transparent 55% 58%,rgba(0,0,0,.999) 58% 67%,transparent 67% 71%,rgba(0,0,0,.999) 71% 79%,transparent 79% 84%,rgba(0,0,0,.999) 84% 91%,transparent 91% 96%,rgba(0,0,0,.999) 96%)";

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
body{background:var(--color-bg);color:var(--color-text)}
body::after{content:"";position:fixed;inset:0;z-index:50;pointer-events:none;background:repeating-linear-gradient(transparent 0 2px,rgba(0,0,0,.1) 2px 3px)}
::selection{background:${PINK};color:var(--color-on-accent-fill)}
h1,h2,h3{${H};overflow-wrap:anywhere}
:focus-visible{outline:2px solid ${CYAN};outline-offset:3px;box-shadow:0 0 0 3px var(--color-bg),0 0 12px ${CYAN}}
.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
.wf-eyebrow{${H};font-size:.8125rem;letter-spacing:.16em;color:var(--color-accent);text-shadow:0 0 10px color-mix(in srgb,var(--color-accent-fill) 70%,transparent)}
.wf-prose a{color:${"var(--color-accent-2)"};text-decoration-thickness:1px;text-underline-offset:.2em}
.wf-prose a:hover{text-shadow:0 0 10px ${CYAN}}
.wf-prose strong{color:var(--color-text)}

.wf-btn{min-height:2.875rem;padding:.7rem 1.5rem;border:${NEON};background:color-mix(in srgb,var(--color-surface) 60%,transparent);color:var(--color-text);font-family:var(--font-heading);font-size:.875rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;box-shadow:${GLOW},${GLOW_IN};transition:${MOVE}}
.wf-btn--primary,.wf-btn--secondary{background:color-mix(in srgb,var(--color-surface) 60%,transparent);color:var(--color-text)}
.wf-btn--primary:hover,.wf-btn--primary:active{background:${PINK};color:var(--color-on-accent-fill);box-shadow:0 0 30px ${PINK}}
.wf-btn--secondary{border-color:${CYAN};box-shadow:${GLOW_CYAN},${GLOW_CYAN_IN}}
.wf-btn--secondary:hover,.wf-btn--secondary:active{background:${CYAN};color:var(--color-on-accent-2);box-shadow:0 0 30px ${CYAN}}

.wf-navbar{background:color-mix(in srgb,var(--color-bg) 88%,transparent);border-bottom:1px solid color-mix(in srgb,var(--color-accent-fill) 40%,transparent)}
.wf-navbar__brand{${H};font-weight:900;font-size:1.125rem;letter-spacing:.04em;color:var(--color-accent);text-shadow:0 0 12px ${PINK}}
.wf-navbar__links a{color:var(--color-text);font-size:.875rem;transition:${MOVE}}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{color:${CYAN};text-shadow:0 0 10px ${CYAN}}
.wf-navbar__cta{min-height:0;padding:.5rem 1.1rem;font-size:.75rem}
.wf-navbar__toggle{border:${NEON};border-radius:var(--radius);color:var(--color-text);box-shadow:${GLOW}}
.wf-navbar__panel{background:var(--color-bg);border:${NEON};border-top:0;box-shadow:${GLOW}}
.wf-navbar__panel-links a{${H};font-size:.9375rem;color:var(--color-text);border-bottom:1px solid color-mix(in srgb,var(--color-accent-fill) 27%,transparent);transition:${MOVE}}
.wf-navbar__panel-links a:hover,.wf-navbar__panel-links a[aria-current="page"]{color:${CYAN};text-shadow:0 0 10px ${CYAN}}

/* Hero: sky, striped sun, horizon line and perspective grid floor. */
.wf-hero{position:relative;isolation:isolate;overflow:hidden;background:linear-gradient(var(--color-bg),color-mix(in srgb,var(--color-accent-soft) 85%,var(--color-bg)) 64%,${PINK} 64.4%)}
.wf-hero::before{content:"";position:absolute;z-index:-2;left:50%;top:40%;width:min(54vmin,440px);aspect-ratio:1;translate:-50% -50%;border-radius:50%;background:linear-gradient(var(--color-x1),${PINK});box-shadow:0 0 80px color-mix(in srgb,var(--color-accent-fill) 67%,transparent);-webkit-mask:${SUN_MASK};mask:${SUN_MASK};opacity:.5}
.wf-hero::after{content:"";position:absolute;z-index:-1;left:-50%;right:-50%;top:64%;height:220%;border-top:2px solid ${CYAN};transform:perspective(340px) rotateX(62deg);transform-origin:top;background-color:var(--color-surface);background-image:linear-gradient(${CYAN} 2px,transparent 2px),linear-gradient(90deg,${CYAN} 2px,transparent 2px),linear-gradient(var(--color-surface),color-mix(in srgb,var(--color-bg) 70%,rgba(0,0,0,.5)));background-size:60px 60px,60px 60px,100% 100%;box-shadow:0 -8px 18px color-mix(in srgb,var(--color-accent-2) 60%,transparent);animation:wf-sw-run 6s linear infinite;-webkit-mask:linear-gradient(rgba(0,0,0,.7) 0 8%,rgba(0,0,0,.4) 40%,rgba(0,0,0,.2));mask:linear-gradient(rgba(0,0,0,.7) 0 8%,rgba(0,0,0,.4) 40%,rgba(0,0,0,.2))}
@keyframes wf-sw-run{to{background-position:0 60px,0 60px,0 0}}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.25rem, 1rem + 4.6vw, 4.75rem));line-height:1.05;letter-spacing:.05em;color:var(--color-text);background:linear-gradient(var(--color-text),color-mix(in srgb,var(--color-text) 60%,${PINK}) 35%,${PINK} 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 1px rgba(0,0,0,.95)) drop-shadow(0 0 3px rgba(0,0,0,.95)) drop-shadow(0 2px 8px rgba(0,0,0,.9)) drop-shadow(0 0 18px color-mix(in srgb,var(--color-accent-fill) 53%,transparent));text-wrap:balance}
.wf-hero__subtitle{color:var(--color-text);text-shadow:0 0 6px rgba(0,0,0,.95),0 1px 12px rgba(0,0,0,.9)}
.wf-hero .wf-eyebrow{text-shadow:0 1px 8px rgba(0,0,0,.9)}
.wf-hero__content{position:relative;z-index:1}
.wf-hero__media{z-index:1}
.wf-hero--split .wf-hero__media,.wf-hero--centered .wf-hero__media{border:${NEON};border-radius:var(--radius);box-shadow:${GLOW};background:var(--color-surface)}
.wf-hero--split .wf-hero__img,.wf-hero--centered .wf-hero__img,.wf-hero__art{border-radius:2px}
.wf-hero__shape--a{background:var(--color-accent-soft)}
.wf-hero__shape--a::before{background:linear-gradient(var(--color-x1),${PINK})}
.wf-hero__shape--b{background:${CYAN}}
.wf-hero__shape--c::before{background:var(--color-accent-soft)}
.wf-hero__shape--c::after{background:${PINK}}
.wf-hero__shape--d::before{background:var(--color-x1)}
.wf-hero--centered .wf-hero__title{margin-inline:auto}
.wf-hero--fullbleed{background:linear-gradient(var(--color-bg),color-mix(in srgb,var(--color-accent-soft) 85%,var(--color-bg)) 64%,${PINK} 64.4%);color:var(--color-text)}
.wf-hero--fullbleed .wf-eyebrow{color:var(--color-accent)}
.wf-hero--fullbleed .wf-hero__subtitle{color:var(--color-text)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:color-mix(in srgb,var(--color-surface) 60%,transparent);color:var(--color-text)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:${PINK};color:var(--color-on-accent-fill)}
.wf-hero--fullbleed.wf-hero--with-image{background:var(--color-bg);color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image::before{display:none}
.wf-hero--fullbleed.wf-hero--with-image::after{top:auto;bottom:0;left:0;right:0;height:3px;border:0;transform:none;background:${CYAN};box-shadow:0 0 18px ${CYAN};animation:none;-webkit-mask:none;mask:none}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__media::after{background:linear-gradient(to top,var(--color-scrim),transparent 70%),linear-gradient(var(--color-scrim),var(--color-scrim))}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial{background:var(--color-bg)}
.wf-hero--editorial::before{display:none}
.wf-hero--editorial::after{top:auto;bottom:0;left:0;right:0;height:3px;border:0;transform:none;background:${CYAN};box-shadow:0 0 18px ${CYAN};animation:none;-webkit-mask:none;mask:none}
.wf-hero--editorial .wf-hero__masthead{border-top:3px double ${PINK}}
.wf-hero--editorial .wf-hero__figure{border:${NEON};box-shadow:${GLOW}}
.wf-hero--editorial .wf-hero__deck>*+*{border-left-color:color-mix(in srgb,var(--color-accent-fill) 50%,transparent)}
.wf-hero__caption{color:var(--color-muted)}

${SECTION_HEADINGS.join(",")}{font-size:calc(var(--heading-scale) * clamp(1.75rem, 1.2rem + 2.2vw, 2.75rem));line-height:1.1;${T_CYAN}}
.wf-text__body--editorial>p:first-child::first-letter{color:${PINK};text-shadow:0 0 14px ${PINK}}
.wf-text__body{line-height:1.7}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:var(--color-muted)}

.wf-text-image__media{border:${NEON};border-radius:var(--radius);box-shadow:${GLOW};background:var(--color-surface)}
.wf-text-image__shape--a{background:linear-gradient(var(--color-x1),${PINK})}
.wf-text-image__shape--b{background:${CYAN}}
.wf-text-image__shape--c{background:var(--color-accent-soft)}

${PANELS.join(",")}{border:${NEON};border-radius:var(--radius);background:${PANEL_BG};box-shadow:${GLOW};transition:${MOVE}}
.wf-cards--boxed .wf-cards__item:hover,.wf-testimonials--grid .wf-testimonials__item:hover{box-shadow:0 0 30px ${PINK}}
.wf-cards--boxed .wf-cards__img{border-radius:2px 2px 0 0;border-bottom:${NEON}}
.wf-cards__title{${H};font-size:1.0625rem;letter-spacing:.08em;color:var(--color-text)}
.wf-cards__text{color:var(--color-muted)}
.wf-cards__link{color:${CYAN};font-weight:700;text-shadow:0 0 8px color-mix(in srgb,var(--color-accent-2) 60%,transparent)}
.wf-cards--grid .wf-cards__item{border-top:${NEON};box-shadow:0 -6px 14px -8px color-mix(in srgb,var(--color-accent-fill) 80%,transparent)}
.wf-cards--numbered .wf-cards__item::before{border:2px solid ${CYAN};background:color-mix(in srgb,var(--color-surface) 80%,transparent);color:var(--color-x1);text-shadow:0 0 12px var(--color-x1);box-shadow:${GLOW_CYAN};font-family:var(--font-heading)}

.wf-testimonials__quote{font-family:var(--font-body);font-weight:400;letter-spacing:0;color:var(--color-text)}
.wf-testimonials__name{${H};font-size:.875rem;color:${CYAN};text-shadow:0 0 8px color-mix(in srgb,var(--color-accent-2) 50%,transparent)}
.wf-testimonials__role{color:var(--color-muted)}
.wf-testimonials__avatar{border:2px solid ${PINK};box-shadow:${GLOW}}
.wf-testimonials--grid .wf-testimonials__item{border-left:${NEON}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{padding:clamp(1.25rem,3vw,2rem);border:${NEON};border-radius:var(--radius);background:${PANEL_BG};box-shadow:${GLOW}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{${H};font-size:calc(var(--heading-scale) * clamp(1.5rem, 1rem + 2vw, 2.5rem));line-height:1.2;text-shadow:0 0 14px color-mix(in srgb,var(--color-accent-fill) 60%,transparent)}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{color:${PINK};text-shadow:0 0 12px ${PINK}}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){border-top:1px solid color-mix(in srgb,var(--color-accent-fill) 40%,transparent)}

.wf-gallery__link{border:${NEON};border-radius:var(--radius);box-shadow:${GLOW};overflow:hidden;transition:${MOVE}}
.wf-gallery__link:hover{border-color:${CYAN};box-shadow:${GLOW_CYAN}}
.wf-gallery__caption{color:var(--color-muted)}
.wf-gallery__placeholder{border:2px dashed ${PINK};background:var(--color-surface)}
.wf-gallery__nav,.wf-lightbox__btn{border:${NEON};background:var(--color-bg);color:var(--color-text);box-shadow:${GLOW};transition:${MOVE}}
.wf-gallery__nav:hover,.wf-lightbox__btn:hover{background:${PINK};color:var(--color-on-accent-fill)}
.wf-lightbox{background:var(--color-bg);color:var(--color-text)}
.wf-lightbox::backdrop{background:color-mix(in srgb,var(--color-bg) 92%,transparent)}
.wf-lightbox__img{border:${NEON};box-shadow:${GLOW}}
.wf-lightbox__caption{color:var(--color-text)}
.wf-lightbox__count{color:${CYAN};opacity:1}
.wf-lightbox__btn:focus-visible{outline:2px solid ${CYAN}}

.wf-cta--banner{background:linear-gradient(135deg,var(--color-surface),var(--color-accent-soft));color:var(--color-text);border-block:${NEON};box-shadow:${GLOW}}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:color-mix(in srgb,var(--color-surface) 60%,transparent);color:var(--color-text)}
.wf-cta--banner .wf-btn--primary:hover{background:${PINK};color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-cta__text{color:var(--color-text)}
.wf-cta--split .wf-cta__inner{background:${PANEL_BG}}

.wf-video__frame{border:${NEON};border-radius:var(--radius);box-shadow:${GLOW};background:var(--color-surface);overflow:hidden}
.wf-video__frame:not(:has(.wf-video__poster)){background-image:repeating-linear-gradient(transparent 0 3px,rgba(0,0,0,.18) 3px 4px)}
.wf-video__play{border:2px solid ${CYAN};background:color-mix(in srgb,var(--color-bg) 70%,transparent);color:${CYAN};box-shadow:${GLOW_CYAN},${GLOW_CYAN_IN};transition:${MOVE}}
.wf-video__frame:hover .wf-video__play{background:${CYAN};color:var(--color-on-accent-2)}
.wf-video__note{color:var(--color-muted)}

.wf-form__form{gap:1rem}
.wf-form__label{${H};font-size:.75rem;letter-spacing:.12em;color:${CYAN}}
.wf-form__input{min-height:2.75rem;border:2px solid color-mix(in srgb,var(--color-accent-fill) 60%,transparent);border-radius:var(--radius);background:rgba(0,0,0,.35);color:var(--color-text);caret-color:${CYAN};transition:${MOVE}}
.wf-form__input:hover{border-color:${PINK}}
.wf-form__input:focus-visible{border-color:${CYAN};outline:2px solid ${CYAN};outline-offset:0;box-shadow:${GLOW_CYAN}}
.wf-form__input::placeholder{color:var(--color-muted)}
.wf-form__status{color:${CYAN};font-weight:700;text-shadow:0 0 8px color-mix(in srgb,var(--color-accent-2) 50%,transparent)}

.wf-footer{background:var(--color-bg);color:var(--color-muted);border-top:${NEON};box-shadow:0 -4px 22px -6px color-mix(in srgb,var(--color-accent-fill) 60%,transparent)}
.wf-footer__links a{color:var(--color-text);transition:${MOVE}}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{color:${CYAN};text-shadow:0 0 10px ${CYAN}}
.wf-footer--columns .wf-footer__text{${H};font-size:1.25rem;color:var(--color-accent);text-shadow:0 0 12px ${PINK}}

main.wf-404 h1{font-size:clamp(3rem,1.5rem + 7vw,6rem);color:transparent;background:linear-gradient(var(--color-text),${PINK});-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 0 18px color-mix(in srgb,var(--color-accent-fill) 53%,transparent))}
main.wf-404 a{padding:.7rem 1.5rem;border:${NEON};border-radius:var(--radius-control);color:var(--color-text);font-family:var(--font-heading);font-weight:700;letter-spacing:.14em;text-transform:uppercase;text-decoration:none;box-shadow:${GLOW};transition:${MOVE}}
main.wf-404 a:hover{background:${PINK};color:var(--color-on-accent-fill)}

@media (max-width:767px){
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.75rem, .8rem + 7vw, 2.75rem));letter-spacing:.03em}
.wf-btn{letter-spacing:.1em;padding-inline:1.1rem}
.wf-hero::before{top:30%;opacity:.3}
}
`;
