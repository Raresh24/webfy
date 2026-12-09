// Y2K Chrome, ported from the Forme atlas demo (demos/y2k-chrome.html): a sky-blue ground with
// soft glass bubbles, metallic 180deg gradients, chrome headlines (silver/blue gradient text with
// a navy outline and a hard drop), pill gel buttons whose top half carries a white gloss, windows
// with a blue title bar and a pink "close" orb as cards, a glossy orb behind the hero, sparkles
// (four-point stars, SVG masks), and a pressed gel (inset) on :active.
// Colours only through theme variables plus white/black rgba. Raw inks (--color-accent-fill,
// --color-accent-2, --color-x1, --color-x2) are fills, borders, shadows and the orb; the chrome
// headline fill is accent-fill mixed with the surface or the text colour, never lighter than 3:1
// against the ground (large display text), outlined with --color-text. Body text and links use
// --color-text, --color-muted and --color-accent, which packTokens keeps at AA.

const PILL = "999px";
const WIN = "18px"; // the demo's .win radius
const GUT = "clamp(1.25rem,5vw,3rem)";
const BLUE = "var(--color-accent-fill)";
const PINK = "var(--color-accent-2)";
const SILVER = "var(--color-x2)";
const INK = "var(--color-text)";
const SURF = "var(--color-surface)";
const MIX = (a: string, p: number, b: string) => `color-mix(in srgb,${a} ${p}%,${b})`;
const LINE = MIX(INK, 22, "transparent"); // hairline on the glass
const WIN_LINE = MIX(BLUE, 55, SURF); // the demo's #6b86c9 window border
const SOFT = `0 12px 30px ${MIX(BLUE, 25, "transparent")}`; // .win shadow
// Gel: a four-stop metallic gradient with a hard horizon at 50%.
const gel = (c: string) => `linear-gradient(180deg,${MIX(c, 80, SURF)} 0%,${c} 48%,${MIX(c, 82, INK)} 52%,${MIX(c, 88, SURF)} 100%)`;
const GLOSS = "linear-gradient(180deg,rgba(255,255,255,.34) 0,rgba(255,255,255,.06) 30%,transparent 36%)";
const GEL_BLUE = `${GLOSS},${gel(MIX(BLUE, 82, INK))}`;
const GEL_PINK = `${GLOSS},${gel(PINK)}`;
const GEL_SILVER = `${GLOSS},linear-gradient(180deg,${MIX(SURF, 90, SILVER)},${SILVER} 50%,${MIX(SILVER, 80, INK)} 52%,${MIX(SILVER, 85, SURF)})`;
const BAR = `linear-gradient(180deg,${MIX(BLUE, 55, SURF)},${BLUE} 55%,${MIX(BLUE, 80, INK)})`; // the demo's window title bar
const INSET = "inset 0 2px 0 rgba(255,255,255,.9)";
const BTN_SHADOW = `${INSET},0 6px 14px ${MIX(BLUE, 40, "transparent")}`;
const PRESSED = "inset 0 3px 6px rgba(0,0,0,.4)";
const MOVE = "transform .12s var(--ease),filter .12s,box-shadow var(--dur) var(--ease),background-color var(--dur) var(--ease),border-color var(--dur) var(--ease),color var(--dur) var(--ease)";
const H = "font-family:var(--font-heading);font-weight:var(--heading-weight);letter-spacing:.02em";
const MUTED = "var(--color-muted)";
const STAR = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cpath d='M50 0 62 38 100 50 62 62 50 100 38 62 0 50 38 38Z'/%3E%3C/svg%3E")`;
// The chrome text fill: sky-blue top, a navy horizon at 50%, light-blue bottom (>= 3:1 on the ground).
const CHROME = `linear-gradient(180deg,${MIX(BLUE, 92, SURF)} 0%,${BLUE} 40%,${MIX(INK, 75, BLUE)} 50%,${MIX(BLUE, 94, SURF)} 54%,${MIX(BLUE, 92, SURF)} 100%)`;
const CHROME_TXT = `background-image:${CHROME};-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;-webkit-text-stroke:1px ${INK};filter:drop-shadow(0 2px 0 ${INK}) drop-shadow(0 5px 7px ${MIX(BLUE, 40, "transparent")})`;
const CHROME_OFF = "-webkit-text-fill-color:currentColor;background-image:none;-webkit-background-clip:border-box;background-clip:border-box;-webkit-text-stroke:0;filter:none";

