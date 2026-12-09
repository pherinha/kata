import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync("src/assets/css/components.css", "utf8");

// Regressão: toast com ação (ex.: "Cravada em X") ficava invisível (opacity 0) mas continuava
// capturando toques, porque toast.js remove só `.on` e nunca `.act`.
test("toast com ação só captura toque enquanto visível (.on)", () => {
  assert.doesNotMatch(css, /\.toast\.act\{[^}]*pointer-events:\s*auto/);
  assert.match(css, /\.toast\.act\.on\{pointer-events:auto\}/);
});
test("toast base continua sem capturar toque", () => {
  assert.match(css, /\.toast\{[^}]*pointer-events:none/);
});
