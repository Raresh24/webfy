// Data-Dense Dashboard, ported from the Forme atlas demo (demos/data-dense-dashboard.html): a
// blue-grey ground, pale panels with 1px borders and 4px corners, panel headers in small uppercase
// with a rule, a KPI strip, zebra rows, tabular figures, sparklines and bar lists, a 44px header bar,
// compact spacing and 120ms motion. Grid cards are the KPI strip, numbered cards a table, boxed
// cards panels with headers, quotes a list of zebra rows, and the text section carries the 56px
// side rail. Sparklines are SVG masks, filled with theme colours.
// Left out: the sortable table, filters and range picker (a Webfy site has no data for them).
// Running text is 14px or more (the demo's 13px is for tables); only short labels are 12px.

const GAP = "10px";
const GUT = "clamp(1rem,4vw,3rem)";
const LINE = "color-mix(in srgb,var(--color-text) 20%,var(--color-bg))";
const RULE = "color-mix(in srgb,var(--color-text) 10%,var(--color-surface))";
const ZEBRA = "color-mix(in srgb,var(--color-text) 4%,var(--color-surface))";
const ROW_HOVER = "color-mix(in srgb,var(--color-accent-fill) 9%,var(--color-surface))";
const R = "var(--radius)";
const PANEL = `border:1px solid ${LINE};border-radius:${R};background:var(--color-surface)`;
const MOVE = "color var(--dur) var(--ease),background-color var(--dur) var(--ease),border-color var(--dur) var(--ease)";
const LABEL = "font-family:var(--font-body);font-size:.75rem;font-weight:600;line-height:1.4;letter-spacing:.05em;text-transform:uppercase";
const PAD = ".75rem";
const RAIL = "3.5rem";

/** A sparkline as a mask: stretched to the box, with a stroke that keeps its width. */
const spark = (points: string) =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 56' preserveAspectRatio='none'%3E%3Cpolyline fill='none' stroke='black' stroke-width='2' vector-effect='non-scaling-stroke' points='${points}'/%3E%3C/svg%3E")`;
const SPARK_A = spark("0,44 20,38 40,40 60,26 80,30 100,24 120,28 140,34 160,30 180,40 200,44 220,34 240,36 260,22 280,18 300,6");
const SPARK_B = spark("0,16 25,22 50,14 75,30 100,26 125,42 150,36 175,44 200,28 225,32 250,18 275,24 300,12");
const SPARK_C = spark("0,48 30,46 60,36 90,40 120,24 150,28 180,16 210,26 240,14 270,18 300,4");
const mask = (m: string) => `-webkit-mask:${m} 0 0/100% 100% no-repeat;mask:${m} 0 0/100% 100% no-repeat`;

