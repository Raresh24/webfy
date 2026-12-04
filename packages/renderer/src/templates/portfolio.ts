import type { SiteDocument } from "@webfy/schema";
import { page, section, site, theme } from "./build";

export function createPortfolioSite(name: string): SiteDocument {
  const navbar = () =>
    section("navbar", "simple", { brand: name, links: "auto", cta: { label: "Hire me", href: "/contact/" } });
  const footer = () =>
    section("footer", "simple", {
      text: `© ${name}`,
      links: [
        { label: "Work", href: "/" },
        { label: "About", href: "/about/" },
        { label: "Contact", href: "/contact/" },
      ],
    });
  return site(name, theme("midnight", "classic"), [
    page("", "Work", `Selected projects by ${name}.`, [
      navbar(),
      section("hero", "centered", {
        eyebrow: "Independent designer",
        title: "Calm, considered design for brands that want to be remembered",
        subtitle:
          "I help small studios, restaurants and cultural projects find a clear visual voice, from the first sketch to the final launch.",
        primary: { label: "Start a project", href: "/contact/" },
        secondary: { label: "About me", href: "/about/" },
      }),
      section("gallery", "grid", {
        heading: "Selected work",
        intro: "A few recent projects. Add your own pictures to replace the placeholders.",
        images: [],
      }),
      section("cards", "numbered", {
        heading: "How I work",
        items: [
          { title: "Listen", text: "We start with a conversation about your audience, your goals and what you want people to feel." },
          { title: "Explore", text: "I sketch two or three directions and we pick the one that fits, rather than polishing everything." },
          { title: "Deliver", text: "You get tidy files, a short style guide and a handover call so your team can carry on without me." },
        ],
      }),
      section("cta", "banner", {
        heading: "Have a project in mind?",
        text: "I take on four or five projects a year. Tell me about yours and I will reply within two working days.",
        primary: { label: "Send a message", href: "/contact/" },
      }),
      footer(),
    ]),
    page("about", "About", `About ${name}.`, [
      navbar(),
      section("text-image", "image-right", {
        eyebrow: "About",
        heading: "Twelve years of making things look like they belong",
        body: `I am ${name}, a designer who started out in print and moved to the web when clients began asking for both. I work with a small number of clients at a time so that every project gets real attention.\n\nWhen I am not designing, I am usually printing posters on an old letterpress or hiking with a sketchbook.`,
        link: { label: "See the work", href: "/" },
      }),
      section("testimonials", "grid", {
        heading: "Kind words",
        items: [
          { quote: "She turned a vague idea into an identity we are proud of. Customers mention our new look every week.", name: "Clara Jensen", role: "Owner, Harbour Bakehouse" },
          { quote: "Clear communication, no surprises and beautiful results. I would hire her again tomorrow.", name: "Tomas Reyes", role: "Director, Lantern Theatre" },
          { quote: "The style guide made it easy for our whole team to stay consistent.", name: "Priya Nair", role: "Founder, Field & Fern" },
        ],
      }),
      footer(),
    ]),
    page("contact", "Contact", `Get in touch with ${name}.`, [
      navbar(),
      section("form", "split", {
        heading: "Let's talk about your project",
        intro: "Tell me a little about what you need, your timeline and any budget you have in mind. I read every message myself.",
        submitLabel: "Send message",
        successMessage: "Thanks! Your message is on its way and I will reply within two working days.",
      }),
      footer(),
    ]),
  ]);
}
