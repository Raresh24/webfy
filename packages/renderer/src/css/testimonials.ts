export const TESTIMONIALS_CSS = `
.wf-testimonials{padding-block:var(--space-section)}
.wf-testimonials__heading{max-width:30rem;margin-bottom:clamp(2rem,5vw,3.5rem);font-size:calc(var(--heading-scale) * clamp(1.875rem, 1.3rem + 2.2vw, 3rem));line-height:1.1}
.wf-testimonials__list{display:grid;gap:clamp(1.5rem,3vw,2.25rem)}
.wf-testimonials__item{display:flex;flex-direction:column;justify-content:space-between;gap:1.5rem;min-width:0;margin:0}
.wf-testimonials__quote{margin:0;font-family:var(--font-heading);font-weight:var(--heading-weight);font-size:calc(var(--heading-scale) * 1.375rem);line-height:1.35;letter-spacing:var(--heading-tracking);text-wrap:pretty}
.wf-testimonials__who{display:flex;align-items:center;gap:.875rem}
.wf-testimonials__avatar{flex:none;width:3rem;height:3rem;border-radius:50%;object-fit:cover;background:var(--color-surface)}
.wf-testimonials__name{display:block;font-weight:650;line-height:1.3}
.wf-testimonials__role{display:block;color:var(--color-muted);font-size:.9375rem;line-height:1.3}
.wf-testimonials--grid .wf-testimonials__item{padding:clamp(1.25rem,3vw,1.75rem);border-left:3px solid var(--color-accent);background:var(--color-surface);border-radius:0 var(--radius) var(--radius) 0}
.wf-testimonials--spotlight .wf-testimonials__list{gap:clamp(2.5rem,6vw,4rem)}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote{font-size:calc(var(--heading-scale) * clamp(1.75rem, 1.2rem + 2.4vw, 3rem));line-height:1.2}
.wf-testimonials--spotlight .wf-testimonials__item:first-child .wf-testimonials__quote::before{content:"\\201C";display:block;height:.5em;color:var(--color-accent);font-size:2.5em;line-height:.9}
.wf-testimonials--spotlight .wf-testimonials__item:not(:first-child){padding-top:1.25rem;border-top:1px solid var(--color-border)}
@media (min-width:720px){
.wf-testimonials--grid .wf-testimonials__list{grid-template-columns:repeat(2,minmax(0,1fr))}
.wf-testimonials--spotlight .wf-testimonials__list{grid-template-columns:repeat(2,minmax(0,1fr))}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{grid-column:1/-1}
.wf-testimonials--spotlight .wf-testimonials__list--2{grid-template-columns:minmax(0,1fr)}
}
@media (min-width:900px){
.wf-testimonials--grid .wf-testimonials__list{grid-template-columns:repeat(3,minmax(0,1fr))}
.wf-testimonials--grid .wf-testimonials__list--2{grid-template-columns:repeat(2,minmax(0,1fr))}
.wf-testimonials--spotlight .wf-testimonials__item:first-child{max-width:52rem}
}
.wf-testimonials__list.wf-testimonials__list--1{grid-template-columns:minmax(0,48rem)}
`;
