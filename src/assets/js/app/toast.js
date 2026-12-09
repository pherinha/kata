let t;
// Toast com ação opcional (ex.: Desfazer). Com ação, fica ≥ 6 s e aceita toque.
export function toast(msg, { action, onAction, ms = 2600 } = {}) {
  const el = document.getElementById("toast"); el.textContent = msg; el.classList.toggle("act", !!action);
  if (action) { const b = document.createElement("button"); b.type = "button"; b.className = "tbtn"; b.textContent = action;
    b.onclick = () => { clearTimeout(t); el.classList.remove("on"); onAction?.(); }; el.append(b); }
  el.classList.add("on"); clearTimeout(t); t = setTimeout(() => el.classList.remove("on"), action ? Math.max(ms, 6000) : ms);
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-toast]"); if (b) toast(b.dataset.toast); });
