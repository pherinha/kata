import limits from "../../../_data/whatsappLimits.json";
// Ícone da bandeja: 96×96, PNG (formato do ícone no exemplo oficial), ≤ 50 KB, a partir da figurinha escolhida.
export async function makeTrayPng(blob) {
  const { width: w, height: h, maxBytes } = limits.tray, bm = await createImageBitmap(blob);
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const c = cv.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(bm, 0, 0, w, h); bm.close();
  const png = await new Promise((res) => cv.toBlob(res, "image/png")); cv.width = cv.height = 0;
  if (!png || png.size > maxBytes) throw Object.assign(new Error("TRAY_TOO_BIG"), { code: "TRAY_TOO_BIG" });
  return png;
}
