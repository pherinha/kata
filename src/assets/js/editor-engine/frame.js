// Traça a moldura no ctx (coordenadas do stage, lado W) e devolve a caixa {x,y,w,h}; null se ainda não há moldura.
export function tracePath(c, f, W) {
  const s = f.size * W, cx = W / 2, cy = W / 2;
  if (f.shape === "circle") { c.moveTo(cx + s / 2, cy); c.arc(cx, cy, s / 2, 0, Math.PI * 2); c.closePath(); return { x: cx - s / 2, y: cy - s / 2, w: s, h: s }; }
  if (f.shape === "square") {
    const r = s * 0.06, x = cx - s / 2, y = cy - s / 2;
    c.moveTo(x + r, y); c.arcTo(x + s, y, x + s, y + s, r); c.arcTo(x + s, y + s, x, y + s, r);
    c.arcTo(x, y + s, x, y, r); c.arcTo(x, y, x + s, y, r); c.closePath(); return { x, y, w: s, h: s };
  }
  const P = f.pts.map(([x, y]) => [x * W, y * W]); if (P.length < 3) return null;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = P.length, m0 = mid(P[n - 1], P[0]);
  c.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) { const m = mid(P[i], P[(i + 1) % n]); c.quadraticCurveTo(P[i][0], P[i][1], m[0], m[1]); }
  c.closePath();
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x || 1, h: Math.max(...ys) - y || 1 };
}
