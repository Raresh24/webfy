// Anti-Design Chaos, ported from the Forme atlas demo (demos/anti-design-chaos.html):
// a light grey poster ground with a faint 30px grid; huge tilted uppercase Anton headlines whose
// first line turns link blue; 4px black rules; a black brand block and ruled-off nav cells; white,
// yellow and magenta "sticker" boxes rotated a degree or two; offset columns; hard black offset
// shadows; a black marquee strip; raw blue buttons that flip to yellow and swing the other way in
// steps(2). Every corner is square.
// Deviations: the demo's chaos slider, shuffled poster canvas and overlapping headline lines are not
// ported (lines keep line-height 1.22 for Ș Ț and nothing may cover a control); white-on-magenta text
// becomes black on magenta for contrast; tilts stay under 3deg and phones are nearly straight.
// Colours only through theme variables (plus black rgba). Magenta, yellow and green are fills only.

const BLUE = "var(--color-accent-fill)";
const ON_BLUE = "var(--color-on-accent-fill)";
const MAGENTA = "var(--color-accent-2)";
const ON_MAGENTA = "var(--color-on-accent-2)";
const YELLOW = "var(--color-x1)";
const GREEN = "var(--color-x2)";
const INK = "var(--color-text)";
const PAPER = "var(--color-surface)";
const RULE = `4px solid ${INK}`;
const hard = (n: number, c = INK) => `${n}px ${n}px 0 ${c}`;
const H = "font-family:var(--font-heading);font-weight:400;text-transform:uppercase;letter-spacing:.005em";
const MONO = "font-family:var(--font-body);font-weight:700";
const JUMP = "background-color var(--dur) steps(2,end),color var(--dur) steps(2,end),transform var(--dur) steps(2,end),box-shadow var(--dur) steps(2,end)";
// Yellow, white and magenta blocks take their colours from here, so text, links and rings stay readable.
const yellow = `--ad-bg:${YELLOW};--color-text:var(--color-on-accent-2);--color-muted:var(--color-on-accent-2);--color-accent:var(--color-on-accent-2)`;
const magenta = `--ad-bg:${MAGENTA};--color-text:${ON_MAGENTA};--color-muted:${ON_MAGENTA};--color-accent:${ON_MAGENTA}`;

// Signs, not words: the owner of a site could not change or translate them.
const STRIP = "/// \\2715  !!! \\2715  ??? \\2715  ".repeat(12);

const SECTION_HEADINGS = [
  ".wf-text__heading",
  ".wf-text-image__heading",
  ".wf-cards__heading",
  ".wf-gallery__heading",
  ".wf-testimonials__heading",
  ".wf-video__heading",
  ".wf-form__heading",
].join(",");

