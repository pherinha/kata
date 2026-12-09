// Verifica os pares de contraste (WCAG 2.2) nos temas claro e escuro. Falha o build se algum não passar.
import { readFileSync } from "node:fs";
const t = JSON.parse(readFileSync("src/_data/tokens.json", "utf8"));
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
let bad = 0;
for (const mode of ["light", "dark"]) for (const [fg, bg, min] of t.pairs) {
  const [a, b] = [lum(t[mode][fg]), lum(t[mode][bg])], r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), ok = r >= min;
  if (!ok) bad++; console.log(`${ok ? "ok  " : "FAIL"} [${mode}] ${fg} em ${bg}: ${r.toFixed(2)}:1 (mín. ${min})`);
}
process.exit(bad ? 1 : 0);
