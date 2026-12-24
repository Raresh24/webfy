// Regenerates src/faces.generated.ts from files/.
// Run after replacing a font file: `node packages/fonts/scripts/generate.mjs`.
// The files are the latin and latin-ext woff2 subsets of these npm packages (fetched with `npm pack`, versions below);
// weights and unicode ranges are copied from each package's CSS (wght.css for variable fonts, <weight>.css for static ones).
//   @fontsource-variable/{inter,source-serif-4,jetbrains-mono} 5.x (`*-wght-normal.woff2`)
//   @fontsource-variable/space-grotesk@5.3.1, archivo@5.3.1, sora@5.3.1, dm-sans@5.3.1, playfair-display@5.3.1
//   @fontsource/space-mono@5.3.1 (400, 700), vt323@5.3.1 (400), ibm-plex-mono@5.3.2 (400, 700),
//   @fontsource/atkinson-hyperlegible@5.3.1 (400, 700), archivo-black@5.3.1 (400), courier-prime@5.3.1 (400, 700)
//   Wave A (Plan 8): @fontsource-variable/{urbanist,fredoka,nunito,work-sans,baloo-2}@5.3.1 (`*-wght-normal.woff2`),
//   @fontsource/{bowlby-one,lilita-one,bangers,permanent-marker,special-elite,young-serif}@5.3.1 (400), comic-neue@5.3.1 (400, 700)
//   Latin only (no latin-ext file in the package): Bowlby One, Comic Neue, Permanent Marker.
//   Permanent Marker and Special Elite are Apache-2.0: their licence is `files/APACHE-<slug>.txt`.
//   Romanian stand-ins (latin-ext subsets only, same version): @fontsource/comic-relief@5.3.1 (400, 700), caveat-brush@5.3.1 (400),
//   baloo-2@5.3.1 static 800 (`baloo-2-latin-ext-800.woff2`). Other stand-ins reuse files already listed (Archivo Black, Courier Prime, Nunito).
//   Wave B (Plan 8): @fontsource-variable/{orbitron,exo-2,cinzel,josefin-sans,pixelify-sans}@5.3.1 (`*-wght-normal.woff2`),
//   @fontsource/{monoton,bebas-neue,share-tech-mono,press-start-2p}@5.3.1 (400), rajdhani@5.3.1 (700), chakra-petch@5.3.1 (600), barlow-condensed@5.3.1 (600)
//   Latin only (no latin-ext file in the package): Orbitron, Share Tech Mono.
//   Wave B Romanian stand-ins reuse files already listed: Exo 2 (for Orbitron), Chakra Petch 600 (Rajdhani Ț ț), Pixelify Sans (Press Start 2P Ș ș), JetBrains Mono (Share Tech Mono).
//   Wave C (Plan 8): @fontsource-variable/{outfit,instrument-sans,fraunces,big-shoulders-display,karla}@5.3.1, manrope@5.3.2,
//   cormorant-garamond@5.3.1 (`*-wght-normal.woff2`), @fontsource/{instrument-serif,michroma,silkscreen}@5.3.1 (400), dm-mono@5.3.1 (400, 500)
//   Wave C Romanian stand-in: Pixelify Sans (for Silkscreen, which has no Ă ă Ș ș Ț ț in any file).
//   Plan 11: @fontsource-variable/{plus-jakarta-sans,rubik,newsreader,public-sans,inter-tight,ibm-plex-sans,lexend,syne,familjen-grotesk}@5.3.1,
//   bricolage-grotesque@5.3.2, onest@5.3.2 (`*-wght-normal.woff2`), @fontsource/{anton,medievalsharp}@5.3.1 (400), alegreya-sans@5.3.1 (400, 700)
//   Rubik and Bricolage Grotesque have every Romanian letter but not the cedilla forms Ţ ţ: Onest and Plus Jakarta Sans stand in for those two.
// Static files are named `<slug>-latin-<weight>.woff2` / `<slug>-latin-ext-<weight>.woff2`; each package's LICENSE is `files/OFL-<slug>.txt`.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const LATIN =
  "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const latinExt = (currencyEnd) =>
  `U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-${currencyEnd},U+2113,U+2C60-2C7F,U+A720-A7FF`;

