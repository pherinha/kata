// Valida o campo de emojis da figurinha (1 a 3, só pictogramas). Devolve a lista ou null.
export function parseEmojis(text, max = 3) {
  const s = String(text ?? "").trim();
  const parts = (typeof Intl !== "undefined" && Intl.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].map((x) => x.segment) : [...s]).filter((x) => x.trim());
  return parts.length >= 1 && parts.length <= max && parts.every((x) => /\p{Extended_Pictographic}/u.test(x)) ? parts : null;
}
