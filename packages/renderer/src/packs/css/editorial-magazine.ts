// Editorial Magazine, ported from the Forme atlas demo (demos/editorial-magazine.html):
// warm cream paper, near-black ink and one magazine red. A masthead with a huge
// Playfair Display 800 title over a double rule (1px, 3px gap, 1px); small-caps
// section labels (kickers) in the red; Source Serif 4 body text at 18–19px / 1.65,
// set in justified columns with a hairline column rule and a red drop cap; pull
// quotes in italic Playfair between double rules; italic captions under or over
// images; 3px ink rules on top of cards; thin rules between sections. Flat paper:
// no shadows, no rounding. Almost static: links and pull quotes turn red in --dur,
// and a red reading-progress bar follows the scroll where scroll timelines exist.
// Colours only through theme variables. The editorial Hero and Text variants (which
// the editor switches to when this pack is chosen) are the showpiece; every other
// variant is styled in the same language.

const INK = "var(--color-text)";
const RED = "var(--color-accent)"; // the magazine red; AA-safe on the cream paper
const PAPER = "var(--color-bg)";
const MUTED = "var(--color-muted)";
// The demo's column rule: ink at 25%.
const HAIR = `color-mix(in srgb,${INK} 25%,transparent)`;
const RULE = `1px solid ${INK}`;
// Padding of .wf-container, so rules drawn by a section line up with its content.
const PAD = "clamp(1.25rem,5vw,3rem)";
const CONTENT_W = `calc(min(100%,74rem) - 2 * ${PAD})`;
const LINE = `linear-gradient(${INK},${INK})`;
// A double rule (1px, 3px gap, 1px) along the bottom of an element: DOUBLE_BOTTOM spans the
// border box (elements without inline padding); DOUBLE_BOTTOM_IN spans the content box, for
// containers with inline padding and no bottom padding.
const DOUBLE_BOTTOM = `${LINE} left 0 bottom 0/100% 1px no-repeat border-box,${LINE} left 0 bottom 4px/100% 1px no-repeat border-box`;
const DOUBLE_BOTTOM_IN = `${LINE} left 0 bottom 0/100% 1px no-repeat content-box,${LINE} left 0 bottom 4px/100% 1px no-repeat content-box`;
// The demo's cover figure: ink, red and a warm stone in diagonal bands.
const STONE = `color-mix(in srgb,${MUTED} 25%,${PAPER})`;
const FIG = `linear-gradient(135deg,${INK} 0 40%,${RED} 40% 70%,${STONE} 70%)`;
const MOVE = "color var(--dur) var(--ease),background-color var(--dur) var(--ease),border-color var(--dur) var(--ease),text-decoration-color var(--dur) var(--ease),opacity var(--dur) var(--ease)";

const DISPLAY = "font-family:var(--font-heading);font-weight:800;letter-spacing:-.01em";
// Small-caps kicker in the red (the demo's .kick).
const KICK = `font-family:var(--font-body);font-weight:700;font-size:.75rem;line-height:1.4;letter-spacing:.14em;text-transform:uppercase;color:${RED}`;
// Uppercase tracked label in ink (the demo's section nav and control labels).
const LABEL = "font-family:var(--font-body);font-weight:600;font-size:.8125rem;line-height:1.3;letter-spacing:.12em;text-transform:uppercase";
// Italic caption (the demo's figcaption).
const CAPTION = `font-family:var(--font-body);font-style:italic;font-weight:400;font-size:.875rem;line-height:1.45;color:${MUTED}`;
// Pull quote: italic Playfair between double rules.
const PULL = `${DISPLAY};font-style:italic;font-weight:700;letter-spacing:0;line-height:1.2`;
const OPEN_Q = `content:"\\201C";content:"\\201C"/""`;
const CLOSE_Q = `content:"\\201D";content:"\\201D"/""`;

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
const INTROS = [".wf-cards__intro", ".wf-gallery__intro", ".wf-video__text", ".wf-form__intro", ".wf-cta__text"];

