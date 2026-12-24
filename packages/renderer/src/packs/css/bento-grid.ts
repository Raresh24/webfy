// Bento Grid, ported from the Forme atlas demo (demos/bento-grid.html): everything is a tile of a
// different size with 14px gaps, 24px radius and a soft double shadow that lifts 3px on hover; a
// large accent tile carries the headline, one tile is orange (accent-2) and one is ink; pill
// buttons; small uppercase grey labels; big tight Plus Jakarta Sans figures.
// Left out: the demo's live widgets (bar chart, switch, counter, tile builder).
// Cards, testimonials and grid galleries share one set of span rules (see `spans`): 6 columns on
// wide screens, 2 below, always in DOM order and never with a hole, for any number of items.

const GAP = "14px";
const PILL = "999px";
const GUT = "clamp(1.25rem,5vw,3rem)";
const LINE = "color-mix(in srgb,var(--color-text) 8%,transparent)";
const PAD = "1.375rem";
const INNER = "14px";
const MOVE = "transform var(--dur) var(--ease),box-shadow var(--dur) var(--ease),background-color var(--dur) var(--ease),color var(--dur) var(--ease),border-color var(--dur) var(--ease)";
const TILE = "border:var(--border);border-radius:var(--radius);background:var(--color-surface);box-shadow:var(--shadow)";
const H = "font-family:var(--font-heading);font-weight:var(--heading-weight);letter-spacing:-.03em";
const LABEL = "font-size:.75rem;font-weight:600;letter-spacing:.08em;text-transform:uppercase";
const ACCENT = "background:var(--color-accent-fill);color:var(--color-on-accent-fill)";
const ORANGE = "background:var(--color-accent-2);color:var(--color-on-accent-2)";
const INK = "background:var(--color-text);color:var(--color-bg)";

// The three kinds of repeated item; every span rule is written for all of them.
const ITEMS = [".wf-cards .wf-cards__item", ".wf-testimonials .wf-testimonials__item", ".wf-gallery--grid .wf-gallery__item"];
const TEXT_ITEMS = ITEMS.slice(0, 2);
const each = (list: string[], suffix: string, decls: string) => `${list.map((s) => s + suffix).join(",")}{${decls}}`;

/**
 * Wide: with three or more items the first is a 4x2 tile with two 2x1 tiles beside it; after that rows
 * alternate three 2-wide tiles (5n+4..6) and two 3-wide ones (5n+7..8). A last row that is short is
 * stretched to the full width. Narrow (2 columns): the first is full width, and so is a lone last one.
 */
// A card styled on its own (an element look) takes no span: it may sit in another pack's grid.
const spanned = (list: string[]) => list.map((s) => `${s}:not([data-wf-el-look])`);
const narrow = (list: string[]) => `${each(list, "", "grid-column:auto")}
${each(list, ":first-child:nth-last-child(n+3)", "grid-column:span 2")}
${each(list, ":only-child", "grid-column:span 2")}
${each(list, ":nth-child(even):last-child:not(:nth-child(2))", "grid-column:span 2")}`;
const spans = `
/* Cards and quotes are one column on a phone (a span of 2 there would add a second, empty one). */
@media (min-width:720px) and (max-width:899.98px){
${narrow(spanned(TEXT_ITEMS))}
}
@media (max-width:899.98px){
${narrow(spanned(ITEMS.slice(2)))}
}
@media (min-width:900px){
${each(spanned(ITEMS), "", "grid-column:span 2;grid-row:auto")}
${each(spanned(ITEMS), ":nth-child(5n+7)", "grid-column:span 3")}
${each(spanned(ITEMS), ":nth-child(5n+8)", "grid-column:span 3")}
${each(spanned(ITEMS), ":nth-child(5n+4):last-child", "grid-column:span 6")}
${each(spanned(ITEMS), ":nth-child(5n+5):last-child", "grid-column:span 3")}
${each(spanned(ITEMS), ":nth-child(5n+4):nth-last-child(2)", "grid-column:span 3")}
${each(spanned(ITEMS), ":nth-child(5n+7):last-child", "grid-column:span 6")}
${each(spanned(ITEMS), ":first-child:nth-last-child(n+3)", "grid-column:span 4;grid-row:span 2")}
${each(spanned(ITEMS), ":first-child:nth-last-child(2)", "grid-column:span 4")}
${each(spanned(ITEMS), ":only-child", "grid-column:span 6")}
}`;

