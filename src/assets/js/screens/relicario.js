import { repo } from "../storage/index.js";
import { h, clear } from "../app/dom.js";
import { askName } from "../app/dialogs.js";
import { toast } from "../app/toast.js";
import { addAndReport } from "../native/whatsapp.js";

const $ = (s) => document.querySelector(s);
let pack = null, stickers = [], urls = [], sel = null, dlgUrl = null;
const revoke = () => { urls.forEach(URL.revokeObjectURL); urls = []; };
const date = (t) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "long" }).format(t);

async function load(id) {
  pack = await repo.getPack(id);
  if (!pack) { toast("Relicário não encontrado."); location.hash = "home"; return; }
  stickers = await repo.listStickers(id); const st = repo.status(pack), cells = [];
  for (const [i, s] of stickers.entries()) {
    const u = URL.createObjectURL(await repo.thumb(s.id)); urls.push(u);
    cells.push(h("li", {}, h("button", { class: "cell", type: "button", onclick: () => openSticker(i),
      "aria-label": `Figurinha ${i + 1} de ${stickers.length}, emoji ${s.emojis.join(" ")}${pack.trayStickerId === s.id ? ", ícone do relicário" : ""}` },
      h("img", { src: u, alt: "" }), pack.trayStickerId === s.id ? h("span", { class: "badge" }, "Ícone") : null)));
  }
  if (!st.full) cells.push(h("li", {}, h("a", { class: "cell add", href: "#editor", onclick: () => sessionStorage.setItem("kata.dest", pack.id) }, "+ Nova")));
  $("#h-rel").textContent = pack.name; $("#relCount").textContent = `${st.count} de 30 figurinhas`;
  clear($("#relGrid")); $("#relGrid").append(...cells);
  $("#relHint").textContent = st.ready ? "Pronto para adicionar ao WhatsApp." : `Faltam ${st.missing} figurinha${st.missing === 1 ? "" : "s"} para adicionar ao WhatsApp.`;
  $("#relWA").disabled = !st.ready; $("#relShare").disabled = st.count === 0;
}
async function openSticker(i) {
  sel = stickers[i]; if (dlgUrl) URL.revokeObjectURL(dlgUrl); dlgUrl = URL.createObjectURL(await repo.blob(sel.id));
  $("#ds-img").src = dlgUrl; $("#ds-meta").textContent = `Cravada em ${date(sel.createdAt)}. Emoji: ${sel.emojis.join(" ")}. ${Math.round(sel.bytes / 1000)}\u00a0KB.`;
  $("#ds-tray").disabled = pack.trayStickerId === sel.id; $("#ds-left").disabled = i === 0; $("#ds-right").disabled = i === stickers.length - 1;
  $("#dlgSt").showModal();
}
const closeSticker = () => { $("#dlgSt").close(); };
const refresh = () => load(pack.id);
function wire() {
  $("#ds-close").onclick = closeSticker;
  $("#ds-tray").onclick = async () => { await repo.setTray(pack.id, sel.id); closeSticker(); await refresh(); toast("Ícone do relicário atualizado."); };
  for (const [id, d] of [["ds-left", -1], ["ds-right", 1]]) $("#" + id).onclick = async () => { await repo.moveSticker(pack.id, sel.id, d); closeSticker(); await refresh(); toast("Figurinha movida."); };
  $("#ds-dl").onclick = () => { const a = h("a", { href: dlgUrl, download: `figurinha-${stickers.indexOf(sel) + 1}.webp` }); document.body.append(a); a.click(); a.remove(); };
  $("#ds-rm").onclick = async () => {
    const snap = await repo.removeSticker(sel.id); closeSticker(); await refresh();
    toast("Figurinha removida.", { action: "Desfazer", onAction: async () => { await repo.restoreSticker(snap); await refresh(); } });
  };
  $("#relRename").onclick = async () => {
    const n = await askName({ title: "Renomear relicário", value: pack.name }); if (!n) return;
    try { await repo.renamePack(pack.id, n); await refresh(); } catch { toast("Nome inválido. Use até 40 caracteres."); }
  };
  $("#relDelete").onclick = async () => {
    const snap = await repo.deletePack(pack.id), name = pack.name; location.hash = "home";
    toast(`“${name}” apagado.`, { action: "Desfazer", onAction: async () => { await repo.restorePack(snap); document.dispatchEvent(new Event("kata:packs")); } });
  };
  $("#relWA").onclick = () => addAndReport(pack.id);
  $("#relShare").onclick = async () => {
    const files = await Promise.all(stickers.map(async (s, i) => new File([await repo.blob(s.id)], `figurinha-${i + 1}.webp`, { type: "image/webp" })));
    if (!navigator.canShare?.({ files })) return toast("Este navegador não compartilha arquivos. Baixe cada figurinha.");
    try { await navigator.share({ files, title: pack.name }); } catch (e) { if (e.name !== "AbortError") toast("Não foi possível compartilhar."); }
  };
}
let wired = false;
export function mount(id) { if (!wired) { wire(); wired = true; } load(id); }
export function unmount() { revoke(); if (dlgUrl) URL.revokeObjectURL(dlgUrl); dlgUrl = null; }
