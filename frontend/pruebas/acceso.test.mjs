// Pruebas del tramo de acceso al depósito (Tarea 09, Parte A). Correr: node --test frontend/pruebas/acceso.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";

import { accesoDeRuta, distanciaM, posicionConAcceso, prepararRuta, relojConAccesos, tramosAcceso } from "../js/animacion.js";

const deposito = [16.45, -93.28];
const norte = (m) => [deposito[0] + m / 111195, deposito[1]]; // 1° de latitud ≈ 111,195 m

test("distancia en metros en línea recta", () => {
  assert.equal(distanciaM(deposito, deposito), 0);
  assert.ok(Math.abs(distanciaM(deposito, norte(250)) - 250) < 0.5);
});

test("hay tramo solo por encima del umbral, en cada extremo", () => {
  assert.deepEqual(accesoDeRuta(deposito, [norte(9), norte(500), norte(9)], 10), { salida: null, regreso: null });
  assert.deepEqual(accesoDeRuta(deposito, [deposito, norte(500), deposito], 10), { salida: null, regreso: null });
  const lejos = accesoDeRuta(deposito, [norte(40), norte(500), norte(11)], 10);
  assert.deepEqual(lejos, { salida: norte(40), regreso: norte(11) });
  assert.deepEqual(accesoDeRuta(deposito, [], 10), { salida: null, regreso: null });
});

test("un solo tramo cuando todas las rutas salen y regresan al mismo punto de la calle", () => {
  const calle = norte(180);
  const tramos = tramosAcceso(deposito, [[calle, norte(900), calle], [calle, norte(400), calle]], 10);
  assert.deepEqual(tramos, [{ punto: calle, metros: 180 }]);
  const otro = tramosAcceso(deposito, [[calle, norte(900), calle], [calle, norte(400), norte(60)]], 10);
  assert.deepEqual(otro.map((x) => x.metros), [180, 60]);
  assert.deepEqual(tramosAcceso(deposito, [[deposito, norte(400), deposito]], 10), []); // demo: sin tramo
});

test("el reloj se detiene en cada acceso y no cambia las horas", () => {
  // Jornada 0 → 100 min, pausas de 0.1 en t = 0 y t = 100.
  assert.deepEqual(relojConAccesos(0, 0, 100, [], 0.1), { t: 0, evento: null, p: 0 }); // sin accesos: lineal
  assert.equal(relojConAccesos(0.5, 0, 100, [], 0.1).t, 50);
  assert.deepEqual(relojConAccesos(0.05, 0, 100, [0, 100], 0.1), { t: 0, evento: 0, p: 0.5 });
  assert.equal(relojConAccesos(0.5, 0, 100, [0, 100], 0.1).t, 50); // a la mitad, la misma hora
  const final = relojConAccesos(0.95, 0, 100, [0, 100, 100], 0.1);
  assert.equal(final.t, 100);
  assert.equal(final.evento, 100);
  assert.ok(Math.abs(final.p - 0.5) < 1e-9);
  assert.equal(relojConAccesos(1, 0, 100, [0, 100], 0.1).t, 100);
});

test("el camión sale del marcador, sigue la ruta y entra al marcador", () => {
  const calle = norte(200);
  const camion = { salida: "06:00", llegadas: ["06:30"], regreso: "07:00", puntos: ["P1"], geometria: [calle, norte(2000), calle] };
  const ruta = prepararRuta(camion, [norte(2000)], [0]);
  const acceso = accesoDeRuta(deposito, camion.geometria, 10);
  const en = (reloj) => posicionConAcceso(ruta, deposito, acceso, reloj);
  assert.equal(en({ t: 359, evento: null, p: 0 }), null); // aún no sale
  assert.deepEqual(en({ t: 360, evento: 360, p: 0 }), deposito);
  assert.ok(Math.abs(distanciaM(en({ t: 360, evento: 360, p: 0.5 }), norte(100))) < 0.5);
  assert.deepEqual(en({ t: 360, evento: null, p: 0 }), calle); // ya en la calle a la hora de salida
  assert.ok(Math.abs(distanciaM(en({ t: 420, evento: 420, p: 0.5 }), norte(100))) < 0.5);
  assert.deepEqual(en({ t: 500, evento: null, p: 0 }), deposito); // después de regresar, en el marcador
});
