// Pruebas del acceso a cada parada (Tarea 10, Parte C).
// Correr: node --test frontend/pruebas/paradas.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";

import { accesosDeParadas, posicionConAcceso, prepararRuta } from "../js/animacion.js";

const base = [16.45, -93.28];
const norte = (m) => [base[0] + m / 111195, base[1]]; // 1° de latitud ≈ 111,195 m
const este = (punto, m) => [punto[0], punto[1] + m / (111195 * Math.cos((punto[0] * Math.PI) / 180))];

// Calle recta hacia el norte; P1 sobre la calle, P2 a 60 m al este de ella.
const geometria = [base, norte(500), norte(1000), norte(1500), base];
const p1 = norte(500);
const p2 = este(norte(1000), 60);

test("tramo de acceso solo si la parada queda lejos de su vértice de la ruta", () => {
  const accesos = accesosDeParadas(geometria, [p1, p2], 10);
  assert.equal(accesos[0], null);
  assert.deepEqual(accesos[1], { marcador: p2, calle: norte(1000), metros: 60 });
  assert.deepEqual(accesosDeParadas(geometria, [p1, este(norte(1000), 9)], 10), [null, null]); // bajo el umbral
  assert.deepEqual(accesosDeParadas([], [p1], 10), [null]);
  assert.deepEqual(accesosDeParadas(geometria, [null], 10), [null]); // parada sin coordenadas
});

// Sale 06:00, llega a P1 06:10 (servicio 10 min) y a P2 06:30 (servicio 10 min), regresa 07:00.
const camion = { salida: "06:00", regreso: "07:00", llegadas: ["06:10", "06:30"], geometria };
const ruta = prepararRuta(camion, [p1, p2], [10, 10]);
const accesos = accesosDeParadas(geometria, [p1, p2], 10);

test("en la parada con acceso el camión va de la calle al marcador y vuelve dentro del servicio", () => {
  const sinPausa = (t) => ({ t, evento: null, p: 0 });
  const sinAcceso = { salida: null, regreso: null };
  const cerca = (a, b) => Math.abs(a[0] - b[0]) < 1e-5 && Math.abs(a[1] - b[1]) < 1e-5; // ~1 m
  assert.ok(cerca(posicionConAcceso(ruta, base, sinAcceso, sinPausa(6 * 60 + 30), accesos, 0.2), norte(1000))); // llega a la calle
  assert.ok(cerca(posicionConAcceso(ruta, base, sinAcceso, sinPausa(6 * 60 + 35), accesos, 0.2), p2)); // en el marcador
  assert.ok(cerca(posicionConAcceso(ruta, base, sinAcceso, sinPausa(6 * 60 + 39.99), accesos, 0.2), norte(1000))); // de vuelta en la calle
  assert.ok(cerca(posicionConAcceso(ruta, base, sinAcceso, sinPausa(6 * 60 + 15), accesos, 0.2), p1)); // P1 sin acceso: en la ruta
  // Sin accesos de paradas se comporta como antes (Tarea 09).
  assert.ok(cerca(posicionConAcceso(ruta, base, sinAcceso, sinPausa(6 * 60 + 35)), norte(1000)));
});
