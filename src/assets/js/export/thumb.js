// Miniatura de 160 px para a Home e o detalhe (evita decodificar figurinhas de 512 px em listas).
export async function makeThumb(blob, size = 160) {
  const bm = await createImageBitmap(blob), cv = document.createElement("canvas"); cv.width = cv.height = size;
  const c = cv.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(bm, 0, 0, size, size); bm.close();
  return new Promise((res) => cv.toBlob((b) => { cv.width = 0; res(b); }, "image/webp", 0.8));
}
