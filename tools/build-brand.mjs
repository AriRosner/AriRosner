// Writes the logo files, favicon and colour tokens in brand/ from js/mark.js.
// Run from the site folder:  node tools/build-brand.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { markPath, WORDMARK } from "../js/mark.js";

const C = { ink: "#06110D", deep: "#030A08", evergreen: "#0B2A21", raised: "#123A2D", emerald: "#0E7C5A", signal: "#35F2A0", porcelain: "#F4F5F0", fog: "#C9D2CB", moss: "#9DB5A9" };
const mark = markPath(), f = n => +n.toFixed(2);
const svg = (w, h, body, title) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(w)} ${f(h)}" width="${f(w)}" height="${f(h)}" role="img" aria-label="${title}">${body}</svg>\n`;
const glyph = (fill, x = 0, y = 0, k = 1) => `<path fill="${fill}" fill-rule="evenodd" transform="translate(${f(x)} ${f(y)}) scale(${f(k)})" d="${mark.d}"/>`;
const word = (fill, x, y, k) => `<path fill="${fill}" transform="translate(${f(x)} ${f(y)}) scale(${f(k)})" d="${WORDMARK.d}"/>`;

mkdirSync(new URL("../brand", import.meta.url), { recursive: true });
const out = (name, text) => writeFileSync(new URL(`../brand/${name}`, import.meta.url), text);

// Horizontal logo: the capitals are 0.58 of the mark's height and sit centred on it.
const K = 58 / WORDMARK.cap, GAP = 32;
const horizontal = fill => svg(mark.width + GAP + WORDMARK.width * K, 100, glyph(fill) + word(fill, mark.width + GAP, 50 + 29, K), "AR Coding");
// Stacked logo: the wordmark is as wide as 1.9 marks, under the mark.
const SK = mark.width * 1.9 / WORDMARK.width, SW = WORDMARK.width * SK;
const stacked = fill => svg(SW, 100 + 34 + WORDMARK.cap * SK + WORDMARK.descent * SK, glyph(fill, (SW - mark.width) / 2) + word(fill, 0, 100 + 34 + WORDMARK.cap * SK, SK), "AR Coding");

for (const [name, fill] of [["", C.evergreen], ["-porcelain", C.porcelain], ["-signal", C.signal]]) {
  out(`ar-coding-mark${name}.svg`, svg(mark.width, 100, glyph(fill), "AR Coding mark"));
  out(`ar-coding-logo${name}.svg`, horizontal(fill));
  out(`ar-coding-logo-stacked${name}.svg`, stacked(fill));
}
out("ar-coding-wordmark.svg", svg(WORDMARK.width, WORDMARK.cap + WORDMARK.descent, word(C.evergreen, 0, WORDMARK.cap, 1), "AR Coding"));

// The app icon and favicon: the mark at 0.56 of an evergreen tile.
const icon = (size, radius, k = .0056) => svg(size, size, `<rect width="${size}" height="${size}" rx="${radius}" fill="${C.evergreen}"/>` + glyph(C.porcelain, (size - mark.width * size * k) / 2, (size - 100 * size * k) / 2, size * k), "AR Coding");
out("ar-coding-icon.svg", icon(512, 116));
writeFileSync(new URL("../favicon.svg", import.meta.url), icon(64, 14, .0068));   // larger in the tab, where it is tiny

out("tokens.css", `/* AR Coding colour, type and grid tokens. The palette is dark only. */
:root{
  color-scheme:dark;
${Object.entries(C).map(([k, v]) => `  --${k}:${v};`).join("\n")}
  --display:"Funnel Display","Helvetica Neue",Arial,sans-serif;
  --text:"Funnel Sans","Helvetica Neue",Arial,sans-serif;
  --mono:"Martian Mono",ui-monospace,"SF Mono",Menlo,monospace;
  --u:2rem;
}
`);
out("tokens.json", JSON.stringify({
  color: C,
  type: { display: "Funnel Display", text: "Funnel Sans", mono: "Martian Mono" },
  grid: { unit: "2rem", major: "8rem" },
  mark: { capHeight: 100, stroke: 16, slope: 0.44, waist: 56, width: mark.width },
}, null, 2) + "\n");
console.log("brand files written");
