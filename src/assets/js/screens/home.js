import { repo } from "../storage/index.js";
import { h, clear } from "../app/dom.js";
import { askName } from "../app/dialogs.js";
import { toast } from "../app/toast.js";
import { addAndReport } from "../native/whatsapp.js";

let urls = [], tok = 0;
const plural = (n) => `${n} figurinha${n === 1 ? "" : "s"}`;
const label = (st) => (st.ready ? plural(st.count) : `${plural(st.count)}. Faltam ${st.missing}.`);
const thumbEl = (u) => h("div", { class: "thumb" }, u ? h("img", { src: u, alt: "" }) : null);
const revoke = (list) => list.forEach(URL.revokeObjectURL);

async function newPack() {
  const name = await askName({ title: "Novo relicário", cta: "Criar" }); if (!name) return;
  try { location.hash = "relicario/" + (await repo.createPack(name)).id; } catch { toast("Não foi possível criar o relicário."); }
}
async function render() {
  const me = ++tok, packs = await repo.listPacks(), mine = [];
  const thumbs = async (p, n) => Promise.all(p.order.slice(0, n).map(async (id) => { const b = await repo.thumb(id); if (!b) return null; const u = URL.createObjectURL(b); mine.push(u); return u; }));
  const cards = await Promise.all(packs.map(async (p, i) => ({ p, st: repo.status(p), t: await thumbs(p, i === 0 ? 3 : 4) })));
  if (me !== tok) return revoke(mine);
  const root = document.getElementById("homeBody"), old = urls; urls = mine; clear(root);
  if (!cards.length) root.append(h("div", { class: "vazio" }, h("p", {}, "Um relicário guarda de 3 a 30 figurinhas."), h("button", { class: "btn pink", type: "button", onclick: newPack }, "Criar relicário")));
  else {
    const [{ p, st, t }, ...rest] = cards, pad = (a, n) => Array.from({ length: n }, (_, i) => a[i] ?? null);
    root.append(h("article", { class: "hero" + (st.ready ? " done" : "") },
      h("a", { class: "cover", href: "#relicario/" + p.id, "aria-label": `Abrir ${p.name}` },
        h("div", { class: "thumbs", "aria-hidden": "true" }, pad(t, 3).map(thumbEl)), h("h2", { class: "name" }, p.name), h("p", { class: "meta" }, label(st))),
      h("button", { class: "btn silver", type: "button", disabled: !st.ready, onclick: () => addAndReport(p.id) }, "Adicionar ao WhatsApp")));
    root.append(h("div", { class: "grid" }, rest.map(({ p, st, t }) =>
      h("a", { class: "tile " + (st.ready ? "nicho" : "falta"), href: "#relicario/" + p.id },
        h("div", { class: "mini", "aria-hidden": "true" }, pad(t, 4).map(thumbEl)), h("h2", { class: "name" }, p.name), h("p", { class: "meta" }, label(st)))),
      h("button", { class: "tile falta", type: "button", onclick: newPack }, h("h2", { class: "name" }, "+ Novo relicário"))));
    if (!rest.length) root.querySelector(".grid").style.marginTop = "22px";
  }
  revoke(old);
}
document.addEventListener("kata:packs", () => { if (!document.getElementById("home").hidden) render(); });
export function mount() { render(); }
export function unmount() { tok++; revoke(urls); urls = []; }
