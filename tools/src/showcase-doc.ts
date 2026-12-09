import { SECTION_TYPES } from "@webfy/renderer";
import type { Page, Section, SiteDocument } from "@webfy/schema";

export const LONG_TITLE = "Învățăm șțiință și artă: o școală pentru toți curioșii";
export const LONG_WORD = "Internaționalizareaaaaaaaa";
export const MEDIA_IDS = ["aaaaaaaaaaaaaaaaaaaaaa01", "aaaaaaaaaaaaaaaaaaaaaa02", "aaaaaaaaaaaaaaaaaaaaaa03"] as const;

type Props = Record<string, unknown>;

const image = (n: number, alt: string) => ({
  src: `/media/${MEDIA_IDS[n % 3]}-960.jpg`,
  alt,
  widths: [960],
});

let counter = 0;

function section(type: keyof typeof SECTION_TYPES, variant: string, overrides: Props = {}): Section {
  counter += 1;
  const defaults = SECTION_TYPES[type].defaultProps as Props;
  return { id: `s${counter}-${type}-${variant}`, type, variant, props: { ...structuredClone(defaults), ...overrides } };
}

const cardItems = (withImages: boolean) =>
  [
    { title: LONG_WORD, text: "O clasă mică, cu multă atenție pentru fiecare copil și pentru felul lui de a învăța." },
    { title: "Design", text: "Clear, focused pages that make it easy for visitors to understand what you offer.", link: { label: "Read more", href: "#more" } },
    { title: "Build", text: "Fast websites that work on every device and are simple to keep up to date." },
  ].map((item, i) => (withImages ? { ...item, image: image(i, `Card picture ${i + 1}`) } : item));

const gallery = (variant: string) =>
  section("gallery", variant, {
    heading: "Galerie",
    images: [0, 1, 2, 0, 1, 2].map((n, i) => ({ ...image(n, `Gallery picture ${i + 1}`), caption: `Caption ${i + 1}` })),
  });

const testimonials = (variant: string) =>
  section("testimonials", variant, {
    items: (SECTION_TYPES.testimonials.defaultProps as { items: Props[] }).items.map((it, i) => ({
      ...it,
      avatar: image(i, `Avatar ${i + 1}`),
    })),
  });

export function showcaseDoc(pack: string | null): SiteDocument {
  counter = 0;
  const home: Section[] = [
    section("navbar", "simple", { brand: "Atelier" }),
    section("hero", "split", {
      title: LONG_TITLE,
      subtitle: `${LONG_WORD} și alte cuvinte lungi, ca să vedem cum se rup rândurile.`,
      image: image(0, "A landscape"),
    }),
    section("text", "single", { heading: LONG_TITLE }),
    section("cards", "boxed", { items: cardItems(false) }),
    section("text-image", (SECTION_TYPES["text-image"].variants[0] ?? "image-left"), {
      heading: LONG_TITLE,
      image: image(1, "A figure"),
    }),
    section("hero", "centered", { title: LONG_TITLE }),
    section("cards", "grid", { items: cardItems(true) }),
    testimonials("grid"),
    gallery("grid"),
    section("cards", "numbered", { items: cardItems(false) }),
    section("cta", "banner", { heading: LONG_WORD }),
    section("hero", "fullbleed", { title: LONG_TITLE, image: image(2, "An object") }),
    section("text", "two-column", {
      body: "Prima parte a textului, pe două coloane. ".repeat(12) + `\n\n${LONG_WORD} ` + "A doua parte a textului. ".repeat(12),
    }),
    section("form", "split"),
    section("video", "contained"),
    section("footer", "columns", { text: "© Atelier\nStrada Exemplului 1" }),
  ];
  const about: Section[] = [
    section("navbar", "centered", { brand: "Atelier" }),
    section("hero", "fullbleed", { title: LONG_TITLE }),
    section("hero", "editorial", {
      eyebrow: "Notes from the studio",
      title: LONG_TITLE,
      subtitle: "A longer deck reads in two columns on wide screens, set apart by a thin rule, so the page feels like a printed magazine.",
      primary: { label: "Read the story", href: "#more" },
      image: image(1, "A quiet corner of the studio, early in the morning"),
    }),
    section("text", "editorial", {
      heading: "The long read",
      body: "The first paragraph opens with a drop cap and runs into a second column on wide screens. ".repeat(6) + "\n\n" + "A second paragraph keeps the columns balanced and the line length comfortable. ".repeat(8),
    }),
    section("footer", "simple"),
  ];
  // Every remaining variant, so the "every variant appears" check holds for all types.
  const more: Section[] = [
    section("navbar", "simple", { brand: "Atelier" }),
    section("text-image", "image-right", { heading: LONG_TITLE, image: image(0, "A landscape") }),
    testimonials("spotlight"),
    gallery("masonry"),
    gallery("carousel"),
    section("cta", "centered"),
    section("cta", "split"),
    section("form", "simple"),
    section("video", "wide"),
    section("video", "split"),
    section("footer", "simple"),
  ];
  const page = (id: string, slug: string, title: string, sections: Section[]): Page => ({
    id,
    slug,
    title,
    seo: { description: "Showcase of every section and variant." },
    sections,
  });
  return {
    version: 1,
    name: "Showcase",
    theme: { palette: "neutral", fontPair: "inter", radius: "md", spacing: "normal", ...(pack ? { pack } : {}) },
    pages: [
      page("home", "", "Home", home),
      page("about", "about", "About", about),
      page("more", "more", "More variants", more),
    ],
  };
}
