export const VIDEO_CSS = `
.wf-video{padding-block:var(--space-section)}
.wf-video__head{max-width:40rem;margin-bottom:clamp(1.5rem,4vw,2.5rem)}
.wf-video__heading{font-size:calc(var(--heading-scale) * clamp(1.875rem, 1.3rem + 2.2vw, 3rem));line-height:1.1}
.wf-video__text{margin-top:1rem;color:var(--color-muted);font-size:1.125rem;line-height:1.6;text-wrap:pretty}
.wf-video__frame{position:relative;aspect-ratio:16/9;overflow:hidden;border-radius:var(--radius);background:var(--color-surface);border:1px solid var(--color-border)}
.wf-video__frame iframe,.wf-video__poster{position:absolute;inset:0;display:block;width:100%;height:100%;border:0}
.wf-video__poster{object-fit:cover}
.wf-video__preview{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:.75rem;padding:1rem;text-align:center;color:var(--color-text)}
.wf-video__poster ~ .wf-video__preview{background:linear-gradient(to top,var(--color-scrim),transparent 70%);color:var(--color-on-scrim);align-content:end;padding-bottom:1.25rem}
.wf-video__play{display:grid;place-items:center;width:4rem;height:4rem;border-radius:50%;background:var(--color-accent);color:var(--color-on-accent)}
.wf-video__play svg{width:1.5rem;height:1.5rem;margin-left:.2rem;fill:currentColor}
.wf-video__note{margin:0;font-size:.9375rem;line-height:1.4}
.wf-video--contained .wf-video__inner{max-width:52rem}
.wf-video--contained .wf-video__head{margin-inline:auto;text-align:center}
.wf-video--split .wf-video__inner{display:grid;gap:clamp(1.5rem,4vw,3rem);align-items:center}
.wf-video--split .wf-video__head{margin-bottom:0}
@media (min-width:900px){
.wf-video--split .wf-video__inner{grid-template-columns:minmax(0,5fr) minmax(0,7fr)}
}
`;
