// Busca binária de qualidade WebP até caber em maxBytes. Puro: recebe `encode(q) -> Promise<Blob>`.
export async function fitBudget(encode, { maxBytes, lo = 0.3, hi = 0.92, maxTries = 7, onAttempt = () => {} }) {
  let n = 0, best = null;
  const attempt = async (q) => { const blob = await encode(q); n++; onAttempt({ n, quality: q, bytes: blob.size, fits: blob.size <= maxBytes }); return blob; };
  let blob = await attempt(hi);
  if (blob.size <= maxBytes) return { ok: true, blob, quality: hi, bytes: blob.size, attempts: n };
  let a = lo, b = hi;
  while (n < maxTries && b - a > 0.02) {
    const q = (a + b) / 2; blob = await attempt(q);
    if (blob.size <= maxBytes) { best = { blob, quality: q }; a = q; } else b = q;
  }
  if (!best) { // nada coube na busca: última chance no piso de qualidade
    blob = await attempt(lo);
    if (blob.size > maxBytes) return { ok: false, blob, quality: lo, bytes: blob.size, attempts: n };
    best = { blob, quality: lo };
  }
  return { ok: true, blob: best.blob, quality: best.quality, bytes: best.blob.size, attempts: n };
}
