export const TEXT_IMAGE_CSS = `
.wf-text-image{padding-block:var(--space-section)}
.wf-text-image__inner{display:grid;gap:var(--space-gap);align-items:center}
.wf-text-image__content{min-width:0;max-width:36rem}
.wf-text-image__eyebrow{margin-bottom:1rem}
.wf-text-image__heading{font-size:calc(var(--heading-scale) * clamp(1.875rem, 1.3rem + 2.2vw, 3rem));line-height:1.1}
.wf-text-image__body{margin-top:1.25rem;font-size:1.125rem;line-height:1.7}
.wf-text-image__link{margin-top:1.75rem}
.wf-text-image__media{position:relative;min-width:0;aspect-ratio:4/3}
.wf-text-image__img{width:100%;height:100%;object-fit:cover;border-radius:var(--radius);background:var(--color-surface)}
.wf-text-image__art{position:relative;width:100%;height:100%;overflow:hidden;border-radius:var(--radius);background:var(--color-surface)}
.wf-text-image__shape{position:absolute}
.wf-text-image__shape--a{top:12%;left:10%;width:46%;aspect-ratio:1;border-radius:50%;background:var(--color-accent)}
.wf-text-image__shape--b{right:0;bottom:0;width:58%;height:48%;border-top-left-radius:100%;background:var(--color-text)}
.wf-text-image__shape--c{top:0;right:0;width:34%;height:30%;border-bottom-left-radius:100%;background:var(--color-accent-soft)}
@media (min-width:900px){
.wf-text-image__inner{grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:clamp(2.5rem,6vw,5.5rem)}
.wf-text-image__media{aspect-ratio:1/1}
.wf-text-image--image-right .wf-text-image__content{order:-1}
}
`;
