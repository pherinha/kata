import { repo } from "../storage/index.js";
import { toast } from "../app/toast.js";
import { getTheme, setTheme } from "../app/theme.js";
import { pref, setPref } from "../app/prefs.js";

const $ = (s) => document.querySelector(s); let wired = false;
function wire() {
  document.querySelectorAll("input[name=theme]").forEach((r) => r.addEventListener("change", () => setTheme(r.value)));
  $("#hapt").addEventListener("change", (e) => setPref("haptics", e.target.checked ? "on" : "off"));
  $("#clearDraft").onclick = async () => { await repo.clearDraft(); toast("Rascunho apagado."); };
}
export async function mount() {
  if (!wired) { wire(); wired = true; }
  document.querySelector(`input[name=theme][value=${getTheme()}]`).checked = true; $("#hapt").checked = pref("haptics", "on") !== "off";
  const e = await navigator.storage?.estimate?.();
  $("#stor").textContent = e ? `${(e.usage / 1048576).toFixed(1)} MB usados por relicários e rascunhos.` : "Uso de espaço indisponível neste navegador.";
}
export function unmount() {}
