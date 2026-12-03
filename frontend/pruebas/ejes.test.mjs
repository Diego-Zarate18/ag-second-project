// Pruebas del eje acercado de la gráfica de aptitud (Tarea 05, Parte A; Ronda 1, R1). Correr: node --test frontend/pruebas/ejes.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { ampliarRango, rangoBandaPeor, rangoEjeY } from "../js/ejes.js";

const leer = (ruta) => JSON.parse(readFileSync(new URL(ruta, import.meta.url), "utf8"));
const real = leer("./evolucion_real.json");
const sintetica = leer("./evolucion_sintetica_peor_baja.json"); // SINTÉTICA: forma de la corrida del usuario, no una corrida
const ejemplo = leer("../../datos/ejemplo_resultado.json").evolucion;
const gen = (generacion, mejor, promedio, peor) => ({ generacion, mejor, promedio, peor });

test("evolución normal: ignora el primer 10 % para la peor y deja margen del 12 %", () => {
  const evolucion = Array.from({ length: 100 }, (_, i) => gen(i + 1, 0.4 + i * 0.001, 0.38 + i * 0.001, i < 10 ? 0.05 : 0.35));
  // peor desde la generación 11: 0.35; mejor máxima 0.499; margen 0.12 × 0.149 = 0.01788
  assert.deepEqual(rangoEjeY(evolucion), { min: 0.33, max: 0.52, partido: false, peor: null });
});

test("evolución plana: rango mínimo de 0.02 alrededor del valor", () => {
  const evolucion = Array.from({ length: 50 }, (_, i) => gen(i + 1, 0.5, 0.5, 0.5));
  const { min, max } = rangoEjeY(evolucion);
  assert.ok(min <= 0.5 && max >= 0.5);
  assert.equal(Math.round((max - min) * 100), 2);
});

test("una sola generación", () => {
  assert.deepEqual(rangoEjeY([gen(1, 0.3, 0.2, 0.1)]), { min: 0.07, max: 0.33, partido: false, peor: null });
});

