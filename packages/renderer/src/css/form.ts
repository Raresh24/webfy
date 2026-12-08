export const FORM_CSS = `
.wf-form{padding-block:var(--space-section)}
.wf-form__inner{display:grid;gap:2rem}
.wf-form__heading{font-size:calc(var(--heading-scale) * clamp(1.875rem, 1.3rem + 2.4vw, 3rem));line-height:1.1}
.wf-form__intro{margin-top:1rem;max-width:34rem;font-size:1.125rem;line-height:1.6;text-wrap:pretty}
.wf-form__form{display:grid;gap:1.25rem;width:100%;max-width:36rem}
.wf-form__row{display:grid;gap:.4rem}
.wf-form__label{font-weight:600;font-size:.9375rem}
.wf-form__input{width:100%;min-height:2.75rem;padding:.65rem .85rem;font:inherit;color:var(--color-text);background:var(--color-bg);border:1px solid var(--color-border);border-radius:var(--radius)}
.wf-form__textarea{min-height:8rem;resize:vertical}
.wf-form__input:focus-visible{outline:3px solid var(--color-accent);outline-offset:2px}
.wf-form__form .wf-btn{justify-self:start;min-height:2.75rem;cursor:pointer}
.wf-form__form .wf-btn:focus-visible{outline:3px solid var(--color-accent);outline-offset:3px}
.wf-form__form .wf-btn:disabled{opacity:.6;cursor:progress}
.wf-form__status{min-height:1.5em;margin:0;font-weight:600}
.wf-hp{position:absolute;left:-10000px;top:auto;width:1px;height:1px;overflow:hidden}
@media (min-width:768px){
.wf-form--split .wf-form__inner{grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);column-gap:var(--space-gap);align-items:start}
}
`;
