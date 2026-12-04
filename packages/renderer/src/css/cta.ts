export const CTA_CSS = `
.wf-cta{padding-block:var(--space-section)}
.wf-cta__inner{display:grid;gap:1.75rem}
.wf-cta__heading{font-size:calc(var(--heading-scale) * clamp(1.875rem, 1.3rem + 2.4vw, 3.25rem));line-height:1.08}
.wf-cta__text{margin-top:1rem;max-width:34rem;font-size:1.125rem;line-height:1.6;text-wrap:pretty}
.wf-cta__actions{display:flex;flex-wrap:wrap;gap:.75rem}
.wf-cta--banner{padding-block:clamp(2.5rem,6vw,4.5rem);background:var(--color-accent);color:var(--color-on-accent)}
.wf-cta--banner .wf-btn--primary{background:var(--color-on-accent);color:var(--color-accent)}
.wf-cta--banner .wf-btn--primary:hover{background:color-mix(in srgb,var(--color-on-accent) 88%,var(--color-accent))}
.wf-cta--centered .wf-cta__inner{justify-items:center;text-align:center}
.wf-cta--centered .wf-cta__heading{max-width:24ch}
.wf-cta--centered .wf-cta__text{margin-inline:auto}
.wf-cta--centered .wf-cta__actions{justify-content:center}
.wf-cta--split .wf-cta__inner{padding:clamp(1.75rem,5vw,3.5rem);border-radius:var(--radius);background:var(--color-surface);border:1px solid var(--color-border)}
@media (min-width:900px){
.wf-cta--banner .wf-cta__inner,.wf-cta--split .wf-cta__inner{grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:var(--space-gap)}
}
`;
