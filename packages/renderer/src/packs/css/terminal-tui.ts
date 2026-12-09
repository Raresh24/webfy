// Terminal / TUI, ported from the Forme atlas demo (demos/terminal-tui.html):
// a green-black phosphor screen with faint scanlines over the whole page and a
// soft glow on text, an inverted green status bar for the navbar, VT323 headings
// prefixed with "> " and a blinking block cursor after the hero title, IBM Plex
// Mono for everything else, buttons drawn as "[ LABEL ]" that invert on hover,
// panes framed by a 1px green line with an amber title strip sitting on the
// frame, no radius, no shadows, no fades (--dur is 0ms, --ease is steps(1)),
// and every picture shown as monochrome phosphor green.
// Colours only through theme variables, plus black rgba for scanlines and shade.

const FRAME = "1px solid var(--color-border)"; // the demo's pane border (#3A5A2E)
const LIVE = "1px solid var(--color-accent-fill)"; // the demo's active frame (buttons, #tm)
const GLOW = "0 0 4px color-mix(in srgb,var(--color-accent-fill) 20%,transparent)"; // body text glow
const GLOW_BIG = "0 0 18px color-mix(in srgb,var(--color-accent-fill) 53%,transparent)"; // .big title glow
const SNAP = "background-color var(--dur) var(--ease),color var(--dur) var(--ease),border-color var(--dur) var(--ease)";
const H = "font-family:var(--font-heading);font-weight:400;color:var(--color-accent);letter-spacing:.02em;text-transform:none";
// The pane background behind a title strip; sections on another background set it.
const PANE_BG = "var(--tt-pane,var(--color-bg))";
// Pictures: grey first, then a phosphor-green multiply layer on the wrapper (white -> accent, black stays black).
const MONO = "grayscale(1) contrast(1.15) brightness(1.05)";
// Bare pictures without a wrapper to hold a tint layer: grey, then sepia shifted to green.
const MONO_BARE = "grayscale(1) contrast(1.1) brightness(.8) sepia(.9) hue-rotate(70deg) saturate(2.8)";
const TINT = "content:\"\";position:absolute;inset:0;z-index:1;pointer-events:none;background:var(--color-accent-fill);mix-blend-mode:multiply";
// "> " before a heading, hidden from assistive technology where supported.
// The demo's block cursor: a phosphor block one cell wide, blinking with steps(1), no fade.
const CURSOR = `content:"";display:inline-block;width:.5em;height:.82em;margin-left:.12em;vertical-align:-.06em;background:var(--color-accent-fill);animation:wf-tt-blink 1s steps(1) infinite`;
const PROMPT = `content:"> ";content:"> "/"";color:var(--color-accent)`;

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

/** Every element the base CSS rounds; terminals have none. */
const SQUARE = [
  ".wf-btn",
  ".wf-navbar__links a",
  ".wf-navbar__toggle",
  ".wf-hero__img",
  ".wf-hero__art",
  ".wf-hero__shape--a::before",
  ".wf-hero__shape--b",
  ".wf-hero__shape--c::before",
  ".wf-hero__shape--d::before",
  ".wf-text-image__img",
  ".wf-text-image__art",
  ".wf-text-image__shape--a",
  ".wf-text-image__shape--b",
  ".wf-text-image__shape--c",
  ".wf-cards__img",
  ".wf-cards--boxed .wf-cards__item",
  ".wf-cards--boxed .wf-cards__img",
  ".wf-cards--numbered .wf-cards__item::before",
  ".wf-testimonials__avatar",
  ".wf-testimonials--grid .wf-testimonials__item",
  ".wf-gallery__link",
  ".wf-gallery__placeholder",
  ".wf-gallery__nav",
  ".wf-lightbox__btn",
  ".wf-cta--split .wf-cta__inner",
  ".wf-video__frame",
  ".wf-video__play",
  ".wf-form__input",
];

/** Boxes drawn as panes: 1px frame, room on top for a title strip. */
const PANES = [
  ".wf-cards--boxed .wf-cards__item",
  ".wf-testimonials--grid .wf-testimonials__item",
  ".wf-testimonials--spotlight .wf-testimonials__item",
  ".wf-cta--split .wf-cta__inner",
  ".wf-form--split .wf-form__form",
];

