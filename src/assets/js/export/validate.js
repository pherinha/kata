import limits from "../../../_data/whatsappLimits.json";
const tag = (u8) => String.fromCharCode(...u8);
// Verifica um blob de figurinha: peso, assinatura RIFF/WEBP e dimensões reais (decodificando).
export async function validateSticker(blob) {
  const L = limits.sticker, issues = [];
  if (blob.size > L.maxBytes) issues.push("bytes");
  const h = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  if (tag(h.slice(0, 4)) !== "RIFF" || tag(h.slice(8, 12)) !== "WEBP") issues.push("format");
  const bm = await createImageBitmap(blob);
  if (bm.width !== L.width || bm.height !== L.height) issues.push("dimensions");
  bm.close();
  return { ok: issues.length === 0, issues };
}
export function validatePack(count) {
  const { minStickers: min, maxStickers: max } = limits.pack;
  return count < min ? { ok: false, issue: "min", missing: min - count } : count > max ? { ok: false, issue: "max" } : { ok: true };
}
