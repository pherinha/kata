let support;
// Safari (web) cai para PNG ao pedir WebP; detecta para não gerar arquivo inválido. Fallback WASM: pendente.
export function supportsWebP() {
  return (support ??= new Promise((res) => {
    const c = document.createElement("canvas"); c.width = c.height = 1;
    c.toBlob((b) => res(!!b && b.type === "image/webp"), "image/webp", 0.5);
  }));
}
export const toWebP = (canvas, q) =>
  new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("ENCODE_FAILED"))), "image/webp", q));