/** Window-like plates: the demo's .win (soft white, blue hairline, 18px radius, blue glow) with a title bar. */
const WINDOWS = [".wf-cards__item", ".wf-testimonials__item"].join(",");
const GLASS = [".wf-form__inner", ".wf-video__inner", ".wf-footer__inner", "main.wf-404"].join(",");
const TITLES = [
  ".wf-hero__title",
  ".wf-text__heading",
  ".wf-text-image__heading",
  ".wf-cards__heading",
  ".wf-gallery__heading",
  ".wf-testimonials__heading",
  ".wf-video__heading",
  ".wf-form__heading",
  ".wf-cta__heading",
  "main.wf-404 h1",
].join(",");
const TITLES_OFF = [
  ".wf-hero--fullbleed.wf-hero--with-image .wf-hero__title",
  ".wf-cta--banner .wf-cta__heading",
].join(",");

export const CSS = `
body{font-size:1.0625rem;line-height:1.6;overflow-x:clip;background:linear-gradient(180deg,${MIX("var(--color-x1)", 38, "var(--color-bg)")},var(--color-bg) 40%,${MIX(PINK, 9, "var(--color-bg)")}) fixed}
/* Bubbles: glass spheres with a white highlight, fixed behind the content. */
body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:.55;background:
radial-gradient(circle at 34% 30%,rgba(255,255,255,.9) 0 7%,${MIX("var(--color-x1)", 38, "transparent")} 8% 62%,${MIX(BLUE, 30, "transparent")} 100%) 6% 18% / clamp(5rem,12vmax,9rem) clamp(5rem,12vmax,9rem) no-repeat,
radial-gradient(circle at 34% 30%,rgba(255,255,255,.9) 0 7%,${MIX(PINK, 22, "transparent")} 8% 62%,${MIX(PINK, 34, "transparent")} 100%) 94% 42% / clamp(3.5rem,8vmax,6rem) clamp(3.5rem,8vmax,6rem) no-repeat,
radial-gradient(circle at 34% 30%,rgba(255,255,255,.9) 0 7%,${MIX("var(--color-x1)", 38, "transparent")} 8% 62%,${MIX(BLUE, 30, "transparent")} 100%) 82% 92% / clamp(6rem,16vmax,12rem) clamp(6rem,16vmax,12rem) no-repeat,
radial-gradient(circle at 34% 30%,rgba(255,255,255,.9) 0 7%,${MIX("var(--color-x1)", 30, "transparent")} 8% 62%,${MIX(BLUE, 24, "transparent")} 100%) 12% 78% / clamp(3rem,7vmax,5rem) clamp(3rem,7vmax,5rem) no-repeat}
h1,h2,h3{${H};line-height:1.15;overflow-wrap:anywhere}
:focus-visible{outline:2px solid var(--color-accent);outline-offset:3px}
::selection{background:${BLUE};color:var(--color-on-accent-fill)}
.wf-bg-surface{background:rgba(255,255,255,.55)}
.wf-bg-accent-soft{--color-muted:var(--color-text);--color-accent:var(--color-text);background:var(--color-accent-soft)}
.wf-prose a{color:var(--color-accent);text-decoration:underline;text-underline-offset:.22em}
.wf-prose a:hover{color:var(--color-text)}
.wf-prose strong{font-weight:700;color:var(--color-text)}

/* Chrome headlines (the demo's .chrome). */
${TITLES}{${CHROME_TXT}}
${TITLES_OFF}{${CHROME_OFF}}
.wf-cta--banner .wf-cta__heading{color:var(--color-on-accent-fill)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__title{color:var(--color-on-scrim)}

/* Sparkle badge: a four-point star in front of the eyebrow. */
.wf-eyebrow{display:inline-flex;align-items:center;gap:.5rem;width:fit-content;max-width:100%;padding:.3125rem .875rem;border:1px solid ${LINE};border-radius:${PILL};background:linear-gradient(180deg,${SURF},${MIX(BLUE, 12, SURF)});color:var(--color-text);font-family:var(--font-body);font-size:.8125rem;font-weight:700;letter-spacing:.06em;line-height:1.3;box-shadow:${INSET}}
.wf-eyebrow::before{content:"";flex:none;width:.875rem;height:.875rem;background:linear-gradient(135deg,${PINK},${BLUE});-webkit-mask:${STAR} center/contain no-repeat;mask:${STAR} center/contain no-repeat}

/* Gel buttons: pill, metallic gradient, white gloss on the top half, pressed gel = inset. */
.wf-btn{min-height:3rem;padding:.75rem 1.625rem;border:1px solid ${MIX(BLUE, 85, INK)};border-radius:${PILL};font-family:var(--font-body);font-weight:700;font-size:1rem;text-shadow:0 -1px 0 ${MIX(BLUE, 55, INK)};transition:${MOVE}}
.wf-btn:hover,.wf-btn:focus-visible{filter:brightness(1.1)}
.wf-btn:active{transform:translateY(2px);filter:none}
.wf-btn--primary,.wf-btn--primary:hover,.wf-btn--primary:focus-visible,.wf-btn--primary:active{background:${GEL_BLUE};color:var(--color-on-accent-fill)}
.wf-btn--primary,.wf-btn--primary:hover,.wf-btn--primary:focus-visible{box-shadow:${BTN_SHADOW}}
.wf-btn--secondary,.wf-btn--secondary:hover,.wf-btn--secondary:focus-visible,.wf-btn--secondary:active{background:${GEL_SILVER};border-color:${MIX(SILVER, 60, INK)};color:var(--color-text);text-shadow:0 1px 0 rgba(255,255,255,.7)}
.wf-btn--secondary,.wf-btn--secondary:hover,.wf-btn--secondary:focus-visible{box-shadow:${INSET},0 6px 14px ${MIX(INK, 18, "transparent")}}
.wf-btn--primary:active,.wf-btn--secondary:active{box-shadow:${PRESSED};background-image:${gel(MIX(BLUE, 82, INK))}}
.wf-btn--secondary:active{background-image:linear-gradient(180deg,${MIX(SILVER, 85, INK)},${SILVER})}
.wf-btn:focus-visible{outline:2px solid var(--color-text);outline-offset:3px}

/* Navbar: the demo's .bar (white-to-sky gradient, hairline, white inset line). */
.wf-navbar{background:linear-gradient(180deg,${SURF},${MIX(BLUE, 14, SURF)});border-bottom:1px solid ${WIN_LINE};box-shadow:inset 0 -2px 0 rgba(255,255,255,.95)}
.wf-navbar__inner{min-height:3.5rem}
.wf-navbar__brand{${H};font-size:1.0625rem;color:var(--color-text)}
.wf-navbar__links{gap:.25rem}
.wf-navbar__links a,.wf-navbar--centered .wf-navbar__links a{margin:0;padding:.4375rem 1rem;border:1px solid transparent;border-radius:${PILL};color:var(--color-text);font-size:.9375rem;font-weight:600;text-decoration:none;transition:${MOVE}}
.wf-navbar__links a:hover{border-color:${WIN_LINE};background:linear-gradient(180deg,${SURF},${MIX(BLUE, 22, SURF)});box-shadow:${INSET};color:var(--color-text);text-decoration:none}
.wf-navbar__links a[aria-current="page"]{border-color:${MIX(BLUE, 85, INK)};background:${GEL_BLUE};color:var(--color-on-accent-fill);box-shadow:${INSET};text-shadow:0 -1px 0 ${MIX(BLUE, 55, INK)};text-decoration:none}
.wf-navbar__toggle{min-height:2.75rem;padding:.5rem 1.125rem;border:1px solid ${MIX(SILVER, 60, INK)};border-radius:${PILL};background:${GEL_SILVER};color:var(--color-text);font-weight:700;box-shadow:${INSET};transition:${MOVE}}
.wf-navbar__menu[open] .wf-navbar__toggle{box-shadow:${PRESSED}}
.wf-navbar__panel{padding:.75rem 1.25rem 1.25rem;background:${SURF};border:1px solid ${WIN_LINE};border-top:0;border-radius:0 0 ${WIN} ${WIN};box-shadow:${SOFT}}
.wf-navbar__panel-links a{${H};padding:.875rem .25rem;border-bottom:1px solid ${WIN_LINE};color:var(--color-text);font-size:1.125rem}
.wf-navbar__panel-links a[aria-current="page"]{color:var(--color-accent)}
.wf-navbar__panel .wf-btn{margin-top:.25rem}
.wf-navbar__panel :focus-visible{outline-color:var(--color-text)}
@media (min-width:768px){
.wf-navbar__cta{min-height:2.5rem;padding:.4375rem 1.25rem;font-size:.9375rem}
}

/* Hero: a glossy orb behind the copy, sparkles in the corners. */
.wf-hero{position:relative;overflow:clip}
.wf-hero__inner,.wf-hero__content{position:relative;z-index:1}
.wf-hero::before{content:"";position:absolute;z-index:0;pointer-events:none;width:min(62vmin,28rem);aspect-ratio:1;top:50%;right:clamp(-4rem,-4vw,0rem);border-radius:50%;transform:translateY(-50%);opacity:.5;background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.95) 0 6%,${MIX("var(--color-x1)", 45, SURF)} 14%,var(--color-x1) 38%,${MIX(BLUE, 45, SURF)} 100%);box-shadow:inset -14px -20px 40px ${MIX(BLUE, 40, "transparent")},0 30px 60px ${MIX(BLUE, 30, "transparent")};animation:wf-y2k-float 6s ease-in-out infinite alternate}
@keyframes wf-y2k-float{to{transform:translateY(calc(-50% - 18px)) rotate(8deg)}}
.wf-hero::after{content:"";position:absolute;z-index:0;pointer-events:none;width:2.25rem;height:2.25rem;top:14%;left:7%;background:linear-gradient(135deg,var(--color-surface),var(--color-x1) 50%,${PINK});-webkit-mask:${STAR} center/contain no-repeat;mask:${STAR} center/contain no-repeat;filter:drop-shadow(0 0 4px rgba(255,255,255,.9))}
.wf-hero--centered::before{right:auto;left:50%;transform:translate(-50%,-50%);animation-name:wf-y2k-float-c}
@keyframes wf-y2k-float-c{to{transform:translate(-50%,calc(-50% - 18px)) rotate(8deg)}}
.wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2rem, .9rem + 4.8vw, 5rem));line-height:1.15}
.wf-hero__eyebrow{margin-bottom:0}
.wf-hero__content>.wf-hero__eyebrow+.wf-hero__title{margin-top:1.25rem}
.wf-hero__subtitle{color:${MIX(MUTED, 45, INK)};font-size:1.125rem;line-height:1.6}
.wf-hero__actions{gap:.75rem;margin-top:1.75rem}
.wf-hero__img,.wf-hero__art{border:1px solid ${WIN_LINE};border-radius:${WIN};box-shadow:${SOFT}}
.wf-hero__art{background:${SURF}}
.wf-hero__shape--a{background:${MIX("var(--color-x1)", 55, SURF)}}
.wf-hero__shape--a::before{background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.95) 0 8%,var(--color-x1) 28%,${BLUE} 100%)}
.wf-hero__shape--b{background:${gel(PINK)}}
.wf-hero__shape--c::before{background:${MIX("var(--color-x1)", 50, SURF)}}
.wf-hero__shape--c::after{background:${gel(SILVER)}}
.wf-hero__shape--d::before{background:${gel(BLUE)}}
.wf-hero--centered .wf-hero__subtitle,.wf-hero--fullbleed .wf-hero__subtitle{max-width:38rem}
.wf-hero--fullbleed{align-items:center;min-height:min(86vh,46rem);background:transparent;color:var(--color-text)}
.wf-hero--fullbleed .wf-hero__content{max-width:56rem}
.wf-hero--fullbleed .wf-eyebrow{color:var(--color-text)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--primary{background:${GEL_BLUE};color:var(--color-on-accent-fill)}
.wf-hero--fullbleed:not(.wf-hero--with-image) .wf-btn--secondary{background:${GEL_SILVER};color:var(--color-text)}
/* With an image: dark scrim, white type, no orb, light rings. */
.wf-hero--fullbleed.wf-hero--with-image{background:var(--color-bg);color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image::before{display:none}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__title{color:var(--color-on-scrim);text-shadow:0 2px 0 ${MIX(INK, 80, "transparent")},0 4px 18px rgba(0,0,0,.5)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__subtitle{color:var(--color-on-scrim)}
.wf-hero--fullbleed.wf-hero--with-image .wf-hero__media::after{background:linear-gradient(to top,var(--color-scrim),transparent 70%),linear-gradient(rgba(0,0,0,.3),rgba(0,0,0,.3))}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--primary,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--primary:hover,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--primary:focus-visible,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--primary:active{background-color:${BLUE};color:var(--color-on-accent-fill)}
.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary:hover,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary:focus-visible,.wf-hero--fullbleed.wf-hero--with-image .wf-btn--secondary:active{color:var(--color-text)}
.wf-hero--fullbleed.wf-hero--with-image :focus-visible{outline-color:var(--color-on-scrim)}
.wf-hero--editorial .wf-hero__masthead{border-top-color:${WIN_LINE}}
.wf-hero--editorial .wf-hero__title{font-size:calc(var(--heading-scale) * clamp(2.25rem, 1rem + 4.6vw, 4.75rem));line-height:1.15}
.wf-hero--editorial .wf-hero__deck>*+*{border-left-color:${WIN_LINE}}
.wf-hero--editorial .wf-hero__deck>:only-child.wf-hero__subtitle{column-rule-color:${WIN_LINE}}
.wf-hero__caption{color:${MUTED}}
@media (max-width:899px){
.wf-hero::before{opacity:.45;width:min(70vw,16rem);top:auto;bottom:-3rem;transform:none;animation:none}
.wf-hero--centered::before{transform:translateX(-50%);animation:none}
}

/* Section headings and intros. */
.wf-text__heading,.wf-text-image__heading,.wf-cards__heading,.wf-gallery__heading,.wf-testimonials__heading,.wf-video__heading,.wf-form__heading,.wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(1.625rem, 1rem + 2.4vw, 3rem));line-height:1.2;overflow-wrap:anywhere}
.wf-cards__intro,.wf-gallery__intro,.wf-video__text,.wf-form__intro,.wf-cta__text{color:${MUTED}}
.wf-cards__head,.wf-gallery__head{margin-bottom:clamp(1.75rem,4vw,2.75rem)}
.wf-text__body{color:var(--color-text)}
.wf-text__body--editorial>p:first-child::first-letter{${H};background-image:${CHROME};-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;-webkit-text-stroke:1px ${INK};font-size:3.4em;line-height:.9}
.wf-text__body--editorial{column-rule-color:${WIN_LINE}}
.wf-text-image__img,.wf-text-image__art{border:1px solid ${WIN_LINE};border-radius:${WIN};box-shadow:${SOFT}}
.wf-text-image__art{background:${SURF}}
.wf-text-image__shape--a{background:${gel(BLUE)}}
.wf-text-image__shape--b{background:${gel(PINK)}}
.wf-text-image__shape--c{background:${MIX("var(--color-x1)", 70, SURF)}}
.wf-text-image__body{color:var(--color-text)}

/* Windows: blue title bar (::after, absolute) with a pink close orb; the body is a white plate. */
${WINDOWS},.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item{border-radius:${WIN}}
${WINDOWS}{position:relative;overflow:hidden;background:${SURF};border:1px solid ${WIN_LINE};border-radius:${WIN};box-shadow:${SOFT};transition:transform var(--dur) var(--ease),box-shadow var(--dur) var(--ease)}
${WINDOWS.split(",").map((s) => `${s}::after`).join(",")}{content:"";position:absolute;top:0;left:0;right:0;height:1.625rem;background:radial-gradient(circle at 38% 32%,rgba(255,255,255,.9) 0 12%,transparent 15%) right .625rem center / .875rem .875rem no-repeat,radial-gradient(circle closest-side,${PINK} 0 62%,${MIX(PINK, 60, INK)} 92%,transparent 100%) right .625rem center / .875rem .875rem no-repeat,${BAR};border-bottom:1px solid ${MIX(BLUE, 70, INK)}}
${WINDOWS.split(",").map((s) => `${s}:hover`).join(",")}{transform:translateY(-3px);box-shadow:0 16px 36px ${MIX(BLUE, 32, "transparent")}}
.wf-cards__list{gap:clamp(1rem,2vw,1.25rem)}
.wf-cards__item,.wf-cards--grid .wf-cards__item,.wf-cards--boxed .wf-cards__item{padding:calc(1.625rem + 1.125rem) 1.25rem 1.375rem}
.wf-cards__title{font-size:calc(var(--heading-scale) * 1.125rem);line-height:1.3;overflow-wrap:anywhere;letter-spacing:.01em}
.wf-cards__text{color:${MUTED}}
.wf-cards__img,.wf-cards--grid .wf-cards__img{aspect-ratio:4/3;margin:0 0 1.125rem;border-radius:calc(${WIN} - 6px);background:var(--color-bg)}
.wf-cards--boxed .wf-cards__img{width:calc(100% + 2.5rem);max-width:none;margin:-1.125rem -1.25rem 1.125rem;border-radius:0}
.wf-cards__link{align-self:flex-start;color:var(--color-accent);font-weight:700;text-decoration:none}
.wf-cards__link::after{content:" \\2192"}
.wf-cards__link:hover{color:var(--color-text);text-decoration:underline}
.wf-cards--numbered .wf-cards__item{padding-left:1.25rem}
.wf-cards--numbered .wf-cards__item::before{position:static;width:2.5rem;height:2.5rem;margin-bottom:1rem;border:1px solid ${MIX(BLUE, 85, INK)};background:${GEL_BLUE};color:var(--color-on-accent-fill);font-size:1rem;text-shadow:0 -1px 0 ${MIX(BLUE, 55, INK)};box-shadow:${BTN_SHADOW}}

/* Testimonials: the same window, silver bar. */
.wf-testimonials__list{gap:clamp(1rem,2vw,1.25rem)}
.wf-testimonials__item,.wf-testimonials--grid .wf-testimonials__item{padding:calc(1.625rem + 1.125rem) 1.25rem 1.375rem;border-left:1px solid ${WIN_LINE}}
.wf-testimonials__item::after{background:radial-gradient(circle at 38% 32%,rgba(255,255,255,.9) 0 12%,transparent 15%) right .625rem center / .875rem .875rem no-repeat,radial-gradient(circle closest-side,${PINK} 0 62%,${MIX(PINK, 60, INK)} 92%,transparent 100%) right .625rem center / .875rem .875rem no-repeat,linear-gradient(180deg,${SURF},${SILVER} 55%,${MIX(SILVER, 80, INK)});border-bottom-color:${MIX(SILVER, 60, INK)}}
.wf-testimonials__quote{font-size:calc(var(--heading-scale) * 1.0625rem);line-height:1.55;letter-spacing:0}
.wf-testimonials__avatar{box-shadow:0 0 0 3px ${SURF},0 0 0 4px ${WIN_LINE}}
.wf-testimonials__name{font-weight:700}
.wf-testimonials__role{color:${MUTED}}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{padding-inline:clamp(1.25rem,4vw,2.25rem);padding-bottom:clamp(1.5rem,4vw,2.25rem)}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-size:calc(var(--heading-scale) * clamp(1.25rem, 1rem + 1.4vw, 1.875rem));line-height:1.4}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{background:${CHROME};-webkit-background-clip:text;background-clip:text;color:transparent;width:fit-content;height:.55em}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding-top:calc(1.625rem + 1.125rem);border-top:1px solid ${WIN_LINE}}

/* Gallery: pictures in glossy frames. Rings sit outside the link. */
.wf-gallery--grid .wf-gallery__list,.wf-gallery--carousel .wf-gallery__list{gap:clamp(.75rem,2vw,1.125rem)}
.wf-gallery--masonry .wf-gallery__list{column-gap:clamp(.75rem,2vw,1.125rem)}
.wf-gallery--masonry .wf-gallery__item{margin-bottom:clamp(.75rem,2vw,1.125rem)}
.wf-gallery__link{border:1px solid ${WIN_LINE};border-radius:${WIN};box-shadow:${INSET},${SOFT};transition:transform var(--dur) var(--ease),box-shadow var(--dur) var(--ease)}
.wf-gallery__link:hover{transform:translateY(-3px)}
.wf-gallery__link:focus-visible{outline:2px solid var(--color-accent);outline-offset:3px}
.wf-gallery__img{transition:transform var(--dur) var(--ease)}
.wf-gallery__link:hover .wf-gallery__img{transform:scale(1.03)}
.wf-gallery__caption{margin-top:.625rem;color:${MUTED};font-size:.9375rem}
.wf-gallery__placeholder{border:1px dashed ${WIN_LINE};border-radius:${WIN};background:rgba(255,255,255,.55)}
.wf-gallery--carousel .wf-gallery__list{padding-bottom:1.5rem}
.wf-gallery__nav{width:3rem;height:3rem;border:1px solid ${MIX(SILVER, 60, INK)};background:${GEL_SILVER};color:var(--color-text);box-shadow:${INSET},0 4px 10px ${MIX(INK, 18, "transparent")};transition:${MOVE}}
.wf-gallery__nav:hover{filter:brightness(1.08)}
.wf-gallery__nav:active{transform:translateY(2px);box-shadow:${PRESSED}}
.wf-gallery__nav:focus-visible{outline:2px solid var(--color-text);outline-offset:3px}
.wf-lightbox{background:${MIX("var(--color-bg)", 95, "transparent")};color:var(--color-text)}
.wf-lightbox::backdrop{background:${MIX(INK, 55, "transparent")}}
.wf-lightbox__img{border:1px solid ${WIN_LINE};border-radius:${WIN};box-shadow:${SOFT}}
.wf-lightbox__caption{color:var(--color-text)}
.wf-lightbox__count{color:${MUTED};opacity:1}
.wf-lightbox__btn{width:3rem;height:3rem;border:1px solid ${MIX(SILVER, 60, INK)};background:${GEL_SILVER};color:var(--color-text);font-size:1.5rem;box-shadow:${INSET};transition:${MOVE}}
.wf-lightbox__btn:hover{filter:brightness(1.08)}
.wf-lightbox__btn:active{transform:translateY(2px);box-shadow:${PRESSED}}
.wf-lightbox__btn:focus-visible{outline:2px solid var(--color-text);outline-offset:3px}

/* CTA: the banner is a big blue gel slab with white type; the others float on the bubbles. */
.wf-cta--banner{padding-block:var(--space-section);background:transparent;color:var(--color-on-accent-fill)}
.wf-cta--banner .wf-cta__inner{width:calc(100% - 2 * ${GUT});max-width:68rem;padding:clamp(2rem,5vw,3.5rem) clamp(1.25rem,4vw,3rem);border:1px solid ${MIX(BLUE, 85, INK)};border-radius:${WIN};background:linear-gradient(180deg,rgba(255,255,255,.12) 0,transparent 40%),${gel(MIX(BLUE, 82, INK))};box-shadow:${INSET},0 20px 50px ${MIX(BLUE, 35, "transparent")}}
.wf-cta--banner .wf-cta__heading{color:var(--color-on-accent-fill);text-shadow:0 2px 0 ${MIX(BLUE, 40, INK)}}
.wf-cta--banner .wf-cta__text{color:inherit;font-weight:500}
.wf-cta--banner .wf-btn--primary,.wf-cta--banner .wf-btn--primary:hover,.wf-cta--banner .wf-btn--primary:focus-visible{background:${GLOSS},${gel(SURF)};border-color:${WIN_LINE};color:var(--color-text);text-shadow:none}
.wf-cta--banner .wf-btn--primary:active{background-image:linear-gradient(180deg,${MIX(SURF, 90, INK)},${SURF})}
.wf-cta--banner .wf-btn--secondary,.wf-cta--banner .wf-btn--secondary:hover,.wf-cta--banner .wf-btn--secondary:focus-visible{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.7);color:var(--color-on-accent-fill);text-shadow:0 -1px 0 ${MIX(BLUE, 55, INK)};box-shadow:${INSET}}
.wf-cta--banner .wf-btn:focus-visible{outline-color:var(--color-on-accent-fill)}
.wf-cta--split .wf-cta__inner,.wf-cta--centered .wf-cta__inner{padding:clamp(1.5rem,4vw,2.5rem) clamp(1.25rem,4vw,2.5rem)}

/* Video: a window frame with a gel play button. */
.wf-video__frame{border:1px solid ${WIN_LINE};border-radius:${WIN};background:${SURF};box-shadow:${SOFT}}
.wf-video__inner{padding:clamp(1.25rem,3vw,2rem)}
.wf-video__head{margin-bottom:clamp(1.25rem,3vw,2rem)}
.wf-video__play{width:4.5rem;height:4.5rem;border:1px solid ${MIX(BLUE, 85, INK)};background:${GEL_BLUE};color:var(--color-on-accent-fill);box-shadow:${BTN_SHADOW};transition:${MOVE}}
.wf-video__frame:hover .wf-video__play{filter:brightness(1.1)}
.wf-video__note{color:${MUTED}}
.wf-video__poster ~ .wf-video__preview .wf-video__note{color:var(--color-on-scrim)}

/* Form: a glass plate; fields are inset wells; the status is a gel pill, hidden when empty. */
${GLASS}{background:${MIX(SURF, 88, "transparent")};border:1px solid ${WIN_LINE};border-radius:${WIN};box-shadow:${INSET},${SOFT}}
.wf-form__inner{padding:clamp(1.5rem,4vw,2.5rem)}
.wf-form__label{color:var(--color-text);font-size:.9375rem;font-weight:700}
.wf-form__input{min-height:3rem;padding:.75rem 1rem;border:1px solid ${WIN_LINE};border-radius:14px;background:${SURF};color:var(--color-text);box-shadow:inset 0 2px 4px ${MIX(INK, 14, "transparent")};transition:${MOVE}}
.wf-form__textarea{min-height:8.5rem}
.wf-form__input::placeholder{color:${MUTED}}
.wf-form__input:hover{border-color:var(--color-accent)}
.wf-form__input:focus-visible{outline:2px solid var(--color-accent);outline-offset:2px;border-color:var(--color-accent)}
.wf-form__form .wf-btn:focus-visible{outline:2px solid var(--color-text);outline-offset:3px}
.wf-form__form .wf-btn:disabled{opacity:.7;transform:none}
.wf-form__status:empty{display:none}
.wf-form__status:not(:empty){display:inline-flex;align-items:center;gap:.5rem;width:fit-content;padding:.5rem 1rem;border:1px solid ${WIN_LINE};border-radius:${PILL};background:${SURF};box-shadow:${INSET};color:var(--color-text);font-weight:600}
.wf-form__status:not(:empty)::before{content:"";flex:none;width:.875rem;height:.875rem;background:linear-gradient(135deg,${PINK},${BLUE});-webkit-mask:${STAR} center/contain no-repeat;mask:${STAR} center/contain no-repeat}

/* Footer: a glass strip at the bottom. */
.wf-footer{padding-block:clamp(1.5rem,4vw,2.5rem) clamp(1.25rem,3vw,2rem);background:transparent;color:${MUTED}}
.wf-footer__inner{padding:clamp(1.25rem,3vw,1.75rem) clamp(1.25rem,4vw,2.25rem)}
.wf-footer__links a{padding:.25rem 0;color:var(--color-text);font-weight:600;text-decoration:none}
.wf-footer__links a:hover,.wf-footer__links a[aria-current="page"]{color:var(--color-accent);text-decoration:underline}
.wf-footer--columns .wf-footer__inner{padding:clamp(1.75rem,4vw,2.5rem)}
.wf-footer--columns .wf-footer__text{${H}}

/* The 404 and form-sent CSS comes after the pack, hence main.wf-404: a centred glass window. */
main.wf-404{width:calc(100% - 2 * ${GUT});max-width:46rem;min-height:0;margin:auto;padding:clamp(1.75rem,4vw,3rem) clamp(1.25rem,4vw,2.5rem);gap:1.5rem}
main.wf-404 h1{font-size:clamp(2.25rem,1.2rem + 4vw,4.25rem);line-height:1.15}
main.wf-404 a{display:inline-flex;align-items:center;min-height:3rem;padding:.75rem 1.625rem;border:1px solid ${MIX(BLUE, 85, INK)};border-radius:${PILL};background:${GEL_BLUE};color:var(--color-on-accent-fill);font-weight:700;text-decoration:none;text-shadow:0 -1px 0 ${MIX(BLUE, 55, INK)};box-shadow:${BTN_SHADOW};transition:${MOVE}}
main.wf-404 a:hover,main.wf-404 a:focus-visible{filter:brightness(1.1)}
main.wf-404 a:active{transform:translateY(2px);box-shadow:${PRESSED}}
main.wf-404 a:focus-visible{outline:2px solid var(--color-text);outline-offset:3px}
`;
