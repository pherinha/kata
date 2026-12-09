import { tracePath } from "./frame.js";
import { drawText } from "./text.js";
// Renderiza a figurinha em Canvas 2D puro (exato `size`×`size`, fundo transparente), independente do DPR da tela.
export function renderSticker(bmp, doc, W, { size = 512, detail = 1 } = {}) {
  const f = doc.frame, tmp = document.createElement("canvas").getContext("2d"), bb = tracePath(tmp, f, W);
  if (!bb) throw new Error("NO_FRAME");
  const m = doc.outline, k = (size - 2 * m) / Math.max(bb.w, bb.h);       // m = borda de adesivo em px de saída
  const work = Math.round(size * detail), kk = (k * work) / size, mm = (m * work) / size;
  const cv = document.createElement("canvas"); cv.width = cv.height = work;
  const c = cv.getContext("2d"); c.imageSmoothingQuality = "high";
  c.setTransform(kk, 0, 0, kk, (work - bb.w * kk) / 2 - bb.x * kk, (work - bb.h * kk) / 2 - bb.y * kk);
  c.save(); c.beginPath(); tracePath(c, f, W); c.clip();
  const i = doc.img; c.translate(i.x, i.y); c.rotate((i.rot * Math.PI) / 180); c.scale(i.scale, i.scale);
  c.drawImage(bmp, -bmp.width / 2, -bmp.height / 2); c.restore();
  if (m) { c.save(); c.globalCompositeOperation = "destination-over"; c.beginPath(); tracePath(c, f, W);
    c.lineJoin = "round"; c.lineWidth = (2 * mm) / kk; c.strokeStyle = "#fff"; c.stroke(); c.restore(); }
  for (const t of doc.texts || []) drawText(c, t);   // letreiros por cima de tudo, também fora da moldura
  if (detail === 1) return cv;
  const out = document.createElement("canvas"); out.width = out.height = size;
  const o = out.getContext("2d"); o.imageSmoothingQuality = "high"; o.drawImage(cv, 0, 0, size, size);
  cv.width = cv.height = 0; return out;
}
export const disposeCanvas = (cv) => { cv.width = cv.height = 0; };
