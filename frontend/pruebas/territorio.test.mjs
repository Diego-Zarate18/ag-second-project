// Pruebas del aviso fuera de Suchiapa (Tarea 09, Parte D). Correr: node --test frontend/pruebas/territorio.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { dentroDe, fueraDe, fueraDelMapa, mensajeFuera, mensajeFueraDelMapa } from "../js/territorio.js";

// MultiPolygon GeoJSON ([lng, lat]): un cuadrado 0..10 con hueco 4..6, y otra parte 20..22.
const cuadrado = (a, b) => [[a, a], [b, a], [b, b], [a, b], [a, a]];
const forma = [[cuadrado(0, 10), cuadrado(4, 6)], [cuadrado(20, 22)]];

test("dentro, fuera, borde, hueco y varias partes", () => {
  assert.equal(dentroDe([2, 2], forma), true);
  assert.equal(dentroDe([2, 12], forma), false);
  assert.equal(dentroDe([0, 5], forma), true); // sobre el borde
  assert.equal(dentroDe([10, 10], forma), true); // en un vértice
  assert.equal(dentroDe([5, 5], forma), false); // en el hueco
  assert.equal(dentroDe([4, 5], forma), true); // en el borde del hueco
  assert.equal(dentroDe([21, 21], forma), true); // en la segunda parte
  assert.equal(dentroDe([15, 15], forma), false); // entre las partes
});

test("el mensaje nombra lo que queda fuera", () => {
  assert.equal(mensajeFuera({ deposito: false, puntos: [] }), "");
  assert.equal(mensajeFuera({ deposito: false, puntos: ["P07"] }), "P07 está fuera de Suchiapa (aviso)");
  assert.equal(mensajeFuera({ deposito: true, puntos: [] }), "El depósito está fuera de Suchiapa (aviso)");
  assert.equal(mensajeFuera({ deposito: true, puntos: ["P07", "P12"] }), "El depósito, P07 y P12 están fuera de Suchiapa (aviso)");
  const muchos = Array.from({ length: 9 }, (_, i) => `P0${i + 1}`);
  assert.equal(mensajeFuera({ deposito: false, puntos: muchos }), "P01, P02, P03, P04, P05 y 4 más están fuera de Suchiapa (aviso)");
});

test("con el límite real: el centro y la demo dentro, Tuxtla fuera", () => {
  const limite = JSON.parse(readFileSync(new URL("../datos/suchiapa.geojson", import.meta.url), "utf8")).features[0].geometry.coordinates;
  const demo = JSON.parse(readFileSync(new URL("../../datos/demo_suchiapa.json", import.meta.url), "utf8"));
  assert.equal(dentroDe([16.6244, -93.1031], limite), true); // centro de Suchiapa (config.js)
  assert.equal(dentroDe([16.7530, -93.1160], limite), false); // Tuxtla Gutiérrez
  assert.deepEqual(fueraDe(demo, limite), { deposito: false, puntos: [] });
});

test("fuera del mapa de Valhalla: sale de los problemas de la API y se distingue en el texto (Tarea 10, B)", () => {
  const caja = { fuera_del_mapa: true, caja: [-93.46, 16.27, -92.86, 16.77] };
  const problemas = [
    { codigo: "punto_sin_conexion", point_id: null, detalle: caja },
    { codigo: "punto_sin_conexion", point_id: "P34", detalle: caja },
    { codigo: "punto_sin_conexion", point_id: "P05", detalle: { sin_camino_con: ["DEPOT"] } }, // otro motivo
    { codigo: "demanda_invalida", point_id: "P02", detalle: {} },
  ];
  assert.deepEqual(fueraDelMapa(problemas), { deposito: true, puntos: ["P34"] });
  assert.deepEqual(fueraDelMapa([]), { deposito: false, puntos: [] });
  assert.equal(mensajeFueraDelMapa({ deposito: false, puntos: ["P34", "P22"] }), "P34 y P22 están fuera del mapa de Valhalla (no se puede calcular)");
  assert.equal(mensajeFueraDelMapa({ deposito: false, puntos: [] }), "");
});
