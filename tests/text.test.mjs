import test from "node:test";
import assert from "node:assert/strict";
import { hitText, textBox } from "../src/assets/js/editor-engine/text.js";

const ctx = { save() {}, restore() {}, font: "", measureText: () => ({ width: 100 }) };
const T = (o) => ({ id: "a", text: "Oi", x: 100, y: 100, size: 20, rot: 0, style: "light", ...o });

test("caixa do texto: largura medida + contorno, altura 1,2× o corpo", () => { const b = textBox(ctx, T()); assert.equal(b.w, 103.2); assert.equal(b.h, 24); });
test("toque dentro e fora do texto", () => { assert.equal(hitText(ctx, [T()], { x: 100, y: 100 }), "a"); assert.equal(hitText(ctx, [T()], { x: 300, y: 300 }), null); });
test("texto girado 90°: o eixo longo aponta para baixo", () => {
  const t = T({ rot: 90 }); assert.equal(hitText(ctx, [t], { x: 100, y: 150 }), "a"); assert.equal(hitText(ctx, [t], { x: 150, y: 100 }), null);
});
test("o último texto da lista fica por cima", () => { assert.equal(hitText(ctx, [T({ id: "a" }), T({ id: "b" })], { x: 100, y: 100 }), "b"); });
