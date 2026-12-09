// Motor de edição. Único módulo que conhece Konva. API pública: createEditor(host, { onHistory }).
import Konva from "konva";
import limits from "../../../_data/whatsappLimits.json";
import { drawText, hitText, textBox } from "./text.js";
import { loadBitmap } from "./image-loader.js";
import { tracePath } from "./frame.js";
import { renderSticker, disposeCanvas } from "./render-export.js";
import { fitBudget } from "../export/budget-loop.js";
import { supportsWebP, toWebP } from "../export/webp-encoder.js";

const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const veilColor = () => { const n = parseInt(cssVar("--paper").slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},.68)`; };
let VEIL = veilColor(), VINHO = cssVar("--vinho");   // véu e contorno seguem o tema (refreshTheme)

export function createEditor(host, { onHistory = () => {}, onCommit = () => {}, onSelect = () => {} } = {}) {
  const ac = new AbortController(), on = (t, f, o) => host.addEventListener(t, f, { signal: ac.signal, ...o });
  let W = host.clientWidth || 320, bmp = null, srcBlob = null, selT = null, tool = "crop", fitN = 1, hist = [], hi = -1, wheelT;
  const doc = { img: { x: 0, y: 0, scale: 1, rot: 0 }, frame: { shape: "square", size: 0.7, pts: [] }, outline: 0, texts: [] };

  // Cena: foto, véu "vitrificado" com furo (evenodd) e contorno. Sem filtros por pixel (barato em aparelho fraco).
  const stage = new Konva.Stage({ container: host, width: W, height: W, listening: false });
  const layer = new Konva.Layer({ listening: false }); stage.add(layer);
  const node = new Konva.Image({ image: undefined });
  const path = (c) => { c.beginPath(); return tracePath(c, doc.frame, W); };
  const veil = new Konva.Shape({ sceneFunc(ctx) {
    if (!bmp) return; const c = ctx._context; c.save(); c.beginPath(); c.rect(0, 0, W, W); tracePath(c, doc.frame, W);
    c.fillStyle = VEIL; c.fill("evenodd"); c.restore();
  } });
  const edge = new Konva.Shape({ sceneFunc(ctx) {
    if (!bmp) return; const c = ctx._context, bb = path(c); if (!bb) return;
    c.save();
    if (doc.outline) { // prévia da borda: só a metade de fora da moldura
      c.beginPath(); c.rect(0, 0, W, W); tracePath(c, doc.frame, W); c.clip("evenodd");
      path(c); c.lineJoin = "round"; c.lineWidth = (2 * doc.outline * Math.max(bb.w, bb.h)) / (512 - 2 * doc.outline); c.strokeStyle = "#fff"; c.stroke();
    }
    path(c); c.lineWidth = 2.5; c.strokeStyle = VINHO; c.stroke(); c.restore();
  } });
  const tcx = document.createElement("canvas").getContext("2d");
  const tshape = new Konva.Shape({ sceneFunc(ctx) {
    if (!bmp) return; const c = ctx._context; for (const t of doc.texts) drawText(c, t);
    const s = doc.texts.find((t) => t.id === selT);
    if (s && tool === "text") { const b = textBox(c, s); c.save(); c.translate(s.x, s.y); c.rotate((s.rot * Math.PI) / 180); c.setLineDash([5, 4]); c.lineWidth = 1.5; c.strokeStyle = VINHO; c.strokeRect(-b.w / 2 - 6, -b.h / 2 - 4, b.w + 12, b.h + 8); c.restore(); }
  } });
  layer.add(node, veil, edge, tshape);

  const notify = () => { const t = doc.texts.find((x) => x.id === selT); onSelect(t ? { text: t.text, style: t.style, size: t.size / W } : null); layer.batchDraw(); };
  const sync = () => { const i = doc.img; node.setAttrs({ x: i.x, y: i.y, scaleX: i.scale, scaleY: i.scale, rotation: i.rot }); layer.batchDraw(); };
  // Histórico: snapshots normalizados por W (sobrevivem a redimensionamento). Guarda parâmetros, nunca bitmaps.
  const snap = () => JSON.stringify({ i: { x: doc.img.x / W, y: doc.img.y / W, s: doc.img.scale / W, r: doc.img.rot }, f: doc.frame, o: doc.outline, t: doc.texts.map((t) => ({ ...t, x: t.x / W, y: t.y / W, size: t.size / W })) });
  const restore = (j) => { const d = JSON.parse(j); Object.assign(doc.img, { x: d.i.x * W, y: d.i.y * W, scale: d.i.s * W, rot: d.i.r }); doc.frame = d.f; doc.outline = d.o;
    doc.texts = (d.t || []).map((t) => ({ ...t, x: t.x * W, y: t.y * W, size: t.size * W })); if (!doc.texts.some((t) => t.id === selT)) selT = null; sync(); notify(); };
  const emit = () => onHistory(hi > 0, hi < hist.length - 1);
  const commit = () => { const j = snap(); if (hist[hi] === j) return; hist = hist.slice(0, hi + 1); hist.push(j); if (hist.length > 30) hist.shift(); hi = hist.length - 1; emit(); onCommit(); };

  // Gestos (Pointer Events): 1 dedo move a foto (ou desenha o laço no modo Livre), 2 dedos ampliam/giram.
  const ptrs = new Map(); let g = null;
  const P = (e) => { const r = host.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const m2 = (p, q) => ({ d: Math.hypot(q.x - p.x, q.y - p.y) || 1, a: Math.atan2(q.y - p.y, q.x - p.x), c: { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 } });
  const begin = () => {
    const a = [...ptrs.values()], T = tool === "text" && selT;
    if (g?.t === "lasso" && a.length > 1) doc.frame.pts = g.prev;
    if (a.length === 1) {
      if (T) g = { t: "tpan", p: a[0] };
      else if (tool === "text") g = null;
      else if (doc.frame.shape === "free") { g = { t: "lasso", prev: doc.frame.pts }; doc.frame.pts = [[a[0].x / W, a[0].y / W]]; }
      else g = { t: "pan", p: a[0] };
    } else g = a.length > 1 ? { t: T ? "tpinch" : "pinch", ...m2(a[0], a[1]) } : null;
  };
  const curText = () => doc.texts.find((x) => x.id === selT);
  const xformT = (c1, c0, ps, da) => { const t = curText(); t.size = Math.max(W * 0.04, Math.min(t.size * ps, W * 0.6)); t.rot += (da * 180) / Math.PI; t.x += c1.x - c0.x; t.y += c1.y - c0.y; };
  const xform = (c1, c0, ps, da) => {
    const i = doc.img, s = Math.max(fitN * W * 0.15, Math.min(i.scale * ps, fitN * W * 12)); ps = s / i.scale;
    const vx = i.x - c0.x, vy = i.y - c0.y, co = Math.cos(da), si = Math.sin(da);
    i.x = c1.x + ps * (vx * co - vy * si); i.y = c1.y + ps * (vx * si + vy * co); i.scale = s; i.rot += (da * 180) / Math.PI;
  };
  on("pointerdown", (e) => { if (!bmp) return; host.setPointerCapture(e.pointerId); const p = P(e); ptrs.set(e.pointerId, p);
    if (tool === "text" && ptrs.size === 1) { selT = hitText(tcx, doc.texts, p); notify(); }
    begin(); });
  on("pointermove", (e) => {
    if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, P(e)); const a = [...ptrs.values()];
    if (g?.t === "pan") { doc.img.x += a[0].x - g.p.x; doc.img.y += a[0].y - g.p.y; g.p = a[0]; sync(); }
    else if (g?.t === "pinch") { const n = m2(a[0], a[1]); xform(n.c, g.c, n.d / g.d, n.a - g.a); Object.assign(g, n); sync(); }
    else if (g?.t === "tpan") { const t = curText(); t.x += a[0].x - g.p.x; t.y += a[0].y - g.p.y; g.p = a[0]; layer.batchDraw(); }
    else if (g?.t === "tpinch") { const n = m2(a[0], a[1]); xformT(n.c, g.c, n.d / g.d, n.a - g.a); Object.assign(g, n); layer.batchDraw(); }
    else if (g?.t === "lasso") { const pts = doc.frame.pts, l = pts[pts.length - 1];
      if (pts.length < 240 && Math.hypot(a[0].x - l[0] * W, a[0].y - l[1] * W) > 4) { pts.push([a[0].x / W, a[0].y / W]); layer.batchDraw(); } }
  });
  const up = (e) => {
    if (!ptrs.delete(e.pointerId)) return; const was = g;
    if (was?.t === "lasso" && doc.frame.pts.length < 3) doc.frame.pts = was.prev;
    if (ptrs.size === 0) { g = null; if (was) { commit(); if (was.t[0] === "t") notify(); } } else begin();
    layer.batchDraw();
  };
  on("pointerup", up); on("pointercancel", up);
  // Alternativas sem toque (acessibilidade e desktop): roda, setas, + − e [ ].
  const zoomAt = (c, f) => { if (bmp) { xform(c, c, f, 0); sync(); } };
  on("wheel", (e) => { e.preventDefault(); zoomAt(P(e), Math.exp(-e.deltaY * 0.0015)); clearTimeout(wheelT); wheelT = setTimeout(commit, 300); }, { passive: false });
  on("keydown", (e) => {
    if (!bmp) return; const c = { x: W / 2, y: W / 2 }, d = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key];
    const T = tool === "text" && curText();
    if (T) {
      if (d) { T.x += d[0]; T.y += d[1]; } else if (e.key === "+" || e.key === "=") T.size = Math.min(W * 0.6, T.size * 1.1);
      else if (e.key === "-") T.size = Math.max(W * 0.04, T.size / 1.1); else if (e.key === "[" || e.key === "]") T.rot += e.key === "]" ? 5 : -5; else return;
      e.preventDefault(); layer.batchDraw(); clearTimeout(wheelT); wheelT = setTimeout(commit, 300); return;
    }
    if (d) { doc.img.x += d[0]; doc.img.y += d[1]; sync(); }
    else if (e.key === "+" || e.key === "=") zoomAt(c, 1.1); else if (e.key === "-") zoomAt(c, 1 / 1.1);
    else if (e.key === "[" || e.key === "]") { doc.img.rot += e.key === "]" ? 5 : -5; sync(); } else return;
    e.preventDefault(); clearTimeout(wheelT); wheelT = setTimeout(commit, 300);
  });
  const ro = new ResizeObserver(() => {
    const nw = host.clientWidth; if (!nw || nw === W) return;
    const s = snap(); W = nw; stage.size({ width: W, height: W }); restore(s);
  });
  ro.observe(host);

  return {
    async loadImage(file) {
      const b = await loadBitmap(file); bmp?.close?.(); bmp = b; srcBlob = null;
      node.image(b); node.size({ width: b.width, height: b.height }); node.offset({ x: b.width / 2, y: b.height / 2 });
      const fit = Math.min(W / b.width, W / b.height); fitN = fit / W;
      Object.assign(doc.img, { x: W / 2, y: W / 2, scale: fit, rot: 0 }); doc.frame.pts = []; doc.frame.size = 0.7; doc.outline = 0; doc.texts = []; selT = null;
      hist = []; hi = -1; sync(); commit(); return { width: b.width, height: b.height };
    },
    hasImage: () => !!bmp,
    hasFrame: () => doc.frame.shape !== "free" || doc.frame.pts.length >= 3,
    setShape(s) { doc.frame.shape = s; layer.batchDraw(); commit(); },
    setSize(v, done) { doc.frame.size = v; layer.batchDraw(); if (done) commit(); },
    setOutline(px, done) { doc.outline = px; layer.batchDraw(); if (done) commit(); },
    undo() { if (hi > 0) { restore(hist[--hi]); emit(); } },
    redo() { if (hi < hist.length - 1) { restore(hist[++hi]); emit(); } },
    // 512×512 transparente → WebP ≤ limite. `reduceDetail` renderiza a 75% e amplia (menos entropia).
    async exportSticker({ onAttempt, reduceDetail = false } = {}) {
      if (!(await supportsWebP())) throw new Error("WEBP_UNSUPPORTED");
      if (doc.texts.length) await document.fonts?.load?.("600 40px Figtree");
      const cv = renderSticker(bmp, doc, W, { size: limits.sticker.width, detail: reduceDetail ? 0.75 : 1 });
      try {
        return await fitBudget(async (q) => { await new Promise((r) => setTimeout(r, 0)); return toWebP(cv, q); }, { maxBytes: limits.sticker.maxBytes, onAttempt });
      } finally { disposeCanvas(cv); }
    },
    setTool(t) { tool = t; if (t !== "text") selT = null; notify(); },
    hasTexts: () => doc.texts.length > 0,
    addText(text) { const n = doc.texts.length; selT = Math.random().toString(36).slice(2, 9);
      doc.texts.push({ id: selT, text, x: W / 2, y: W * (0.5 + 0.12 * (n % 3)), size: W * 0.12, rot: 0, style: "light" }); notify(); commit(); },
    updateText(patch, done) { const t = curText(); if (!t) return; if ("size" in patch) patch = { ...patch, size: patch.size * W }; Object.assign(t, patch); layer.batchDraw(); if (done) commit(); },
    removeText() { doc.texts = doc.texts.filter((x) => x.id !== selT); selT = null; notify(); commit(); },
    refreshTheme() { VEIL = veilColor(); VINHO = cssVar("--vinho"); layer.batchDraw(); },
    getState: () => ({ shape: doc.frame.shape, size: doc.frame.size, outline: doc.outline }),
    // Rascunho: foto de trabalho (codificada uma vez) + parâmetros normalizados.
    async getDraft() {
      if (!bmp) return null;
      srcBlob ||= await new Promise((res) => { const cv = document.createElement("canvas"); cv.width = bmp.width; cv.height = bmp.height; cv.getContext("2d").drawImage(bmp, 0, 0); cv.toBlob((b) => { cv.width = 0; res(b); }, "image/webp", 0.9); });
      return { src: srcBlob, snap: snap(), savedAt: Date.now() };
    },
    async restoreDraft(d) {
      const b = await createImageBitmap(d.src); bmp?.close?.(); bmp = b; srcBlob = d.src;
      node.image(b); node.size({ width: b.width, height: b.height }); node.offset({ x: b.width / 2, y: b.height / 2 });
      fitN = Math.min(W / b.width, W / b.height) / W; hist = []; hi = -1; restore(d.snap); commit();
    },
    // Zera foto, moldura, textos, histórico e gestos (usado após cravar). Mantém stage e listeners.
    clear() {
      ptrs.clear(); g = null; clearTimeout(wheelT); bmp?.close?.(); bmp = null; srcBlob = null; node.image(undefined);
      Object.assign(doc.img, { x: 0, y: 0, scale: 1, rot: 0 }); doc.frame = { shape: "square", size: 0.7, pts: [] }; doc.outline = 0; doc.texts = []; selT = null;
      hist = []; hi = -1; emit(); notify();
    },
    destroy() { ac.abort(); ro.disconnect(); stage.destroy(); bmp?.close?.(); bmp = null; },
  };
}