export const CSS = `
body{font-size:1rem;line-height:1.55}
h1,h2,h3{${H};line-height:1.12;overflow-wrap:anywhere}
:focus-visible{outline:3px solid var(--color-accent);outline-offset:3px}
::selection{background:var(--color-accent-fill);color:var(--color-on-accent-fill)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
.wf-prose a{color:var(--color-accent);text-decoration:underline;text-underline-offset:.22em}
.wf-prose a:hover{color:var(--color-text)}
.wf-eyebrow{${LABEL};color:var(--color-muted)}

/* Pill buttons: ink by default, outline second (the demo's .btn and .btn.o). */
.wf-btn{min-height:2.875rem;padding:.75rem 1.375rem;border-radius:${PILL};font-size:.9375rem;font-weight:600;transition:${MOVE}}
.wf-btn:hover{transform:scale(1.05)}
.wf-btn:active{transform:scale(.99)}
.wf-btn--primary,.wf-btn--primary:hover{background:var(--color-text);color:var(--color-bg)}
.wf-btn--secondary{box-shadow:inset 0 0 0 1px currentColor}

/* Navbar: brand left, pill links that turn into small white tiles. */
.wf-navbar{background:var(--color-bg);border-bottom:0}
.wf-navbar__brand{${H};font-size:1.25rem}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{margin:0;padding:.5rem .875rem;border-radius:${PILL};color:var(--color-text);font-size:.875rem;transition:${MOVE}}
.wf-navbar__links a:hover,.wf-navbar__links a[aria-current="page"]{background:var(--color-surface);color:var(--color-text);text-decoration:none}
.wf-navbar__links a[aria-current="page"]{box-shadow:var(--shadow)}
.wf-navbar__toggle{border-radius:${PILL};border-color:${LINE};background:var(--color-surface)}
.wf-navbar__panel{top:100%;margin:0 ${INNER};padding:.5rem 1.25rem 1.25rem;${TILE}}
.wf-navbar__panel-links a{${H};font-size:1.375rem;border-bottom-color:${LINE}}
.wf-navbar__panel-links a[aria-current="page"]{color:var(--color-accent)}

/* Every section is a band of tiles; the bands sit close together, as in one bento. */
.wf-text,.wf-text-image,.wf-cards,.wf-testimonials,.wf-gallery,.wf-video,.wf-form,.wf-cta{padding-block:clamp(1.25rem,3.5vw,2.25rem)}
.wf-hero{padding-block:${INNER} clamp(1.25rem,3.5vw,2.25rem)}
.wf-hero:not(.wf-hero--fullbleed)+.wf-text,.wf-text+.wf-text{padding-top:0}
.wf-cards__head,.wf-gallery__head{margin-bottom:1.25rem}
.wf-testimonials__heading{margin-bottom:1.25rem}
.wf-text__heading,.wf-text-image__heading,.wf-cards__heading,.wf-gallery__heading,.wf-testimonials__heading,.wf-video__heading,.wf-form__heading,.wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(1.75rem, 1.1rem + 2.4vw, 2.875rem));line-height:1.12}
.wf-cards__intro,.wf-gallery__intro{margin-top:.5rem;font-size:1.0625rem}

/* Hero: the headline is the large accent tile (demo .t.main), the picture is the tile beside it. */
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.25rem, 1rem + 4.4vw, 4.25rem));line-height:1.1}
.wf-hero__subtitle{margin-top:1rem;font-size:1.0625rem;line-height:1.55}
.wf-hero__actions{margin-top:1.5rem}
.wf-hero__eyebrow{margin-bottom:auto;padding-bottom:1.5rem}
.wf-hero--split .wf-hero__inner{gap:${GAP};align-items:stretch}
.wf-hero--split .wf-hero__content,.wf-hero--centered .wf-hero__content,.wf-hero--editorial .wf-hero__masthead{display:flex;flex-direction:column;justify-content:flex-end;max-width:none;min-width:0;padding:clamp(1.375rem,3.5vw,2.5rem);border:0;border-radius:var(--radius);${ACCENT};box-shadow:var(--shadow)}
.wf-hero--split .wf-hero__content{min-height:24rem}
.wf-hero--centered .wf-hero__content{align-items:center;width:100%;padding-block:clamp(2.5rem,7vw,4.5rem)}
.wf-hero--centered .wf-hero__eyebrow{margin-bottom:0;padding-bottom:1.25rem}
.wf-hero--split .wf-eyebrow,.wf-hero--split .wf-hero__subtitle,.wf-hero--centered .wf-eyebrow,.wf-hero--centered .wf-hero__subtitle,.wf-hero--editorial .wf-hero__masthead .wf-eyebrow{color:var(--color-on-accent-fill)}
.wf-hero--split .wf-btn--primary,.wf-hero--centered .wf-btn--primary,.wf-hero--fullbleed .wf-btn--primary,.wf-hero--fullbleed .wf-btn--primary:hover,.wf-hero--split .wf-btn--primary:hover,.wf-hero--centered .wf-btn--primary:hover{background:var(--color-surface);color:var(--color-text)}
.wf-hero--split .wf-hero__content :focus-visible,.wf-hero--centered .wf-hero__content :focus-visible{outline-color:var(--color-on-accent-fill)}
.wf-hero--split .wf-hero__media{aspect-ratio:4/3;min-height:0}
.wf-hero--split .wf-hero__img,.wf-hero--centered .wf-hero__img{border-radius:var(--radius);box-shadow:var(--shadow)}
.wf-hero--centered .wf-hero__inner{gap:${GAP}}
.wf-hero--centered .wf-hero__media{margin-top:0}
@media (min-width:900px){
.wf-hero--split .wf-hero__inner{grid-template-columns:minmax(0,4fr) minmax(0,2fr);column-gap:${GAP}}
.wf-hero--split .wf-hero__media{aspect-ratio:auto}
.wf-hero--split .wf-hero__media>*{position:absolute;inset:0}
}
/* The art is four small tiles of its own. */
.wf-hero__art{gap:${GAP};overflow:visible;border-radius:0;background:transparent}
.wf-hero__shape{border-radius:var(--radius);box-shadow:var(--shadow)}
.wf-hero__shape--a{background:var(--color-surface)}
.wf-hero__shape--a::before{height:46%;background:var(--color-accent-fill)}
.wf-hero__shape--b{background:var(--color-accent-2)}
.wf-hero__shape--c{background:var(--color-text)}
.wf-hero__shape--c::before{inset:auto 18% 18% 18%;height:12%;border-radius:${PILL};background:var(--color-bg)}
.wf-hero__shape--c::after{inset:auto 18% 36% 40%;height:12%;border-radius:${PILL};background:var(--color-accent-2)}
.wf-hero__shape--d{background:var(--color-surface)}
.wf-hero__shape--d::before{inset:auto 14% 14%;height:58%;border-radius:0;background:linear-gradient(var(--color-accent-fill),var(--color-accent-fill)) 100% 100%/18% 100% no-repeat,linear-gradient(var(--color-accent-soft),var(--color-accent-soft)) 0 100%/18% 45% no-repeat,linear-gradient(var(--color-accent-soft),var(--color-accent-soft)) 33% 100%/18% 70% no-repeat,linear-gradient(var(--color-accent-soft),var(--color-accent-soft)) 66% 100%/18% 55% no-repeat}

/* Fullbleed: one inset tile, with or without a picture. */
.wf-hero--fullbleed{margin:${INNER} ${INNER} 0;border-radius:var(--radius);overflow:hidden;padding-block:clamp(3rem,7vw,5rem) clamp(1.75rem,4vw,3rem)}
.wf-hero--fullbleed:not(.wf-hero--with-image){background:var(--color-accent-fill);color:var(--color-on-accent-fill);min-height:min(70vh,36rem)}
.wf-hero--fullbleed:not(.wf-hero--with-image) :focus-visible{outline-color:var(--color-on-accent-fill)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:var(--color-surface);color:var(--color-text)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}

/* On the accent tile an outline button darkens on hover: a lighter ground would cost the text its contrast. */
.wf-hero--split .wf-btn--secondary:hover,.wf-hero--centered .wf-btn--secondary:hover,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--secondary:hover,.wf-cta--banner .wf-btn--secondary:hover{background:rgba(0,0,0,.18)}

/* Editorial: accent masthead tile, then white tiles for the deck and the picture. */
.wf-hero--editorial .wf-hero__inner{gap:${GAP}}
.wf-hero--editorial .wf-hero__title{max-width:20ch;font-size:calc(var(--heading-scale) * clamp(2.25rem, 1rem + 5vw, 5rem));line-height:1.1}
.wf-hero--editorial .wf-hero__deck{gap:${GAP}}
.wf-hero--editorial .wf-hero__deck>*,.wf-hero--editorial .wf-hero__deck>*+*{margin:0;padding:${PAD};${TILE}}
.wf-hero--editorial .wf-hero__deck>:only-child.wf-hero__subtitle{column-rule-color:${LINE}}
.wf-hero--editorial .wf-hero__deck .wf-hero__actions{align-content:center;align-items:center}
.wf-hero--editorial .wf-hero__img{border-radius:var(--radius)}
@media (min-width:900px){
.wf-hero--editorial .wf-hero__deck{column-gap:${GAP}}
}

/* Text: the heading and the body are two tiles. */
.wf-text__inner{gap:${GAP}}
.wf-text__heading,.wf-text__body{min-width:0;max-width:none;padding:clamp(1.25rem,3vw,2rem);${TILE}}
.wf-text__body{font-size:1.0625rem}
.wf-text__body--editorial{column-rule-color:${LINE}}
.wf-text__body--editorial>p:first-child::first-letter{color:var(--color-accent)}
.wf-text--two-column .wf-text__inner{column-gap:${GAP}}
.wf-text--two-column .wf-text__body{padding-top:clamp(1.25rem,3vw,2rem)}
@media (min-width:900px){
.wf-text--two-column .wf-text__inner{align-items:stretch}
.wf-text--two-column .wf-text__heading{display:flex;flex-direction:column;justify-content:flex-end;padding-top:clamp(1.25rem,3vw,2rem)}
}

/* Text + image: a text tile and a picture tile of the same height. */
.wf-text-image__inner{gap:${GAP};align-items:stretch}
.wf-text-image__content{display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;max-width:none;padding:clamp(1.375rem,3.5vw,2.5rem);${TILE}}
.wf-text-image__body{font-size:1.0625rem}
.wf-text-image__img,.wf-text-image__art{border-radius:var(--radius);box-shadow:var(--shadow)}
.wf-text-image__art{background:var(--color-accent-soft)}
.wf-text-image__shape--a{border-radius:28%;background:var(--color-accent-fill)}
.wf-text-image__shape--b{right:6%;bottom:6%;width:46%;height:40%;border-radius:var(--radius);background:var(--color-text)}
.wf-text-image__shape--c{top:12%;right:6%;width:30%;height:30%;border-radius:var(--radius);background:var(--color-accent-2)}
@media (min-width:900px){
.wf-text-image__inner{column-gap:${GAP}}
.wf-text-image__media{aspect-ratio:auto;min-height:28rem}
.wf-text-image__media>*{position:absolute;inset:0}
}

/* The bento grid: cards, testimonials and gallery pictures. */
.wf-cards .wf-cards__list,.wf-testimonials .wf-testimonials__list.wf-testimonials__list,.wf-gallery--grid .wf-gallery__list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-flow:dense;gap:${GAP}}
@media (max-width:719.98px){
.wf-cards .wf-cards__list,.wf-testimonials .wf-testimonials__list.wf-testimonials__list{grid-template-columns:minmax(0,1fr)}
}
@media (min-width:900px){
.wf-cards .wf-cards__list,.wf-testimonials .wf-testimonials__list.wf-testimonials__list,.wf-gallery--grid .wf-gallery__list{grid-template-columns:repeat(6,minmax(0,1fr))}
}
${spans}
/* A list with such an item falls back to equal columns, so that item is not left one sixth wide. */
.wf-cards .wf-cards__list:has(>[data-wf-el-look]),.wf-testimonials .wf-testimonials__list.wf-testimonials__list:has(>[data-wf-el-look]),.wf-gallery--grid .wf-gallery__list:has(>[data-wf-el-look]){grid-template-columns:repeat(auto-fill,minmax(min(100%,18rem),1fr))}
.wf-cards__list:has(>[data-wf-el-look])>*,.wf-testimonials__list:has(>[data-wf-el-look])>*,.wf-gallery__list:has(>[data-wf-el-look])>*{grid-column:auto!important;grid-row:auto!important}

${each(TEXT_ITEMS, "", `min-width:0;max-width:none;padding:${PAD};${TILE};transition:${MOVE}`)}
${each(TEXT_ITEMS, ":hover", "transform:translateY(-3px)")}
/* One accent tile, one orange tile, one ink tile; their text takes the pair colour. */
${each(TEXT_ITEMS, ":first-child", ACCENT + ";border-color:transparent")}
${each(TEXT_ITEMS, ":nth-child(3)", ORANGE + ";border-color:transparent")}
${each(TEXT_ITEMS, ":nth-child(4)", INK + ";border-color:transparent")}
${[":first-child", ":nth-child(3)", ":nth-child(4)"].map((n) => each(TEXT_ITEMS, `${n} :is(.wf-cards__text,.wf-cards__link,.wf-testimonials__role)`, "color:inherit") + each(TEXT_ITEMS, `${n} :focus-visible`, "outline-color:currentColor") + each(ITEMS.slice(0, 1), `${n}::before`, "color:inherit")).join("\n")}

/* Cards. Boxed pictures bleed to the tile edge by exactly the tile padding. */
.wf-cards__title{font-size:1.375rem;line-height:1.2}
.wf-cards__text{margin-top:.5rem}
.wf-cards__img,.wf-cards--grid .wf-cards__img{width:100%;margin:0 0 1.125rem;border-radius:${INNER};background:var(--color-bg);aspect-ratio:16/10}
.wf-cards--boxed .wf-cards__img{width:calc(100% + 2.75rem);max-width:none;margin:-${PAD} -${PAD} 1.125rem;border-radius:var(--radius) var(--radius) 0 0}
.wf-cards__link{align-self:flex-start;margin-top:auto;padding-top:1rem;text-decoration:none}
.wf-cards__link::after{content:" \\2192"}
.wf-cards__link:hover{text-decoration:underline}
.wf-cards--numbered .wf-cards__item::before{position:static;display:block;width:auto;height:auto;margin-bottom:auto;padding-bottom:1.25rem;border-radius:0;background:none;color:var(--color-accent);font-size:2.875rem;letter-spacing:-.04em;line-height:1}
.wf-cards--numbered .wf-cards__item{padding-left:${PAD}}
@media (min-width:900px){
.wf-cards .wf-cards__item{justify-content:flex-end}
.wf-cards--boxed .wf-cards__item>.wf-cards__img{flex:1 0 auto}
.wf-cards .wf-cards__item:first-child .wf-cards__link{margin-top:0}
.wf-cards .wf-cards__item:first-child:nth-last-child(n+3){padding:clamp(1.375rem,2.5vw,2.25rem)}
.wf-cards .wf-cards__item:first-child:nth-last-child(n+3) .wf-cards__title{font-size:clamp(1.75rem,2.6vw,2.5rem);line-height:1.15}
.wf-cards .wf-cards__item:first-child:nth-last-child(n+3) .wf-cards__text{max-width:36ch;font-size:1.0625rem}
.wf-cards .wf-cards__item:first-child:nth-last-child(n+3) .wf-cards__img{flex:1 1 0;min-height:16rem;aspect-ratio:auto}
.wf-cards--boxed .wf-cards__item:first-child:nth-last-child(n+3) .wf-cards__img{width:calc(100% + 2 * clamp(1.375rem,2.5vw,2.25rem));margin:calc(-1 * clamp(1.375rem,2.5vw,2.25rem)) calc(-1 * clamp(1.375rem,2.5vw,2.25rem)) 1.25rem}
.wf-cards .wf-cards__item:only-child .wf-cards__img{aspect-ratio:21/9}
}

/* Testimonials. */
.wf-testimonials__quote{font-size:1.25rem;line-height:1.35;letter-spacing:-.015em;overflow-wrap:anywhere}
.wf-testimonials__name{font-weight:700}
.wf-testimonials__role{font-size:.875rem}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding-top:${PAD};border-top:var(--border)}
.wf-testimonials--spotlight .wf-testimonials__item:nth-child(3),.wf-testimonials--spotlight .wf-testimonials__item:nth-child(4){border-top-color:transparent}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{max-width:none;padding:clamp(1.5rem,3.5vw,2.5rem)}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-size:clamp(1.625rem,1.1rem + 2vw,2.5rem);line-height:1.2}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{color:inherit}

/* Gallery: the grid is a bento of pictures; masonry and carousel keep their shape, rounded. */
.wf-gallery__link{border-radius:var(--radius);box-shadow:var(--shadow);transition:${MOVE}}
.wf-gallery__link:hover{transform:translateY(-3px)}
.wf-gallery__link:focus-visible{outline:3px solid var(--color-accent);outline-offset:3px}
.wf-gallery--grid .wf-gallery__list{grid-auto-rows:minmax(10rem,auto)}
.wf-gallery--grid .wf-gallery__item{display:flex;flex-direction:column}
.wf-gallery--grid .wf-gallery__link{position:relative;flex:1;min-height:9rem}
.wf-gallery--grid .wf-gallery__img{position:absolute;inset:0;width:100%;height:100%;aspect-ratio:auto}
.wf-gallery__caption{padding-inline:.5rem;font-size:.875rem;color:color-mix(in srgb,var(--color-muted) 80%,var(--color-text))}
.wf-gallery__placeholder{border-radius:var(--radius);border-color:var(--color-border)}
.wf-gallery--masonry .wf-gallery__list{column-gap:${GAP}}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:${GAP}}
.wf-gallery--carousel .wf-gallery__list{gap:${GAP};padding-block:.375rem 1rem}
.wf-gallery__nav{border-color:${LINE};background:var(--color-surface);box-shadow:var(--shadow)}
.wf-gallery__nav:hover{background:var(--color-text);color:var(--color-bg)}
.wf-lightbox__img{border-radius:var(--radius)}

/* CTA: the banner is an accent tile, centred a white one, split an orange one. */
.wf-cta--banner{margin-inline:${INNER};border-radius:var(--radius);padding-block:clamp(2rem,5vw,3.5rem);${ACCENT}}
.wf-cta--banner :focus-visible{outline-color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:var(--color-surface);color:var(--color-text)}
.wf-cta--centered .wf-cta__inner{width:calc(100% - 2 * ${GUT});max-width:68rem;padding:clamp(1.75rem,5vw,3.5rem) clamp(1.25rem,4vw,3rem);${TILE}}
.wf-cta--split .wf-cta__inner{width:calc(100% - 2 * ${GUT});max-width:68rem;border:0;${ORANGE};box-shadow:var(--shadow)}
.wf-cta--split :focus-visible{outline-color:var(--color-on-accent-2)}
.wf-cta .wf-cta__heading{line-height:1.12}

/* Video: a frame tile; split adds an ink tile with the words. */
.wf-video__frame{border:var(--border);border-radius:var(--radius);background:var(--color-surface);box-shadow:var(--shadow)}
.wf-video__play{width:4.5rem;height:4.5rem}
.wf-video--split .wf-video__inner{gap:${GAP};align-items:stretch}
.wf-video--split .wf-video__head{display:flex;flex-direction:column;justify-content:flex-end;padding:clamp(1.375rem,3vw,2rem);border-radius:var(--radius);${INK}}
.wf-video--split .wf-video__text{color:inherit}
.wf-video--split .wf-video__frame{align-self:center}
@media (min-width:900px){
.wf-video--split .wf-video__frame{align-self:stretch;aspect-ratio:auto;min-height:24rem}
}

/* Form: a heading tile and a form tile. */
.wf-form__inner{gap:${GAP};align-items:stretch}
.wf-form__content{display:flex;flex-direction:column;justify-content:flex-end;min-width:0;padding:clamp(1.375rem,3vw,2.25rem);border-radius:var(--radius);${ORANGE};box-shadow:var(--shadow)}
.wf-form__form{max-width:none;min-width:0;padding:clamp(1.25rem,3vw,2rem);${TILE}}
.wf-form__input{min-height:3rem;padding:.75rem 1rem;border-radius:${INNER};border-color:var(--color-border);background:var(--color-bg);transition:${MOVE}}
.wf-form__input:hover{border-color:var(--color-muted)}
.wf-form__input:focus-visible{outline:3px solid var(--color-accent);outline-offset:2px}
.wf-form__form .wf-btn:focus-visible{outline:3px solid var(--color-accent);outline-offset:3px}
.wf-form__form .wf-btn:disabled{transform:none}
.wf-form__status:empty{display:none}
@media (min-width:768px){
.wf-form--split .wf-form__inner{column-gap:${GAP};grid-template-columns:minmax(0,1fr) minmax(0,1.3fr)}
}

/* Footer: an ink tile, with a white link tile beside it in the columns variant. */
.wf-footer,.wf-footer--columns{padding-block:clamp(1.25rem,3.5vw,2.25rem) ${INNER};background:transparent;color:var(--color-muted)}
.wf-footer__inner,.wf-footer--columns .wf-footer__inner{gap:${GAP};align-items:stretch}
.wf-footer__text,.wf-footer--columns .wf-footer__text{max-width:none;margin:0;padding:${PAD};border-radius:var(--radius);${INK}}
.wf-footer__nav{padding:${PAD};${TILE}}
.wf-footer__links a{color:var(--color-text);font-weight:600}
.wf-footer--columns .wf-footer__links{grid-template-columns:repeat(2,minmax(0,auto));justify-content:start;overflow-wrap:anywhere}
@media (min-width:768px){
.wf-footer--simple .wf-footer__inner{align-items:stretch}
.wf-footer--simple .wf-footer__text{flex:1}
.wf-footer--simple .wf-footer__nav{display:flex;align-items:center}
.wf-footer--columns .wf-footer__inner{grid-template-columns:minmax(0,2fr) minmax(0,1fr);column-gap:${GAP}}
}

/* 404 and form-sent: one tile in the middle. */
main.wf-404{width:calc(100% - 2 * ${GUT});max-width:40rem;min-height:0;margin:auto;padding:clamp(2rem,6vw,3.5rem) 1.5rem;${TILE}}
main.wf-404 h1{${H};font-size:clamp(2.125rem,1.5rem + 2.4vw,3.25rem);line-height:1.12}
main.wf-404 a{display:inline-flex;align-items:center;min-height:2.875rem;padding:.75rem 1.5rem;border-radius:${PILL};background:var(--color-text);color:var(--color-bg);font-size:.9375rem;text-decoration:none;transition:${MOVE}}
main.wf-404 a:hover{transform:scale(1.05)}
`;
