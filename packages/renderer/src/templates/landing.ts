import type { SiteDocument } from "@webfy/schema";
import { page, section, site, theme } from "./build";

export function createLandingSite(name: string): SiteDocument {
  const navbar = () =>
    section("navbar", "centered", { brand: name, links: "auto", cta: { label: "Join the waitlist", href: "/contact/" } });
  const footer = () =>
    section("footer", "simple", {
      text: `\u00a9 ${name}`,
      links: [
        { label: "Home", href: "/" },
        { label: "Join the waitlist", href: "/contact/" },
      ],
    });
  return site(name, theme("ocean", "inter"), [
    page("", "Home", `${name}: plan your week without the busywork.`, [
      navbar(),
      section("hero", "centered", {
        eyebrow: "Now in early access",
        title: "Plan your week in five minutes, not fifty",
        subtitle: `${name} turns your tasks, calendar and notes into one clear plan, so you spend less time organising and more time doing.`,
        primary: { label: "Join the waitlist", href: "/contact/" },
        secondary: { label: "Contact us", href: "/contact/" },
      }),
      section("cards", "grid", {
        heading: "Everything you need to stay on top of things",
        intro: "Three simple ideas behind a calmer week.",
        items: [
          { title: "One plan", text: "Tasks and meetings share a single timeline, so you always know what fits today." },
          { title: "Smart reminders", text: "Nudges arrive when they are useful and stay quiet when you are focused." },
          { title: "Works with your tools", text: "Connect your calendar and email in a minute. No imports, no spreadsheets." },
        ],
      }),
      section("text-image", "image-left", {
        eyebrow: "Why we built it",
        heading: "Because calendars should help, not nag",
        body: "We were tired of juggling five apps just to answer one question: what should I do next?\n\nSo we built a planner that looks at everything on your plate and suggests a realistic day, which you can always change.",
      }),
      section("testimonials", "grid", {
        heading: "Early users love it",
        items: [
          { quote: "I finally stopped carrying my to-do list in my head. Monday mornings feel calm now.", name: "Elena Rossi", role: "Product manager" },
          { quote: "Setup took two minutes and the first plan it made for me was almost perfect.", name: "Jamal Brooks", role: "Freelance developer" },
          { quote: "My whole team switched in a week. Fewer meetings, better focus.", name: "Aiko Tanaka", role: "Operations lead" },
        ],
      }),
      section("cta", "banner", {
        heading: "Be one of the first to try it",
        text: "Early access is free. Leave your details and we will send an invitation within a week.",
        primary: { label: "Join the waitlist", href: "/contact/" },
      }),
      footer(),
    ]),
    page("contact", "Join", `Join the ${name} waitlist.`, [
      navbar(),
      section("form", "split", {
        heading: "Join the waitlist",
        intro: "Tell us who you are and what you would like to plan. We read every message.",
        submitLabel: "Request access",
        successMessage: "You are on the list! We will email you as soon as your invitation is ready.",
      }),
      footer(),
    ]),
  ]);
}
