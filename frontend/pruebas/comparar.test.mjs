// Estado del botón «Comparar» (Tarea 11, A). Correr: node --test frontend/pruebas/comparar.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";

import { estadoComparar } from "../js/util.js";

test("con 0 o 1 solución el botón está apagado; con 2 o 3 funciona", () => {
  assert.equal(estadoComparar(0).desactivado, true);
  assert.equal(estadoComparar(1).desactivado, true);
  assert.equal(estadoComparar(2).desactivado, false);
  assert.equal(estadoComparar(3).desactivado, false);
});

test("solo con 1 solución explica por qué", () => {
  assert.equal(estadoComparar(1).ayuda, "Solo se encontró 1 solución. Ejecuta de nuevo para obtener más.");
  assert.equal(estadoComparar(2).ayuda, "");
  assert.equal(estadoComparar(3).texto, "Comparar las 3 soluciones");
  assert.equal(estadoComparar(1).texto, "Comparar las soluciones"); // sin «1 soluciones»
});
