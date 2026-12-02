// Pruebas de los paneles (Tarea 04, D). Correr: node --test frontend/pruebas/paneles.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";

import { PANEL_ANCHO_INICIAL, PANEL_ANCHO_MAX, PANEL_ANCHO_MIN } from "../config.js";
import { bordeOcupado, limitarAncho } from "../js/paneles.js";

test("el ancho se queda entre los límites de config.js", () => {
  assert.deepEqual([PANEL_ANCHO_MIN, PANEL_ANCHO_INICIAL, PANEL_ANCHO_MAX], [320, 420, 560]);
  assert.equal(limitarAncho(100), PANEL_ANCHO_MIN);
  assert.equal(limitarAncho(900), PANEL_ANCHO_MAX);
  assert.equal(limitarAncho(436.4), 436);
});

test("lo que ocupa cada lado sigue al ancho real y a si el panel está oculto", () => {
  assert.equal(bordeOcupado({ oculto: false, ancho: 420 }, true), 452); // el valor fijo de antes
  assert.equal(bordeOcupado({ oculto: false, ancho: 500 }, true), 532);
  assert.equal(bordeOcupado({ oculto: true, ancho: 500 }, true), 60); // solo la pestaña
  assert.equal(bordeOcupado({ oculto: false, ancho: 500 }, false), 16); // la vista no usa ese panel
});
