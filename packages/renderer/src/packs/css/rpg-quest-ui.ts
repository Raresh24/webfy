// RPG Quest UI, ported from the Forme atlas demo (demos/rpg-quest-ui.html):
// a quest log in a wood-panelled tavern. Dark wood with grain and a warm light from above, a dotted
// weave, MedievalSharp in gold with a black drop, Alegreya Sans for text; panels with a double gold
// frame (3px bronze border, dark gap, gold inner line, solid 6px foot) and brass rivets; gold and
// green keys with a black outline that press down 3px; HP / MP / XP bars; inventory slots with
// rarity rims. Parchment (the text colour as a ground, the wood colour as ink) carries the
// dialogue boxes, the scroll text and the contact letter. Grain and mottling are SVG turbulence
// in black only. The split hero without a picture is the character sheet drawn from the four art
// shapes; the bars are ornaments.
// Left out: dragging items, the XP counter and the emoji icons.

const GOLD = "var(--color-accent-fill)";
const GREEN = "var(--color-accent-2)";
const RED = "var(--color-x1)";
const WOOD = "var(--color-bg)";
const PLANK = "var(--color-surface)";
const CREAM = "var(--color-text)";
const mix = (a: string, pct: number, b = "transparent") => `color-mix(in srgb,${a} ${pct}%,${b})`;
const SHADE = (a: number) => `rgba(0,0,0,${a})`;
const BRONZE = mix(GOLD, 48, WOOD);
const GILT = mix(GOLD, 78, CREAM);
const SKY = `color-mix(in srgb,var(--color-accent-2) 20%,color-mix(in srgb,var(--color-text) 12%,var(--color-bg)))`;
const PRESS = "transform .08s,box-shadow .08s,filter .15s";

const svg = (body: string, size: number) =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'%3E${body}%3C/svg%3E")`;
const noise = (freq: string, octaves: number, alpha: string, size: number) =>
  svg(
    `%3Cfilter id='n' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='${freq}' numOctaves='${octaves}' seed='7' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ${alpha}'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url%28%23n%29'/%3E`,
    size,
  );
/** Long horizontal wood grain. */
const GRAIN = noise(".006 .11", 3, "1 0 0 0 -.4", 400);
/** Soft blotches and fibres of old paper. */
const MOTTLE = noise(".022", 5, ".24 0 0 0 -.07", 320);
const WEAVE = `radial-gradient(${SHADE(0.22)} 1px,transparent 1.5px) 0 0/6px 6px`;

/** A brass rivet in each corner. */
const rivet = (at: string) =>
  `radial-gradient(circle at 40% 35%,${CREAM} 0 1px,${GOLD} 1.5px 3px,${SHADE(0.6)} 3.5px 4px,transparent 4.5px) ${at}/10px 10px no-repeat`;
const RIVETS = ["left 7px top 7px", "right 7px top 7px", "left 7px bottom 7px", "right 7px bottom 7px"].map(rivet).join(",");
const PLANKS = `${RIVETS},${GRAIN},${PLANK}`;
const PARCHMENT = `${MOTTLE},radial-gradient(ellipse at 50% 45%,transparent 55%,${mix(WOOD, 22)} 100%),${CREAM}`;
const FRAME_SHADOW = `inset 0 0 0 2px ${WOOD},inset 0 0 0 4px ${GILT},0 6px 0 ${SHADE(0.65)}`;
const FRAME = `border:3px solid ${BRONZE};border-radius:6px;background:${PLANKS};box-shadow:${FRAME_SHADOW}`;
const INK_SOFT = mix(WOOD, 86, CREAM);
const SCROLL = `border:3px solid ${BRONZE};border-radius:6px;background:${PARCHMENT};box-shadow:${FRAME_SHADOW};color:${WOOD}`;

/** A stat bar filled to `fill` per cent. */
const bar = (c: string, fill: number) =>
  `linear-gradient(rgba(255,255,255,.28),transparent 55%,${SHADE(0.25)}) 0 0/${fill}% 100% no-repeat,linear-gradient(${c},${c}) 0 0/${fill}% 100% no-repeat,${SHADE(0.55)}`;