test("menos de 10 generaciones: no se ignora ninguna", () => {
  const evolucion = [gen(1, 0.3, 0.1, 0.1), gen(2, 0.32, 0.2, 0.15), gen(3, 0.33, 0.25, 0.2)];
  assert.deepEqual(rangoEjeY(evolucion), { min: 0.07, max: 0.36, partido: false, peor: null });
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
    assert.ok(evolucion[i].mejor <= rangos[i].max && evolucion[i][rangos[i].partido ? "promedio" : "peor"] >= rangos[i].min);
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

test("corrida real: la peor no define el eje y el eje se parte", () => {
  const { min, max, partido } = rangoEjeY(real);
  assert.equal(partido, true);
  assert.ok(max - min <= 0.1, `eje demasiado alto: ${min}–${max}`);
  assert.ok(real.slice(60).every((g) => g.mejor <= max && g.promedio >= min));
});

test("peor casi en 0: el rango sale de promedio y mejor (no se ensancha con la peor)", () => {
  const evolucion = Array.from({ length: 100 }, (_, i) => gen(i + 1, 0.55, 0.52 + 0.02 * Math.sin(i), 0.01));
  const { min, max, partido, peor } = rangoEjeY(evolucion);
  assert.ok(partido && min > 0.4 && max < 0.65 && peor.min === 0 && peor.max === 0.02);
});

test("el ejemplo del Figma sigue mostrando las tres líneas", () => {
  const { min, partido } = rangoEjeY(ejemplo);
  assert.equal(partido, false);
  assert.ok(min <= Math.min(...ejemplo.slice(Math.floor(ejemplo.length * 0.1)).map((g) => g.peor)));
});

test("en vivo con el eje partido: una peor que cabe en su banda no mueve nada", () => {
  const rango = { min: 0.5, max: 0.54, partido: true, peor: { min: 0, max: 0.03 } };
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
  assert.ok(rango.partido === true || rango.min <= 0.4);
});

test("banda de la Peor: de su mínimo a su máximo con 12 %, a 0.01 hacia afuera (0.002–0.026 → 0.00–0.03)", () => {
  const evolucion = Array.from({ length: 100 }, (_, i) => gen(i + 1, 0.52, 0.5, i < 10 ? 0.4 : 0.002 + (i % 25) * 0.001)); // 0.002–0.026 tras las primeras
  assert.deepEqual(rangoBandaPeor(evolucion), { min: 0, max: 0.03 }); // el 0.4 de las primeras no cuenta
  assert.deepEqual(rangoEjeY(evolucion).peor, { min: 0, max: 0.03 });
  assert.deepEqual(rangoBandaPeor(sintetica), { min: 0, max: 0.04 }); // Peor 0.002–0.0279: 0.0279 + 12 % de 0.0259 = 0.0310 → 0.04
});

test("Peor 0.25–0.48 con Mejor y Promedio en 0.51–0.53: la banda cubre solo ese tramo y se parte aunque las bandas se crucen", () => {
  const evolucion = Array.from({ length: 100 }, (_, i) => gen(i + 1, 0.53, 0.52, 0.25 + 0.23 * ((i % 10) / 9)));
  assert.deepEqual(rangoBandaPeor(evolucion), { min: 0.22, max: 0.51 });
  const r = rangoEjeY(evolucion);
  assert.equal(r.partido, true);
  assert.ok(r.min >= 0.49 && r.max >= 0.53 && r.peor.min <= 0.25);
});

test("Peor 0.25–0.48 con Mejor y Promedio bien arriba: se parte y la banda de abajo cubre 0.25–0.48", () => {
  const evolucion = Array.from({ length: 100 }, (_, i) => gen(i + 1, 0.9, 0.88, 0.25 + 0.23 * ((i % 10) / 9)));
  const { partido, peor, min } = rangoEjeY(evolucion);
  assert.equal(partido, true);
  assert.ok(peor.min <= 0.25 && peor.max >= 0.48 && peor.max < min);
});

test("banda de la Peor: plana y con pocas generaciones tiene al menos 0.02", () => {
  const plana = Array.from({ length: 50 }, (_, i) => gen(i + 1, 0.52, 0.5, 0.01));
  assert.deepEqual(rangoBandaPeor(plana), { min: 0, max: 0.02 }); // plana 0.01: de 0 a 0.02
  assert.deepEqual(rangoBandaPeor([gen(1, 0.5, 0.4, 0)]), { min: 0, max: 0.02 });
  assert.deepEqual(rangoBandaPeor([gen(1, 0.5, 0.4, 0.3), gen(2, 0.5, 0.4, 0.2)]), { min: 0.18, max: 0.32 });
});

test("sintética (peor baja): se parte, Mejor y Promedio quedan acercados y la Peor cabe en su banda", () => {
  const { min, max, partido, peor } = rangoEjeY(sintetica);
  assert.equal(partido, true);
  assert.ok(max - min <= 0.1 && peor.max <= 0.04, `${min}–${max}, peor ${peor.min}–${peor.max}`);
  assert.ok(sintetica.slice(60).every((g) => g.mejor <= max && g.promedio >= min && g.peor <= peor.max));
});

test("en vivo con el eje partido: las dos bandas solo se amplían y el cambio es un solo salto", () => {
  const total = sintetica.length;
  const rangos = enVivo(sintetica, total);
  for (let i = Math.floor(total * 0.1) + 1; i < total; i++) {
    const a = rangos[i - 1], b = rangos[i];
    assert.ok(b.min <= a.min && b.max >= a.max, `se encogió la banda de arriba en ${i + 1}`);
    if (a.partido && b.partido) assert.ok(b.peor.min <= a.peor.min && b.peor.max >= a.peor.max, `se encogió la banda de abajo en ${i + 1}`);
    assert.ok(!(!a.partido && b.partido), `volvió a partirse en ${i + 1}`);
  }
  const cambios = rangos.filter((r, i) => i > 0 && r !== rangos[i - 1]).length;
  assert.ok(cambios < 40, `demasiados cambios del eje: ${cambios}`);
});

test("en vivo: de partido a un solo eje es un solo salto y todo valor cabe", () => {
  const total = 100;
  const vistas = [];
  let rango = null;
  let saltos = 0;
  for (let i = 1; i <= total; i++) {
    const g = gen(i, 0.55, 0.52, i < 50 ? 0.01 : 0.4);
    vistas.push(g);
    const nuevo = ampliarRango(rango, vistas, total);
    if (rango && rango.partido && !nuevo.partido) saltos++;
    rango = nuevo;
    if (i > 50) assert.ok(rango.partido ? g.peor <= rango.peor.max : g.peor >= rango.min);
  }
  assert.ok(saltos <= 1);
});

test("Peor en dientes de sierra (0.01 ↔ 0.48): el eje se parte igual y Mejor y Promedio no se aplastan", () => {
  const evolucion = Array.from({ length: 100 }, (_, i) => gen(i + 1, 0.536 - (i % 3) * 0.001, 0.52 - (i % 2) * 0.002, i % 2 ? 0.48 : 0.01));
  const r = rangoEjeY(evolucion);
  assert.equal(r.partido, true);
  assert.ok(r.min >= 0.5 && r.max <= 0.56, `banda de Mejor y Promedio ${r.min}–${r.max}`);
  assert.ok(r.peor.min <= 0.01 && r.peor.max >= 0.48);
});
