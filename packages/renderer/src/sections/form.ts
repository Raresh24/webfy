import { z } from "zod";
import { FORM_CSS } from "../css/form";
import { escapeAttr, escapeHtml } from "../escape";
import type { SectionDefinition } from "../types";
import { fieldAttr, rootAttrs } from "./shared";

export const formProps = z.object({
  heading: z.string(),
  intro: z.string().optional(),
  submitLabel: z.string().min(1).max(40),
  successMessage: z.string().min(1).max(200),
});
export type FormProps = z.infer<typeof formProps>;

export const form: SectionDefinition<FormProps> = {
  type: "form",
  label: "Contact form",
  description: "A contact form whose messages arrive in your dashboard.",
  variants: ["simple", "split"],
  fields: [
    { key: "heading", label: "Heading", kind: "text" },
    { key: "intro", label: "Intro", kind: "textarea", optional: true },
    { key: "submitLabel", label: "Button label", kind: "text", maxLength: 40 },
    { key: "successMessage", label: "Thank-you message", kind: "textarea", maxLength: 200 },
  ],
  defaultProps: {
    heading: "Get in touch",
    intro: "Send us a message and we'll reply as soon as we can.",
    submitLabel: "Send message",
    successMessage: "Thanks! Your message was sent.",
  },
  propsSchema: formProps,
  render(props, variant, ctx) {
    const sid = escapeAttr(ctx.sectionId ?? "form");
    const id = (field: string) => `wf-form-${sid}-${field}`;
    const intro = props.intro?.trim() ? `<p class="wf-form__intro"${fieldAttr(ctx, "intro")}>${escapeHtml(props.intro)}</p>` : "";
    const row = (field: string, label: string, control: string) =>
      `<div class="wf-form__row"><label class="wf-form__label" for="${id(field)}">${label}</label>${control}</div>`;
    const fields =
      row("name", "Name", `<input class="wf-form__input" id="${id("name")}" name="name" autocomplete="name" required maxlength="100">`) +
      row("email", "Email", `<input class="wf-form__input" id="${id("email")}" type="email" name="email" autocomplete="email" required maxlength="254">`) +
      row("message", "Message", `<textarea class="wf-form__input wf-form__textarea" id="${id("message")}" name="message" required maxlength="5000" rows="5"></textarea>`);
    const page = escapeAttr(ctx.hrefFor(ctx.page.slug));
    return (
      `<section ${rootAttrs("form", variant)}><div class="wf-container wf-form__inner"><div class="wf-form__content">` +
      `<h2 class="wf-form__heading"${fieldAttr(ctx, "heading")}>${escapeHtml(props.heading)}</h2>${intro}</div>` +
      `<form class="wf-form__form" method="post" action="/_webfy/forms" data-wf-form data-wf-success="${escapeAttr(props.successMessage)}">` +
      fields +
      `<input type="hidden" name="page" value="${page}">` +
      `<div class="wf-hp" aria-hidden="true"><label>Leave this empty<input name="company_website" tabindex="-1" autocomplete="off"></label></div>` +
      `<button class="wf-btn wf-btn--primary" type="submit"${fieldAttr(ctx, "submitLabel")}>${escapeHtml(props.submitLabel)}</button>` +
      `<p class="wf-form__status" role="status" data-wf-form-status></p></form></div></section>`
    );
  },
  css: FORM_CSS,
};
