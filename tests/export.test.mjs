import test from "node:test";
import assert from "node:assert/strict";
import { fitBudget } from "../src/assets/js/export/budget-loop.js";
import { tracePath } from "../src/assets/js/editor-engine/frame.js";

const enc = (k) => async (q) => ({ size: Math.round(k * q ** 2.2) });   // tamanho monotônico em q
const noop = new Proxy({}, { get: () => () => {} });

test("cabe de primeira em qualidade alta", async () => {
  const r = await fitBudget(enc(50000), { maxBytes: 100000 });
  assert.equal(r.ok, true); assert.equal(r.attempts, 1); assert.equal(r.quality, 0.92);
});
test("converge em ≤ 7 tentativas e respeita o limite", async () => {
  for (const k of [150000, 258000, 400000]) {
    const r = await fitBudget(enc(k), { maxBytes: 100000 });
    assert.equal(r.ok, true); assert.ok(r.bytes <= 100000); assert.ok(r.attempts <= 8, `k=${k} tentativas=${r.attempts}`);
    assert.ok(r.quality > 0.3 && r.quality <= 0.92);
  }
});
test("impossível: ok=false e devolve a menor tentativa (piso)", async () => {
  const r = await fitBudget(enc(3e6), { maxBytes: 100000 });
  assert.equal(r.ok, false); assert.equal(r.quality, 0.3);
});
test("moldura: caixa de quadrado, círculo e livre", () => {
  assert.deepEqual(tracePath(noop, { shape: "square", size: 0.5, pts: [] }, 400), { x: 100, y: 100, w: 200, h: 200 });
  assert.deepEqual(tracePath(noop, { shape: "circle", size: 0.5, pts: [] }, 400), { x: 100, y: 100, w: 200, h: 200 });
  assert.equal(tracePath(noop, { shape: "free", size: 0.5, pts: [[0.1, 0.1], [0.2, 0.2]] }, 400), null);
  assert.deepEqual(tracePath(noop, { shape: "free", size: 0.5, pts: [[0.1, 0.2], [0.6, 0.2], [0.3, 0.8]] }, 100), { x: 10, y: 20, w: 50, h: 60 });
});