// Both subsets of a variable family (one file pair, weight is a range).
const variable = (family, slug, weight, extEnd = "20C0") => [
  { family, file: `${slug}-latin.woff2`, weight, unicodeRange: LATIN },
  { family, file: `${slug}-latin-ext.woff2`, weight, unicodeRange: latinExt(extEnd) },
];
// Both subsets of a static family, one file pair per weight.
const fixed = (family, slug, weights, extEnd = "20C0") =>
  weights.flatMap((w) => [
    { family, file: `${slug}-latin-${w}.woff2`, weight: w, unicodeRange: LATIN },
    { family, file: `${slug}-latin-ext-${w}.woff2`, weight: w, unicodeRange: latinExt(extEnd) },
  ]);
// Static family whose package has no latin-ext subset.
const latinOnly = (family, slug, weights) =>
  weights.map((w) => ({ family, file: `${slug}-latin-${w}.woff2`, weight: w, unicodeRange: LATIN }));

// Stand-in face: a file of another font, registered under the family it backs (declared after that family's own faces) so the
// Romanian letters ă ș ț (and the cedilla forms typed on many keyboards) that the family lacks are drawn in a matching face.
// Browsers let a later face win where unicode-ranges overlap, so this also takes over from the family's own latin-ext face.
const ROMANIAN = "U+0102-0103,U+015E-015F,U+0162-0163,U+0218-021B";
const standIn = (family, file, weight, unicodeRange = ROMANIAN) => ({ family, file, weight, unicodeRange });

