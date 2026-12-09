const $ = (s) => document.querySelector(s);
// Pede um nome (novo/renomear relicário) num <dialog> modal. Resolve com o texto ou null.
export function askName({ title, value = "", cta = "Salvar" }) {
  return new Promise((resolve) => {
    const d = $("#dlgName"), input = $("#dn-in"), ac = new AbortController(), on = (el, ev, f) => el.addEventListener(ev, f, { signal: ac.signal });
    $("#dn-t").textContent = title; $("#dn-ok").textContent = cta; input.value = value; $("#dn-err").textContent = "";
    const end = (v) => { ac.abort(); if (d.open) d.close(); resolve(v); };
    const ok = () => { const v = input.value.trim(); if (!v) { $("#dn-err").textContent = "Dê um nome ao relicário."; input.focus(); return; } end(v); };
    on($("#dn-ok"), "click", ok); on($("#dn-cancel"), "click", () => end(null)); on(d, "cancel", () => end(null));
    on(input, "keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); ok(); } });
    d.showModal(); input.focus(); input.select();
  });
}
