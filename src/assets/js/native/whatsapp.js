// Ponte com o WhatsApp (Android). Grava a pasta do pacote no Filesystem e pede ao plugin nativo para adicioná-lo.
import limits from "../../../_data/whatsappLimits.json";
import { repo } from "../storage/index.js";
import { toast } from "../app/toast.js";
import { makeTrayPng } from "../export/tray.js";
import { validateForWhatsApp, buildPackJson } from "./pack-json.js";
import { haptic } from "./haptics.js";

export const isNativeAndroid = () => window.Capacitor?.isNativePlatform?.() && window.Capacitor.getPlatform() === "android";
const b64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(blob); });

export async function addPackToWhatsApp(packId) {
  if (!isNativeAndroid()) return { status: "unsupported" };
  const pack = await repo.getPack(packId), stickers = await repo.listStickers(packId);
  const issues = validateForWhatsApp(pack, stickers, limits); if (issues.length) return { status: "invalid", issues };
  const [{ Filesystem, Directory, Encoding }, { registerPlugin }] = await Promise.all([import("@capacitor/filesystem"), import("@capacitor/core")]);
  const Kata = registerPlugin("KataStickers"), inst = await Kata.isWhatsAppInstalled();
  if (!inst.consumer && !inst.business) return { status: "no-whatsapp" };
  const dir = `kata/packs/${pack.identifier}`, base = { directory: Directory.Data, recursive: true };
  try { await Filesystem.rmdir({ path: dir, directory: Directory.Data, recursive: true }); } catch { /* primeira vez */ }
  const tray = await makeTrayPng(await repo.blob(pack.trayStickerId ?? pack.order[0]));
  await Filesystem.writeFile({ ...base, path: `${dir}/tray.png`, data: await b64(tray) });
  for (const s of stickers) await Filesystem.writeFile({ ...base, path: `${dir}/${s.id}.webp`, data: await b64(await repo.blob(s.id)) });
  // pack.json por último: é o que o provider usa para saber que o pacote está completo
  await Filesystem.writeFile({ ...base, path: `${dir}/pack.json`, data: JSON.stringify(buildPackJson(pack, stickers)), encoding: Encoding.UTF8 });
  if (!(await Kata.packFilesExist({ identifier: pack.identifier })).value) return { status: "files-missing" };
  const r = await Kata.addPack({ identifier: pack.identifier, name: pack.name });
  return { status: r.added ? "added" : "cancelled" };
}

const plural = (n) => `${n} figurinha${n === 1 ? "" : "s"}`;
export async function addAndReport(packId) {
  let r;
  try { r = await addPackToWhatsApp(packId); } catch (e) { console.error("[kata] WhatsApp:", e); r = { status: "error", code: e.code ?? e.message }; }
  const msg = {
    unsupported: "No navegador, use Compartilhar. A adição direta ao WhatsApp funciona no app Android.",
    "no-whatsapp": "Instale o WhatsApp para adicionar este relicário.",
    "files-missing": "O app não achou os arquivos do relicário. Tente de novo.",
    added: "Relicário adicionado ao WhatsApp.", cancelled: "Adição cancelada.",
    error: r.code === "TRAY_TOO_BIG" ? "O ícone do relicário ficou grande demais. Escolha outra figurinha como ícone." : "Não foi possível adicionar ao WhatsApp. Tente de novo.",
    invalid: (r.issues ?? []).map((i) => ({ MIN: `Faltam ${plural(i.missing ?? 0)}.`, MAX: "O relicário passa de 30 figurinhas.", NAME: "O nome é longo demais.", EMOJIS: "Há figurinha sem emoji válido.", BYTES: "Há figurinha acima de 100 KB." }[i.code])).filter(Boolean)[0] ?? "O relicário não cumpre os requisitos do WhatsApp.",
  }[r.status];
  toast(msg); haptic(r.status === "added" ? "success" : r.status === "unsupported" || r.status === "cancelled" ? "light" : "error");
  return r;
}
