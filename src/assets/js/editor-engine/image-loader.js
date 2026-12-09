const MAX = (navigator.deviceMemory || 4) <= 2 ? 1536 : 2048;   // lado maior da imagem de trabalho
const natural = (file) => new Promise((res, rej) => {
  const u = URL.createObjectURL(file), i = new Image();
  i.onload = () => { res([i.naturalWidth, i.naturalHeight]); URL.revokeObjectURL(u); };
  i.onerror = () => { URL.revokeObjectURL(u); rej(new Error("DECODE_FAILED")); };
  i.src = u;
});
// Decodifica reduzindo já na decodificação quando possível (menos pico de memória); fallback: decodificar e reduzir no canvas.
export async function loadBitmap(file) {
  try {
    const [w, h] = await natural(file), k = Math.min(1, MAX / Math.max(w, h)), opt = { imageOrientation: "from-image" };
    if (k < 1) {
      const b = await createImageBitmap(file, { ...opt, resizeWidth: Math.round(w * k), resizeHeight: Math.round(h * k), resizeQuality: "high" });
      if (Math.abs(b.width / b.height - w / h) < 0.03) return b;   // orientação coerente
      b.close();
    }
    const full = await createImageBitmap(file, opt), k2 = Math.min(1, MAX / Math.max(full.width, full.height));
    if (k2 >= 1) return full;
    const cv = document.createElement("canvas"); cv.width = Math.round(full.width * k2); cv.height = Math.round(full.height * k2);
    cv.getContext("2d").drawImage(full, 0, 0, cv.width, cv.height); full.close();
    const b = await createImageBitmap(cv); cv.width = cv.height = 0; return b;
  } catch { throw new Error("DECODE_FAILED"); }
}
