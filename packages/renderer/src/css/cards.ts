export const CARDS_CSS = `
.wf-cards{padding-block:var(--space-section)}
.wf-cards__head{max-width:40rem;margin-bottom:clamp(2rem,5vw,3.5rem)}
.wf-cards__heading{font-size:calc(var(--heading-scale) * clamp(1.875rem, 1.3rem + 2.2vw, 3rem));line-height:1.1}
.wf-cards__intro{margin-top:1rem;color:var(--color-muted);font-size:1.125rem;line-height:1.6;text-wrap:pretty}
.wf-cards__list{display:grid;gap:clamp(1.5rem,3vw,2.25rem);margin:0;padding:0;list-style:none}
.wf-cards__item{display:flex;flex-direction:column;min-width:0}
.wf-cards__img{width:100%;aspect-ratio:3/2;margin-bottom:1.25rem;object-fit:cover;border-radius:var(--radius);background:var(--color-surface)}
.wf-cards__title{font-size:calc(var(--heading-scale) * 1.375rem);line-height:1.2}
.wf-cards__text{margin-top:.625rem;color:var(--color-muted);line-height:1.6;text-wrap:pretty}
.wf-cards__link{display:inline-block;margin-top:1rem;color:var(--color-accent);font-weight:600;text-underline-offset:.2em}
.wf-cards__link:hover{text-decoration-thickness:2px}
.wf-cards--grid .wf-cards__item{padding-top:1.25rem;border-top:2px solid var(--color-text)}
.wf-cards--grid .wf-cards__img{margin-top:-.25rem}
.wf-cards--boxed .wf-cards__item{padding:clamp(1.25rem,3vw,1.75rem);border:1px solid var(--color-border);border-radius:var(--radius);background:var(--color-surface)}
.wf-cards--boxed .wf-cards__img{width:calc(100% + clamp(2.5rem,6vw,3.5rem));max-width:none;margin:calc(-1 * clamp(1.25rem,3vw,1.75rem)) calc(-1 * clamp(1.25rem,3vw,1.75rem)) 1.25rem;border-radius:var(--radius) var(--radius) 0 0}
.wf-cards--numbered .wf-cards__list{counter-reset:wf-card}
.wf-cards--numbered .wf-cards__item{position:relative;padding-left:3.75rem;counter-increment:wf-card}
.wf-cards--numbered .wf-cards__item::before{content:counter(wf-card);position:absolute;top:0;left:0;display:grid;place-items:center;width:2.5rem;height:2.5rem;border-radius:50%;background:var(--color-accent);color:var(--color-on-accent);font-family:var(--font-heading);font-weight:var(--heading-weight);line-height:1}
@media (min-width:720px){
.wf-cards__list{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (min-width:900px){
.wf-cards__list{grid-template-columns:repeat(3,minmax(0,1fr))}
.wf-cards__list--2{grid-template-columns:repeat(2,minmax(0,1fr))}
}
.wf-cards__list--1{grid-template-columns:minmax(0,40rem)}
`;
