// La banda de la Peor declara sus dos marcas y no deja que Chart.js oculte una. Correr: node --test frontend/pruebas/banda_peor.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const fuente = readFileSync(new URL("../js/graficas.js", import.meta.url), "utf8");
const yPeor = fuente.slice(fuente.indexOf("yPeor: {"), fuente.indexOf("yHueco: {"));

test("yPeor: autoSkip desactivado (la banda es baja y Chart.js ocultaría una marca)", () => {
  assert.match(yPeor, /autoSkip: false/);
});

test("yPeor: exactamente dos marcas, el mínimo y el máximo de la banda", () => {
  assert.match(yPeor, /eje\.ticks = \[eje\.min, eje\.max\]\.map\(/);
});