export const CSS = `
body{background-color:var(--color-bg);background-image:linear-gradient(rgba(0,0,0,.055) 1px,transparent 1px),linear-gradient(90deg,rgba(0,0,0,.055) 1px,transparent 1px);background-size:30px 30px;color:var(--color-text);line-height:1.45}
::selection{background:${YELLOW};color:var(--color-on-accent-2)}
h1,h2,h3{${H};overflow-wrap:anywhere}
:focus-visible{outline:4px solid ${INK};outline-offset:3px}
.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
.wf-eyebrow{display:inline-block;width:fit-content;max-width:100%;padding:.4rem .75rem;border:${RULE};background:${MAGENTA};color:${ON_MAGENTA};${MONO};font-size:.875rem;text-transform:uppercase;transform:rotate(-2deg)}
.wf-prose a{color:var(--color-accent);text-decoration-thickness:3px;text-underline-offset:.15em}
.wf-prose a:hover{background:${YELLOW};color:var(--color-on-accent-2)}
.wf-prose strong{font-weight:700;background:linear-gradient(transparent 55%,${YELLOW} 55%);color:var(--color-on-accent-2)}

/* Buttons: raw Anton blocks with a hard shadow, swung one way at rest and the other on hover. */
.wf-btn{min-height:3.25rem;max-width:100%;padding:.55rem 1.6rem;border:${RULE};border-radius:0;${H};font-size:1.375rem;line-height:1.2;box-shadow:${hard(6)};transform:rotate(1.2deg);transition:${JUMP}}
.wf-btn--primary{background:${BLUE};color:${ON_BLUE}}
.wf-btn--secondary{background:${PAPER};color:${INK};box-shadow:${hard(6, MAGENTA)}}
.wf-btn--primary:hover,.wf-btn--secondary:hover{background:${YELLOW};color:var(--color-on-accent-2);transform:rotate(-2deg) scale(1.04)}
.wf-btn:active{box-shadow:0 0 0 ${INK};transform:translate(6px,6px)}
.wf-btn:focus-visible{outline:4px solid ${INK};outline-offset:4px}

/* Navbar: a black brand block and links ruled off into cells. */
.wf-navbar{background:var(--color-bg);border-bottom:${RULE}}
.wf-navbar__brand{${H};padding:.35rem .9rem;background:${INK};color:var(--color-bg);font-size:1.75rem;line-height:1.25;transform:rotate(-2deg)}
.wf-navbar__links a{padding:.6rem .9rem;border-radius:0;color:${INK};${MONO};font-size:.875rem;text-transform:uppercase;transition:${JUMP}}
.wf-navbar__links a:hover{background:${BLUE};color:${ON_BLUE}}
.wf-navbar__links a[aria-current="page"]{background:${YELLOW};color:var(--color-on-accent-2);text-decoration:none}
.wf-navbar__toggle{border:${RULE};border-radius:0;background:${YELLOW};color:var(--color-on-accent-2);${MONO};text-transform:uppercase}
.wf-navbar__panel{background:var(--color-bg);border-bottom:${RULE}}
.wf-navbar__panel-links a{${H};border-bottom:${RULE};padding:.75rem .5rem}
.wf-navbar__panel-links a:hover,.wf-navbar__panel-links a[aria-current="page"]{background:${BLUE};color:${ON_BLUE}}
@media (min-width:1100px){
.wf-navbar__links{gap:0}
.wf-navbar--simple .wf-navbar__links li{border-left:${RULE};display:flex;align-items:stretch}
.wf-navbar--simple .wf-navbar__links a{display:flex;align-items:center;min-height:4.5rem;padding-inline:1.1rem}
.wf-navbar--simple .wf-navbar__inner{padding-block:0}
.wf-navbar--centered .wf-navbar__links a{margin-right:.25rem;padding-inline:.6rem}
.wf-navbar__cta{min-height:2.75rem;font-size:1.0625rem;box-shadow:${hard(4)}}
}

/* Hero: the tilted poster headline, first line in link blue, and a marquee strip under the section. */
.wf-hero{position:relative;overflow-x:clip}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(3.25rem, 1.2rem + 6vw, 6.75rem));line-height:1.22;letter-spacing:0;transform:rotate(-1.4deg);transform-origin:left bottom;margin-block:.15em}
.wf-hero__title::first-line{color:var(--color-accent)}
.wf-hero__eyebrow{margin-bottom:1.25rem}
.wf-hero__subtitle{width:fit-content;max-width:34rem;padding:.85rem 1.1rem;border:${RULE};background:${PAPER};color:${INK};${MONO};font-size:1.0625rem;line-height:1.4;box-shadow:${hard(8)};transform:rotate(1deg)}
.wf-hero__actions{gap:1.25rem;margin-top:2.25rem}
.wf-hero--split .wf-hero__media{border:${RULE};background:${PAPER};box-shadow:14px 14px 0 ${MAGENTA},-12px -12px 0 ${YELLOW};transform:rotate(2deg)}
.wf-hero__img,.wf-hero__art{border-radius:0}
.wf-hero__shape--a{background:${YELLOW}}
.wf-hero__shape--a::before{background:${MAGENTA};border-radius:0;transform:translate(-50%,-50%) rotate(12deg)}
.wf-hero__shape--b{background:${BLUE};border-radius:0}
.wf-hero__shape--c::before{border-radius:0;background:${PAPER}}
.wf-hero__shape--c::after{background:${GREEN}}
.wf-hero__shape--d::before{border-radius:0;background:${INK};inset:18% 0 0 18%}
.wf-hero--centered .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(3.25rem, 1rem + 8vw, 8.5rem));transform-origin:center}
.wf-hero--centered .wf-hero__content{max-width:70rem}
.wf-hero--centered .wf-hero__eyebrow{transform:rotate(2.5deg)}
.wf-hero--centered .wf-hero__media{border:${RULE};box-shadow:${hard(14, BLUE)};transform:rotate(-1deg)}
.wf-hero--fullbleed{background:${BLUE};color:${ON_BLUE};border-block:${RULE}}
.wf-hero--fullbleed .wf-hero__content{max-width:64rem}
.wf-hero--fullbleed .wf-eyebrow{color:${ON_MAGENTA}}
.wf-hero--fullbleed .wf-hero__subtitle{color:${INK}}
.wf-hero--fullbleed .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(3.25rem, 1rem + 8vw, 8.5rem))}
.wf-hero--fullbleed .wf-hero__title::first-line{color:inherit}
.wf-hero--fullbleed:not(.wf-hero--with-image){--color-accent:var(--color-text)}
.wf-hero--fullbleed:not(.wf-hero--with-image) :focus-visible{outline-color:${ON_BLUE}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary{background:${YELLOW};color:var(--color-on-accent-2)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:${PAPER};color:${INK}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--secondary{color:${INK}}
.wf-hero--fullbleed.wf-hero--with-image{background:${INK};color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial .wf-hero__masthead{border-top:12px solid ${INK};padding-top:2rem}
.wf-hero--editorial .wf-hero__title{max-width:20ch;font-size:calc(var(--heading-scale) * clamp(3.25rem, 1rem + 8vw, 8.5rem));line-height:1.22}
@media (min-width:900px){
.wf-hero--editorial .wf-hero__deck>*+*{border-left:${RULE}}
}
.wf-hero--editorial .wf-hero__figure{border:${RULE};box-shadow:${hard(14, YELLOW)};margin-top:1rem}
.wf-hero--editorial .wf-hero__caption{margin:0;padding:.5rem .75rem;border-top:${RULE};background:${PAPER};color:${INK};${MONO}}
.wf-hero:not(.wf-hero--fullbleed)::after{content:"${STRIP}${STRIP}";content:"${STRIP}${STRIP}" / "";position:absolute;left:0;bottom:0;width:max-content;white-space:pre;padding-block:.35rem;background:${INK};color:var(--color-bg);${H};font-size:1.75rem;line-height:1.3;pointer-events:none}
.wf-hero:not(.wf-hero--fullbleed){padding-bottom:calc(var(--space-section) + 3rem)}
/* The strip slides with the scroll, not on its own: endless motion would need a pause button. */
@supports (animation-timeline:view()){
@media (prefers-reduced-motion:no-preference){
.wf-hero:not(.wf-hero--fullbleed)::after{animation:wf-ad-mq linear both;animation-timeline:view()}
}
}
@keyframes wf-ad-mq{to{transform:translateX(-12%)}}
.wf-hero:not(.wf-hero--fullbleed)+.wf-text{padding-top:var(--space-section)}

/* Section titles: oversized, crooked, on a highlighter bar. */
${SECTION_HEADINGS}{width:fit-content;max-width:100%;font-size:calc(var(--heading-scale) * clamp(2.75rem, 1.4rem + 4.6vw, 6rem));line-height:1.22;transform:rotate(-1.2deg);transform-origin:left bottom;background:linear-gradient(${YELLOW},${YELLOW}) 0 calc(100% - .14em)/100% .32em no-repeat}
.wf-bg-accent-soft :is(${SECTION_HEADINGS}){background:none}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro{width:fit-content;max-width:36rem;margin-top:1.25rem;padding-left:1rem;border-left:12px solid ${MAGENTA};color:${INK};${MONO}}
.wf-text__body{padding:1.5rem;border:${RULE};background:${PAPER};box-shadow:${hard(10)}}
.wf-text--two-column .wf-text__body{margin-top:2rem}
.wf-text--two-column .wf-text__heading{font-size:calc(var(--heading-scale) * clamp(2.5rem, 4vw, 4rem))}
.wf-text__body--editorial{column-rule:${RULE}}
.wf-text__body--editorial>p:first-child::first-letter{padding:0 .12em;background:${INK};color:var(--color-bg);font-family:var(--font-heading);font-weight:400}

/* Cards: offset blocks in yellow, white and magenta. */
.wf-cards__list{gap:2.25rem;align-items:start}
.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item,.wf-cards--numbered .wf-cards__item{--ad-bg:${PAPER};padding:1.5rem;border:${RULE};border-radius:0;background:var(--ad-bg);color:${INK};box-shadow:${hard(8)};transform:rotate(-1deg);transition:${JUMP}}
.wf-cards__list>.wf-cards__item:nth-child(3n+1){${yellow}}
.wf-cards__list>.wf-cards__item:nth-child(3n){${magenta}}
.wf-cards__list>.wf-cards__item:nth-child(3n+2){transform:rotate(1.4deg)}
.wf-cards__list>.wf-cards__item:hover{transform:rotate(-2.4deg)}
.wf-cards__list>.wf-cards__item:nth-child(3n+2):hover{transform:rotate(-1deg)}
.wf-cards--grid .wf-cards__img,.wf-cards--boxed .wf-cards__img{width:calc(100% + 3rem);max-width:none;margin:-1.5rem -1.5rem 1.25rem;border-bottom:${RULE};border-radius:0}
.wf-cards--numbered .wf-cards__img{width:100%;border:${RULE};border-radius:0}
.wf-cards__title{font-size:calc(var(--heading-scale) * clamp(2rem, 1.5rem + 1.4vw, 2.75rem));line-height:1.22;transform:rotate(-1.5deg)}
.wf-cards__text{color:${INK};${MONO};font-size:1rem}
.wf-cards__link{align-self:flex-start;padding:.3rem .7rem;background:${INK};color:var(--color-bg);${MONO};text-transform:uppercase;font-size:.875rem;text-decoration:none}
.wf-cards__link:hover{background:${BLUE};color:${ON_BLUE}}
.wf-cards--numbered .wf-cards__item{padding-top:1.25rem}
.wf-cards--numbered .wf-cards__item::before{position:static;width:fit-content;min-width:3.5rem;height:auto;margin-bottom:.75rem;padding:.1rem .6rem;border-radius:0;background:${INK};color:var(--color-bg);font-family:var(--font-heading);font-size:2.75rem;font-weight:400;line-height:1.3;transform:rotate(-3deg)}

/* Text with picture: a crooked picture over hard colour blocks. */
.wf-text-image__media{border:${RULE};background:${PAPER};box-shadow:-14px 14px 0 ${BLUE};transform:rotate(-1.6deg)}
.wf-text-image--image-left .wf-text-image__media{box-shadow:14px 14px 0 ${MAGENTA};transform:rotate(1.6deg)}
.wf-text-image__img,.wf-text-image__art{border-radius:0;background:${YELLOW}}
.wf-text-image__shape--a{border-radius:0;background:${MAGENTA};transform:rotate(14deg)}
.wf-text-image__shape--b{border-radius:0;background:${INK}}
.wf-text-image__shape--c{border-radius:0;background:${BLUE}}
.wf-text-image__link{width:fit-content}

/* Testimonials: crooked notes. */
.wf-testimonials__list{gap:2.25rem}
.wf-testimonials--grid .wf-testimonials__item,.wf-testimonials--spotlight .wf-testimonials__item:first-child{--ad-bg:${PAPER};padding:1.5rem;border:${RULE};border-radius:0;background:var(--ad-bg);color:${INK};box-shadow:${hard(8)};transform:rotate(-1deg)}
.wf-testimonials--grid .wf-testimonials__item:nth-child(3n+2){${yellow};transform:rotate(1.4deg)}
.wf-testimonials--grid .wf-testimonials__item:nth-child(3n){${magenta}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{${yellow}}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding:1.25rem 0 0;border-top:${RULE}}
.wf-testimonials__quote{${MONO};font-size:1.125rem;line-height:1.45;letter-spacing:0}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{${H};font-size:calc(var(--heading-scale) * clamp(2rem, 1.2rem + 2.6vw, 3.5rem));line-height:1.18}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{color:${INK};font-family:var(--font-heading)}
.wf-testimonials__avatar{border:3px solid ${INK};border-radius:0}
.wf-testimonials__name{${MONO};text-transform:uppercase}
.wf-testimonials__role{color:${INK};font-size:.875rem}

/* Gallery: crooked prints with black labels. */
.wf-gallery__link{border:${RULE};border-radius:0;box-shadow:${hard(8)};transform:rotate(-1.2deg);transition:${JUMP}}
.wf-gallery__item:nth-child(3n+2) .wf-gallery__link{transform:rotate(1.6deg);box-shadow:${hard(8, MAGENTA)}}
.wf-gallery__item:nth-child(3n) .wf-gallery__link{box-shadow:${hard(8, BLUE)}}
.wf-gallery__item .wf-gallery__link:hover{transform:rotate(-2.8deg) scale(1.02)}
.wf-gallery__link:focus-visible{outline:4px solid ${INK};outline-offset:4px}
.wf-gallery__img{border-radius:0}
.wf-gallery__caption{width:fit-content;margin-top:1rem;padding:.2rem .6rem;background:${INK};color:var(--color-bg);${MONO};font-size:.8125rem;text-transform:uppercase}
.wf-gallery--grid .wf-gallery__list,.wf-gallery--masonry .wf-gallery__list{column-gap:1.5rem}
.wf-gallery--grid .wf-gallery__list{row-gap:1.75rem}
.wf-gallery--carousel .wf-gallery__list{padding:.75rem .75rem 1rem;scroll-padding-inline:.75rem}
.wf-gallery__placeholder{border:${RULE};border-radius:0;background:${YELLOW}}
.wf-gallery__nav,.wf-lightbox__btn{border:${RULE};border-radius:0;background:${YELLOW};color:var(--color-on-accent-2);box-shadow:${hard(4)}}
.wf-gallery__nav:hover,.wf-lightbox__btn:hover{background:${BLUE};color:${ON_BLUE}}
.wf-gallery__nav:focus-visible{outline:4px solid ${INK}}
.wf-lightbox{background:var(--color-bg);color:${INK}}
.wf-lightbox::backdrop{background:var(--color-bg)}
.wf-lightbox__img{border:${RULE};box-shadow:${hard(10, MAGENTA)}}
.wf-lightbox__caption,.wf-lightbox__count{${MONO};opacity:1}
.wf-lightbox__btn:focus-visible{outline:4px solid ${INK}}

/* Call to action. */
.wf-cta .wf-cta__heading{${H};font-size:calc(var(--heading-scale) * clamp(2.75rem, 1.4rem + 5vw, 6.5rem));line-height:1.22;transform:rotate(-1.4deg)}
.wf-cta__text{${MONO}}
.wf-cta__actions{gap:1.25rem}
.wf-cta--banner{background:${BLUE};color:${ON_BLUE};border-block:${RULE};--color-accent:var(--color-text)}
.wf-cta--banner :focus-visible{outline-color:${ON_BLUE}}
.wf-cta--banner .wf-btn--primary{background:${YELLOW};color:var(--color-on-accent-2)}
.wf-cta--banner .wf-btn--primary:hover{background:${PAPER};color:${INK}}
.wf-cta--banner .wf-btn--secondary{color:${INK}}
.wf-cta--centered .wf-cta__inner{padding-block:2.5rem}
.wf-cta--centered{background:${YELLOW};color:var(--color-on-accent-2);border-block:${RULE};--color-text:var(--color-on-accent-2);--color-accent:var(--color-on-accent-2)}
.wf-cta--centered .wf-btn--secondary{color:var(--color-on-accent-2)}
.wf-cta--split .wf-cta__inner{border:${RULE};border-radius:0;background:${MAGENTA};color:${ON_MAGENTA};box-shadow:${hard(12)};--color-text:${ON_MAGENTA};--color-accent:${ON_MAGENTA}}
.wf-cta--split .wf-btn--secondary{color:${ON_MAGENTA}}

/* Video. */
.wf-video__frame{border:${RULE};border-radius:0;background:${PAPER};box-shadow:${hard(14, BLUE)}}
.wf-video__play{border:${RULE};border-radius:0;background:${YELLOW};color:var(--color-on-accent-2);box-shadow:${hard(5)};transform:rotate(-3deg)}
.wf-video__preview{${MONO}}

/* Form: straight fields in a hard-edged box. */
.wf-form__form{gap:1.1rem;padding:clamp(1.25rem,3vw,2rem);border:${RULE};background:${PAPER};box-shadow:${hard(12)}}
.wf-form__label{${MONO};color:${INK};text-transform:uppercase;font-size:.875rem}
.wf-form__input{min-height:3rem;border:3px solid ${INK};border-radius:0;background:${PAPER};color:${INK};${MONO};font-size:1rem}
.wf-form__input:focus-visible{background:${YELLOW};outline:4px solid ${INK};outline-offset:2px}
.wf-form__status:empty{display:none}
.wf-form__status{padding:.5rem .75rem;border:${RULE};background:${YELLOW};color:var(--color-on-accent-2);${MONO}}
.wf-form__form .wf-btn:focus-visible{outline:4px solid ${INK};outline-offset:4px}

/* Footer: a black slab. */
.wf-footer{background:${INK};color:var(--color-bg);border-top:12px solid ${MAGENTA};${MONO}}
.wf-footer :focus-visible{outline-color:var(--color-bg)}
.wf-footer__links a{color:var(--color-bg);text-transform:uppercase;padding:.15rem .4rem}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{background:${YELLOW};color:var(--color-on-accent-2);text-decoration:none}
.wf-footer--columns .wf-footer__text{${H};max-width:18ch;color:var(--color-bg);font-size:calc(var(--heading-scale) * clamp(2.5rem, 1.4rem + 3.5vw, 4.5rem));line-height:1.15;transform:rotate(-1.4deg)}

main.wf-404 h1{max-width:14ch;${H};font-size:clamp(3rem,1rem + 9vw,8rem);line-height:1.22;transform:rotate(-2deg)}
main.wf-404 h1::first-line{color:var(--color-accent)}
main.wf-404 a{padding:.5rem 1.5rem;border:${RULE};background:${YELLOW};color:var(--color-on-accent-2);${H};font-size:1.5rem;text-decoration:none;box-shadow:${hard(6)};transform:rotate(2deg);transition:${JUMP}}
main.wf-404 a:hover{background:${BLUE};color:${ON_BLUE};transform:rotate(-2deg)}

@media (min-width:900px){
.wf-cards__list:not(.wf-cards__list--1){row-gap:4rem}
.wf-cards__list:not(.wf-cards__list--1)>.wf-cards__item:nth-child(3n+2){margin-top:2rem}
.wf-cards__list:not(.wf-cards__list--1)>.wf-cards__item:nth-child(3n){margin-top:1rem}
.wf-gallery--grid .wf-gallery__item:nth-child(3n+2){margin-top:1.75rem}
.wf-testimonials--grid .wf-testimonials__item:nth-child(3n+2){margin-top:1.75rem}
.wf-text--two-column .wf-text__body{transform:rotate(.6deg)}
.wf-hero--split .wf-hero__inner{grid-template-columns:minmax(0,1.3fr) minmax(0,1fr)}
}
@media (max-width:767px){
.wf-hero__title,.wf-hero--centered .wf-hero__title,.wf-hero--fullbleed .wf-hero__title,.wf-hero--editorial .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.5rem, 13vw, 4rem));line-height:1.22}
${SECTION_HEADINGS}{font-size:calc(var(--heading-scale) * clamp(2.25rem, 11vw, 3.25rem))}
.wf-cta .wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(2.25rem, 11vw, 3.25rem))}
.wf-cards__list>.wf-cards__item:nth-child(n),.wf-testimonials__item:nth-child(n),.wf-gallery__item:nth-child(n) .wf-gallery__link{transform:none}
.wf-hero--split .wf-hero__media{margin-inline:.5rem}
.wf-hero__subtitle{transform:rotate(.6deg)}
}
`;
