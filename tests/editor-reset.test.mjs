import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Testes de fiação (o motor depende de DOM/Konva): garantem que o reset pós-cravar não seja removido por engano.
// O comportamento em si é validado manualmente (ver checklist do patch).
const ed = readFileSync("src/assets/js/screens/editor.js", "utf8");
const eng = readFileSync("src/assets/js/editor-engine/index.js", "utf8");

test("motor expõe clear() que zera foto, histórico e gestos", () => {
  assert.match(eng, /clear\(\)\s*\{[\s\S]*?bmp = null[\s\S]*?hist = \[\]/);
  assert.match(eng, /clear\(\)\s*\{\s*ptrs\.clear\(\)/);
});
test("cravar chama resetEditor depois de salvar, isolado do catch de salvar", () => {
  const body = ed.slice(ed.indexOf("async function cravar()"), ed.indexOf("function wire()"));
  assert.ok(body.indexOf("repo.addSticker") < body.indexOf("resetEditor()"));
  assert.match(body, /try \{ await resetEditor\(\); \} catch/);
});
test("saveDraft não regrava rascunho se o editor já foi limpo", () => {
  assert.match(ed, /if \(d && engine\.hasImage\(\)\) await repo\.setDraft\(d\)/);
});
