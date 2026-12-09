// Letreiro de figurinha: preenchimento claro/escuro com contorno invertido. Puro (recebe o ctx), usado no preview e na exportação.
export const FONT = (s) => `600 ${s}px Figtree, system-ui, sans-serif`;
export function drawText(c, t) {
  c.save(); c.translate(t.x, t.y); c.rotate((t.rot * Math.PI) / 180); c.font = FONT(t.size); c.textAlign = "center"; c.textBaseline = "middle";
  c.lineJoin = "round"; c.lineWidth = t.size * 0.16; const dark = t.style === "dark";
  c.strokeStyle = dark ? "#fff" : "#14110F"; c.fillStyle = dark ? "#14110F" : "#fff"; c.strokeText(t.text, 0, 0); c.fillText(t.text, 0, 0); c.restore();
}
export function textBox(c, t) { c.save(); c.font = FONT(t.size); const w = c.measureText(t.text).width; c.restore(); return { w: w + t.size * 0.16, h: t.size * 1.2 }; }
// Toque dentro do retângulo (girado) de um texto, com 10 px de folga. O último da lista fica por cima.
export function hitText(c, texts, p) {
  for (let i = texts.length - 1; i >= 0; i--) {
    const t = texts[i], b = textBox(c, t), a = (-t.rot * Math.PI) / 180, dx = p.x - t.x, dy = p.y - t.y;
    const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
    if (Math.abs(lx) <= b.w / 2 + 10 && Math.abs(ly) <= b.h / 2 + 10) return t.id;
  }
  return null;
}
