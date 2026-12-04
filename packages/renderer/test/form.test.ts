// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { createStarterSite, type Section } from "@webfy/schema";
import { SECTION_TYPES, makeRenderContext, renderSection } from "../src/index";
import { FORM_JS } from "../src/js";

const site = createStarterSite("Acme");
const home = site.pages[0]!;
const contact = { ...home, slug: "contact", title: "Contact" };
const pub = makeRenderContext(site, home, { isDemo: false });
const prev = makeRenderContext(site, home, { isDemo: false, mode: "preview" });
const def = SECTION_TYPES.form;
const sec = (id: string, props: unknown = def.defaultProps, variant = "simple"): Section => ({
  id,
  type: "form",
  variant,
  props: props as Record<string, unknown>,
});

describe("form section", () => {
  it("has the expected definition", () => {
    expect(def.label).toBe("Contact form");
    expect(def.description).toBe("A contact form whose messages arrive in your dashboard.");
    expect([...def.variants]).toEqual(["simple", "split"]);
    expect(def.defaultProps).toEqual({
      heading: "Get in touch",
      intro: "Send us a message and we'll reply as soon as we can.",
      submitLabel: "Send message",
      successMessage: "Thanks! Your message was sent.",
    });
    expect(def.propsSchema.safeParse(def.defaultProps).success).toBe(true);
    expect(def.propsSchema.safeParse({ ...def.defaultProps, submitLabel: "" }).success).toBe(false);
    expect(def.propsSchema.safeParse({ ...def.defaultProps, submitLabel: "x".repeat(41) }).success).toBe(false);
    expect(def.propsSchema.safeParse({ ...def.defaultProps, successMessage: "x".repeat(201) }).success).toBe(false);
    const keys = def.fields.map((f) => f.key).sort();
    expect(keys).toEqual(Object.keys((def.propsSchema as unknown as { shape: object }).shape).sort());
  });

  it("renders a form posting to the endpoint with named inputs", () => {
    const html = renderSection(sec("f1"), pub);
    expect(html).toMatch(/^<section [^>]*class="[^"]*wf-form--simple/);
    expect(html).toContain('<form class="wf-form__form" method="post" action="/_webfy/forms" data-wf-form data-wf-success="Thanks! Your message was sent.">');
    expect(html).toMatch(/<input[^>]*name="name"[^>]*autocomplete="name"[^>]*required[^>]*maxlength="100"|<input[^>]*name="name"[^>]*maxlength="100"/);
    expect(html).toMatch(/<input[^>]*type="email"[^>]*name="email"/);
    expect(html).toMatch(/<textarea[^>]*name="message"[^>]*maxlength="5000"/);
    expect(html).toContain('<input type="hidden" name="page" value="/">');
    expect(html).toMatch(/<div class="wf-hp" aria-hidden="true"><label>Leave this empty<input[^>]*name="company_website"[^>]*tabindex="-1"[^>]*autocomplete="off"><\/label><\/div>/);
    expect(html).toMatch(/<button [^>]*type="submit"/);
    expect(html).toContain('<p class="wf-form__status" role="status" data-wf-form-status></p>');
    expect(html).not.toContain("style=");
    expect(html).not.toContain("data-wf-field");
  });

  it("posts the current page path", () => {
    const ctx = makeRenderContext(site, contact, { isDemo: false });
    expect(renderSection(sec("f1"), ctx)).toContain('name="page" value="/contact/"');
  });

  it("escapes a hostile success message", () => {
    const html = renderSection(sec("f1", { ...def.defaultProps, successMessage: '"><script>alert(1)</script>' }), pub);
    expect(html).not.toContain("<script>");
    expect(html).toContain('data-wf-success="&quot;&gt;&lt;script&gt;');
  });

  it("gives two forms distinct input ids and matching labels", () => {
    const a = renderSection(sec("fa"), pub);
    const b = renderSection(sec("fb"), pub);
    const ids = (h: string) => [...h.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]!);
    const ia = ids(a);
    const ib = ids(b);
    expect(ia.length).toBeGreaterThanOrEqual(3);
    expect(ia.filter((i) => ib.includes(i))).toEqual([]);
    expect(a).toContain('id="wf-form-fa-name"');
    expect(a).toContain('for="wf-form-fa-name"');
    expect(renderSection(sec('x"y'), pub)).not.toContain('x"y');
  });

  it("marks heading, intro and submit label in preview mode only", () => {
    const html = renderSection(sec("f1"), prev);
    expect(html).toMatch(/<h2[^>]*data-wf-field="heading"/);
    expect(html).toMatch(/<p[^>]*data-wf-field="intro"/);
    expect(html).toMatch(/<button[^>]*data-wf-field="submitLabel"/);
  });

  it("renders the split variant", () => {
    expect(renderSection(sec("f1", def.defaultProps, "split"), pub)).toContain("wf-form--split");
  });
});

describe("FORM_JS", () => {
  const originalFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = originalFetch;
    document.body.innerHTML = "";
  });

  function mount() {
    document.body.innerHTML = renderSection(sec("f1"), pub);
    new Function(FORM_JS)();
    const form = document.querySelector<HTMLFormElement>("form[data-wf-form]")!;
    (form.querySelector<HTMLInputElement>('[name="name"]')!).value = "Ann";
    (form.querySelector<HTMLInputElement>('[name="email"]')!).value = "ann@example.com";
    (form.querySelector<HTMLTextAreaElement>('[name="message"]')!).value = "Hello";
    const button = form.querySelector<HTMLButtonElement>("button[type=submit]")!;
    const status = form.querySelector<HTMLElement>("[data-wf-form-status]")!;
    return { form, button, status };
  }
  const submit = (form: HTMLFormElement) => form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  const flush = () => new Promise((r) => setTimeout(r, 0));

  it("disables the button while pending, then shows success and resets", async () => {
    let resolve!: (r: Response) => void;
    const fetchMock = vi.fn(() => new Promise<Response>((r) => (resolve = r)));
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const { form, button, status } = mount();
    expect(submit(form)).toBe(false); // default prevented
    expect(button.disabled).toBe(true);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("/_webfy/forms");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Accept).toBe("application/json");
    expect(String(init.body)).toContain("name=Ann");
    resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    await flush();
    expect(button.disabled).toBe(false);
    expect(status.textContent).toBe("Thanks! Your message was sent.");
    expect(form.querySelector<HTMLInputElement>('[name="name"]')!.value).toBe("");
  });

  it("shows the rate-limit copy on a 429", async () => {
    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({ error: "too_many_messages" }), { status: 429 })) as unknown as typeof fetch;
    const { form, button, status } = mount();
    submit(form);
    await flush();
    expect(status.textContent).toBe("You've sent several messages in a short time. Please try again in a few minutes.");
    expect(button.disabled).toBe(false);
    expect(form.querySelector<HTMLInputElement>('[name="name"]')!.value).toBe("Ann");
  });

  it("uses the generic copy for unknown codes and the network copy on a rejected fetch", async () => {
    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({ error: "forbidden_origin" }), { status: 403 })) as unknown as typeof fetch;
    let m = mount();
    submit(m.form);
    await flush();
    expect(m.status.textContent).toBe("Your message couldn't be sent. Please try again.");
    globalThis.fetch = vi.fn(async () => {
      throw new TypeError("offline");
    }) as unknown as typeof fetch;
    m = mount();
    submit(m.form);
    await flush();
    expect(m.status.textContent).toBe("Couldn't send your message. Check your connection and try again.");
    expect(m.button.disabled).toBe(false);
  });
});