export const CSS = `
html{scroll-padding-top:4rem}
body{font-size:.875rem;line-height:1.5;font-variant-numeric:tabular-nums}
h1,h2,h3{line-height:1.15;overflow-wrap:anywhere}
:focus-visible{outline:2px solid var(--color-accent);outline-offset:2px}
::selection{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
.wf-prose a{color:var(--color-accent);text-decoration:underline;text-underline-offset:.2em}
.wf-prose a:hover{color:var(--color-text)}
.wf-prose strong{font-weight:600}
/* Eyebrows are status badges. */
.wf-eyebrow{display:inline-flex;align-items:center;gap:.375rem;width:fit-content;max-width:100%;padding:.125rem .5rem;border-radius:3px;background:var(--color-accent-soft);color:var(--color-text);${LABEL}}
.wf-eyebrow::before{content:"";flex:none;width:.4375rem;height:.4375rem;border-radius:50%;background:var(--color-accent-2)}

.wf-btn{min-height:2.75rem;padding:.5rem 1rem;border-radius:${R};font-size:.875rem;font-weight:600;transition:${MOVE}}
.wf-btn--primary{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-btn--primary:hover{background:color-mix(in srgb,var(--color-accent-fill) 80%,var(--color-text));color:var(--color-on-accent-fill)}
.wf-btn--secondary{background:var(--color-surface);color:var(--color-text);box-shadow:inset 0 0 0 1px ${LINE}}
.wf-btn--secondary:hover{background:${ROW_HOVER};box-shadow:inset 0 0 0 1px var(--color-accent)}

/* Navbar: a 44px header bar. */
.wf-navbar{position:sticky;top:0;background:var(--color-surface);border-bottom:1px solid ${LINE}}
.wf-navbar__inner{max-width:none;min-height:3.25rem;padding-inline:1rem}
.wf-navbar__brand{display:flex;align-items:center;gap:.5rem;font-size:.9375rem}
.wf-navbar__brand::before{content:"";flex:none;width:1rem;height:1rem;border-radius:2px;background:linear-gradient(var(--color-on-accent-fill),var(--color-on-accent-fill)) 3px 8px/2px 5px no-repeat,linear-gradient(var(--color-on-accent-fill),var(--color-on-accent-fill)) 7px 3px/2px 10px no-repeat,linear-gradient(var(--color-on-accent-fill),var(--color-on-accent-fill)) 11px 6px/2px 7px no-repeat,var(--color-accent-fill)}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{margin:0;padding:.3125rem .625rem;border-radius:${R};font-size:.875rem;font-weight:400}
.wf-navbar__links a:hover{background:${ZEBRA};color:var(--color-accent)}
.wf-navbar__links a[aria-current="page"]{background:var(--color-accent-soft);color:var(--color-text);text-decoration:none}
.wf-navbar__toggle{border-color:${LINE};font-size:.875rem}
.wf-navbar__panel{max-height:calc(100dvh - 3.25rem);overflow:auto;padding:0 0 .75rem;background:var(--color-surface);border-bottom-color:${LINE}}
.wf-navbar__panel-links{margin-bottom:.75rem}
.wf-navbar__panel-links a{padding:.75rem 1rem;border-bottom-color:${RULE};font-family:var(--font-body);font-size:.9375rem;font-weight:500;letter-spacing:0}
.wf-navbar__panel-links li:nth-child(even) a{background:${ZEBRA}}
.wf-navbar__panel-links a[aria-current="page"]{box-shadow:inset 3px 0 0 var(--color-accent-fill);color:var(--color-accent)}
.wf-navbar__panel .wf-btn{width:calc(100% - 2rem);margin-inline:1rem}
@media (min-width:768px){
.wf-navbar__cta{min-height:2rem;padding:.25rem .75rem;font-size:.8125rem}
.wf-navbar--centered .wf-navbar__inner{min-height:3.5rem}
.wf-navbar--centered .wf-navbar__brand{justify-content:center;font-size:1rem}
}

/* Compact rhythm: panels sit close. */
.wf-hero,.wf-text,.wf-text-image,.wf-cards,.wf-testimonials,.wf-gallery,.wf-video,.wf-form,.wf-cta{padding-block:${GAP}}
.wf-hero{padding-top:${GAP}}
.wf-hero:not(.wf-hero--fullbleed)+.wf-text,.wf-text+.wf-text{padding-top:${GAP}}
.wf-section .wf-container{padding-inline:${GUT}}
.wf-navbar .wf-container{padding-inline:1rem}

/* Section headings are panel headers: a white strip with an accent edge and a rule. */
.wf-cards__head,.wf-gallery__head,.wf-testimonials__heading{max-width:none;margin:0 0 ${GAP};padding:.625rem ${PAD};${PANEL};box-shadow:inset 3px 0 0 var(--color-accent-fill)}
.wf-text__heading,.wf-text-image__heading,.wf-cards__heading,.wf-gallery__heading,.wf-testimonials__heading,.wf-video__heading,.wf-form__heading,.wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(1.25rem, 1rem + 1vw, 1.625rem));line-height:1.25}
.wf-cards__intro,.wf-gallery__intro{margin-top:.25rem;font-size:.875rem}

/* Hero: two panels, or one. */
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.875rem, 1.2rem + 2.6vw, 3.25rem));line-height:1.15}
.wf-hero__subtitle{margin-top:.75rem;font-size:1rem;line-height:1.55}
.wf-hero__eyebrow{margin-bottom:.875rem}
.wf-hero__actions{gap:.5rem;margin-top:1.25rem}
.wf-hero--split .wf-hero__inner{gap:${GAP};align-items:stretch}
.wf-hero--split .wf-hero__content,.wf-hero--centered .wf-hero__content{max-width:none;min-width:0;padding:clamp(1rem,3vw,2rem);${PANEL}}
.wf-hero--split .wf-hero__content{display:flex;flex-direction:column;justify-content:center}
.wf-hero--centered .wf-hero__inner{gap:${GAP}}
.wf-hero--centered .wf-hero__content{width:100%}
.wf-hero--centered .wf-hero__media{margin-top:0}
.wf-hero--split .wf-hero__img,.wf-hero--centered .wf-hero__img{border:1px solid ${LINE};border-radius:${R}}
@media (min-width:900px){
.wf-hero--split .wf-hero__inner{grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);column-gap:${GAP}}
.wf-hero--split .wf-hero__media{aspect-ratio:auto;min-height:24rem}
.wf-hero--split .wf-hero__media>*{position:absolute;inset:0}
.wf-hero--centered .wf-hero__media{aspect-ratio:21/9}
}
/* The art is four widgets: a donut, a bar chart, a sparkline and a list of bars. */
.wf-hero__art{gap:${GAP};overflow:visible;border-radius:0;background:transparent}
.wf-hero__shape,.wf-hero__shape--a,.wf-hero__shape--b,.wf-hero__shape--c,.wf-hero__shape--d{${PANEL}}
.wf-hero__shape--a::before{height:58%;background:conic-gradient(var(--color-accent-fill) 0 62%,var(--color-accent-2) 62% 78%,var(--color-accent-soft) 78%);-webkit-mask:radial-gradient(closest-side,transparent 62%,black 63%);mask:radial-gradient(closest-side,transparent 62%,black 63%)}
.wf-hero__shape--b::before{inset:18% 12% 14%;background:linear-gradient(var(--color-accent-fill),var(--color-accent-fill)) 0 100%/11% 40% no-repeat,linear-gradient(var(--color-accent-fill),var(--color-accent-fill)) 20% 100%/11% 62% no-repeat,linear-gradient(var(--color-accent-fill),var(--color-accent-fill)) 40% 100%/11% 48% no-repeat,linear-gradient(var(--color-accent-fill),var(--color-accent-fill)) 60% 100%/11% 78% no-repeat,linear-gradient(var(--color-accent-fill),var(--color-accent-fill)) 80% 100%/11% 66% no-repeat,linear-gradient(var(--color-accent-2),var(--color-accent-2)) 100% 100%/11% 92% no-repeat}
.wf-hero__shape--c::before{inset:25% 10%;border-radius:0;background:var(--color-accent-fill);${mask(SPARK_A)}}
.wf-hero__shape--c::after{inset:auto 10% 12%;height:1px;background:${LINE}}
.wf-hero__shape--d::before{inset:20% 12%;border-radius:0;background:linear-gradient(var(--color-accent-fill),var(--color-accent-fill)) 0 0/92% 12% no-repeat,linear-gradient(var(--color-accent-fill),var(--color-accent-fill)) 0 33%/70% 12% no-repeat,linear-gradient(var(--color-accent-fill),var(--color-accent-fill)) 0 66%/54% 12% no-repeat,linear-gradient(var(--color-accent-2),var(--color-accent-2)) 0 100%/32% 12% no-repeat}

/* Fullbleed: a wide report header over a faint chart grid. */
.wf-hero--fullbleed{min-height:min(60vh,32rem);padding-block:clamp(2rem,6vw,4rem) clamp(1.25rem,3vw,2rem)}
.wf-hero--fullbleed:not(.wf-hero--with-image){background:linear-gradient(${RULE} 1px,transparent 1px) 0 0/100% 3rem,var(--color-surface);border-bottom:1px solid ${LINE};color:var(--color-text)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-hero__subtitle{color:var(--color-muted)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-eyebrow{color:var(--color-text)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:color-mix(in srgb,var(--color-accent-fill) 80%,var(--color-text))}
.wf-hero--fullbleed:not(.wf-hero--with-image)::after{content:"";position:absolute;right:0;bottom:0;z-index:-1;width:min(30rem,60%);height:6rem;opacity:.35;background:var(--color-accent-fill);${mask(SPARK_C)}}
.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow{color:var(--color-text)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary{color:var(--color-text)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}

/* Editorial: a report: title panel, two note panels, figure. */
.wf-hero--editorial{padding-block:${GAP}}
.wf-hero--editorial .wf-hero__inner{gap:${GAP}}
.wf-hero--editorial .wf-hero__masthead{padding:clamp(1rem,3vw,2rem);${PANEL};border-top:3px solid var(--color-accent-fill)}
.wf-hero--editorial .wf-hero__title{max-width:24ch;font-size:calc(var(--heading-scale) * clamp(2rem, 1.2rem + 3.2vw, 3.75rem));line-height:1.15}
.wf-hero--editorial .wf-hero__deck{gap:${GAP}}
.wf-hero--editorial .wf-hero__deck>*,.wf-hero--editorial .wf-hero__deck>*+*{margin:0;padding:${PAD} 1rem;${PANEL}}
.wf-hero--editorial .wf-hero__deck>:only-child.wf-hero__subtitle{column-rule-color:${RULE}}
.wf-hero--editorial .wf-hero__deck .wf-hero__actions{align-content:center;align-items:center}
.wf-hero--editorial .wf-hero__figure{padding:${GAP};${PANEL}}
.wf-hero--editorial .wf-hero__img{border-radius:2px}
.wf-hero__caption{font-size:.75rem}
@media (min-width:900px){
.wf-hero--editorial .wf-hero__deck{column-gap:${GAP}}
}

/* Text: a panel with the 56px icon rail. */
.wf-text .wf-text__inner,.wf-text-image .wf-text-image__content{min-width:0;padding:1rem;${PANEL}}
.wf-text .wf-text__inner{position:relative;width:calc(100% - 2 * ${GUT});max-width:68rem;gap:.875rem}
.wf-text__body{max-width:44rem;font-size:.9375rem;line-height:1.65}
.wf-text__body--editorial{column-rule-color:${RULE}}
.wf-text__body--editorial>p:first-child::first-letter{color:var(--color-accent)}
.wf-text--two-column .wf-text__heading{padding-bottom:.625rem;border-bottom:1px solid ${RULE}}
@media (min-width:720px){
.wf-text .wf-text__inner{padding:1.25rem 1.5rem 1.25rem calc(${RAIL} + 1.5rem)}
/* Icons of the rail: the first one is the selected view. */
.wf-text__inner::before{content:"";position:absolute;inset:0 auto 0 0;width:${RAIL};border-right:1px solid ${RULE};background:linear-gradient(var(--color-accent-fill),var(--color-accent-fill)) 50% 1.25rem/1.25rem 1.25rem no-repeat,linear-gradient(${LINE},${LINE}) 50% 3.5rem/1.25rem 1.25rem no-repeat,linear-gradient(${LINE},${LINE}) 50% 5.75rem/1.25rem 1.25rem no-repeat,${ZEBRA}}
}
@media (min-width:900px){
.wf-text--two-column .wf-text__inner{column-gap:1.5rem}
.wf-text--two-column .wf-text__heading{padding-bottom:0;border-bottom:0}
.wf-text--two-column .wf-text__body{max-width:none;padding-top:0}
.wf-text__body--editorial{max-width:none}
}

/* Text + image: two panels. */
.wf-text-image__inner{gap:${GAP};align-items:stretch}
.wf-text-image .wf-text-image__content{max-width:none;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:clamp(1rem,3vw,2rem)}
.wf-text-image__body{margin-top:.75rem;font-size:.9375rem;line-height:1.65}
.wf-text-image__link{margin-top:1.25rem}
.wf-text-image__img,.wf-text-image__art{border:1px solid ${LINE};border-radius:${R}}
.wf-text-image__art{background:var(--color-surface)}
.wf-text-image__shape--a{top:8%;left:6%;width:32%;background:conic-gradient(var(--color-accent-fill) 0 70%,var(--color-accent-soft) 70%);-webkit-mask:radial-gradient(closest-side,transparent 62%,black 63%);mask:radial-gradient(closest-side,transparent 62%,black 63%)}
.wf-text-image__shape--b{right:6%;bottom:8%;left:6%;width:auto;height:36%;border-radius:0;background:var(--color-accent-fill);${mask(SPARK_C)}}
.wf-text-image__shape--c{top:12%;right:6%;width:46%;height:26%;border-radius:0;background:linear-gradient(var(--color-accent-fill),var(--color-accent-fill)) 0 0/90% 18% no-repeat,linear-gradient(var(--color-accent-fill),var(--color-accent-fill)) 0 50%/65% 18% no-repeat,linear-gradient(var(--color-accent-2),var(--color-accent-2)) 0 100%/40% 18% no-repeat}
@media (min-width:900px){
.wf-text-image__inner{column-gap:${GAP}}
.wf-text-image__media{aspect-ratio:auto;min-height:22rem}
.wf-text-image__media>*{position:absolute;inset:0}
}

/* Cards, common. */
.wf-cards__list{gap:${GAP}}
.wf-cards .wf-cards__item{padding:${PAD};${PANEL};transition:${MOVE}}
.wf-cards .wf-cards__item:hover{border-color:var(--color-accent)}
.wf-cards__title{font-size:1rem;line-height:1.3}
.wf-cards__text{margin-top:.375rem;line-height:1.5}
.wf-cards__img,.wf-cards--grid .wf-cards__img{aspect-ratio:16/9;margin:0 0 .75rem;border-radius:2px;background:var(--color-bg)}
.wf-cards__link{align-self:flex-start;margin-top:.625rem;font-weight:600;text-decoration:none}
.wf-cards__link::after{content:" \\2192"}
.wf-cards__link:hover{text-decoration:underline}

/* Two columns: a lone last panel takes the row. */
@media (min-width:720px) and (max-width:899.98px){
.wf-cards--grid .wf-cards__item:nth-child(odd):last-child:not(:only-child),.wf-cards--boxed .wf-cards__item:nth-child(odd):last-child:not(:only-child){grid-column:1 / -1}
}

/* Grid cards: the KPI strip: a small label, the text, a sparkline at the foot. */
.wf-cards--grid .wf-cards__title{color:var(--color-muted);${LABEL}}
.wf-cards--grid .wf-cards__text{margin-bottom:.625rem}
.wf-cards--grid .wf-cards__link{margin:0 0 .625rem}
.wf-cards--grid .wf-cards__item::after{content:"";flex:none;height:2rem;margin-top:auto;background:var(--color-accent-fill);${mask(SPARK_A)}}
.wf-cards--grid .wf-cards__item:nth-child(3n+2)::after{${mask(SPARK_B)}}
.wf-cards--grid .wf-cards__item:nth-child(3n)::after{background-color:var(--color-accent-2);${mask(SPARK_C)}}
@media (min-width:900px){
.wf-cards--grid .wf-cards__list:not(.wf-cards__list--1,.wf-cards__list--2){grid-template-columns:repeat(auto-fit,minmax(14rem,1fr))}
}

/* Boxed cards: panels with a header rule. */
.wf-cards--boxed .wf-cards__item{padding-top:0}
.wf-cards--boxed .wf-cards__title{margin:0 -${PAD} .25rem;padding:.5rem ${PAD};border-bottom:1px solid ${RULE};color:var(--color-muted);${LABEL}}
.wf-cards--boxed .wf-cards__img{width:calc(100% + 1.5rem);max-width:none;margin:0 -${PAD};border-radius:${R} ${R} 0 0;border-bottom:1px solid ${RULE}}

/* Numbered cards: one table, zebra rows. */
.wf-cards--numbered .wf-cards__list{grid-template-columns:minmax(0,1fr);gap:0;overflow:hidden;${PANEL}}
.wf-cards--numbered .wf-cards__item{display:grid;grid-template-columns:2.5rem minmax(0,1fr);column-gap:.75rem;align-content:start;align-items:baseline;padding:.625rem ${PAD};border:0;border-radius:0;border-bottom:1px solid ${RULE}}
.wf-cards--numbered .wf-cards__item:last-child{border-bottom:0}
.wf-cards--numbered .wf-cards__item:nth-child(even){background:${ZEBRA}}
.wf-cards--numbered .wf-cards__item:hover{background:${ROW_HOVER}}
.wf-cards--numbered .wf-cards__item>*{grid-column:2}
.wf-cards--numbered .wf-cards__item::before{content:counter(wf-card,decimal-leading-zero);grid-column:1;grid-row:1 / span 3;position:static;display:block;width:auto;height:auto;border-radius:0;background:none;color:var(--color-accent);font-size:1.25rem;font-weight:600}
.wf-cards--numbered .wf-cards__img{max-width:14rem}
.wf-cards--numbered .wf-cards__link{justify-self:start}
@media (min-width:900px){
.wf-cards--numbered .wf-cards__item:not([data-wf-el-look]){grid-template-columns:2.5rem minmax(0,14rem) minmax(0,1fr) auto;column-gap:1.25rem}
.wf-cards--numbered .wf-cards__item:not([data-wf-el-look]) .wf-cards__title{grid-column:2}
.wf-cards--numbered .wf-cards__item:not([data-wf-el-look]) .wf-cards__text{grid-column:3;margin:0}
.wf-cards--numbered .wf-cards__item:not([data-wf-el-look]) .wf-cards__link{grid-column:4;margin:0}
.wf-cards--numbered .wf-cards__item:not([data-wf-el-look]):has(.wf-cards__img){grid-template-columns:2.5rem 9rem minmax(0,14rem) minmax(0,1fr) auto}
.wf-cards--numbered .wf-cards__item:not([data-wf-el-look]) .wf-cards__img{grid-column:2;grid-row:1}
.wf-cards--numbered .wf-cards__item:not([data-wf-el-look]) .wf-cards__img~.wf-cards__title{grid-column:3}
.wf-cards--numbered .wf-cards__item:not([data-wf-el-look]) .wf-cards__img~.wf-cards__text{grid-column:4}
.wf-cards--numbered .wf-cards__item:not([data-wf-el-look]) .wf-cards__img~.wf-cards__link{grid-column:5}
}

/* Testimonials: a list with zebra rows; the person sits in the right column. */
.wf-testimonials__list,.wf-testimonials--grid .wf-testimonials__list,.wf-testimonials--spotlight .wf-testimonials__list{grid-template-columns:minmax(0,1fr);gap:0;overflow:hidden;${PANEL}}
.wf-testimonials__list.wf-testimonials__list--1{grid-template-columns:minmax(0,1fr)}
.wf-testimonials .wf-testimonials__item{gap:.625rem;max-width:none;padding:${PAD};border:0;border-bottom:1px solid ${RULE};border-radius:0;background:var(--color-surface)}
.wf-testimonials .wf-testimonials__item:nth-child(even){background:${ZEBRA}}
.wf-testimonials .wf-testimonials__item:last-child{border-bottom:0}
.wf-testimonials .wf-testimonials__item:hover{background:${ROW_HOVER}}
.wf-testimonials__quote{font-family:var(--font-body);font-size:.9375rem;font-weight:400;line-height:1.55;letter-spacing:0}
.wf-testimonials__avatar{width:2rem;height:2rem;border-radius:3px}
.wf-testimonials__name{font-weight:600}
.wf-testimonials__role{font-size:.75rem}
/* Rows of two columns, only in this pack's own list: a quote styled on its own may sit in a narrow grid. */
@media (min-width:720px){
.wf-testimonials .wf-testimonials__item:not([data-wf-el-look]){display:grid;grid-template-columns:minmax(0,1fr) 15rem;align-items:center;column-gap:1.5rem}
.wf-testimonials .wf-testimonials__item:not([data-wf-el-look]) .wf-testimonials__who{padding-left:1rem;border-left:1px solid ${RULE};align-self:stretch}
}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{max-width:none;padding:clamp(1rem,3vw,1.5rem) ${PAD};box-shadow:inset 3px 0 0 var(--color-accent-fill)}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-family:var(--font-heading);font-weight:var(--heading-weight);font-size:clamp(1.25rem,1rem + 1.2vw,1.875rem);line-height:1.3}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{content:none}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding-top:${PAD};border-top:0}

/* Gallery: thumbnails in panels. */
.wf-gallery--grid .wf-gallery__list,.wf-gallery--carousel .wf-gallery__list{gap:${GAP}}
.wf-gallery--masonry .wf-gallery__list{column-gap:${GAP}}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:${GAP}}
.wf-gallery__item:not(.wf-gallery__placeholder){padding:6px;${PANEL}}
.wf-gallery__link{border-radius:2px;transition:${MOVE}}
.wf-gallery__link:hover{box-shadow:0 0 0 2px var(--color-accent)}
.wf-gallery__link:focus-visible{outline:2px solid var(--color-accent);outline-offset:2px}
.wf-gallery__caption{margin-top:.375rem;font-size:.75rem}
.wf-gallery__placeholder{border-color:${LINE};border-radius:${R}}
.wf-gallery__nav{border-color:${LINE};border-radius:${R};background:var(--color-surface)}
.wf-gallery__nav:hover{background:${ROW_HOVER}}
.wf-lightbox{background:color-mix(in srgb,var(--color-bg) 97%,transparent);color:var(--color-text)}
.wf-lightbox::backdrop{background:color-mix(in srgb,var(--color-text) 55%,transparent)}
.wf-lightbox__img{border:1px solid ${LINE};border-radius:${R}}
.wf-lightbox__btn{border-color:${LINE};border-radius:${R};background:var(--color-surface);color:var(--color-text);font-size:1.5rem}
.wf-lightbox__btn:hover{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-lightbox__btn:focus-visible{outline:2px solid var(--color-accent)}

/* CTA: a teal alert bar, or a panel. */
.wf-cta--banner{padding-block:1.25rem;background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-cta__inner{gap:1rem}
.wf-cta__text{margin-top:.375rem;font-size:.9375rem}
.wf-cta__actions{gap:.5rem}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:var(--color-surface);color:var(--color-text)}
.wf-cta--banner .wf-btn--secondary{background:transparent;color:inherit;box-shadow:inset 0 0 0 1px currentColor}
.wf-cta--banner .wf-btn--secondary:hover{background:color-mix(in srgb,var(--color-text) 30%,transparent)}
.wf-cta--banner :focus-visible{outline-color:var(--color-on-accent-fill)}
.wf-cta--centered .wf-cta__inner,.wf-cta--split .wf-cta__inner{width:calc(100% - 2 * ${GUT});max-width:68rem;padding:clamp(1.25rem,3vw,2rem);${PANEL}}
.wf-cta--centered .wf-cta__inner{border-top:3px solid var(--color-accent-fill)}
.wf-cta--split .wf-cta__inner{border-left:3px solid var(--color-accent-2)}
.wf-cta .wf-cta__heading{line-height:1.25}

/* Video: a panel. */
.wf-video__inner .wf-video__head{margin-bottom:${GAP}}
.wf-video__text{margin-top:.25rem;font-size:.875rem}
.wf-video__frame{border-color:${LINE};border-radius:${R}}
.wf-video__play{width:3.25rem;height:3.25rem;border-radius:${R};background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-video--split .wf-video__inner{gap:${GAP}}
.wf-video--split .wf-video__inner .wf-video__head{align-self:stretch;margin:0;padding:1rem;${PANEL}}
@media (min-width:900px){
.wf-video--split .wf-video__inner{column-gap:${GAP}}
}

/* Form: a filter panel with compact fields. */
.wf-form__inner{gap:${GAP}}
.wf-form__content{min-width:0;padding:1rem;${PANEL}}
.wf-form__intro{margin-top:.375rem;font-size:.875rem}
.wf-form__form{gap:.75rem;min-width:0;max-width:36rem;padding:1rem;${PANEL}}
.wf-form__row{gap:.25rem}
.wf-form__label{color:var(--color-muted);${LABEL}}
.wf-form__input{min-height:2.75rem;padding:.5rem .625rem;border-color:${LINE};border-radius:${R};background:var(--color-surface);font-size:.9375rem;transition:${MOVE}}
.wf-form__input:hover{border-color:var(--color-muted)}
.wf-form__input:focus-visible{outline:2px solid var(--color-accent);outline-offset:1px;border-color:var(--color-accent)}
.wf-form__form .wf-btn:focus-visible{outline:2px solid var(--color-accent);outline-offset:2px}
.wf-form__status:empty{display:none}
.wf-form__status:not(:empty){padding:.5rem .625rem;border-left:3px solid var(--color-accent-fill);background:${ZEBRA}}
@media (min-width:768px){
.wf-form--split .wf-form__inner{column-gap:${GAP};align-items:stretch}
.wf-form--split .wf-form__form,.wf-form--simple .wf-form__form{max-width:none}
}

/* Footer: a status bar. */
.wf-footer,.wf-footer--columns{padding-block:1rem;background:var(--color-surface);border-top:1px solid ${LINE};font-size:.875rem}
.wf-section.wf-footer{margin-top:auto}
.wf-footer__text::before{content:"";display:inline-block;width:.5rem;height:.5rem;margin-right:.5rem;border-radius:50%;background:var(--color-accent-fill)}
.wf-footer__links a:hover{color:var(--color-accent)}
.wf-footer--columns{padding-block:1.75rem}
.wf-footer--columns .wf-footer__text{font-size:1.125rem}
.wf-footer--columns .wf-footer__links{font-size:.875rem;gap:.5rem 2rem}

/* 404 and form-sent: an alert panel. */
main.wf-404{width:calc(100% - 2 * ${GUT});max-width:32rem;min-height:0;margin:auto;padding:2rem 1.5rem;gap:1rem;${PANEL};border-top:3px solid var(--color-accent-2)}
main.wf-404 h1{font-size:clamp(1.5rem,1.2rem + 1.6vw,2.25rem);line-height:1.2}
main.wf-404 a{display:inline-flex;align-items:center;min-height:2.75rem;padding:.5rem 1rem;border-radius:${R};background:var(--color-accent-fill);color:var(--color-on-accent-fill);text-decoration:none}
main.wf-404 a:hover{background:color-mix(in srgb,var(--color-accent-fill) 80%,var(--color-text))}
`;
