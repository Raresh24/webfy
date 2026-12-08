// Stylesheets. Colours, fonts, radii and spacing come only from the variables
// emitted by themeCss(), so switching theme never needs different CSS.
// Mobile-first; the only breakpoints are 768px (navigation) and 900px (two-column layouts).

export const BASE_CSS = `
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{margin:0;min-height:100vh;display:flex;flex-direction:column;background:var(--color-bg);color:var(--color-text);font-family:var(--font-body);font-size:1.0625rem;line-height:1.6;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}
img{display:block;max-width:100%;height:auto}
h1,h2,h3{margin:0;font-family:var(--font-heading);font-weight:var(--heading-weight);letter-spacing:var(--heading-tracking);line-height:1.08;text-wrap:balance}
p{margin:0}
a{color:inherit}
:focus-visible{outline:2px solid var(--color-accent);outline-offset:3px}
.wf-container{width:100%;max-width:74rem;margin-inline:auto;padding-inline:clamp(1.25rem,5vw,3rem)}
.wf-eyebrow{font-size:.9375rem;font-weight:600;line-height:1.4;color:var(--color-accent)}
.wf-btn{display:inline-flex;align-items:center;justify-content:center;min-height:2.875rem;padding:.75rem 1.375rem;border:0;border-radius:var(--radius-control);font:inherit;font-size:1rem;font-weight:600;line-height:1.2;text-align:center;text-decoration:none;cursor:pointer;transition:background-color .15s ease,box-shadow .15s ease,color .15s ease}
.wf-btn--primary{background:var(--color-accent);color:var(--color-on-accent)}
.wf-btn--primary:hover{background:color-mix(in srgb,var(--color-accent) 84%,var(--color-text))}
.wf-btn--secondary{background:transparent;color:inherit;box-shadow:inset 0 0 0 1.5px currentColor}
.wf-btn--secondary:hover{background:color-mix(in srgb,currentColor 9%,transparent)}
.wf-prose{text-wrap:pretty}
.wf-prose>*+*{margin-top:1.1em}
.wf-prose strong{font-weight:650}
.wf-prose a{color:var(--color-accent);text-decoration-thickness:1px;text-underline-offset:.2em}
.wf-prose a:hover{text-decoration-thickness:2px}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}
`;

export const NAVBAR_CSS = `
.wf-navbar{position:relative;z-index:10;background:var(--color-bg);border-bottom:1px solid var(--color-border)}
.wf-navbar__inner{display:flex;align-items:center;gap:1rem;min-height:4.5rem}
.wf-navbar__brand{margin-right:auto;font-family:var(--font-heading);font-weight:var(--heading-weight);font-size:calc(var(--heading-scale) * 1.3125rem);letter-spacing:var(--heading-tracking);line-height:1.2;color:var(--color-text);text-decoration:none}
.wf-navbar__nav,.wf-navbar__cta{display:none}
.wf-navbar__links{display:flex;flex-wrap:wrap;gap:.25rem;margin:0;padding:0;list-style:none}
.wf-navbar__links a{display:block;padding:.5rem .75rem;border-radius:var(--radius-control);color:var(--color-muted);font-size:.96875rem;font-weight:500;text-decoration:none;transition:color .15s ease}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{color:var(--color-text)}
.wf-navbar__links a[aria-current="page"]{text-decoration:underline;text-decoration-color:var(--color-accent);text-decoration-thickness:2px;text-underline-offset:.5em}
.wf-navbar__toggle{display:inline-flex;align-items:center;gap:.625rem;min-height:2.75rem;padding:.5rem .875rem;border:1px solid var(--color-border);border-radius:var(--radius-control);font-size:.9375rem;font-weight:600;list-style:none;cursor:pointer;user-select:none;-webkit-user-select:none}
.wf-navbar__toggle::-webkit-details-marker{display:none}
.wf-navbar__toggle::marker{content:""}
.wf-navbar__icon{position:relative;width:1rem;height:2px;background:currentColor;transition:background-color .2s ease}
.wf-navbar__icon::before,.wf-navbar__icon::after{content:"";position:absolute;left:0;width:100%;height:2px;background:currentColor;transition:transform .2s ease}
.wf-navbar__icon::before{top:-5px}
.wf-navbar__icon::after{top:5px}
.wf-navbar__menu[open] .wf-navbar__icon{background:transparent}
.wf-navbar__menu[open] .wf-navbar__icon::before{transform:translateY(5px) rotate(45deg)}
.wf-navbar__menu[open] .wf-navbar__icon::after{transform:translateY(-5px) rotate(-45deg)}
.wf-navbar__panel{position:absolute;top:100%;left:0;right:0;padding:.5rem clamp(1.25rem,5vw,3rem) 1.75rem;background:var(--color-bg);border-bottom:1px solid var(--color-border)}
.wf-navbar__panel-links{margin:0 0 1.25rem;padding:0;list-style:none}
.wf-navbar__panel-links a{display:block;padding:.875rem 0;border-bottom:1px solid var(--color-border);font-family:var(--font-heading);font-weight:var(--heading-weight);font-size:calc(var(--heading-scale) * 1.375rem);letter-spacing:var(--heading-tracking);text-decoration:none}
.wf-navbar__panel-links a[aria-current="page"]{color:var(--color-accent)}
.wf-navbar__panel .wf-btn{width:100%}
@media (min-width:768px){
.wf-navbar__menu{display:none}
.wf-navbar__nav{display:block}
.wf-navbar__cta{display:inline-flex;min-height:2.5rem;padding:.5rem 1.125rem;font-size:.9375rem}
.wf-navbar--simple .wf-navbar__nav{margin-right:.5rem}
.wf-navbar--centered .wf-navbar__inner{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);min-height:5.25rem}
.wf-navbar--centered .wf-navbar__brand{grid-column:2;grid-row:1;margin:0;font-size:calc(var(--heading-scale) * 1.5rem);text-align:center}
.wf-navbar--centered .wf-navbar__nav{grid-column:1;grid-row:1;justify-self:start}
.wf-navbar--centered .wf-navbar__links a{padding-inline:0;margin-right:1.5rem}
.wf-navbar--centered .wf-navbar__cta{grid-column:3;grid-row:1;justify-self:end}
}
`;