export const CSS = `
body{font-size:.9375rem;line-height:1.5;text-shadow:${GLOW}}
body::after{content:"";position:fixed;inset:0;z-index:50;pointer-events:none;background:repeating-linear-gradient(transparent 0 2px,rgba(0,0,0,.12) 2px 3px)}
::selection{background:var(--color-accent-fill);color:var(--color-on-accent-fill);text-shadow:none}
h1,h2,h3{${H};line-height:1.05;overflow-wrap:anywhere}
body{--space-section:clamp(3rem,7vw,5rem)}
:focus-visible{outline:1px solid var(--color-accent-fill);outline-offset:3px}
.wf-container{max-width:66rem}
${SQUARE.join(",")}{border-radius:0}
.wf-eyebrow{color:var(--color-accent-2);font-weight:400;font-size:.9375rem}
.wf-eyebrow::before{content:"\\2500\\00a0";content:"\\2500\\00a0"/""}
.wf-eyebrow::after{content:"\\00a0\\2500";content:"\\00a0\\2500"/""}
.wf-prose a{color:var(--color-accent-2);text-decoration-thickness:1px}
.wf-prose a:hover{background:var(--color-accent-2);color:var(--color-on-accent-2);text-decoration:none;text-shadow:none}
.wf-prose strong{color:var(--color-accent);font-weight:600}

.wf-btn{min-height:0;padding:.25rem .875rem;border:${LIVE};background:transparent;color:var(--color-accent);font:inherit;font-size:.9375rem;font-weight:400;line-height:1.5;text-transform:none;transition:${SNAP}}
.wf-btn::before{content:"[ ";content:"[ "/"";white-space:pre}
.wf-btn::after{content:" ]";content:" ]"/"";white-space:pre}
.wf-btn--primary,.wf-btn--secondary{background:transparent;color:var(--color-accent);box-shadow:none}
.wf-btn--secondary{border-color:var(--color-border);color:var(--color-text)}
.wf-btn:hover,.wf-btn:focus-visible,.wf-btn--primary:hover,.wf-btn--secondary:hover{background:var(--color-accent-fill);border-color:var(--color-accent-fill);color:var(--color-on-accent-fill);text-shadow:none}
.wf-btn:active{background:var(--color-accent-2);border-color:var(--color-accent-2);color:var(--color-on-accent-2)}

.wf-bg-surface{--tt-pane:var(--color-surface);background:var(--color-surface);border-block:${FRAME}}
.wf-bg-accent-soft{--tt-pane:var(--color-accent-soft);--color-muted:var(--color-text);background:var(--color-accent-soft);border-block:${FRAME}}

.wf-navbar{background:var(--color-accent-fill);color:var(--color-on-accent-fill);border-bottom:0;text-shadow:none;font-weight:600}
.wf-navbar__inner,.wf-navbar--centered .wf-navbar__inner{min-height:2rem;gap:0;padding-inline:.875rem;max-width:none}
.wf-navbar__brand,.wf-navbar--centered .wf-navbar__brand{padding:.125rem .875rem .125rem 0;margin-right:0;color:var(--color-on-accent-fill);font-family:var(--font-body);font-weight:600;font-size:.9375rem;letter-spacing:0;line-height:1.5}
.wf-navbar__links{gap:0;counter-reset:wf-tt-nav}
.wf-navbar__links li{counter-increment:wf-tt-nav}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{padding:.125rem .875rem;margin:0;color:var(--color-on-accent-fill);font-size:.9375rem;font-weight:600;line-height:1.5;transition:${SNAP}}
.wf-navbar__links a::before{content:"[" counter(wf-tt-nav) "] ";content:"[" counter(wf-tt-nav) "] "/""}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{background:var(--color-bg);color:var(--color-accent);text-decoration:none}
.wf-navbar__toggle{min-height:2rem;margin-left:auto;padding:.125rem .5rem;gap:.5rem;border:0;color:var(--color-on-accent-fill);font-size:.9375rem;font-weight:600}
.wf-navbar__menu{margin-left:auto}
.wf-navbar__icon,.wf-navbar__menu[open] .wf-navbar__icon{width:auto;height:auto;background:none}
.wf-navbar__icon::before,.wf-navbar__menu[open] .wf-navbar__icon::before{content:"[?]";position:static;display:inline;width:auto;height:auto;background:none;transform:none}
.wf-navbar__icon::after{display:none}
.wf-navbar__menu[open] .wf-navbar__toggle{background:var(--color-bg);color:var(--color-accent)}
.wf-navbar__menu[open] .wf-navbar__icon::before{content:"[x]"}
.wf-navbar__panel{padding:.75rem 1rem 1.25rem;background:var(--color-bg);color:var(--color-text);border:${LIVE};border-top:0;font-weight:400;text-shadow:${GLOW}}
.wf-navbar__panel-links{margin:0 0 1rem}
.wf-navbar__panel-links a{padding:.5rem .5rem;border-bottom:${FRAME};font-family:var(--font-body);font-size:1rem;letter-spacing:0;color:var(--color-text);transition:${SNAP}}
.wf-navbar__panel-links a::before{${PROMPT}}
.wf-navbar__panel-links a:hover,.wf-navbar__panel-links a[aria-current="page"]{background:var(--color-accent-fill);color:var(--color-on-accent-fill);text-shadow:none}
.wf-navbar__panel-links a:hover::before,.wf-navbar__panel-links a[aria-current="page"]::before{color:inherit}
@media (min-width:768px){
.wf-navbar__cta{min-height:0;margin-left:auto;padding:.125rem .875rem;border:0;background:var(--color-bg);color:var(--color-accent);font-size:.9375rem;font-weight:600}
.wf-navbar__cta:hover{background:var(--color-bg);color:var(--color-accent-2)}
.wf-navbar--simple .wf-navbar__nav{margin-right:0}
.wf-navbar--centered .wf-navbar__inner{min-height:2rem}
.wf-navbar--centered .wf-navbar__brand{padding-right:0;font-size:.9375rem}
}

.wf-hero{padding-block:clamp(2.5rem,6vw,4.5rem)}
.wf-hero__eyebrow{margin-bottom:1rem}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.75rem, 1rem + 5.4vw, 5.5rem));line-height:1.02;text-shadow:${GLOW_BIG};text-wrap:pretty}
.wf-hero__title::after,main.wf-404 h1::after{${CURSOR}}
@keyframes wf-tt-blink{50%{opacity:0}}
.wf-hero__subtitle{max-width:62ch;margin-top:1rem;color:var(--color-text);font-size:.9375rem;line-height:1.5}
.wf-hero__actions{gap:.375rem .75rem;margin-top:1.25rem}
.wf-hero__media{border:${FRAME};background:var(--color-bg)}
.wf-hero__media::after{${TINT}}
.wf-hero__img{filter:${MONO}}
.wf-hero__art{border:${FRAME};background:var(--color-bg)}
.wf-hero__shape--a{background:var(--color-accent-soft)}
.wf-hero__shape--a::before{background:var(--color-accent-fill)}
.wf-hero__shape--b{background:var(--color-border)}
.wf-hero__shape--c::before{background:var(--color-accent-soft)}
.wf-hero__shape--c::after{background:var(--color-accent-fill)}
.wf-hero__shape--d::before{background:var(--color-border)}
.wf-hero--centered .wf-hero__subtitle{margin-inline:auto}
.wf-hero--fullbleed,.wf-hero--fullbleed:not(.wf-hero--with-image){min-height:min(80vh,40rem);background:var(--color-surface);color:var(--color-text);border-block:${LIVE}}
.wf-hero--fullbleed .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(3rem, 1rem + 8vw, 7.5rem))}
.wf-hero--fullbleed .wf-eyebrow{color:var(--color-accent-2)}
.wf-hero--fullbleed .wf-hero__subtitle{color:var(--color-text)}
.wf-hero--fullbleed .wf-hero__media{border:0}
.wf-hero--fullbleed .wf-hero__media::after{background:linear-gradient(to top,rgba(0,0,0,.9),rgba(0,0,0,.6) 75%),var(--color-accent-fill);mix-blend-mode:multiply}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__inner{padding-block:1.5rem}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:transparent;color:var(--color-accent)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-hero--fullbleed.wf-hero--with-image{background:var(--color-bg);color:var(--color-text)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{text-shadow:0 0 6px rgba(0,0,0,.9)}
.wf-hero--editorial .wf-hero__masthead{border-top:3px double var(--color-accent-fill)}
.wf-hero--editorial .wf-hero__deck>*+*{border-left:${FRAME}}
.wf-hero__figure{position:relative;border:${FRAME}}
.wf-hero__figure::after{${TINT};bottom:auto;aspect-ratio:16/9}
.wf-hero--editorial .wf-hero__img{filter:${MONO}}
.wf-hero__caption{margin:0;padding:.375rem .75rem;border-top:${FRAME};color:var(--color-muted);font-size:.8125rem}
.wf-hero__caption::before{content:"# ";content:"# "/"";color:var(--color-accent-2)}
@media (min-width:900px){
.wf-hero--split .wf-hero__inner{grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)}
.wf-hero--editorial .wf-hero__deck>:only-child.wf-hero__subtitle{column-rule:${FRAME}}
}

${SECTION_HEADINGS.join(",")}{font-size:calc(var(--heading-scale) * clamp(2.25rem, 1.5rem + 2.6vw, 3.5rem));line-height:1.05}
${SECTION_HEADINGS.map((s) => `${s}::before`).join(",")}{${PROMPT}}
.wf-text__heading{max-width:28ch}
.wf-text__body,.wf-text-image__body{font-size:.9375rem;line-height:1.6}
.wf-text__body{max-width:68ch}
.wf-text__body--editorial>p:first-child::first-letter{padding:0 .08em;background:var(--color-accent-fill);color:var(--color-on-accent-fill);text-shadow:none;line-height:.9}
@media (min-width:900px){
.wf-text__body--editorial{column-rule:${FRAME}}
}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:var(--color-muted);font-size:.9375rem;line-height:1.6}

.wf-text-image__media{border:${FRAME};background:var(--color-bg)}
.wf-text-image__media::after{${TINT}}
.wf-text-image__img{filter:${MONO}}
.wf-text-image__art{background:var(--color-bg)}
.wf-text-image__shape--a{background:var(--color-accent-fill)}
.wf-text-image__shape--b{background:var(--color-border)}
.wf-text-image__shape--c{background:var(--color-accent-soft)}

${PANES.join(",")}{position:relative;padding:1.375rem 1rem 1rem;border:${FRAME};background:transparent}
.wf-cards__list,.wf-testimonials__list{gap:1.75rem 1.5rem}
.wf-cards__title{font-family:var(--font-body);font-size:.9375rem;letter-spacing:0;line-height:1.5}
.wf-cards__text{margin-top:.375rem;color:var(--color-muted);font-size:.9375rem;line-height:1.6}
.wf-cards__link{margin-top:.75rem;align-self:flex-start;color:var(--color-accent-2);font-weight:400;text-decoration:none}
.wf-cards__link::before{content:"\\2192  ";content:"\\2192  "/""}
.wf-cards__link:hover{background:var(--color-accent-2);color:var(--color-on-accent-2);text-shadow:none}
.wf-cards__img{filter:${MONO_BARE}}
.wf-cards--boxed .wf-cards__title{order:-1;width:fit-content;max-width:100%;margin:-2.1rem 0 .625rem -.5rem;padding:0 .5rem;background:${PANE_BG};color:var(--color-accent-2)}
.wf-cards--boxed .wf-cards__title::before{content:"\\2500\\00a0";content:"\\2500\\00a0"/""}
.wf-cards--boxed .wf-cards__title::after{content:"\\00a0\\2500";content:"\\00a0\\2500"/""}
.wf-cards--boxed .wf-cards__img{width:100%;margin:0 0 1rem;border:${FRAME}}
.wf-cards--grid .wf-cards__item{padding:0 0 0 1rem;border-top:0;border-left:${FRAME}}
.wf-cards--grid .wf-cards__img{margin:0 0 1rem}
.wf-cards--grid .wf-cards__title{color:var(--color-accent)}
.wf-cards--grid .wf-cards__title::before{content:"\\25B8  ";content:"\\25B8  "/""}
.wf-cards--numbered .wf-cards__item{padding-left:3.25rem}
.wf-cards--numbered .wf-cards__item::before{content:"[" counter(wf-card,decimal-leading-zero) "]";width:auto;height:auto;display:block;background:none;color:var(--color-accent-2);font-family:var(--font-body);font-size:.9375rem;line-height:1.5}
.wf-cards--numbered .wf-cards__title{color:var(--color-accent)}

.wf-testimonials__quote{font-family:var(--font-body);font-size:.9375rem;letter-spacing:0;line-height:1.6;color:var(--color-text)}
.wf-testimonials__quote::before{content:"> ";content:"> "/"";color:var(--color-accent)}
.wf-testimonials__item{gap:1rem}
.wf-testimonials__avatar{width:2.5rem;height:2.5rem;border:${FRAME};filter:${MONO_BARE}}
.wf-testimonials__name{color:var(--color-accent-2);font-weight:400}
.wf-testimonials__name::before{content:"\\2014  ";content:"\\2014  "/""}
.wf-testimonials__role{color:var(--color-muted);font-size:.8125rem}
.wf-testimonials--grid .wf-testimonials__item{border-left:${FRAME};background:transparent}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{border:${LIVE}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{${H};font-size:calc(var(--heading-scale) * clamp(1.75rem, 1.2rem + 2vw, 2.75rem));line-height:1.1;text-shadow:${GLOW_BIG}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{content:"> ";content:"> "/"";display:inline;height:auto;font-size:1em;line-height:inherit}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding-top:1.375rem;border-top:${FRAME}}

.wf-gallery__link{position:relative;border:${FRAME};background:var(--color-bg)}
.wf-gallery__link::after{${TINT}}
.wf-gallery__link:hover{border-color:var(--color-accent-fill)}
.wf-gallery__link:hover::after{mix-blend-mode:screen;opacity:.35}
.wf-gallery__img{filter:${MONO}}
.wf-gallery__caption{margin-top:.375rem;color:var(--color-muted);font-size:.8125rem}
.wf-gallery__caption::before{content:"# ";content:"# "/"";color:var(--color-accent-2)}
.wf-gallery__placeholder{border:1px dashed var(--color-border);background:var(--color-bg)}
.wf-gallery__nav{width:2.5rem;height:2.5rem;border:${LIVE};background:var(--color-bg);color:var(--color-accent);font-family:var(--font-body);font-size:1.25rem;transition:${SNAP}}
.wf-gallery__nav:hover{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-lightbox{background:var(--color-bg);color:var(--color-text);font-family:var(--font-body)}
.wf-lightbox::backdrop{background:var(--color-bg)}
.wf-lightbox__img{border:${LIVE};filter:${MONO_BARE}}
.wf-lightbox__caption{color:var(--color-text);font-size:.9375rem}
.wf-lightbox__caption::before{content:"# ";content:"# "/"";color:var(--color-accent-2)}
.wf-lightbox__count{color:var(--color-accent-2);opacity:1}
.wf-lightbox__btn{width:2.75rem;height:2.75rem;border:${LIVE};background:var(--color-bg);color:var(--color-accent);font-family:var(--font-body);font-size:1.25rem;transition:${SNAP}}
.wf-lightbox__btn:hover{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-lightbox__btn:focus-visible{outline:1px solid var(--color-accent-2);outline-offset:3px}

.wf-cta--banner{--color-muted:var(--color-on-accent-fill);background:var(--color-accent-fill);color:var(--color-on-accent-fill);text-shadow:none}
.wf-cta--banner .wf-cta__heading,.wf-cta--banner .wf-cta__heading::before{color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-cta__text{color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-btn,.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:transparent;border-color:var(--color-on-accent-fill);color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-btn:hover,.wf-cta--banner .wf-btn--primary:hover{background:var(--color-bg);border-color:var(--color-bg);color:var(--color-accent)}
.wf-cta--banner :focus-visible{outline-color:var(--color-on-accent-fill)}
.wf-cta--split .wf-cta__inner{width:calc(100% - 2 * clamp(1.25rem,5vw,3rem));padding:clamp(1.5rem,4vw,2.5rem);border:${LIVE};background:var(--color-bg)}
.wf-cta--split{--tt-pane:var(--color-bg)}
.wf-cta--centered .wf-cta__heading{max-width:30ch}

.wf-video__frame{border:${LIVE};background:var(--color-bg)}
.wf-video__frame:not(:has(.wf-video__poster)){background-image:repeating-linear-gradient(transparent 0 23px,color-mix(in srgb,var(--color-border) 45%,transparent) 23px 24px)}
.wf-video__poster{filter:${MONO_BARE}}
.wf-video__play{width:auto;height:auto;padding:.25rem .875rem;border:${LIVE};background:var(--color-bg);color:var(--color-accent);font-family:var(--font-body)}
.wf-video__play svg{width:1rem;height:1rem;margin:0}
.wf-video__play::before{content:"[ ";content:"[ "/"";white-space:pre}
.wf-video__play::after{content:" ]";content:" ]"/"";white-space:pre}
.wf-video__play{display:inline-flex;align-items:center}
.wf-video__frame:hover .wf-video__play{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-video__note{color:var(--color-muted);font-size:.8125rem}
.wf-video__poster ~ .wf-video__preview{background:linear-gradient(to top,rgba(0,0,0,.85),transparent 70%);color:var(--color-text)}

.wf-form__form{gap:1rem}
.wf-form__label{color:var(--color-accent-2);font-weight:400;font-size:.875rem}
.wf-form__label::after{content:":";content:":"/""}
.wf-form__input{min-height:2.5rem;padding:.5rem .75rem;border:${FRAME};background:rgba(0,0,0,.45);color:var(--color-text);caret-color:var(--color-accent-fill);font-size:.9375rem;text-shadow:${GLOW};transition:${SNAP}}
.wf-form__input:hover{border-color:var(--color-muted)}
.wf-form__input:focus-visible{border-color:var(--color-accent-fill);outline:1px solid var(--color-accent-fill);outline-offset:0}
.wf-form__input::placeholder{color:var(--color-muted)}
.wf-form__form .wf-btn{min-height:2.5rem}
.wf-form__form .wf-btn:focus-visible{outline:1px solid var(--color-accent-2);outline-offset:3px}
.wf-form__status{color:var(--color-accent);font-weight:400}
.wf-form__status:not(:empty)::before{content:"> ";content:"> "/""}
.wf-form--split .wf-form__form{background:var(--color-bg)}

.wf-footer{background:var(--color-bg);color:var(--color-muted);border-top:${FRAME};font-size:.875rem}
.wf-footer__links{gap:.25rem 1.25rem}
.wf-footer__links a{color:var(--color-accent-2);font-weight:400;transition:${SNAP}}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{background:var(--color-accent-2);color:var(--color-on-accent-2);text-decoration:none;text-shadow:none}
.wf-footer--columns .wf-footer__text{${H};font-size:calc(var(--heading-scale) * clamp(1.75rem, 1.3rem + 1.6vw, 2.75rem));line-height:1.05;text-shadow:${GLOW_BIG}}
.wf-footer--columns .wf-footer__text::after{content:"_";content:"_"/"";animation:wf-tt-blink 1s steps(1) infinite}
.wf-footer--columns .wf-footer__links a::before{content:"./";content:"./"/"";color:var(--color-muted)}
.wf-footer--columns .wf-footer__links a:hover::before,.wf-footer--columns .wf-footer__links a[aria-current="page"]::before{color:inherit}
.wf-footer--simple{padding-block:.125rem;background:var(--color-accent-fill);color:var(--color-on-accent-fill);border-top:0;text-shadow:none;font-weight:600}
.wf-footer--simple .wf-footer__inner{max-width:none;padding-inline:.875rem;gap:.25rem}
.wf-footer--simple .wf-footer__links{gap:0}
.wf-footer--simple .wf-footer__links a{padding:.125rem .875rem;color:var(--color-on-accent-fill);font-weight:600}
.wf-footer--simple .wf-footer__links a:hover,.wf-footer--simple .wf-footer__links a[aria-current="page"]{background:var(--color-bg);color:var(--color-accent)}
.wf-footer--simple :focus-visible{outline-color:var(--color-on-accent-fill)}

main.wf-404{align-items:flex-start;justify-content:center;max-width:66rem;margin-inline:auto;text-align:left}
main.wf-404 h1{${H};font-size:clamp(3rem,1.5rem + 7vw,6.5rem);line-height:1.05;text-shadow:${GLOW_BIG}}
main.wf-404 h1::before{${PROMPT}}
main.wf-404 a{padding:.25rem .875rem;border:${LIVE};color:var(--color-accent);font-weight:400;text-decoration:none}
main.wf-404 a::before{content:"[ ";content:"[ "/"";white-space:pre}
main.wf-404 a::after{content:" ]";content:" ]"/"";white-space:pre}
main.wf-404 a:hover{background:var(--color-accent-fill);color:var(--color-on-accent-fill);text-shadow:none}

@media (max-width:767px){
body{font-size:.875rem}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.5rem, 1rem + 8vw, 4rem))}
.wf-navbar__inner{padding-inline:.5rem}
.wf-navbar__brand{padding-left:.375rem}
}
`;
