import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRepo } from "../src/assets/js/storage/repo.js";
import { memoryAdapter } from "../src/assets/js/storage/memory-adapter.js";
import { parseEmojis } from "../src/assets/js/export/emoji.js";

const limits = JSON.parse(readFileSync("src/_data/whatsappLimits.json", "utf8"));
let t = 0; const mk = () => createRepo(memoryAdapter(), { limits, now: () => ++t });
const sticker = (n) => ({ blob: "b" + n, thumb: "t" + n, emojis: ["🙂"], bytes: 80000, quality: 0.6 });

test("cria relicário, valida nome e status 3–30", async () => {
  const r = mk(); await assert.rejects(r.createPack("  "), { code: "NAME_EMPTY" }); await assert.rejects(r.createPack("x".repeat(41)), { code: "NAME_LONG" });
  const p = await r.createPack("  Viagem   a  Salvador "); assert.equal(p.name, "Viagem a Salvador"); assert.match(p.identifier, /^kata_[a-z0-9]{1,16}$/);
  assert.deepEqual(r.status(p), { count: 0, ready: false, missing: 3, full: false });
  for (let i = 0; i < 3; i++) await r.addSticker(p.id, sticker(i));
  const q = await r.getPack(p.id); assert.equal(r.status(q).ready, true); assert.equal(q.trayStickerId, q.order[0]);
});
test("limite de 30 figurinhas", async () => {
  const r = mk(), p = await r.createPack("Cheio");
  for (let i = 0; i < 30; i++) await r.addSticker(p.id, sticker(i));
  await assert.rejects(r.addSticker(p.id, sticker(99)), { code: "PACK_FULL" }); assert.equal(r.status(await r.getPack(p.id)).full, true);
});
test("remover e desfazer preservam posição e ícone", async () => {
  const r = mk(), p = await r.createPack("A"), ids = [];
  for (let i = 0; i < 4; i++) ids.push((await r.addSticker(p.id, sticker(i))).id);
  const snap = await r.removeSticker(ids[0]); let q = await r.getPack(p.id);
  assert.deepEqual(q.order, ids.slice(1)); assert.equal(q.trayStickerId, ids[1]); assert.equal(await r.blob(ids[0]), undefined);
  await r.restoreSticker(snap); q = await r.getPack(p.id); assert.deepEqual(q.order, ids); assert.equal(q.trayStickerId, ids[0]); assert.equal(await r.blob(ids[0]), "b0");
});
test("mover, ícone e ordem da lista (mais recente primeiro)", async () => {
  const r = mk(), a = await r.createPack("A"), b = await r.createPack("B"), s = [];
  for (let i = 0; i < 3; i++) s.push((await r.addSticker(a.id, sticker(i))).id);
  await r.moveSticker(a.id, s[0], 1); assert.deepEqual((await r.getPack(a.id)).order, [s[1], s[0], s[2]]);
  await r.moveSticker(a.id, s[2], 1); assert.deepEqual((await r.getPack(a.id)).order, [s[1], s[0], s[2]]);   // fora do limite: sem efeito
  await r.setTray(a.id, s[2]); assert.equal((await r.getPack(a.id)).trayStickerId, s[2]);
  await assert.rejects(r.setTray(a.id, "nao-existe"), { code: "NOT_IN_PACK" });
  assert.deepEqual((await r.listPacks()).map((p) => p.name), ["A", "B"]);
});
test("apagar relicário e desfazer restaura tudo", async () => {
  const r = mk(), p = await r.createPack("X"); await r.addSticker(p.id, sticker(1)); await r.addSticker(p.id, sticker(2));
  const snap = await r.deletePack(p.id); assert.equal((await r.listPacks()).length, 0); assert.equal((await r.db?.keys?.("")) ?? undefined, undefined);
  await r.restorePack(snap); const q = await r.getPack(p.id); assert.equal(q.order.length, 2); assert.equal((await r.listStickers(p.id)).length, 2);
});
test("emojis: de 1 a 3 pictogramas", () => {
  assert.deepEqual(parseEmojis("🙂"), ["🙂"]); assert.equal(parseEmojis("🙂 😀 🎉").length, 3); assert.equal(parseEmojis("🙂😀🎉🔥"), null);
  assert.equal(parseEmojis("abc"), null); assert.equal(parseEmojis(""), null); assert.deepEqual(parseEmojis("👨‍👩‍👧"), ["👨‍👩‍👧"]);
});