export const HERO_CSS = `
.wf-hero{padding-block:var(--space-section)}
.wf-hero__inner{display:grid;gap:var(--space-gap);align-items:center}
.wf-hero__content{max-width:42rem}
.wf-hero__eyebrow{margin-bottom:1.25rem}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.625rem, 1.4rem + 4.8vw, 5.25rem));line-height:1.02}
.wf-hero__subtitle{max-width:36rem;margin-top:1.5rem;color:var(--color-muted);font-size:clamp(1.125rem, 1rem + .4vw, 1.3125rem);line-height:1.55;text-wrap:pretty}
.wf-hero__actions{display:flex;flex-wrap:wrap;gap:.75rem;margin-top:2.25rem}
.wf-hero__media{position:relative;min-width:0}
.wf-hero__img{width:100%;height:100%;object-fit:cover;border-radius:var(--radius);background:var(--color-surface)}
.wf-hero--split .wf-hero__media{aspect-ratio:4/3}
.wf-hero__art{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;width:100%;height:100%;overflow:hidden;border-radius:var(--radius);background:var(--color-surface)}
.wf-hero__shape{position:relative;overflow:hidden}
.wf-hero__shape::before{content:"";position:absolute}
.wf-hero__shape--a{background:var(--color-accent-soft)}
.wf-hero__shape--a::before{top:50%;left:50%;height:62%;aspect-ratio:1;border-radius:50%;background:var(--color-accent);transform:translate(-50%,-50%)}
.wf-hero__shape--b{background:var(--color-text);border-bottom-left-radius:100%}
.wf-hero__shape--c::before{inset:0 0 50% 0;border-radius:0 0 999px 999px;background:var(--color-accent-soft)}
.wf-hero__shape--c::after{content:"";position:absolute;inset:50% 0 0 0;background:var(--color-accent)}
.wf-hero__shape--d::before{inset:0;border-top-left-radius:100%;background:var(--color-text)}
.wf-hero--centered .wf-hero__inner{justify-items:center;text-align:center}
.wf-hero--centered .wf-hero__content{display:flex;flex-direction:column;align-items:center;max-width:56rem}
.wf-hero--centered .wf-hero__actions{justify-content:center}
.wf-hero--centered .wf-hero__media{width:100%;aspect-ratio:4/3;margin-top:calc(var(--space-gap) * .5)}
.wf-hero--fullbleed{position:relative;isolation:isolate;display:flex;align-items:flex-end;min-height:min(86vh,46rem);padding-block:calc(var(--space-section) * 1.2);background:var(--color-accent);color:var(--color-on-accent)}
.wf-hero--fullbleed .wf-hero__inner{position:relative}
.wf-hero--fullbleed .wf-hero__content{max-width:54rem}
.wf-hero--fullbleed .wf-eyebrow,.wf-hero--fullbleed .wf-hero__subtitle{color:inherit}
.wf-hero--fullbleed .wf-hero__media{position:absolute;inset:0;z-index:-1}
.wf-hero--fullbleed .wf-hero__media::after{content:"";position:absolute;inset:0;background:linear-gradient(to top,var(--color-scrim),transparent 65%),linear-gradient(var(--color-scrim),var(--color-scrim))}
.wf-hero--fullbleed .wf-hero__img{border-radius:0}
.wf-hero--fullbleed.wf-hero--with-image{background:var(--color-text);color:var(--color-on-scrim)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary{background:var(--color-on-accent);color:var(--color-accent)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:color-mix(in srgb,var(--color-on-accent) 88%,var(--color-accent))}
@media (min-width:900px){
.wf-hero--split .wf-hero__inner{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);column-gap:clamp(2.5rem,6vw,5.5rem)}
.wf-hero--split .wf-hero__media{aspect-ratio:4/5}
.wf-hero--centered .wf-hero__media{aspect-ratio:16/9}
}
`;

