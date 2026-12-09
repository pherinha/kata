// Copia WOFF2 (@fontsource) para src/assets/fonts e gera fonts.css. Offline-first: sem Google Fonts em runtime.
import { mkdirSync, copyFileSync, existsSync, writeFileSync, statSync } from "node:fs";
const FAMILIES = [
  { name: "EB Garamond", pkg: "eb-garamond", subsets: ["latin", "greek"], variants: [[400, "normal"], [500, "normal"], [400, "italic"], [500, "italic"]] },
  { name: "Figtree", pkg: "figtree", subsets: ["latin"], variants: [[500, "normal"], [600, "normal"]] }
];
const RANGE = {
  latin: "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
  greek: "U+0370-03FF"
};
const out = "src/assets/fonts"; mkdirSync(out, { recursive: true });
let css = "", total = 0;
for (const f of FAMILIES) for (const sub of f.subsets) for (const [w, style] of f.variants) {
  if (sub === "greek" && !(w === 400 && style === "italic")) continue; // grego só no wordmark (itálico 400)
  const file = `${f.pkg}-${sub}-${w}-${style}.woff2`, src = `node_modules/@fontsource/${f.pkg}/files/${file}`;
  if (!existsSync(src)) { console.warn(`[fonts] ausente: ${file}`); continue; }
  copyFileSync(src, `${out}/${file}`); total += statSync(src).size;
  css += `@font-face{font-family:"${f.name}";font-style:${style};font-weight:${w};font-display:swap;src:url(../fonts/${file}) format("woff2");unicode-range:${RANGE[sub]}}\n`;
}
writeFileSync("src/assets/css/fonts.css", css);
console.log(`[fonts] ${(total / 1024).toFixed(0)} KB de WOFF2 (orçamento do plano: 80 KB)`);
