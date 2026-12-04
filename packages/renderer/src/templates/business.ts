import type { SiteDocument } from "@webfy/schema";
import { page, section, site, theme } from "./build";

export function createBusinessSite(name: string): SiteDocument {
  const navbar = () =>
    section("navbar", "simple", { brand: name, links: "auto", cta: { label: "Get a quote", href: "/contact/" } });
  const footer = () =>
    section("footer", "columns", {
      text: `© ${name}. Family owned and local since 2009.`,
      links: [
        { label: "Home", href: "/" },
        { label: "Services", href: "/services/" },
        { label: "Contact", href: "/contact/" },
      ],
    });
  return site(name, theme("forest", "classic"), [
    page("", "Home", `${name}: friendly, reliable local service.`, [
      navbar(),
      section("hero", "split", {
        eyebrow: "Local and family owned",
        title: "Reliable work, fair prices and a team that picks up the phone",
        subtitle:
          "From small repairs to full renovations, we look after homes and shops across the neighbourhood. Free quotes, no pressure.",
        primary: { label: "Get a free quote", href: "/contact/" },
        secondary: { label: "Our services", href: "/services/" },
      }),
      section("cards", "boxed", {
        heading: "What we can help with",
        intro: "Three things our customers ask for most often.",
        items: [
          { title: "Repairs", text: "Leaks, locks, loose tiles and everything in between, usually fixed within a day of your call." },
          { title: "Renovations", text: "Kitchens, bathrooms and extensions planned with you, with a fixed price agreed up front." },
          { title: "Maintenance", text: "A yearly check-up that catches small problems before they turn into expensive ones." },
        ],
      }),
      section("testimonials", "spotlight", {
        heading: "Trusted by your neighbours",
        items: [
          { quote: "They arrived on time, finished a day early and left the place cleaner than they found it.", name: "Margaret Collins", role: "Homeowner" },
          { quote: "Honest advice and a fair price. They talked us out of a repair we did not need.", name: "Sam Patel", role: "Owner, Patel's Corner Shop" },
        ],
      }),
      section("cta", "centered", {
        heading: "Ready for a free, no-obligation quote?",
        text: "Tell us what you need and we will call you back within one working day.",
        primary: { label: "Contact us", href: "/contact/" },
      }),
      footer(),
    ]),
    page("services", "Services", `Services offered by ${name}.`, [
      navbar(),
      section("text-image", "image-left", {
        eyebrow: "Services",
        heading: "One team for the whole job",
        body: "We handle plumbing, carpentry, tiling and decorating ourselves, so you deal with one person from the first visit to the final clean-up.\n\nEvery job starts with a visit and a written quote. The price we give you is the price you pay.",
        link: { label: "Ask a question", href: "/contact/" },
      }),
      section("cards", "numbered", {
        heading: "How it works",
        items: [
          { title: "Call or write", text: "Describe the job and we book a visit at a time that suits you." },
          { title: "Get a quote", text: "You receive a clear written price, with no hidden extras." },
          { title: "We get to work", text: "A named team member looks after your job and keeps you updated." },
        ],
      }),
      footer(),
    ]),
    page("contact", "Contact", `Contact ${name}.`, [
      navbar(),
      section("form", "simple", {
        heading: "Request a free quote",
        intro: "Tell us about the job and the best way to reach you. We open Monday to Friday, 8am to 6pm.",
        submitLabel: "Request quote",
        successMessage: "Thank you! We have your request and will call you back within one working day.",
      }),
      footer(),
    ]),
  ]);
}
