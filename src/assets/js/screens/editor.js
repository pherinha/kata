// Tela do editor: liga a UI ao motor (carregado sob demanda), ao sheet de exportação e ao storage de relicários.
import { toast } from "../app/toast.js";
import { h } from "../app/dom.js";
import { repo } from "../storage/index.js";
import { validateSticker } from "../export/validate.js";
import { makeThumb } from "../export/thumb.js";
import { parseEmojis } from "../export/emoji.js";
import { haptic } from "../native/haptics.js";

const $ = (s) => document.querySelector(s);
const RM = matchMedia("(prefers-reduced-motion:reduce)").matches, wait = (ms) => new Promise((r) => setTimeout(r, RM ? 80 : ms));
const kb = (b) => `${Math.round(b / 1000)}\u00a0KB`, ICON = { ok: "i-ok", fail: "i-x", pend: "i-pend" };
let engine = null, opener = null, runId = 0, url = null, last = null, draftT = null;

function rule(k, state, val) {
  const li = document.querySelector(`[data-k=${k}]`);
  li.querySelector(".ic").innerHTML = `<svg class="ic ${state}" aria-hidden="true"><use href="#${ICON[state]}"/></svg>`;
  if (val) li.querySelector(".v").textContent = val;
}
function setPreview(blob) {
  if (url) URL.revokeObjectURL(url); url = blob ? URL.createObjectURL(blob) : null;
  const img = $("#prev"); img.hidden = !url; if (url) img.src = url; else img.removeAttribute("src");
}
function onTextSelect(t) {
  $("#txt").disabled = $("#tDel").disabled = $("#tsize").disabled = !t;
  if (!t) { $("#txt").value = ""; return; }
  if (document.activeElement !== $("#txt")) $("#txt").value = t.text;
  $("#tsize").value = Math.round(t.size * 100); document.querySelector(`input[name=tstyle][value=${t.style}]`).checked = true;
}
function setTool(t) {
  engine.setTool(t); $("#tCorte").setAttribute("aria-pressed", t === "crop"); $("#tTexto").setAttribute("aria-pressed", t === "text");
  $("#cropCtl").hidden = t !== "crop"; $("#textCtl").hidden = t !== "text"; if (t === "text" && !engine.hasTexts()) $("#tAdd").focus();
}
const ferr = (m) => { $("#ferr").textContent = m; };
// Rascunho: parâmetros + foto reduzida, salvos após edições e ao ir para segundo plano (o Android pode matar o app).
async function saveDraft() { try { const d = engine?.hasImage() && (await engine.getDraft()); if (d && engine.hasImage()) await repo.setDraft(d); } catch { /* sem espaço: ignora */ } }
const scheduleDraft = () => { clearTimeout(draftT); draftT = setTimeout(saveDraft, 2000); };
function syncControls() { const s = engine.getState(); $("#size").value = Math.round(s.size * 100); $("#outline").value = s.outline; document.querySelector(`input[name=shape][value=${s.shape}]`).checked = true; $("#empty").hidden = true; }

