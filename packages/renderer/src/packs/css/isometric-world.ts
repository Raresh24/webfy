// Isometric World, ported from the Forme atlas demo (demos/isometric-world.html):
// a model city on a lavender ground. Three-tone faces (top, left, right) per colour, Rubik 700,
// white tiles with 20px corners standing on a solid 5px edge, chunky coral and blue keys with a
// bottom lip that press down, blocks that rise 8px with a spring on hover.
// The cubes are one conic gradient each (the three faces meet at the cube's front corner,
// 2:1 projection like the demo's 44x22 tiles) cut to a hexagon with clip-path, so they take the
// theme colours. The split hero without a picture builds a 3x3 city block from the four art shapes;
// cards without a picture get a cube as their icon; numbered cards count with stat towers.
// Left out: the clickable city builder, the tool palette and the live counters.
// The demo's white-on-coral button text fails AA, so keys use dark text.

const INK = "var(--color-text)";
const CORAL = "var(--color-accent-fill)";
const BLUE = "var(--color-accent-2)";
const YELLOW = "var(--color-x1)";
const GREEN = "var(--color-x2)";
const SURF = "var(--color-surface)";
const BG = "var(--color-bg)";

const mix = (a: string, pct: number, b: string) => `color-mix(in srgb,${a} ${pct}%,${b})`;
const dark = (c: string, keep: number) => mix(c, keep, "rgba(0,0,0,.99)");
/** The solid edge a tile stands on (the demo's 0 5px 0 #d3c9f5). */
const EDGE = mix(INK, 16, BG);
const TILE_SHADOW = `0 5px 0 ${EDGE}`;
const RISE_SHADOW = `0 13px 0 ${EDGE}`;
const SPRING = "transform var(--dur) var(--ease),box-shadow var(--dur) var(--ease)";

/** The three faces of a block `w` wide: they meet at (50%, w/2). */
const faces = (c: string, w: string) =>
  `conic-gradient(from 63.435deg at 50% calc(${w} / 2),${dark(c, 58)} 0 116.565deg,${dark(c, 78)} 0 233.13deg,${c} 0)`;
const hex = (w: string, h: string) =>
  `clip-path:polygon(50% 0,100% calc(${w} / 4),100% calc(${w} / 4 + ${h}),50% 100%,0 calc(${w} / 4 + ${h}),0 calc(${w} / 4))`;
/** A whole block: width `w`, wall height `h`, colour `c`. */
const block = (w: string, h: string, c: string) => `width:${w};height:calc(${w} / 2 + ${h});background:${faces(c, w)};${hex(w, h)}`;

const svg = (viewBox: string, body: string, extra = "") =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='${viewBox}'${extra}%3E${body}%3C/svg%3E")`;
// The demo's ground grid: lines at the two isometric angles.
const GRID = svg("0 0 64 32", "%3Cpath d='M0 0L64 32M64 0L0 32' stroke='black' stroke-width='1' fill='none'/%3E", " width='64' height='32'");

/** A building of the hero city on cell (i, j) of the 3x3 ground; `h` in cells. */
function tower(selector: string, i: number, j: number, h: number, c: string): string {
  const w = "calc(var(--cell) * .82)";
  const cx = `calc(50% + var(--cell) * ${(i - j) / 2} - var(--cell) * .41)`;
  // Cell centre minus a quarter block and the walls.
  const top = `calc(50% + var(--cell) * ${(i + j) / 4 + 0.25 - 0.2 - 0.205 - h})`;
  return `${selector}{content:"";position:absolute;inset:auto;left:${cx};top:${top};z-index:${i + j + 1};aspect-ratio:auto;border-radius:0;transform:none;${block(w, `calc(var(--cell) * ${h})`, c)}}`;
}

const SECTION_HEADINGS = [
  ".wf-text__heading",
  ".wf-text-image__heading",
  ".wf-cards__heading",
  ".wf-gallery__heading",
  ".wf-testimonials__heading",
  ".wf-video__heading",
  ".wf-form__heading",
];

const TILES = [
  ".wf-cards__item",
  ".wf-testimonials--grid .wf-testimonials__item",
  ".wf-testimonials--spotlight .wf-testimonials__item",
  ".wf-cta--split .wf-cta__inner",
  ".wf-form__form",
];