export const TEXT_CSS = `
.wf-text{padding-block:var(--space-section)}
.wf-hero:not(.wf-hero--fullbleed)+.wf-text,.wf-text+.wf-text{padding-top:0}
.wf-text__inner{display:grid;gap:clamp(1.25rem,3vw,2rem)}
.wf-text__heading{max-width:22ch;font-size:calc(var(--heading-scale) * clamp(1.875rem, 1.3rem + 2.2vw, 3rem));line-height:1.1}
.wf-text__body{max-width:40rem;font-size:1.125rem;line-height:1.7}
@media (min-width:900px){
.wf-text--two-column .wf-text__inner{grid-template-columns:minmax(0,5fr) minmax(0,7fr);column-gap:var(--space-gap);align-items:start}
.wf-text--two-column .wf-text__body{grid-column:2;padding-top:.5rem}
}
`;

/** Theme-neutral editorial hero, added by renderSiteCss only when a hero uses the editorial variant. */
export const HERO_EDITORIAL_CSS = `
.wf-hero--editorial{padding-block:calc(var(--space-section) * .75)}
.wf-hero--editorial .wf-hero__inner{align-items:start;gap:clamp(1.5rem,4vw,2.5rem)}
.wf-hero--editorial .wf-hero__masthead{padding-top:clamp(1rem,2.5vw,1.75rem);border-top:3px double var(--color-text)}
.wf-hero--editorial .wf-hero__title{max-width:18ch;font-size:calc(var(--heading-scale) * clamp(3rem, 1.6rem + 6vw, 7rem));line-height:.98;text-wrap:balance}
.wf-hero--editorial .wf-hero__deck{display:grid;gap:1.5rem;min-width:0}
.wf-hero--editorial .wf-hero__subtitle{max-width:none;margin-top:0}
.wf-hero--editorial .wf-hero__actions{margin-top:0}
.wf-hero__figure{margin:0;min-width:0}
.wf-hero--editorial .wf-hero__img{display:block;width:100%;aspect-ratio:16/9;height:auto;object-fit:cover}
.wf-hero__caption{margin-top:.625rem;color:var(--color-muted);font-size:.875rem;line-height:1.4}
@media (min-width:900px){
.wf-hero--editorial .wf-hero__deck{grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:var(--space-gap);align-items:start}
.wf-hero--editorial .wf-hero__deck>*+*{padding-left:var(--space-gap);border-left:1px solid var(--color-border)}
.wf-hero--editorial .wf-hero__deck>:only-child{grid-column:1 / -1;padding-left:0;border-left:0}
.wf-hero--editorial .wf-hero__deck>:only-child.wf-hero__subtitle{column-count:2;column-gap:var(--space-gap);column-rule:1px solid var(--color-border)}
}
`;

/** Theme-neutral editorial text body, added by renderSiteCss only when a text section uses the editorial variant. */
export const TEXT_EDITORIAL_CSS = `
.wf-text__body--editorial{max-width:none}
.wf-text__body--editorial>p:first-child::first-letter{float:left;margin:.08em .1em 0 0;color:var(--color-accent);font-family:var(--font-heading);font-weight:var(--heading-weight);font-size:3.4em;line-height:.8}
@media (min-width:900px){
.wf-text__body--editorial{column-count:2;column-gap:var(--space-gap);column-rule:1px solid var(--color-border)}
}
`;

export const FOOTER_CSS = `
.wf-footer{margin-top:auto;padding-block:clamp(2.5rem,6vw,4rem);background:var(--color-surface);color:var(--color-muted);font-size:.9375rem}
.wf-footer__inner{display:flex;flex-direction:column;gap:1.25rem}
.wf-footer__links{display:flex;flex-wrap:wrap;gap:.5rem 1.5rem;margin:0;padding:0;list-style:none}
.wf-footer__links a{color:var(--color-text);font-weight:500;text-decoration:none;text-underline-offset:.25em}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{text-decoration:underline}
.wf-footer--columns{padding-block:clamp(3.5rem,8vw,6rem)}
.wf-footer--columns .wf-footer__inner{gap:2.5rem}
.wf-footer--columns .wf-footer__text{max-width:20ch;color:var(--color-text);font-family:var(--font-heading);font-weight:var(--heading-weight);font-size:calc(var(--heading-scale) * clamp(1.5rem, 1.2rem + 1.2vw, 2.25rem));letter-spacing:var(--heading-tracking);line-height:1.15}
.wf-footer--columns .wf-footer__links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.875rem 2rem;font-size:1rem}
@media (min-width:768px){
.wf-footer--simple .wf-footer__inner{flex-direction:row;align-items:center;justify-content:space-between}
.wf-footer--columns .wf-footer__inner{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:var(--space-gap);align-items:start}
.wf-footer--columns .wf-footer__links{grid-template-columns:repeat(2,minmax(8rem,auto))}
}
`;
