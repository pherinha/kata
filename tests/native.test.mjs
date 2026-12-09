import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateForWhatsApp, buildPackJson } from "../src/assets/js/native/pack-json.js";

const limits = JSON.parse(readFileSync("src/_data/whatsappLimits.json", "utf8"));
const pack = { identifier: "kata_abc123", name: "Viagem", publisher: "Kata", updatedAt: 1765000000000 };
const st = (n, o = {}) => ({ id: "s" + n, emojis: ["🙂"], bytes: 80000, ...o });

test("pacote válido não tem pendências", () => assert.deepEqual(validateForWhatsApp(pack, [st(1), st(2), st(3)], limits), []));
test("menos de 3 figurinhas informa quantas faltam", () => assert.deepEqual(validateForWhatsApp(pack, [st(1)], limits), [{ code: "MIN", missing: 2 }]));
test("mais de 30, emojis e peso", () => {
  const many = Array.from({ length: 31 }, (_, i) => st(i));
  assert.ok(validateForWhatsApp(pack, many, limits).some((i) => i.code === "MAX"));
  const codes = validateForWhatsApp(pack, [st(1, { emojis: [] }), st(2, { emojis: ["🙂", "😀", "🎉", "🔥"] }), st(3, { bytes: 100001 })], limits).map((i) => i.code);
  assert.deepEqual(codes, ["EMOJIS", "EMOJIS", "BYTES"]);
});
test("nome ou editor acima de 128 caracteres", () => assert.ok(validateForWhatsApp({ ...pack, name: "x".repeat(129) }, [st(1), st(2), st(3)], limits).some((i) => i.code === "NAME")));
test("pack.json: campos oficiais, ordem e versão como texto", () => {
  const j = buildPackJson(pack, [st(1), st(2), st(3)]);
  assert.equal(j.identifier, "kata_abc123"); assert.equal(j.tray_image_file, "tray.png"); assert.equal(j.image_data_version, "1765000000000");
  assert.equal(typeof j.image_data_version, "string"); assert.deepEqual(j.stickers.map((s) => s.image_file), ["s1.webp", "s2.webp", "s3.webp"]);
  assert.equal(j.avoid_cache, false); assert.deepEqual(j.stickers[0].emojis, ["🙂"]);
});
