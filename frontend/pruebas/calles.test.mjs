// Distancia a la calle (Tarea 11, B). Correr: node --test frontend/pruebas/calles.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";

import { DISTANCIA_AVISO_PUNTO_M } from "../config.js";
import { crearIndice, distanciaACalle, distanciaASegmento, lejosDeCalle, mensajeLejos, textoDistancia } from "../js/calles.js";

test("distancia a un segmento: encima, extremo, lejos y segmento de un punto", () => {
  assert.equal(distanciaASegmento([5, 0], [0, 0], [10, 0]).metros, 0);
  assert.equal(distanciaASegmento([5, 3], [0, 0], [10, 0]).metros, 3);
  assert.equal(distanciaASegmento([13, 4], [0, 0], [10, 0]).metros, 5); // más allá del extremo
  assert.equal(distanciaASegmento([3, 4], [0, 0], [0, 0]).metros, 5); // segmento degenerado
});

test("red vacía: no hay distancia ni avisos", () => {
  const vacio = crearIndice([]);
  assert.equal(distanciaACalle(vacio, 16.6, -93.1), null);
  assert.deepEqual(lejosDeCalle({ depot: null, collection_points: [{ point_id: "P01", latitude: 1, longitude: 1 }] }, vacio, 100), []);
});

test("fuera de la zona que cubren las calles no se estima (ni se avisa)", () => {
  const indice = crearIndice([[[-93.1, 16.6], [-93.09, 16.6]]]);
  assert.equal(distanciaACalle(indice, 16.7, -93.095), null);
  // Dentro de la zona, pero con la orilla (≈ 11 m) más cerca que la calle hallada (≈ 5.5 km): puede haber una fuera.
  const zona = crearIndice([[[-93.1, 16.6], [-93, 16.6]], [[-93.1, 16.7], [-93, 16.7]], [[-93.05, 16.55], [-93.05, 16.5501]]]);
  assert.equal(distanciaACalle(zona, 16.65, -93.0999), null);
  assert.ok(Math.abs(distanciaACalle(zona, 16.605, -93.05).metros - 556.6) < 1); // la orilla queda más lejos: sí vale
  assert.deepEqual(lejosDeCalle({ depot: { latitude: 17, longitude: -93 }, collection_points: [] }, indice, 100), []);
});

test("el índice da lo mismo que la búsqueda exhaustiva en 200 puntos al azar", () => {
  let semilla = 7;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const lineas = Array.from({ length: 60 }, () => {
    let lng = -93.2 + azar() * 0.1;
    let lat = 16.55 + azar() * 0.1;
    return Array.from({ length: 6 }, () => [(lng += (azar() - 0.5) * 0.01), (lat += (azar() - 0.5) * 0.01)]);
  });
  const indice = crearIndice(lineas, 150);
  for (let n = 0; n < 200; n++) {
    const lat = 16.55 + azar() * 0.1; // dentro y lejos de la red, siempre dentro de lo que cubre
    const lng = -93.2 + azar() * 0.1;
    if (!distanciaACalle(indice, lat, lng)) continue;
    const p = [lng * indice.kx, lat * 111320];
    let exacto = Infinity;
    for (const l of lineas) {
      for (let k = 1; k < l.length; k++) {
        const a = [l[k - 1][0] * indice.kx, l[k - 1][1] * 111320];
        const b = [l[k][0] * indice.kx, l[k][1] * 111320];
        exacto = Math.min(exacto, distanciaASegmento(p, a, b).metros);
      }
    }
    assert.ok(Math.abs(distanciaACalle(indice, lat, lng).metros - exacto) < 1e-6);
  }
});

test("mensaje y umbral de aviso", () => {
  assert.equal(DISTANCIA_AVISO_PUNTO_M, 100);
  assert.equal(textoDistancia(35.4), "a 35 m de la calle");
  assert.equal(mensajeLejos({ id: "P07", metros: 180 }), "P07 está a 180 m de la calle");
  assert.equal(mensajeLejos({ id: "deposito", metros: 120 }), "El depósito está a 120 m de la calle");
  const indice = crearIndice([[[-93.1, 16.6], [-93.09, 16.6]], [[-93.1, 16.61], [-93.1, 16.6101]], [[-93.1, 16.59], [-93.1, 16.5901]]]); // las otras dos solo amplían lo que se cubre
  const e = { depot: { latitude: 16.6, longitude: -93.095 }, collection_points: [
    { point_id: "P01", latitude: 16.6005, longitude: -93.095 }, // ≈ 55 m
    { point_id: "P02", latitude: 16.602, longitude: -93.095 }, // ≈ 220 m
  ] };
  assert.deepEqual(lejosDeCalle(e, indice, DISTANCIA_AVISO_PUNTO_M).map((x) => x.id), ["P02"]);
});
