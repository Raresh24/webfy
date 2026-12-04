export const GALLERY_CSS = `
.wf-gallery{padding-block:var(--space-section)}
.wf-gallery__head{max-width:40rem;margin-bottom:clamp(2rem,5vw,3.5rem)}
.wf-gallery__heading{font-size:calc(var(--heading-scale) * clamp(1.875rem, 1.3rem + 2.2vw, 3rem));line-height:1.1}
.wf-gallery__intro{margin-top:1rem;color:var(--color-muted);font-size:1.125rem;line-height:1.6;text-wrap:pretty}
.wf-gallery__list{margin:0;padding:0;list-style:none}
.wf-gallery__item{min-width:0;margin:0}
.wf-gallery__link{display:block;overflow:hidden;border-radius:var(--radius);background:var(--color-surface);cursor:zoom-in}
.wf-gallery__link:focus-visible{outline:3px solid var(--color-accent);outline-offset:3px}
.wf-gallery__img{display:block;width:100%;height:auto}
.wf-gallery__caption{margin-top:.5rem;color:var(--color-muted);font-size:.9375rem;line-height:1.45;text-wrap:pretty}
.wf-gallery__placeholder{aspect-ratio:4/3;border:1px dashed var(--color-border);border-radius:var(--radius);background:var(--color-surface)}
.wf-gallery--grid .wf-gallery__list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(.75rem,2vw,1.5rem)}
.wf-gallery--grid .wf-gallery__img{aspect-ratio:4/3;object-fit:cover}
.wf-gallery--masonry .wf-gallery__list{columns:2;column-gap:clamp(.75rem,2vw,1.5rem)}
.wf-gallery--masonry .wf-gallery__item{break-inside:avoid;margin-bottom:clamp(.75rem,2vw,1.5rem)}
.wf-gallery__carousel{position:relative}
.wf-gallery--carousel .wf-gallery__list{display:flex;gap:clamp(.75rem,2vw,1.5rem);overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding-inline:0;overscroll-behavior-x:contain;padding-bottom:.5rem}
.wf-gallery--carousel .wf-gallery__item{flex:0 0 80%;scroll-snap-align:start}
.wf-gallery--carousel .wf-gallery__img{aspect-ratio:4/3;object-fit:cover}
.wf-gallery__nav{position:absolute;top:calc(50% - 1.5rem);display:grid;place-items:center;width:2.75rem;height:2.75rem;padding:0;border:1px solid var(--color-border);border-radius:50%;background:var(--color-bg);color:var(--color-text);font-size:1.5rem;line-height:1;cursor:pointer}
.wf-gallery__nav[hidden]{display:none}
.wf-gallery__nav:hover{background:var(--color-surface)}
.wf-gallery__nav:focus-visible{outline:3px solid var(--color-accent);outline-offset:2px}
.wf-gallery__nav--prev{left:.5rem}
.wf-gallery__nav--next{right:.5rem}
.wf-lightbox{width:100vw;max-width:none;height:100dvh;max-height:none;margin:0;padding:0;border:0;background:var(--color-scrim);color:var(--color-on-scrim)}
.wf-lightbox[open]{display:grid;grid-template-rows:minmax(0,1fr) auto;justify-items:center}
.wf-lightbox::backdrop{background:var(--color-scrim)}
.wf-lightbox__figure{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.75rem;min-height:0;max-width:100%;margin:0;padding:3.5rem 1rem 0}
.wf-lightbox__img{display:block;max-width:100%;max-height:calc(100dvh - 9rem);object-fit:contain}
.wf-lightbox__caption{max-width:40rem;font-size:1rem;line-height:1.5;text-align:center}
.wf-lightbox__count{margin:0;padding:.75rem 1rem 1.25rem;font-size:.9375rem;font-variant-numeric:tabular-nums;opacity:.85}
.wf-lightbox__btn{position:absolute;display:grid;place-items:center;width:2.75rem;height:2.75rem;padding:0;border:1px solid var(--color-on-scrim);border-radius:50%;background:var(--color-scrim);color:var(--color-on-scrim);font-size:1.75rem;line-height:1;cursor:pointer}
.wf-lightbox__btn:hover{background:var(--color-accent)}
.wf-lightbox__btn:focus-visible{outline:3px solid var(--color-on-scrim);outline-offset:2px}
.wf-lightbox__prev{bottom:.75rem;left:1rem}
.wf-lightbox__next{bottom:.75rem;right:1rem}
.wf-lightbox__close{top:.75rem;right:.75rem}
@media (min-width:560px){
.wf-gallery--carousel .wf-gallery__item{flex-basis:46%}
}
@media (min-width:900px){
.wf-gallery--grid .wf-gallery__list{grid-template-columns:repeat(3,minmax(0,1fr))}
.wf-gallery--masonry .wf-gallery__list{columns:3}
.wf-gallery--carousel .wf-gallery__item{flex-basis:36%}
.wf-lightbox__prev,.wf-lightbox__next{top:calc(50% - 1.375rem);bottom:auto}
}
`;