const FACES = [
  ...variable("Inter Variable", "inter", "100 900"),
  ...variable("Source Serif 4 Variable", "source-serif-4", "200 900", "20C4"),
  ...variable("JetBrains Mono Variable", "jetbrains-mono", "100 800"),
  ...variable("Space Grotesk Variable", "space-grotesk", "300 700"),
  ...variable("Archivo Variable", "archivo", "100 900"),
  ...variable("Sora Variable", "sora", "100 800"),
  ...variable("DM Sans Variable", "dm-sans", "100 1000"),
  ...variable("Playfair Display Variable", "playfair-display", "400 900"),
  ...fixed("Space Mono", "space-mono", ["400", "700"]),
  ...fixed("VT323", "vt323", ["400"]),
  ...fixed("IBM Plex Mono", "ibm-plex-mono", ["400", "700"], "20C4"),
  ...fixed("Atkinson Hyperlegible", "atkinson-hyperlegible", ["400", "700"]),
  ...fixed("Archivo Black", "archivo-black", ["400"]),
  ...fixed("Courier Prime", "courier-prime", ["400", "700"]),
  ...variable("Urbanist Variable", "urbanist", "100 900"),
  ...variable("Fredoka Variable", "fredoka", "300 700"),
  ...variable("Nunito Variable", "nunito", "200 1000"),
  ...latinOnly("Bowlby One", "bowlby-one", ["400"]),
  ...variable("Work Sans Variable", "work-sans", "100 900"),
  ...fixed("Lilita One", "lilita-one", ["400"]),
  ...variable("Baloo 2 Variable", "baloo-2", "400 800"),
  ...fixed("Bangers", "bangers", ["400"]),
  ...latinOnly("Comic Neue", "comic-neue", ["400", "700"]),
  ...latinOnly("Permanent Marker", "permanent-marker", ["400"]),
  ...fixed("Special Elite", "special-elite", ["400"]),
  ...fixed("Young Serif", "young-serif", ["400"]),
  // Wave B
  { family: "Orbitron Variable", file: "orbitron-latin.woff2", weight: "400 900", unicodeRange: LATIN },
  ...variable("Exo 2 Variable", "exo-2", "100 900"),
  ...fixed("Monoton", "monoton", ["400"]),
  ...fixed("Rajdhani", "rajdhani", ["700"]),
  ...fixed("Chakra Petch", "chakra-petch", ["600"]),
  ...fixed("Bebas Neue", "bebas-neue", ["400"]),
  ...variable("Cinzel Variable", "cinzel", "400 900"),
  ...variable("Josefin Sans Variable", "josefin-sans", "100 700"),
  ...fixed("Barlow Condensed", "barlow-condensed", ["600"]),
  ...latinOnly("Share Tech Mono", "share-tech-mono", ["400"]),
  ...fixed("Press Start 2P", "press-start-2p", ["400"]),
  ...variable("Pixelify Sans Variable", "pixelify-sans", "400 700"),
  // Wave C
  ...variable("Outfit Variable", "outfit", "100 900"),
  ...variable("Manrope Variable", "manrope", "200 800", "20C4"),
  ...fixed("Instrument Serif", "instrument-serif", ["400"]),
  ...variable("Instrument Sans Variable", "instrument-sans", "400 700"),
  ...variable("Fraunces Variable", "fraunces", "100 900"),
  ...fixed("Michroma", "michroma", ["400"]),
  ...fixed("Silkscreen", "silkscreen", ["400"]),
  ...variable("Big Shoulders Display Variable", "big-shoulders-display", "100 900"),
  ...fixed("DM Mono", "dm-mono", ["400", "500"]),
  ...variable("Cormorant Garamond Variable", "cormorant-garamond", "300 700"),
  ...variable("Karla Variable", "karla", "200 800"),
  // Plan 11
  ...variable("Plus Jakarta Sans Variable", "plus-jakarta-sans", "200 800"),
  ...fixed("Anton", "anton", ["400"]),
  ...variable("Rubik Variable", "rubik", "300 900"),
  ...variable("Newsreader Variable", "newsreader", "200 800"),
  ...variable("Public Sans Variable", "public-sans", "100 900"),
  ...variable("Bricolage Grotesque Variable", "bricolage-grotesque", "200 800", "20C4"),
  ...variable("Onest Variable", "onest", "100 900"),
  ...variable("Inter Tight Variable", "inter-tight", "100 900"),
  ...variable("IBM Plex Sans Variable", "ibm-plex-sans", "100 700"),
  ...fixed("MedievalSharp", "medievalsharp", ["400"]),
  ...fixed("Alegreya Sans", "alegreya-sans", ["400", "700"]),
  ...variable("Lexend Variable", "lexend", "100 900"),
  ...variable("Syne Variable", "syne", "400 800"),
  ...variable("Familjen Grotesk Variable", "familjen-grotesk", "400 700"),
  // Romanian stand-ins. Weights equal the backed faces' (a family's faces must share one weight set to be matched together).
  standIn("Bowlby One", "archivo-black-latin-ext-400.woff2", "400"),
  standIn("Special Elite", "courier-prime-latin-ext-400.woff2", "400", "U+0218-021B"), // its own face has Ă ă and the cedilla forms
  standIn("Fredoka Variable", "nunito-latin-ext.woff2", "300 700"),
  standIn("Lilita One", "baloo-2-latin-ext-800.woff2", "400"),
  standIn("Comic Neue", "comic-relief-latin-ext-400.woff2", "400"),
  standIn("Comic Neue", "comic-relief-latin-ext-700.woff2", "700"),
  standIn("Permanent Marker", "caveat-brush-latin-ext-400.woff2", "400"),
  standIn("Orbitron Variable", "exo-2-latin-ext.woff2", "400 900"),
  standIn("Rajdhani", "chakra-petch-latin-ext-600.woff2", "700", "U+0162-0163,U+021A-021B"), // own face has Ă ă Ș ș and the cedilla Ş ş
  standIn("Press Start 2P", "pixelify-sans-latin-ext.woff2", "400", "U+0218-0219"), // own face lacks only Ș ș
  standIn("Share Tech Mono", "jetbrains-mono-latin-ext.woff2", "400"),
  standIn("Silkscreen", "pixelify-sans-latin-ext.woff2", "400"), // own files have none of Ă ă Ș ș Ț ț
  standIn("Rubik Variable", "onest-latin-ext.woff2", "300 900", "U+0162-0163"), // own face lacks only the cedilla Ţ ţ
  standIn("Bricolage Grotesque Variable", "plus-jakarta-sans-latin-ext.woff2", "200 800", "U+0162-0163"), // the same
];

const root = new URL("../", import.meta.url);
const HEADER = "// Generated by scripts/generate.mjs from files/. Do not edit.\n";

const faces = FACES.map(({ family, file, weight, unicodeRange }) => {
  const hash = createHash("sha256").update(readFileSync(new URL(`files/${file}`, root))).digest("hex").slice(0, 8);
  return { family, file, hash, weight, unicodeRange };
});

writeFileSync(
  new URL("src/faces.generated.ts", root),
  `${HEADER}import type { FontFace } from "./index";\n\nexport const FONT_FACES: readonly FontFace[] = ${JSON.stringify(faces, null, 2)};\n`,
);
console.log(faces.map((f) => `${f.file} ${f.hash}`).join("\n"));
