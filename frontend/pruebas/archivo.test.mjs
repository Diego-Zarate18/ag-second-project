// Pruebas de «Cargar archivo» (Tarea 05, Parte D). Correr: node --test frontend/pruebas/archivo.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { validarArchivo } from "../js/archivo.js";

const ejemplo = () => JSON.parse(readFileSync(new URL("../../datos/demo_suchiapa.json", import.meta.url), "utf8"));

test("el ejemplo se acepta", () => assert.ok(validarArchivo(ejemplo())));

test("un id de punto o de camión repetido se rechaza con un mensaje claro", () => {
  const conPunto = ejemplo();
  conPunto.collection_points[1].point_id = conPunto.collection_points[0].point_id;
  assert.throws(() => validarArchivo(conPunto), /El id de punto «P01» está repetido/);
  const conCamion = ejemplo();
  conCamion.vehicles[1].vehicle_id = "V1";
  assert.throws(() => validarArchivo(conCamion), /El id de camión «V1» está repetido/);
});
