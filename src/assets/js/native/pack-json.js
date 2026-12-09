// Gera o pack.json (formato do contents.json oficial, um pacote) e valida os requisitos do WhatsApp. Puro e testável.
export function validateForWhatsApp(pack, stickers, limits) {
  const issues = [], { minStickers: min, maxStickers: max } = limits.pack;
  if (stickers.length < min) issues.push({ code: "MIN", missing: min - stickers.length });
  if (stickers.length > max) issues.push({ code: "MAX" });
  if (pack.name.length > 128 || pack.publisher.length > 128) issues.push({ code: "NAME" });
  for (const s of stickers) {
    if (s.emojis.length < 1 || s.emojis.length > limits.emojisPerSticker.max) issues.push({ code: "EMOJIS", id: s.id });
    if (s.bytes > limits.sticker.maxBytes) issues.push({ code: "BYTES", id: s.id });
  }
  return issues;
}
// image_data_version muda a cada alteração do pacote: é o que faz o WhatsApp atualizar figurinhas já adicionadas.
export function buildPackJson(pack, stickers, { trayFile = "tray.png" } = {}) {
  return {
    identifier: pack.identifier, name: pack.name, publisher: pack.publisher, tray_image_file: trayFile,
    publisher_email: "", publisher_website: "", privacy_policy_website: "", license_agreement_website: "",
    image_data_version: String(pack.updatedAt), avoid_cache: false, animated_sticker_pack: false,
    stickers: stickers.map((s) => ({ image_file: `${s.id}.webp`, emojis: s.emojis, accessibility_text: "Figurinha" })),
  };
}