/** Colour of the n-th item: coral, blue, yellow, green. */
const CYCLE = [CORAL, BLUE, YELLOW, GREEN]
  .map((c, i) => `.wf-cards__item:nth-child(4n+${i + 1}),.wf-testimonials__item:nth-child(4n+${i + 1}){--iso:${c}}`)
  .join("\n");

export const CSS = `
body{background:${BG};color:${INK}}
::selection{background:${YELLOW};color:${INK}}
h1,h2,h3{font-family:var(--font-heading);font-weight:700;letter-spacing:-.02em;overflow-wrap:anywhere}
:focus-visible{outline:3px solid ${INK};outline-offset:3px;box-shadow:0 0 0 7px ${YELLOW}}
.wf-bg-surface{background:var(--color-surface)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
.wf-eyebrow{display:inline-flex;align-items:center;gap:.55rem;font-size:.875rem;font-weight:600;color:${mix(INK, 25, "var(--color-accent)")}}
.wf-eyebrow::before{content:"";flex:none;${block("1rem", ".5rem", CORAL)}}
.wf-prose a{color:var(--color-accent);text-decoration-thickness:2px;text-underline-offset:.2em}
.wf-prose strong{font-weight:700}
.wf-prose a:hover{background:${mix(YELLOW, 30, "transparent")}}
${CYCLE}

/* Keys: the demo's buttons with a lower lip that goes down when pressed. */
.wf-btn{--lip:${CORAL};min-height:3rem;padding:.8rem 1.6rem;border-radius:14px;font-weight:700;box-shadow:0 5px 0 ${dark("var(--lip)", 74)};transition:transform .12s,box-shadow .12s,background-color .12s}
.wf-btn--primary,.wf-btn--primary:hover{background:${CORAL};color:var(--color-on-accent-fill)}
.wf-btn--secondary{--lip:${BLUE};background:${BLUE};color:var(--color-on-accent-2);box-shadow:0 5px 0 ${dark(BLUE, 70)}}
.wf-btn--secondary:hover{background:${BLUE}}
.wf-btn:hover{transform:translateY(-2px);box-shadow:0 7px 0 ${dark("var(--lip)", 74)}}
.wf-btn:active{transform:translateY(5px);box-shadow:0 0 0 ${dark("var(--lip)", 74)}}
.wf-btn:focus-visible{outline:3px solid ${INK};outline-offset:3px}
.wf-hero__actions,.wf-cta__actions{gap:1rem .875rem}

.wf-navbar{background:${BG};border-bottom:0}
.wf-navbar__brand{display:inline-flex;align-items:center;gap:.6rem;font-size:1.375rem}
.wf-navbar__brand::before{content:"";flex:none;${block("1.625rem", ".75rem", CORAL)}}
.wf-navbar__links a{border-radius:12px;font-weight:500;transition:${SPRING},color .15s,background-color .15s}
.wf-navbar__links a:hover{color:var(--color-accent);background:${SURF};transform:translateY(-3px);box-shadow:0 3px 0 ${EDGE}}
.wf-navbar__links a[aria-current="page"]{background:${SURF};box-shadow:0 4px 0 ${EDGE};text-decoration:none;color:${INK}}
.wf-navbar--centered .wf-navbar__links a{padding-inline:.75rem;margin-right:.375rem}
.wf-navbar__cta.wf-btn{min-height:2.75rem;padding:.55rem 1.25rem;border-radius:12px}
.wf-navbar__toggle{border:0;border-radius:12px;background:${SURF};box-shadow:0 4px 0 ${EDGE}}
.wf-navbar__panel{background:${SURF};border:0;border-radius:0 0 20px 20px;box-shadow:0 8px 0 ${EDGE}}
.wf-navbar__panel-links a{border-bottom:2px solid ${mix(INK, 10, "transparent")}}
.wf-navbar__panel-links a[aria-current="page"]{color:var(--color-accent)}

/* Hero: a big headline beside the city, on a faint isometric grid. */
.wf-hero{position:relative;isolation:isolate}
.wf-hero::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:${mix(INK, 6, "transparent")};-webkit-mask:${GRID};mask:${GRID}}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.25rem, 1rem + 4.6vw, 4.5rem));line-height:1.1;text-wrap:balance}
.wf-hero__subtitle{color:var(--color-muted)}
.wf-hero__img{border-radius:20px}
.wf-hero--split .wf-hero__media,.wf-hero--centered .wf-hero__media{filter:drop-shadow(14px 16px 0 ${mix(INK, 13, "transparent")})}
.wf-hero__art{container-type:size;position:relative;background:linear-gradient(160deg,${mix(BLUE, 14, SURF)},${mix(CORAL, 12, SURF)});border-radius:20px;isolation:isolate}
.wf-hero__shape{position:static;overflow:visible;--cell:min(27cqw,27cqh)}
.wf-hero__shape.wf-hero__shape--a,.wf-hero__shape.wf-hero__shape--b,.wf-hero__shape.wf-hero__shape--c,.wf-hero__shape.wf-hero__shape--d{background:none;border-radius:0}
.wf-hero__art::before{content:"";position:absolute;--cell:min(27cqw,27cqh);left:calc(50% - var(--cell) * 1.65);top:calc(50% - var(--cell) * .275);z-index:0;${block("calc(var(--cell) * 3.3)", "calc(var(--cell) * .22)", mix(GREEN, 22, SURF))}}
${tower(".wf-hero__shape--a::before", 0, 0, 1.3, CORAL)}
${tower(".wf-hero__shape--a::after", 1, 0, 0.85, BLUE)}
${tower(".wf-hero__shape--b::before", 0, 1, 0.65, YELLOW)}
${tower(".wf-hero__shape--b::after", 2, 0, 0.45, GREEN)}
${tower(".wf-hero__shape--c::before", 1, 1, 1.15, YELLOW)}
${tower(".wf-hero__shape--c::after", 0, 2, 0.4, BLUE)}
${tower(".wf-hero__shape--d::before", 2, 1, 0.4, CORAL)}
${tower(".wf-hero__shape--d::after", 1, 2, 0.6, GREEN)}
.wf-hero__art::after{content:"";position:absolute;--cell:min(27cqw,27cqh);left:calc(50% - var(--cell) * .41);top:calc(50% + var(--cell) * .845);z-index:5;${block("calc(var(--cell) * .82)", "calc(var(--cell) * .08)", GREEN)}}
.wf-hero--centered .wf-hero__media{aspect-ratio:16/9}
.wf-hero--fullbleed:not(.wf-hero--with-image){background:${BLUE};color:var(--color-on-accent-2)}
.wf-hero--fullbleed:not(.wf-hero--with-image)::before{background:${mix(SURF, 30, "transparent")}}
.wf-hero--fullbleed:not(.wf-hero--with-image)::after{content:"";position:absolute;z-index:-1;right:6%;top:18%;${block("9rem", "8rem", YELLOW)};filter:drop-shadow(-9.6rem 4.5rem 0 ${mix(INK, 14, "transparent")})}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-eyebrow{color:var(--color-on-accent-2)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary,.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary:hover{background:${CORAL};color:var(--color-on-accent-fill)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--secondary{--lip:${SURF};background:${SURF};color:${INK};box-shadow:0 5px 0 ${mix(INK, 30, SURF)}}
.wf-hero--fullbleed.wf-hero--with-image{background:${INK};color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image::before{content:none}
.wf-hero--fullbleed.wf-hero--with-image .wf-eyebrow,.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{color:var(--color-on-scrim)}
.wf-hero--fullbleed .wf-hero__img{border-radius:0}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial .wf-hero__masthead{border-top:6px solid ${INK}}
.wf-hero--editorial .wf-hero__title{line-height:1.1;font-size:calc(var(--heading-scale) * clamp(2.25rem, 1rem + 5.4vw, 6rem))}
.wf-hero--editorial .wf-hero__img{filter:drop-shadow(12px 14px 0 ${mix(INK, 13, "transparent")})}
@media (min-width:900px){
.wf-hero--editorial .wf-hero__deck>*+*{border-left:2px solid ${EDGE}}
}
.wf-hero__caption{font-size:.8125rem;color:${mix(INK, 25, "var(--color-muted)")}}

${SECTION_HEADINGS.join(",")}{font-size:calc(var(--heading-scale) * clamp(1.75rem, 1.2rem + 2vw, 2.75rem));line-height:1.12}
.wf-text-image__media{filter:drop-shadow(12px 14px 0 ${mix(INK, 12, "transparent")})}
.wf-text-image__img,.wf-text-image__art{border-radius:20px}
.wf-text-image__art{container-type:size;background:${mix(BLUE, 14, SURF)}}
.wf-text-image__shape{--cell:min(30cqw,30cqh)}
.wf-text-image__shape--a{top:auto;left:calc(50% - var(--cell) * 1.05);bottom:calc(50% - var(--cell) * .75);z-index:2;aspect-ratio:auto;border-radius:0;${block("var(--cell)", "calc(var(--cell) * 1.1)", CORAL)}}
.wf-text-image__shape--b{right:auto;bottom:calc(50% - var(--cell) * 1);left:calc(50% - var(--cell) * .5);z-index:3;border-radius:0;${block("var(--cell)", "calc(var(--cell) * .55)", YELLOW)}}
.wf-text-image__shape--c{top:auto;right:auto;left:calc(50% + var(--cell) * .05);bottom:calc(50% - var(--cell) * .75);z-index:1;border-radius:0;${block("var(--cell)", "calc(var(--cell) * .8)", BLUE)}}
.wf-text--two-column .wf-text__body{border-left:2px solid ${EDGE};padding-left:1.5rem}
.wf-text__body--editorial>p:first-child::first-letter{color:var(--color-accent)}

/* Tiles: the demo's .f, white with 20px corners on a solid edge; they rise like its cubes. */
${TILES.join(",")}{border:0;border-radius:20px;background:${SURF};box-shadow:${TILE_SHADOW}}
.wf-cards__item,.wf-testimonials__item{transition:${SPRING}}
.wf-cards__item:hover,.wf-testimonials__item:hover{transform:translateY(-8px);box-shadow:${RISE_SHADOW}}
.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item{padding:1.5rem;border:0;border-radius:20px;background:${SURF}}
.wf-cards--grid .wf-cards__img,.wf-cards--boxed .wf-cards__img{width:calc(100% + 3rem);max-width:none;margin:-1.5rem -1.5rem 1.25rem;border-radius:20px 20px 0 0}
.wf-cards--grid .wf-cards__item:not(:has(.wf-cards__img))::before,.wf-cards--boxed .wf-cards__item:not(:has(.wf-cards__img))::before{content:"";flex:none;align-self:flex-start;margin-bottom:1.25rem;${block("3.25rem", "1.625rem", "var(--iso)")};filter:none}
.wf-cards--numbered .wf-cards__item{padding:1.5rem 1.5rem 1.5rem 5.75rem;min-height:7rem}
.wf-cards--numbered .wf-cards__item::before{top:1.25rem;left:1.25rem;display:block;padding-top:.3rem;border-radius:0;text-align:center;font-size:.9375rem;line-height:1.1;color:var(--color-on-accent-fill);${block("3.25rem", "1rem", "var(--iso)")}}
.wf-cards--numbered .wf-cards__item:nth-child(3n+2)::before{height:calc(1.625rem + 1.75rem);${hex("3.25rem", "1.75rem")}}
.wf-cards--numbered .wf-cards__item:nth-child(3n)::before{height:calc(1.625rem + 2.5rem);${hex("3.25rem", "2.5rem")}}
.wf-cards--numbered .wf-cards__img{border-radius:12px}
.wf-cards__title{font-size:1.3125rem}
.wf-cards__text{color:var(--color-muted)}
.wf-cards__link{align-self:flex-start;font-weight:700;color:var(--color-accent);text-decoration-thickness:2px}

.wf-testimonials--grid .wf-testimonials__item,.wf-testimonials--spotlight .wf-testimonials__item{padding:1.5rem}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding-top:1.5rem;border-top:0}
.wf-testimonials--spotlight .wf-testimonials__list{gap:1.75rem}
.wf-testimonials__item::before{content:"";flex:none;align-self:flex-start;margin-bottom:-.5rem;${block("2rem", "1rem", "var(--iso)")}}
.wf-testimonials__quote{font-family:var(--font-body);font-weight:400;font-size:1.0625rem;letter-spacing:0;line-height:1.6}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-family:var(--font-heading);font-weight:700;font-size:calc(var(--heading-scale) * clamp(1.375rem, 1rem + 1.8vw, 2.25rem));line-height:1.25}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{content:none}
.wf-testimonials__item>figcaption{margin-top:auto}
.wf-testimonials__avatar{border-radius:14px;box-shadow:0 4px 0 ${EDGE}}

.wf-gallery__list{padding-bottom:.5rem}
.wf-gallery__link{border-radius:16px;box-shadow:${TILE_SHADOW};background:${SURF};transition:${SPRING}}
.wf-gallery__link:hover{transform:translateY(-8px);box-shadow:${RISE_SHADOW}}
.wf-gallery__link:focus-visible{outline:3px solid ${INK};box-shadow:0 0 0 7px ${YELLOW}}
.wf-gallery__caption{margin-top:.875rem;font-weight:500}
.wf-gallery--carousel .wf-gallery__list{padding:8px 4px 1rem}
.wf-gallery__placeholder{border:0;border-radius:16px;background:${SURF};box-shadow:${TILE_SHADOW}}
.wf-gallery__nav{border:0;border-radius:14px;background:${SURF};box-shadow:0 5px 0 ${mix(INK, 30, BG)}}
.wf-gallery__nav:hover{background:${YELLOW}}
.wf-lightbox{background:${BG};color:${INK}}
.wf-lightbox::backdrop{background:${mix(BG, 94, "transparent")}}
.wf-lightbox__img{border-radius:16px;box-shadow:12px 14px 0 ${mix(INK, 14, "transparent")}}
.wf-lightbox__btn{border:0;border-radius:14px;background:${SURF};color:${INK};box-shadow:0 4px 0 ${EDGE}}
.wf-lightbox__btn:hover{background:${YELLOW}}
.wf-lightbox__btn:focus-visible{outline:3px solid ${INK}}

.wf-cta--banner{position:relative;isolation:isolate;overflow:clip;background:${BLUE};color:var(--color-on-accent-2)}
.wf-cta--banner::before{content:"";position:absolute;inset:0;z-index:-1;background:${mix(SURF, 28, "transparent")};-webkit-mask:${GRID};mask:${GRID}}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover{background:${CORAL};color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-btn--secondary{--lip:${SURF};background:${SURF};color:${INK};box-shadow:0 5px 0 ${mix(INK, 30, SURF)}}
.wf-cta .wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(1.75rem, 1.2rem + 2.4vw, 3rem));line-height:1.12}
.wf-cta--centered .wf-cta__inner::before{content:"";width:3.5rem;${block("3.5rem", "1.75rem", CORAL)};margin-bottom:-.5rem}

.wf-video__frame{border:0;border-radius:20px;padding:0;box-shadow:0 8px 0 ${EDGE}}
.wf-video__play{border-radius:14px;background:${CORAL};color:var(--color-on-accent-fill);box-shadow:0 5px 0 ${dark(CORAL, 74)}}

.wf-form--split .wf-form__form,.wf-form__form{padding:clamp(1.25rem,3vw,2rem)}
.wf-form__label{font-weight:700}
.wf-form__input{border:2px solid ${EDGE};border-radius:12px;background:${mix(BG, 45, SURF)}}
.wf-form__input:hover{border-color:${BLUE}}
.wf-form__input:focus-visible{outline:3px solid ${INK};outline-offset:2px;box-shadow:none}
.wf-form__form .wf-btn{margin-bottom:.35rem}
.wf-form__status:empty{display:none}
.wf-form__status{padding:.625rem .875rem;border-radius:12px;background:${mix(GREEN, 35, SURF)}}

/* Footer: the dark ground slab the city stands on. */
.wf-footer{background:${INK};color:${BG};border-top:10px solid ${GREEN};--color-accent:var(--color-bg)}
.wf-footer__links a,.wf-footer--columns .wf-footer__text{color:${BG}}
.wf-footer :focus-visible{outline-color:${BG};box-shadow:none}

main.wf-404{background:${BG}}
main.wf-404::before{content:"";${block("7rem", "5rem", CORAL)};margin-bottom:1rem;filter:drop-shadow(12px 14px 0 ${mix(INK, 14, "transparent")})}
main.wf-404 h1{max-width:20ch}
main.wf-404 a{display:inline-block;padding:.8rem 1.6rem;border-radius:14px;background:${CORAL};color:var(--color-on-accent-fill);font-weight:700;text-decoration:none;box-shadow:0 5px 0 ${dark(CORAL, 74)}}
main.wf-404 a:active{transform:translateY(5px);box-shadow:none}

@media (max-width:767px){
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(1.75rem, .5rem + 7vw, 2.75rem))}
.wf-hero--fullbleed:not(.wf-hero--with-image)::after{content:none}
}
`;
