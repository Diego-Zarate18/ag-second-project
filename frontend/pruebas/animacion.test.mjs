// Pruebas de la posición de los camiones (Tarea 03, D4). Correr: node --test frontend/pruebas/
import assert from "node:assert/strict";
import { test } from "node:test";

import { fraccionRecorrido, pausar, posicion, prepararRuta, reanudar, servicioMin, verticesDeParadas } from "../js/animacion.js";

// Depósito en (0, 0); P1 en (0, 1) y P2 en (0, 3) sobre el ecuador: la distancia es la longitud.
const geometria = [[0, 0], [0, 0.5], [0, 1], [0, 2], [0, 3], [0, 1.5], [0, 0]];
const camion = { salida: "06:00", llegadas: ["06:10", "06:40"], regreso: "07:30", puntos: ["P1", "P2"], geometria };
const ruta = prepararRuta(camion, [[0, 1], [0, 3]], [5, 10]);
const cerca = (a, b) => assert.ok(Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9, `${a} ≠ ${b}`);

test("antes de salir no se ve y al regresar queda en el depósito", () => {
  assert.equal(posicion(ruta, 5 * 60 + 59), null);
  cerca(posicion(ruta, 6 * 60), [0, 0]);
  cerca(posicion(ruta, 7 * 60 + 30), [0, 0]);
  cerca(posicion(ruta, 9 * 60), [0, 0]);
});

test("avanza en proporción a la distancia y se detiene su servicio", () => {
  cerca(posicion(ruta, 6 * 60 + 5), [0, 0.5]); // mitad del primer tramo
  cerca(posicion(ruta, 6 * 60 + 10), [0, 1]); // llega a P1
  cerca(posicion(ruta, 6 * 60 + 14), [0, 1]); // sigue en servicio (5 min)
  cerca(posicion(ruta, 6 * 60 + 15), [0, 1]); // sale de P1 a las 06:15
  cerca(posicion(ruta, 6 * 60 + 27.5), [0, 2]); // mitad de P1→P2 (2 de 4 unidades)
  cerca(posicion(ruta, 6 * 60 + 45), [0, 3]); // en servicio en P2 hasta 06:50
  cerca(posicion(ruta, 6 * 60 + 50 + 20), [0, 1.5]); // mitad del regreso (40 min)
});

test("la parada usa el vértice más cercano, siempre hacia adelante", () => {
  // La línea pasa por (0, 1) de ida y cerca de nuevo de regreso: P1 toma el de ida y P2 el de después.
  const ida = [[0, 0], [0, 1], [0, 2], [0, 1.01], [0, 0]];
  assert.deepEqual(verticesDeParadas(ida, [[0, 1], [0, 1.02]]), [1, 3]);
  assert.deepEqual(verticesDeParadas(ida, [[0, 2], [0, 1]]), [2, 3]);
});

test("las horas redondeadas que se enciman no hacen retroceder al camión", () => {
  // 06:10 + 5 min de servicio pasaría de la llegada a P2 (06:14): sale de P1 a las 06:14.
  const r = prepararRuta({ ...camion, llegadas: ["06:10", "06:14"] }, [[0, 1], [0, 3]], [5, 1]);
  r.tramos.forEach((x, k) => {
    assert.ok(x.t0 <= x.t1 && x.d0 <= x.d1);
    if (k) assert.ok(x.t0 === r.tramos[k - 1].t1 && x.d0 === r.tramos[k - 1].d1);
  });
  cerca(posicion(r, 6 * 60 + 14), [0, 3]);
});

test("servicio con los cost_parameters", () => {
  assert.equal(servicioMin({ service_time_fixed_min: 3, service_time_min_per_kg: 0.01 }, 500), 8);
});

test("reloj con pausa (R3): el tiempo en pausa no cuenta y al reanudar sigue sin saltos", () => {
  const dur = 40000;
  let reloj = { arranque: 1000, pausadoMs: 0, pausaDesde: null };
  assert.equal(fraccionRecorrido(reloj, 11000, dur), 0.25);
  reloj = pausar(reloj, 11000);
  assert.equal(fraccionRecorrido(reloj, 30000, dur), 0.25); // congelado mientras está en pausa
  assert.equal(pausar(reloj, 20000), reloj); // pausar dos veces no cambia nada
  reloj = reanudar(reloj, 31000); // 20 s en pausa
  assert.equal(reloj.pausadoMs, 20000);
  assert.equal(fraccionRecorrido(reloj, 31000, dur), 0.25); // sigue donde quedó
  assert.equal(fraccionRecorrido(reloj, 61000, dur), 1); // con el tiempo restante (30 s)
  assert.equal(fraccionRecorrido(reloj, 999999, dur), 1);
  assert.equal(fraccionRecorrido({ arranque: 5000, pausadoMs: 0, pausaDesde: null }, 4000, dur), 0);
});
