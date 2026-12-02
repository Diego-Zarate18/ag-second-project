// Pruebas del eje acercado de la gráfica de aptitud (Tarea 05, Parte A; Ronda 1, R1). Correr: node --test frontend/pruebas/ejes.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { ampliarRango, rangoEjeY } from "../js/ejes.js";

const leer = (ruta) => JSON.parse(readFileSync(new URL(ruta, import.meta.url), "utf8"));
const real = leer("./evolucion_real.json");
const ejemplo = leer("../../datos/ejemplo_resultado.json").evolucion;
const gen = (generacion, mejor, promedio, peor) => ({ generacion, mejor, promedio, peor });

test("evolución normal: ignora el primer 10 % para la peor y deja margen del 12 %", () => {
  const evolucion = Array.from({ length: 100 }, (_, i) => gen(i + 1, 0.4 + i * 0.001, 0.38 + i * 0.001, i < 10 ? 0.05 : 0.35));
  // peor desde la generación 11: 0.35; mejor máxima 0.499; margen 0.12 × 0.149 = 0.01788
  assert.deepEqual(rangoEjeY(evolucion), { min: 0.33, max: 0.52, peorFuera: false });
});

test("evolución plana: rango mínimo de 0.02 alrededor del valor", () => {
  const evolucion = Array.from({ length: 50 }, (_, i) => gen(i + 1, 0.5, 0.5, 0.5));
  const { min, max } = rangoEjeY(evolucion);
  assert.ok(min <= 0.5 && max >= 0.5);
  assert.equal(Math.round((max - min) * 100), 2);
});

test("una sola generación", () => {
  assert.deepEqual(rangoEjeY([gen(1, 0.3, 0.2, 0.1)]), { min: 0.07, max: 0.33, peorFuera: false });
});

test("menos de 10 generaciones: no se ignora ninguna", () => {
  const evolucion = [gen(1, 0.3, 0.1, 0.1), gen(2, 0.32, 0.2, 0.15), gen(3, 0.33, 0.25, 0.2)];
  assert.deepEqual(rangoEjeY(evolucion), { min: 0.07, max: 0.36, peorFuera: false });
});

test("el mínimo nunca baja de 0 y todo valor cabe en el rango", () => {
  const evolucion = [gen(1, 0.01, 0.005, 0), gen(2, 0.012, 0.006, 0)];
  const { min, max } = rangoEjeY(evolucion);
  assert.equal(min, 0);
  assert.ok(max >= 0.012 && max - min >= 0.02 - 1e-9);
});

test("ignorar explícito: si aún no hay más generaciones que las ignoradas, cuentan todas", () => {
  const evolucion = [gen(1, 0.3, 0.2, 0.1), gen(2, 0.31, 0.25, 0.2)];
  assert.deepEqual(rangoEjeY(evolucion, 50), rangoEjeY(evolucion, 0));
});

// Simula la corrida en vivo: una generación cada vez, como llegan los eventos.
function enVivo(evolucionCompleta, total) {
  const vistas = [];
  let rango = null;
  const rangos = [];
  for (const g of evolucionCompleta) {
    vistas.push(g);
    rango = ampliarRango(rango, vistas, total);
    rangos.push(rango);
  }
  return rangos;
}

test("en vivo: el rango no cambia si la generación nueva cabe en él", () => {
  const rango = { min: 0.3, max: 0.6 };
  const evolucion = [gen(1, 0.4, 0.35, 0.32), gen(2, 0.5, 0.4, 0.31)];
  assert.equal(ampliarRango(rango, evolucion, 2), rango);
});

test("en vivo: después del 10 % el rango solo se amplía y todo valor cabe", () => {
  const total = 500;
  // Mejora rápida al inicio y luego oscila (la peor sube y baja): el eje nunca se encoge.
  const evolucion = Array.from({ length: total }, (_, i) => gen(i + 1, 0.3 + 0.25 * (1 - Math.exp(-i / 60)), 0.25 + 0.25 * (1 - Math.exp(-i / 60)), 0.2 + 0.2 * (1 - Math.exp(-i / 80)) + 0.02 * Math.sin(i)));
  const rangos = enVivo(evolucion, total);
  for (let i = 51; i < total; i++) {
    assert.ok(rangos[i].min <= rangos[i - 1].min && rangos[i].max >= rangos[i - 1].max, `se encogió en la generación ${i + 1}`);
    assert.ok(evolucion[i].mejor <= rangos[i].max && evolucion[i][rangos[i].peorFuera ? "promedio" : "peor"] >= rangos[i].min);
  }
  const cambios = rangos.filter((r, i) => i > 0 && r !== rangos[i - 1]).length;
  assert.ok(cambios < 60, `demasiados cambios del eje: ${cambios}`);
});

test("en vivo: al cruzar el 10 % las primeras generaciones dejan de contar para el mínimo", () => {
  const total = 20; // se ignoran 2
  const evolucion = [gen(1, 0.3, 0.1, 0.01), gen(2, 0.35, 0.2, 0.02), gen(3, 0.4, 0.38, 0.36)];
  const rangos = enVivo(evolucion, total);
  assert.ok(rangos[1].min === 0); // aún no pasa el 10 %: rango de lo visto
  assert.deepEqual(rangos[2], rangoEjeY(evolucion, 2));
  assert.ok(rangos[2].min > 0.3);
});

test("corrida real: la peor no define el eje y se marca fuera de escala", () => {
  const { min, max, peorFuera } = rangoEjeY(real);
  assert.equal(peorFuera, true);
  assert.ok(max - min <= 0.1, `eje demasiado alto: ${min}–${max}`);
  assert.ok(real.slice(60).every((g) => g.mejor <= max && g.promedio >= min));
});

test("peor casi en 0: el rango sale de promedio y mejor (no se ensancha con la peor)", () => {
  const evolucion = Array.from({ length: 100 }, (_, i) => gen(i + 1, 0.55, 0.52 + 0.02 * Math.sin(i), 0.01));
  const { min, max, peorFuera } = rangoEjeY(evolucion);
  assert.ok(peorFuera && min > 0.4 && max < 0.65);
});

test("el ejemplo del Figma sigue mostrando las tres líneas", () => {
  const { min, peorFuera } = rangoEjeY(ejemplo);
  assert.equal(peorFuera, false);
  assert.ok(min <= Math.min(...ejemplo.slice(Math.floor(ejemplo.length * 0.1)).map((g) => g.peor)));
});

test("en vivo con la peor fuera de escala: su valor no mueve el eje", () => {
  const rango = { min: 0.5, max: 0.54, peorFuera: true };
  assert.equal(ampliarRango(rango, [gen(1, 0.53, 0.52, 0.01)], 1), rango);
});

test("en vivo: si la regla pasa de «peor fuera» a «con la peor», el rango se amplía y no se encoge", () => {
  const total = 100;
  const vistas = [];
  let rango = null;
  for (let i = 1; i <= total; i++) {
    vistas.push(gen(i, 0.55, 0.52, i < 50 ? 0.01 : 0.4));
    const nuevo = ampliarRango(rango, vistas, total);
    if (rango) assert.ok(nuevo.min <= rango.min && nuevo.max >= rango.max || i === Math.floor(total * 0.1) + 1);
    rango = nuevo;
  }
  assert.ok(rango.peorFuera === true || rango.min <= 0.4);
});
