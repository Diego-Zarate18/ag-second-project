// Pruebas del eje acercado de la gráfica de aptitud (Tarea 05, Parte A). Correr: node --test frontend/pruebas/ejes.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";

import { rangoEjeY } from "../js/ejes.js";

const gen = (generacion, mejor, promedio, peor) => ({ generacion, mejor, promedio, peor });

test("evolución normal: ignora el primer 10 % para la peor y deja margen del 5 %", () => {
  const evolucion = Array.from({ length: 100 }, (_, i) => gen(i + 1, 0.4 + i * 0.001, 0.38 + i * 0.001, i < 10 ? 0.05 : 0.35));
  // peor desde la generación 11: 0.35; mejor máxima 0.499; margen 0.05 × 0.149 = 0.00745
  assert.deepEqual(rangoEjeY(evolucion), { min: 0.34, max: 0.51 });
});

test("evolución plana: rango mínimo de 0.02 alrededor del valor", () => {
  const evolucion = Array.from({ length: 50 }, (_, i) => gen(i + 1, 0.5, 0.5, 0.5));
  const { min, max } = rangoEjeY(evolucion);
  assert.ok(min <= 0.5 && max >= 0.5);
  assert.equal(Math.round((max - min) * 100), 2);
});

test("una sola generación", () => {
  const { min, max } = rangoEjeY([gen(1, 0.3, 0.2, 0.1)]);
  assert.equal(min, 0.09);
  assert.equal(max, 0.31);
});

test("menos de 10 generaciones: no se ignora ninguna", () => {
  const evolucion = [gen(1, 0.3, 0.1, 0.1), gen(2, 0.32, 0.2, 0.15), gen(3, 0.33, 0.25, 0.2)];
  assert.deepEqual(rangoEjeY(evolucion), { min: 0.08, max: 0.35 });
});

test("el mínimo nunca baja de 0 y todo valor cabe en el rango", () => {
  const evolucion = [gen(1, 0.01, 0.005, 0), gen(2, 0.012, 0.006, 0)];
  const { min, max } = rangoEjeY(evolucion);
  assert.equal(min, 0);
  assert.ok(max >= 0.012 && max - min >= 0.02 - 1e-9);
});