export const CSS = `
:root{--space-section:clamp(3rem,7vw,5.5rem)}
body{font-size:1.125rem;line-height:1.65}
h1,h2,h3{${DISPLAY};line-height:1.04;overflow-wrap:break-word}
:focus-visible{outline:2px solid ${RED};outline-offset:3px}
::selection{background:var(--color-accent-soft);color:${INK}}
.wf-eyebrow{${KICK}}

@supports (animation-timeline:scroll()){
body::after{content:"";position:fixed;top:0;left:0;z-index:60;width:100%;height:4px;background:${RED};transform:scaleX(0);transform-origin:0 50%;pointer-events:none;animation:em-read linear both;animation-timeline:scroll(root)}
@keyframes em-read{to{transform:scaleX(1)}}
}

.wf-btn{min-height:2.75rem;padding:.625rem 1.25rem;border:${RULE};border-radius:0;${LABEL};font-weight:700;letter-spacing:.1em;box-shadow:none;transition:${MOVE}}
.wf-btn--primary{background:${INK};color:${PAPER}}
.wf-btn--primary:hover{background:${RED};border-color:${RED};color:var(--color-on-accent)}
.wf-btn--secondary{background:transparent;color:${INK};box-shadow:none}
.wf-btn--secondary:hover{background:transparent;border-color:${RED};color:${RED}}

.wf-prose a{color:inherit;text-decoration:underline;text-decoration-color:${HAIR};text-decoration-thickness:1px;text-underline-offset:.2em;transition:${MOVE}}
.wf-prose a:hover{color:${RED};text-decoration-color:${RED}}
.wf-prose strong{font-weight:700}

.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:${INK};--color-accent:${INK};background:var(--color-accent-soft)}

:where(.wf-section+.wf-section:not(.wf-navbar)){position:relative}
:where(.wf-section+.wf-section:not(.wf-navbar))::before{content:"";position:absolute;top:0;left:50%;width:${CONTENT_W};height:1px;background:${INK};transform:translateX(-50%);pointer-events:none}
.wf-navbar+.wf-section::before,.wf-footer::before,.wf-hero--fullbleed::before,.wf-hero--fullbleed+.wf-section::before,.wf-hero--centered+.wf-section::before,.wf-cta--banner::before,.wf-cta--banner+.wf-section::before,.wf-hero:not(.wf-hero--fullbleed)+.wf-text::before,.wf-text+.wf-text::before,.wf-section[class*="wf-bg-"]::before{content:none}

.wf-navbar{padding-bottom:.375rem;background:${PAPER};border-bottom:0}
.wf-navbar__inner{min-height:4.5rem;background:${DOUBLE_BOTTOM_IN}}
.wf-navbar__brand{${DISPLAY};font-style:italic;font-size:calc(var(--heading-scale) * 1.875rem);letter-spacing:-.03em;line-height:1.1;color:${INK}}
.wf-navbar__links{gap:.25rem 1.625rem}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{margin:0;padding:.375rem 0;border-bottom:2px solid transparent;border-radius:0;color:${INK};${LABEL};text-decoration:none;transition:${MOVE}}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{color:${RED};border-bottom-color:${RED};text-decoration:none}
.wf-navbar__toggle{min-height:2.75rem;border:${RULE};border-radius:0;background:transparent;color:${INK};${LABEL}}
.wf-navbar__menu[open] .wf-navbar__toggle{background:${INK};color:${PAPER}}
.wf-navbar__icon,.wf-navbar__icon::before,.wf-navbar__icon::after{height:1px}
.wf-navbar__panel{background:${PAPER};border-bottom:3px double ${INK}}
.wf-navbar__panel-links{margin-bottom:1.5rem}
.wf-navbar__panel-links a{padding:1rem 0;border-bottom:1px solid ${HAIR};color:${INK};${LABEL};font-size:.9375rem;letter-spacing:.14em;transition:${MOVE}}
.wf-navbar__panel-links a[aria-current="page"]{color:${RED}}
@media (min-width:768px){
.wf-navbar__cta{min-height:2.375rem;padding:.375rem 1rem;font-size:.75rem}
.wf-navbar--centered .wf-navbar__inner{grid-template-rows:auto auto;row-gap:0;min-height:0;padding-top:1.25rem}
.wf-navbar--centered .wf-navbar__brand{grid-column:1 / -1;grid-row:1;padding:.125rem 0 1rem;font-size:calc(var(--heading-scale) * clamp(3.5rem, 1rem + 8vw, 8rem));line-height:1;letter-spacing:-.03em;background:${DOUBLE_BOTTOM}}
.wf-navbar--centered .wf-navbar__nav{grid-column:2;grid-row:2;justify-self:center;padding:.875rem 0 .75rem}
.wf-navbar--centered .wf-navbar__links{justify-content:center}
.wf-navbar--centered .wf-navbar__cta{grid-column:3;grid-row:2;align-self:center}
.wf-navbar--centered .wf-navbar__inner{background:none}
}

.wf-hero__title{line-height:1;letter-spacing:-.015em}
.wf-hero__subtitle{color:${INK};font-size:clamp(1.125rem, 1rem + .4vw, 1.3125rem);line-height:1.6}
.wf-hero__eyebrow{margin-bottom:.875rem}
.wf-hero__img,.wf-hero__art{border-radius:0}
.wf-hero__art{display:block;background:${FIG}}
.wf-hero__shape{display:none}
.wf-hero--split .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.375rem, 1.2rem + 4vw, 4rem))}
.wf-hero--split .wf-hero__media{aspect-ratio:4/3}
.wf-hero--centered .wf-hero__title{font-style:italic;font-size:calc(var(--heading-scale) * clamp(2.75rem, 1rem + 6.5vw, 7rem));letter-spacing:-.03em}
.wf-hero--centered .wf-hero__subtitle{margin-inline:auto}
.wf-hero--centered .wf-hero__content{padding-bottom:1.5rem;background:${DOUBLE_BOTTOM}}
.wf-hero--fullbleed:not(.wf-hero--with-image){background:var(--color-accent-2);color:var(--color-on-accent-2)}
.wf-hero--fullbleed .wf-hero__title{font-style:italic;font-size:calc(var(--heading-scale) * clamp(2.75rem, 1rem + 6vw, 6.5rem));letter-spacing:-.03em}
.wf-hero--fullbleed .wf-hero__subtitle,.wf-hero--fullbleed .wf-eyebrow{color:inherit}
.wf-hero--fullbleed .wf-btn{border-color:currentColor}
.wf-hero--fullbleed .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary{background:var(--color-on-accent-2);color:var(--color-accent-2)}
.wf-hero--fullbleed .wf-btn--primary:hover,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:${RED};border-color:${RED};color:var(--color-on-accent)}
.wf-hero--fullbleed .wf-btn--secondary{color:inherit}
.wf-hero--fullbleed .wf-btn--secondary:hover{color:inherit;border-color:currentColor;background:rgba(255,255,255,.12)}
@media (min-width:900px){
.wf-hero--split .wf-hero__inner{grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);column-gap:clamp(2rem,4vw,3rem);align-items:start}
.wf-hero--split .wf-hero__media{aspect-ratio:4/3;margin-top:.5rem}
.wf-hero--centered .wf-hero__media{aspect-ratio:21/9}
}

.wf-hero--editorial{padding-block:clamp(1.5rem,4vw,2.5rem) var(--space-section)}
.wf-hero--editorial .wf-hero__inner{gap:clamp(1.5rem,3.5vw,2.25rem)}
.wf-hero--editorial .wf-hero__masthead{padding:0 0 clamp(1.25rem,2.5vw,2rem);border-top:0;text-align:center;background:${DOUBLE_BOTTOM}}
.wf-hero--editorial .wf-hero__eyebrow{display:flex;align-items:center;gap:1rem;margin-bottom:clamp(.5rem,1.5vw,1rem)}
.wf-hero--editorial .wf-hero__eyebrow::before,.wf-hero--editorial .wf-hero__eyebrow::after{content:"";flex:1;height:1px;background:${HAIR}}
.wf-hero--editorial .wf-hero__title{max-width:none;margin-inline:auto;font-size:calc(var(--heading-scale) * clamp(3rem, 1rem + 7vw, 8.5rem));line-height:1;letter-spacing:-.03em;text-wrap:balance}
.wf-hero--editorial .wf-hero__deck{gap:1.25rem}
.wf-hero--editorial .wf-hero__subtitle{font-size:clamp(1.1875rem, 1.05rem + .45vw, 1.4375rem);line-height:1.55;text-align:justify;hyphens:auto}
.wf-hero--editorial .wf-hero__subtitle::first-letter{float:left;margin:.04em .08em 0 0;color:${RED};${DISPLAY};font-size:3.3em;line-height:.8}
.wf-hero--editorial .wf-hero__actions{align-self:stretch;align-items:center;align-content:center}
.wf-hero__figure{position:relative;margin:0}
.wf-hero--editorial .wf-hero__img{aspect-ratio:21/9;border-radius:0}
.wf-hero__caption{position:absolute;left:0;right:0;bottom:0;margin:0;padding:.5rem .75rem;background:color-mix(in srgb,${PAPER} 93%,transparent);${CAPTION}}
@media (min-width:900px){
.wf-hero--editorial .wf-hero__deck>*+*{border-left-color:${HAIR}}
.wf-hero--editorial .wf-hero__deck>:only-child.wf-hero__subtitle{column-gap:2.75rem;column-rule-color:${HAIR}}
}

${SECTION_HEADINGS.join(",")}{font-size:calc(var(--heading-scale) * clamp(2.125rem, 1.3rem + 2.8vw, 3.5rem));line-height:1.04}
${INTROS.join(",")}{color:${MUTED}}
.wf-text__heading{max-width:20ch}
.wf-text__body,.wf-text-image__body{font-size:1.1875rem;line-height:1.65}
.wf-text__body--editorial{text-align:justify;hyphens:auto;overflow-wrap:break-word}
.wf-text__body--editorial>p:first-child::first-letter{float:left;margin:0;padding:.06em .1em 0 0;color:${RED};${DISPLAY};font-size:5.6em;line-height:.8;letter-spacing:0}
.wf-text__body--editorial>:is(h2,h3,h4,ul,ol,blockquote){break-inside:avoid-column}
.wf-text__body--editorial>p{orphans:3;widows:3}
.wf-text--editorial .wf-text__heading{max-width:none;padding-bottom:.75rem;border-bottom:${RULE}}
@media (min-width:900px){
.wf-text__body--editorial{column-gap:2.75rem;column-rule:1px solid ${HAIR}}
.wf-text--two-column .wf-text__body{padding-left:var(--space-gap);border-left:1px solid ${HAIR}}
}

.wf-text-image__media{aspect-ratio:4/3}
.wf-text-image__img,.wf-text-image__art{border-radius:0}
.wf-text-image__art{background:${FIG}}
.wf-text-image__shape{display:none}
.wf-text-image__body{color:${INK}}
@media (min-width:900px){
.wf-text-image__inner{align-items:start}
.wf-text-image__media{aspect-ratio:4/3}
}

.wf-cards__head{max-width:44rem}
.wf-cards__list{gap:1.75rem}
.wf-cards__item{min-width:0}
.wf-cards__title{font-size:calc(var(--heading-scale) * 1.625rem);line-height:1.1}
.wf-cards__text{margin-top:.375rem;color:${MUTED};font-size:1rem;line-height:1.6}
.wf-cards__link{margin-top:.875rem;align-self:flex-start;${KICK};text-decoration:none;border-bottom:1px solid transparent;transition:${MOVE}}
.wf-cards__link:hover{border-bottom-color:${RED}}
.wf-cards__img,.wf-cards--boxed .wf-cards__img{border-radius:0}
.wf-cards--grid .wf-cards__item,.wf-cards--numbered .wf-cards__item{padding-top:.75rem;border-top:3px solid ${INK}}
.wf-cards--grid .wf-cards__img{margin:0 0 1rem}
.wf-cards--boxed .wf-cards__item{border:${RULE};border-radius:0;background:var(--color-surface)}
.wf-cards--boxed .wf-cards__img{border-radius:0;border-bottom:${RULE}}
.wf-cards--numbered .wf-cards__item{padding-left:0}
.wf-cards--numbered .wf-cards__item::before{content:counter(wf-card,decimal-leading-zero);position:static;display:block;width:auto;height:auto;margin-bottom:.375rem;border-radius:0;background:none;color:${RED};${DISPLAY};font-style:italic;font-size:2.75rem;font-variant-numeric:lining-nums;line-height:1}

.wf-testimonials__heading{max-width:none}
.wf-testimonials__list{gap:clamp(1.5rem,3vw,2.75rem)}
.wf-testimonials__item{gap:1.125rem}
.wf-testimonials__quote{${PULL};font-size:calc(var(--heading-scale) * 1.375rem);transition:${MOVE}}
.wf-testimonials__quote::before{${OPEN_Q}}
.wf-testimonials__quote::after{${CLOSE_Q}}
.wf-testimonials__item:hover .wf-testimonials__quote{color:${RED}}
.wf-testimonials__avatar{width:2.75rem;height:2.75rem;border-radius:0;filter:grayscale(1)}
.wf-testimonials__name{${LABEL};font-weight:700;color:${INK}}
.wf-testimonials__role{margin-top:.125rem;${CAPTION}}
.wf-testimonials--grid .wf-testimonials__item{padding:1.25rem 0;border:0;border-block:3px double ${INK};border-radius:0;background:none;text-align:center}
.wf-testimonials--grid .wf-testimonials__who{justify-content:center;text-align:left}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{padding:1.25rem 0;border-block:3px double ${INK};text-align:center}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__who{justify-content:center;text-align:left}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-size:calc(var(--heading-scale) * clamp(1.75rem, 1.1rem + 2.6vw, 3.25rem));line-height:1.15}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{${OPEN_Q};display:inline;height:auto;color:inherit;font-size:1em;line-height:inherit}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding-top:.75rem;border-top:3px solid ${INK}}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child) .wf-testimonials__quote{font-size:calc(var(--heading-scale) * 1.25rem)}
@media (min-width:900px){
.wf-testimonials--spotlight .wf-testimonials__item:first-child{max-width:none}
}

.wf-gallery__list{--em-gap:1.75rem}
.wf-gallery--grid .wf-gallery__list,.wf-gallery--carousel .wf-gallery__list{gap:var(--em-gap)}
.wf-gallery--masonry .wf-gallery__list{column-gap:var(--em-gap);column-rule:1px solid ${HAIR}}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:var(--em-gap)}
.wf-gallery__link{border-radius:0;background:var(--color-surface)}
.wf-gallery__img{transition:${MOVE}}
.wf-gallery__link:hover .wf-gallery__img{opacity:.86}
.wf-gallery__caption{margin-top:.5rem;padding-top:.375rem;border-top:1px solid ${HAIR};${CAPTION}}
.wf-gallery__placeholder{border:1px dashed ${HAIR};border-radius:0}
.wf-gallery__nav{width:2.75rem;height:2.75rem;border:${RULE};border-radius:0;background:${PAPER};color:${INK};font-family:var(--font-heading);transition:${MOVE}}
.wf-gallery__nav:hover{background:${INK};color:${PAPER}}
.wf-gallery__nav:focus-visible{outline:2px solid ${RED};outline-offset:2px}
.wf-lightbox{background:${PAPER};color:${INK}}
.wf-lightbox::backdrop{background:${PAPER}}
.wf-lightbox__img{border-radius:0}
.wf-lightbox__caption{${CAPTION};font-size:1rem;color:${INK}}
.wf-lightbox__count{${LABEL};color:${MUTED};opacity:1}
.wf-lightbox__btn{border:${RULE};border-radius:0;background:${PAPER};color:${INK};font-family:var(--font-heading);transition:${MOVE}}
.wf-lightbox__btn:hover{background:${INK};color:${PAPER}}
.wf-lightbox__btn:focus-visible{outline:2px solid ${RED};outline-offset:2px}

.wf-cta--banner{background:var(--color-accent-2);color:var(--color-on-accent-2)}
.wf-cta--banner .wf-cta__heading{font-style:italic;letter-spacing:-.02em}
.wf-cta__heading,.wf-cards__title,.wf-hero__title,.wf-footer__text{overflow-wrap:anywhere}
.wf-cta--banner .wf-cta__text{color:inherit;opacity:.85}
.wf-cta--banner .wf-btn{border-color:currentColor}
.wf-cta--banner .wf-btn--primary{background:var(--color-on-accent-2);color:var(--color-accent-2)}
.wf-cta--banner .wf-btn--primary:hover{background:${RED};border-color:${RED};color:var(--color-on-accent)}
.wf-cta--banner .wf-btn--secondary,.wf-cta--banner .wf-btn--secondary:hover{color:inherit;border-color:currentColor}
.wf-cta--centered .wf-cta__content{padding-block:1.25rem;border-block:3px double ${INK}}
.wf-cta--centered .wf-cta__heading{max-width:22ch;margin-inline:auto;font-style:italic;letter-spacing:-.02em}
.wf-cta--split .wf-cta__inner{width:${CONTENT_W};border:${RULE};border-radius:0;background:var(--color-surface)}

.wf-video__frame{border:${RULE};border-radius:0;background:var(--color-surface)}
.wf-video__frame:has(.wf-video__preview):not(:has(.wf-video__poster)){background:${FIG}}
.wf-video__play{width:4rem;height:4rem;border-radius:0;background:${INK};color:${PAPER};transition:${MOVE}}
.wf-video__frame:hover .wf-video__play{background:${RED};color:var(--color-on-accent)}
.wf-video__note{padding:.25rem .625rem;background:color-mix(in srgb,${PAPER} 93%,transparent);${CAPTION}}
.wf-video--contained .wf-video__head{text-align:center}

.wf-form__form{gap:1.25rem}
.wf-form__label{color:${INK};${LABEL};font-size:.75rem}
.wf-form__input{min-height:2.75rem;padding:.625rem .75rem;border:${RULE};border-radius:0;background:var(--color-surface);color:${INK};font-family:var(--font-body);font-size:1.0625rem;transition:${MOVE}}
.wf-form__input:hover{border-color:${RED}}
.wf-form__input:focus-visible{outline:2px solid ${RED};outline-offset:2px}
.wf-form__form .wf-btn:focus-visible{outline:2px solid ${RED};outline-offset:3px}
.wf-form__status{${CAPTION};font-size:1rem;color:${INK}}
.wf-form__status:not(:empty){padding-left:.75rem;border-left:2px solid ${RED}}
.wf-form--split .wf-form__form{padding:clamp(1.25rem,3vw,1.75rem);border:${RULE};background:var(--color-surface)}

.wf-footer{position:relative;background:${PAPER};color:${MUTED};font-size:.9375rem}
.wf-footer::after{content:"";position:absolute;top:0;left:50%;width:${CONTENT_W};height:5px;border-block:${RULE};transform:translateX(-50%);pointer-events:none}
.wf-footer__links{gap:.5rem 1.625rem}
.wf-footer__links a{color:${INK};${LABEL};border-bottom:2px solid transparent;text-decoration:none;transition:${MOVE}}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{color:${RED};border-bottom-color:${RED};text-decoration:none}
.wf-footer--columns .wf-footer__text{color:${INK};font-style:italic;letter-spacing:-.02em;line-height:1.1}

main.wf-404{gap:1.5rem}
main.wf-404 h1{max-width:16ch;padding-bottom:1.25rem;${DISPLAY};font-style:italic;font-size:clamp(3rem,1.5rem + 7vw,7rem);line-height:1;letter-spacing:-.03em;background:${DOUBLE_BOTTOM}}
main.wf-404 a{display:inline-flex;align-items:center;min-height:2.75rem;padding:.625rem 1.25rem;border:${RULE};background:${INK};color:${PAPER};${LABEL};font-weight:700;text-decoration:none;transition:${MOVE}}
main.wf-404 a:hover{background:${RED};border-color:${RED};color:var(--color-on-accent)}

@media (max-width:767px){
.wf-navbar__brand{font-size:calc(var(--heading-scale) * 1.75rem)}
.wf-text__body--editorial>p:first-child::first-letter{font-size:4.4em}
}
`;