const SECTION_HEADINGS = [
  ".wf-text__heading",
  ".wf-text-image__heading",
  ".wf-cards__heading",
  ".wf-gallery__heading",
  ".wf-testimonials__heading",
  ".wf-video__heading",
  ".wf-form__heading",
];

/** Rarity rims of the inventory, by position. */
const RARITY = [GILT, GREEN, mix(RED, 75, CREAM), mix(CREAM, 70, WOOD)]
  .map((c, i) => `.wf-gallery__item:nth-child(4n+${i + 1}){--rim:${c}}`)
  .join("\n");

export const CSS = `
body{background:${WEAVE},radial-gradient(120% 60rem at 50% 0,${mix(GOLD, 16)},transparent 70%),${GRAIN},${WOOD};color:${CREAM}}
::selection{background:${GOLD};color:${WOOD}}
h1,h2,h3{font-family:var(--font-heading);font-weight:400;letter-spacing:.005em;color:var(--color-accent);text-shadow:0 2px 0 ${SHADE(0.9)};overflow-wrap:anywhere}
:focus-visible{outline:3px solid ${CREAM};outline-offset:3px;box-shadow:0 0 0 6px ${SHADE(0.7)}}
.wf-bg-surface{background:${GRAIN},var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
.wf-eyebrow{display:inline-flex;align-items:center;gap:.6rem;font-family:var(--font-heading);font-weight:400;font-size:1.0625rem;color:var(--color-accent)}
.wf-eyebrow::before{content:"";flex:none;width:.6rem;height:.6rem;background:${GOLD};box-shadow:0 0 0 2px ${SHADE(0.8)},0 0 0 3.5px ${BRONZE};transform:rotate(45deg)}
.wf-prose a{color:var(--color-accent);text-underline-offset:.2em}
.wf-prose strong{font-weight:700}

/* Keys: a black outline and a solid foot; pressing drops them 3px. */
.wf-btn{--foot:${mix(GOLD, 52, "rgba(0,0,0,.99)")};min-height:3rem;padding:.6rem 1.6rem;border:3px solid ${SHADE(0.99)};border-radius:5px;font-family:var(--font-heading);font-weight:400;font-size:1.125rem;box-shadow:inset 0 2px 0 rgba(255,255,255,.5),0 4px 0 var(--foot);transition:${PRESS}}
.wf-btn--primary,.wf-btn--primary:hover{background:linear-gradient(${mix(GOLD, 72, CREAM)},${GOLD});color:var(--color-on-accent-fill)}
.wf-btn--secondary,.wf-btn--secondary:hover{--foot:${mix(GREEN, 46, "rgba(0,0,0,.99)")};background:linear-gradient(${mix(GREEN, 68, CREAM)},${GREEN});color:var(--color-on-accent-2);box-shadow:inset 0 2px 0 rgba(255,255,255,.5),0 4px 0 var(--foot)}
.wf-btn:hover{filter:brightness(1.08)}
.wf-btn:active{transform:translateY(3px);box-shadow:inset 0 2px 0 rgba(255,255,255,.5),0 1px 0 var(--foot)}
.wf-btn:focus-visible{outline:3px solid ${CREAM};outline-offset:3px}
.wf-hero__actions,.wf-cta__actions{gap:1rem .875rem}

/* The bar across the top: a wooden beam with a gold edge. */
.wf-navbar{background:linear-gradient(${SHADE(0.01)},${SHADE(0.35)}),${GRAIN},${PLANK};border-bottom:3px solid ${GILT};box-shadow:0 4px 0 ${SHADE(0.55)}}
.wf-navbar__brand{color:var(--color-accent);font-size:1.5rem;text-shadow:0 2px 0 ${SHADE(0.9)}}
.wf-navbar__brand::before{content:"\\2694\\FE0E";margin-right:.45rem}
.wf-navbar__links a{border:2px solid transparent;border-radius:5px;color:${CREAM};font-size:1.0625rem}
.wf-navbar__links a:hover{color:${GREEN}}
.wf-navbar__links a[aria-current="page"]{border-color:${BRONZE};background:${SHADE(0.35)};color:var(--color-accent);text-decoration:none}
.wf-navbar--centered .wf-navbar__links a{padding-inline:.75rem;margin-right:.375rem}
.wf-navbar__cta.wf-btn{min-height:2.625rem;padding:.3rem 1.1rem;font-size:1rem}
.wf-navbar__toggle{border:2px solid ${GILT};border-radius:5px;background:${SHADE(0.35)};font-family:var(--font-heading);font-weight:400}
.wf-navbar__panel{background:${GRAIN},${PLANK};border-bottom:3px solid ${GILT};box-shadow:0 8px 0 ${SHADE(0.55)}}
.wf-navbar__panel-links a{border-bottom:1px solid ${BRONZE}}
.wf-navbar__panel-links a[aria-current="page"]{color:var(--color-accent)}

.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.5rem, 1.2rem + 4.4vw, 4.5rem));line-height:1.1;text-shadow:0 4px 0 ${SHADE(0.85)};text-wrap:balance}
.wf-hero__subtitle{color:var(--color-muted)}
.wf-hero--split .wf-hero__media,.wf-hero--centered .wf-hero__media{padding:12px;${FRAME}}
.wf-hero--split .wf-hero__img,.wf-hero--centered .wf-hero__img{border-radius:3px;border:2px solid ${SHADE(0.8)}}
/* A picture gets its health bars under it. */
.wf-hero--split.wf-hero--with-image .wf-hero__media,.wf-hero--centered.wf-hero--with-image .wf-hero__media{display:flex;flex-direction:column;gap:8px}
.wf-hero--split.wf-hero--with-image .wf-hero__img,.wf-hero--centered.wf-hero--with-image .wf-hero__img{flex:1;min-height:0}
.wf-hero--with-image.wf-hero--split .wf-hero__media::after,.wf-hero--with-image.wf-hero--centered .wf-hero__media::after{content:"";flex:none;height:14px;border:2px solid ${SHADE(0.99)};border-radius:3px;background:${bar(RED, 82)}}

/* The character sheet: level badge, then HP, MP and XP. */
.wf-hero__art{display:flex;flex-direction:column;justify-content:center;gap:clamp(1rem,8%,2rem);padding:clamp(1.25rem,6%,2.5rem);border-radius:3px;background:transparent}
.wf-hero__shape{position:static;flex:none;overflow:visible;display:grid;grid-template-columns:3rem minmax(0,1fr);align-items:center;gap:.75rem}
.wf-hero__shape.wf-hero__shape--a,.wf-hero__shape.wf-hero__shape--b,.wf-hero__shape.wf-hero__shape--c,.wf-hero__shape.wf-hero__shape--d{background:none;border-radius:0}
.wf-hero__shape.wf-hero__shape--a::before,.wf-hero__shape.wf-hero__shape--b::before,.wf-hero__shape.wf-hero__shape--c::before,.wf-hero__shape.wf-hero__shape--d::before{position:static;inset:auto;width:auto;height:auto;aspect-ratio:auto;transform:none;border-radius:0;background:none;box-shadow:none;font-family:var(--font-body);font-size:1.0625rem;font-weight:700;color:${CREAM};line-height:1}
.wf-hero__shape.wf-hero__shape--a::after,.wf-hero__shape.wf-hero__shape--b::after,.wf-hero__shape.wf-hero__shape--c::after{content:"";position:static;inset:auto;height:18px;border:2px solid ${SHADE(0.99)};border-radius:3px}
.wf-hero__shape.wf-hero__shape--a::before{content:"HP"}
.wf-hero__shape.wf-hero__shape--a::after{background:${bar(RED, 82)}}
.wf-hero__shape.wf-hero__shape--b::before{content:"MP"}
.wf-hero__shape.wf-hero__shape--b::after{background:${bar(GOLD, 46)}}
.wf-hero__shape.wf-hero__shape--c::before{content:"XP"}
.wf-hero__shape.wf-hero__shape--c::after{background:${bar(GREEN, 30)}}
.wf-hero__shape.wf-hero__shape--d{order:-1;display:flex;justify-content:center;padding-bottom:.5rem}
.wf-hero__shape.wf-hero__shape--d::before{content:"\\2694\\FE0E";display:grid;place-items:center;width:clamp(4.5rem,34%,7rem);aspect-ratio:1;border:3px solid ${BRONZE};border-radius:50%;background:radial-gradient(circle,${mix(GOLD, 30, WOOD)},${WOOD} 75%);box-shadow:${FRAME_SHADOW};color:var(--color-accent);font-size:2.5rem;font-weight:400}
.wf-hero__shape--d::after{content:none}

.wf-hero--fullbleed:not(.wf-hero--with-image){background:radial-gradient(90% 100% at 50% 0,${mix(GOLD, 30)},transparent 70%),${GRAIN},${PLANK};color:${CREAM};border-block:3px solid ${GILT};box-shadow:inset 0 0 0 3px ${WOOD},inset 0 0 0 5px ${BRONZE}}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:linear-gradient(${mix(GOLD, 72, CREAM)},${GOLD});color:var(--color-on-accent-fill)}
.wf-hero--fullbleed .wf-hero__subtitle{color:var(--color-muted)}
.wf-hero--fullbleed.wf-hero--with-image{background:${WOOD};color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__title{color:${GILT}}
.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow,.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial .wf-hero__masthead{border-top:3px double ${GILT}}
.wf-hero--editorial .wf-hero__title{line-height:1.1;font-size:calc(var(--heading-scale) * clamp(2.5rem, 1.4rem + 6vw, 6.5rem))}
.wf-hero--editorial .wf-hero__img{padding:10px;${FRAME}}
@media (min-width:900px){
.wf-hero--editorial .wf-hero__deck>*+*{border-left:2px solid ${BRONZE}}
}

/* Section titles: gold, with a sword-guard rule under them. */
${SECTION_HEADINGS.join(",")}{font-size:calc(var(--heading-scale) * clamp(1.875rem, 1.3rem + 2.4vw, 3rem));line-height:1.12}
${SECTION_HEADINGS.join("::after,")}::after,.wf-cta__heading::after{content:"";display:block;width:8rem;height:.5rem;margin-top:.75rem;background:radial-gradient(circle closest-side,${GOLD} 0 90%,transparent) center/.5rem .5rem no-repeat,linear-gradient(90deg,transparent,${GOLD} 30%,${GOLD} 70%,transparent) center/100% 2px no-repeat}
.wf-cta--centered .wf-cta__heading::after,.wf-video--contained .wf-video__heading::after{margin-inline:auto}

/* Text: a parchment scroll with wooden rollers. */
.wf-text--single .wf-text__body,.wf-text--two-column .wf-text__body{${SCROLL};padding:clamp(1.25rem,3vw,2rem);max-width:44rem;--color-accent:${INK_SOFT}}
.wf-text--two-column .wf-text__body{max-width:none}
.wf-text__body--editorial>p:first-child::first-letter{color:var(--color-accent);text-shadow:0 3px 0 ${SHADE(0.9)}}
.wf-text-image__media{padding:12px;${FRAME}}
.wf-text-image__img{border-radius:3px;border:2px solid ${SHADE(0.8)}}
.wf-text-image__art{border-radius:3px;background:linear-gradient(${SKY},${mix(GOLD, 24, WOOD)})}
.wf-text-image__shape--a{top:12%;left:14%;width:22%;background:radial-gradient(circle,${CREAM},${GOLD} 70%);box-shadow:0 0 40px ${mix(GOLD, 60)}}
.wf-text-image__shape--b{left:30%;right:0;width:auto;height:55%;border-radius:0;background:${mix(GREEN, 34, WOOD)};clip-path:polygon(50% 0,100% 62%,100% 100%,0 100%)}
.wf-text-image__shape--c{top:auto;left:0;right:30%;bottom:0;width:auto;height:40%;border-radius:0;background:${mix(GREEN, 18, WOOD)};clip-path:polygon(45% 0,100% 100%,0 100%,0 45%)}

/* Quest log: framed planks with rivets; the reward is the link. */
.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item,.wf-cards--numbered .wf-cards__item{padding:1.5rem;${FRAME};transition:transform var(--dur) var(--ease),box-shadow var(--dur) var(--ease)}
.wf-cards__item:hover{transform:translateY(-3px);box-shadow:inset 0 0 0 2px ${WOOD},inset 0 0 0 4px ${GILT},inset 0 0 28px ${mix(GOLD, 26)},0 9px 0 ${SHADE(0.65)}}
.wf-cards--grid .wf-cards__img,.wf-cards--boxed .wf-cards__img,.wf-cards--numbered .wf-cards__img{width:100%;max-width:100%;margin:0 0 1.25rem;border:2px solid ${SHADE(0.99)};border-radius:4px;box-shadow:0 0 0 2px ${BRONZE}}
.wf-cards--grid .wf-cards__item:not(:has(.wf-cards__img))::before,.wf-cards--boxed .wf-cards__item:not(:has(.wf-cards__img))::before{content:"!";align-self:flex-start;display:grid;place-items:center;width:2.75rem;height:2.75rem;margin-bottom:1rem;border:2px solid ${GILT};border-radius:5px;background:${WOOD};color:var(--color-accent);font-family:var(--font-heading);font-size:1.625rem;line-height:1}
.wf-cards--numbered .wf-cards__item{padding-left:5rem;min-height:7rem}
.wf-cards--numbered .wf-cards__item::before{top:1.25rem;left:1.25rem;width:2.75rem;height:2.75rem;border:2px solid ${GILT};border-radius:5px;background:${WOOD};color:var(--color-accent);font-size:1.25rem}
.wf-cards__title{color:${CREAM};font-size:1.375rem;text-shadow:0 2px 0 ${SHADE(0.9)}}
.wf-cards__link{align-self:flex-start;margin-top:auto;padding-top:1rem;font-family:var(--font-heading);font-weight:400;text-decoration:none}
.wf-cards__link::after{content:" \\2726"}
.wf-cards__link:hover{text-decoration:underline}

/* Dialogue boxes on parchment: who speaks sits on a name plate. */
.wf-testimonials--grid .wf-testimonials__item,.wf-testimonials--spotlight .wf-testimonials__item{padding:1.5rem;${SCROLL};--color-muted:${INK_SOFT}}
.wf-testimonials--spotlight .wf-testimonials__list{gap:1.75rem}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding-top:1.5rem;border-top:3px solid ${BRONZE}}
.wf-testimonials__quote{font-family:var(--font-body);font-size:1.1875rem;letter-spacing:0;line-height:1.5}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-family:var(--font-heading);font-size:calc(var(--heading-scale) * clamp(1.5rem, 1.1rem + 1.8vw, 2.375rem));line-height:1.3}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{content:none}
.wf-testimonials__who{padding-top:1rem;border-top:2px dashed ${mix(WOOD, 45)}}
.wf-testimonials__name{font-family:var(--font-heading);font-weight:400;font-size:1.125rem}
.wf-testimonials__avatar{border-radius:5px;border:2px solid ${SHADE(0.99)};box-shadow:0 0 0 2px ${BRONZE}}

/* Gallery: inventory slots with rarity rims. */
${RARITY}
.wf-gallery__link{padding:5px;border:2px solid ${SHADE(0.99)};border-radius:5px;background:${mix(WOOD, 60, "rgba(0,0,0,.99)")};box-shadow:inset 0 0 0 2px var(--rim,${GILT}),0 4px 0 ${SHADE(0.55)};transition:transform var(--dur) var(--ease)}
.wf-gallery__img{border-radius:2px}
.wf-gallery__link:hover{transform:translateY(-4px)}
.wf-gallery__link:focus-visible{outline:3px solid ${CREAM}}
.wf-gallery__caption{margin-top:.75rem;color:var(--color-muted);font-size:1rem}
.wf-gallery__placeholder{border:2px solid ${SHADE(0.99)};border-radius:5px;background:${mix(WOOD, 60, "rgba(0,0,0,.99)")};box-shadow:inset 0 0 0 2px ${BRONZE}}
.wf-gallery__nav,.wf-lightbox__btn{border:2px solid ${GILT};border-radius:5px;background:${PLANK};color:var(--color-accent);box-shadow:0 4px 0 ${SHADE(0.6)}}
.wf-gallery__nav:hover,.wf-lightbox__btn:hover{background:${GOLD};color:${WOOD}}
.wf-lightbox{background:${GRAIN},${WOOD};color:${CREAM}}
.wf-lightbox::backdrop{background:${mix(WOOD, 94)}}
.wf-lightbox__img{border:3px solid ${BRONZE};box-shadow:0 0 0 2px ${GILT}}

.wf-cta .wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(1.875rem, 1.3rem + 2.6vw, 3.25rem));line-height:1.15}
.wf-cta--banner{background:radial-gradient(70% 100% at 50% 50%,${mix(RED, 38)},transparent),${GRAIN},${PLANK};color:${CREAM};border-block:3px solid ${GILT};box-shadow:inset 0 0 0 3px ${WOOD},inset 0 0 0 5px ${BRONZE}}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:linear-gradient(${mix(GOLD, 72, CREAM)},${GOLD});color:var(--color-on-accent-fill)}
.wf-cta--split .wf-cta__inner{padding:clamp(1.5rem,4vw,2.75rem);${FRAME}}

.wf-video__frame{border:3px solid ${BRONZE};border-radius:6px;background:${PLANK};box-shadow:0 0 0 2px ${WOOD},0 0 0 4px ${GILT},0 10px 0 ${SHADE(0.65)}}
.wf-video__play{border:3px solid ${SHADE(0.99)};border-radius:5px;background:${GOLD};color:${WOOD}}

/* The form is a letter on parchment. */
.wf-form__form{padding:clamp(1.25rem,3vw,2rem);${SCROLL}}
.wf-form__label{font-family:var(--font-heading);font-weight:400;font-size:1.125rem}
.wf-form__input{border:2px solid ${BRONZE};border-radius:4px;background:${mix(CREAM, 60, "rgba(255,255,255,.99)")};color:${WOOD};box-shadow:inset 0 2px 4px ${SHADE(0.2)}}
.wf-form__input:focus-visible{outline:3px solid ${WOOD};outline-offset:2px;box-shadow:none}
.wf-form__form :focus-visible,.wf-form__form .wf-btn:focus-visible,.wf-testimonials__item :focus-visible,.wf-text__body :focus-visible{outline-color:${WOOD};box-shadow:none}
.wf-form__status:empty{display:none}
.wf-form__status{padding:.5rem .875rem;border:2px dashed ${BRONZE};border-radius:4px}

.wf-footer{background:linear-gradient(${SHADE(0.3)},${SHADE(0.3)}),${GRAIN},${PLANK};border-top:3px solid ${GILT};box-shadow:inset 0 3px 0 ${WOOD},inset 0 5px 0 ${BRONZE}}
.wf-footer--columns .wf-footer__text{color:var(--color-accent)}

main.wf-404{background:radial-gradient(60% 50% at 50% 45%,${mix(GOLD, 18)},transparent),${GRAIN},${WOOD}}
main.wf-404 h1{max-width:20ch;padding:1.5rem 2.5rem;${FRAME};line-height:1.2}
main.wf-404 a{display:inline-block;margin-top:.5rem;padding:.6rem 1.6rem;border:3px solid ${SHADE(0.99)};border-radius:5px;background:linear-gradient(${mix(GOLD, 72, CREAM)},${GOLD});color:var(--color-on-accent-fill);font-family:var(--font-heading);font-weight:400;font-size:1.125rem;text-decoration:none;box-shadow:0 4px 0 ${mix(GOLD, 52, "rgba(0,0,0,.99)")}}
main.wf-404 a:active{transform:translateY(3px);box-shadow:0 1px 0 ${mix(GOLD, 52, "rgba(0,0,0,.99)")}}

@media (max-width:899px){
.wf-hero--split .wf-hero__media:has(.wf-hero__art){aspect-ratio:auto}
.wf-hero__art{height:auto}
}
@media (max-width:767px){
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2rem, .5rem + 8vw, 3rem))}
.wf-cards--numbered .wf-cards__item{padding-left:4.75rem}
}
@media (min-width:768px){
.wf-hero--split .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.5rem, 5.4vw, 4.1rem))}
}
@media (max-width:767px){
.wf-hero--editorial .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.75rem, 10.4vw, 4rem))}
}
`;