async function fillFields() {
  const packs = (await repo.listPacks()).filter((p) => !repo.status(p).full), sel = $("#dest");
  sel.replaceChildren(...packs.map((p) => h("option", { value: p.id }, `${p.name} (${p.order.length} de 30)`)), h("option", { value: "__new" }, "Novo relicário…"));
  const pref = sessionStorage.getItem("kata.dest"); sel.value = packs.some((p) => p.id === pref) ? pref : packs[0]?.id ?? "__new";
  $("#newname").hidden = sel.value !== "__new"; ferr(""); $("#fields").hidden = false;
}
function openSheet() {
  if (!engine?.hasImage()) return toast("Escolha uma foto primeiro.");
  if (!engine.hasFrame()) return toast("Desenhe o contorno com o dedo.");
  opener = document.activeElement; $("#scrim").hidden = $("#sheet").hidden = false;
  requestAnimationFrame(() => $("#sheet").classList.add("open")); $("#editor").inert = true; $("#sheet").focus(); run(false);
}
function closeSheet() {
  runId++; $("#sheet").classList.remove("open"); $("#editor").inert = false;
  setTimeout(() => { $("#sheet").hidden = $("#scrim").hidden = true; }, RM ? 0 : 220); opener?.focus();
}
async function run(reduce) {
  const me = ++runId, go = $("#go"); last = null; setPreview(null); $("#fields").hidden = true;
  $("#sh-t").textContent = "Comprimindo…"; $("#msg").textContent = ""; $("#bar").style.width = "0";
  go.disabled = true; go.dataset.mode = "save"; go.textContent = "Cravar"; ["dim", "fmt", "kb"].forEach((k) => rule(k, "pend", "…"));
  try {
    const [r] = await Promise.all([engine.exportSticker({ reduceDetail: reduce, onAttempt: (a) => {
      if (me !== runId) return; $("#msg").textContent = `Tentativa ${a.n}: qualidade ${Math.round(a.quality * 100)}, ${kb(a.bytes)}.`; $("#bar").style.width = Math.min(100, (a.n / 7) * 100) + "%";
    } }), wait(400)]);
    if (me !== runId) return;
    const v = await validateSticker(r.blob); if (me !== runId) return;
    rule("dim", v.issues.includes("dimensions") ? "fail" : "ok", "512\u00a0×\u00a0512\u00a0px"); rule("fmt", v.issues.includes("format") ? "fail" : "ok", "WebP");
    rule("kb", r.ok ? "ok" : "fail", `${kb(r.bytes)} de 100\u00a0KB`); setPreview(r.blob);
    if (r.ok && v.ok) {
      last = r; $("#sh-t").textContent = "Pronta para cravar"; await fillFields(); if (me !== runId) return; go.disabled = false;
      $("#msg").textContent = r.attempts === 1 ? "Coube de primeira, em qualidade 92." : `Qualidade ajustada de 92 para ${Math.round(r.quality * 100)}. Foram ${r.attempts} tentativas.`;
    } else {
      $("#sh-t").textContent = "Não coube no limite";
      $("#msg").textContent = reduce ? `Mesmo com menos detalhe ficou com ${kb(r.bytes)}. Reduza a moldura ou a borda e crave de novo.`
        : `Ficou com ${kb(r.bytes)}, ${kb(r.bytes - 100000)} acima do limite. Reduza a moldura ou a borda.`;
      if (!reduce) { go.textContent = "Reduzir detalhes"; go.dataset.mode = "fix"; go.disabled = false; }
    }
  } catch (e) {
    if (me !== runId) return; $("#sh-t").textContent = "Não foi possível cravar"; ["dim", "fmt", "kb"].forEach((k) => rule(k, "fail", "—"));
    $("#msg").textContent = e.message === "WEBP_UNSUPPORTED" ? "Este navegador não gera WebP. Use o Chrome no Android ou o app." : "Não foi possível gerar a figurinha. Volte ao corte e tente de novo.";
  }
}
// Depois de cravar: editor volta ao estado vazio (sem foto, sem rascunho) para a próxima figurinha.
async function resetEditor() {
  clearTimeout(draftT); engine.clear(); setTool("crop"); syncControls();
  $("#empty").hidden = false; $("#resume").hidden = true; $("#outlineRow").hidden = true; $("#tBorda").setAttribute("aria-pressed", "false");
  await repo.clearDraft();
}
const ERR = { NAME_EMPTY: "Dê um nome ao novo relicário.", NAME_LONG: "Use até 40 caracteres no nome.", PACK_FULL: "Este relicário está cheio (30). Escolha outro." };
async function cravar() {
  const emojis = parseEmojis($("#emoji").value); if (!emojis) return ferr("Use de 1 a 3 emojis.");
  const go = $("#go"); go.disabled = true; ferr("");
  try {
    let id = $("#dest").value; if (id === "__new") id = (await repo.createPack($("#newname").value)).id;
    await repo.addSticker(id, { blob: last.blob, thumb: await makeThumb(last.blob), emojis, bytes: last.bytes, quality: last.quality });
    const p = await repo.getPack(id); sessionStorage.setItem("kata.dest", id); navigator.storage?.persist?.();
    closeSheet(); haptic("medium"); document.dispatchEvent(new Event("kata:packs"));
    toast(`Cravada em ${p.name}.`, { action: "Ver relicário", onAction: () => { location.hash = "relicario/" + id; } });
    try { await resetEditor(); } catch (e) { console.error("[kata] reset do editor:", e); }   // a figurinha já está salva: falha aqui não vira erro de cravar
  } catch (e) { go.disabled = false; ferr(ERR[e.code] ?? (e.name === "QuotaExceededError" ? "Sem espaço no aparelho. Libere espaço e tente de novo." : "Não foi possível salvar. Tente de novo.")); }
}
function wire() {
  $("#pick").onclick = () => $("#file").click();
  $("#file").onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    try { await engine.loadImage(f); syncControls(); $("#stagehost").focus(); }
    catch { toast("A foto é grande demais para este aparelho. Escolha outra ou use um print."); }
  };
  $("#resume").onclick = async () => { try { await engine.restoreDraft(await repo.getDraft()); syncControls(); $("#stagehost").focus(); } catch { toast("Não foi possível retomar o rascunho."); } $("#resume").hidden = true; };
  document.querySelectorAll("input[name=shape]").forEach((r) => r.addEventListener("change", () => { engine.setShape(r.value); if (r.value === "free") toast("Livre: um dedo desenha o contorno, dois dedos movem a foto."); }));
  for (const [id, fn] of [["size", (v, d) => engine.setSize(v / 100, d)], ["outline", (v, d) => engine.setOutline(+v, d)]]) {
    $("#" + id).addEventListener("input", (e) => fn(e.target.value, false)); $("#" + id).addEventListener("change", (e) => fn(e.target.value, true));
  }
  $("#tCorte").onclick = () => setTool("crop"); $("#tTexto").onclick = () => setTool("text");
  $("#tAdd").onclick = () => { engine.addText("Texto"); $("#txt").focus(); $("#txt").select(); };
  $("#txt").addEventListener("input", (e) => engine.updateText({ text: e.target.value }, false));
  $("#txt").addEventListener("change", (e) => (e.target.value.trim() ? engine.updateText({ text: e.target.value.trim() }, true) : engine.removeText()));
  $("#tsize").addEventListener("input", (e) => engine.updateText({ size: e.target.value / 100 }, false)); $("#tsize").addEventListener("change", (e) => engine.updateText({ size: e.target.value / 100 }, true));
  document.querySelectorAll("input[name=tstyle]").forEach((r) => r.addEventListener("change", () => engine.updateText({ style: r.value }, true)));
  $("#tDel").onclick = () => engine.removeText();
  $("#tBorda").onclick = (e) => { setTool("crop"); const on = e.currentTarget.getAttribute("aria-pressed") !== "true"; e.currentTarget.setAttribute("aria-pressed", on); $("#outlineRow").hidden = !on; };
  $("#undo").onclick = () => engine.undo(); $("#redo").onclick = () => engine.redo();
  $("#cravar").onclick = openSheet; $("#back").onclick = closeSheet; $("#scrim").onclick = closeSheet;
  $("#sheet").addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });
  $("#dest").onchange = (e) => { $("#newname").hidden = e.target.value !== "__new"; };
  $("#go").onclick = (e) => (e.currentTarget.dataset.mode === "fix" ? run(true) : cravar());
  document.addEventListener("kata:theme", () => engine?.refreshTheme());
  document.addEventListener("visibilitychange", () => { if (document.hidden) saveDraft(); });
}
export async function mount() {
  if (!engine) {
    const { createEditor } = await import("../editor-engine/index.js"); // Konva só carrega ao abrir o editor
    if (!engine) { engine = createEditor($("#stagehost"), { onHistory: (u, r) => { $("#undo").disabled = !u; $("#redo").disabled = !r; }, onCommit: scheduleDraft, onSelect: onTextSelect }); wire(); }
  }
  $("#resume").hidden = engine.hasImage() || !(await repo.getDraft());
}
export function unmount() {
  runId++; const sh = $("#sheet"); sh.classList.remove("open"); sh.hidden = $("#scrim").hidden = true; $("#editor").inert = false; setPreview(null); saveDraft();
}
