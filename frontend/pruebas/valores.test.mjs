// Pruebas de los números escritos y sus rangos (Tarea 04, ronda 1, R6). Correr: node --test frontend/pruebas/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { LIMITES_VALORES } from "../config.js";
import { leerNumero } from "../js/util.js";
import { ayudaValor, errorValor, fmtValor, problemasValores } from "../js/valores.js";

test("leerNumero: la coma solo separa miles en grupos de 3 dígitos", () => {
  for (const [texto, valor] of [["12,000", 12000], ["1,200,000", 1200000], ["1110", 1110], [" 0.38 ", 0.38], ["0.03", 0.03],
    [".5", 0.5], ["-5", -5], ["1,110.5", 1110.5]]) assert.equal(leerNumero(texto), valor, texto);
  for (const texto of ["12,000000000000000", "1,5", "1,20", "12,0000", ",100", "1e5", "Infinity", "-Infinity", "NaN", "", " ", "abc", "1.2.3", "0x10", "5."]) {
    assert.equal(leerNumero(texto), null, texto);
  }
});

test("rango de cada campo con mensaje claro y ayuda", () => {
  assert.equal(errorValor("capacidad", 12000), "");
  assert.equal(errorValor("capacidad", 999), "La capacidad debe estar entre 1,000 y 30,000 kg.");
  assert.equal(errorValor("capacidad", 30001), "La capacidad debe estar entre 1,000 y 30,000 kg.");
  assert.equal(errorValor("capacidad", null), "Escribe un número válido.");
  assert.equal(errorValor("factorTrafico", 100.2), "El factor debe estar entre 1.00 y 3.00.");
  assert.equal(errorValor("factorTrafico", 3), "");
  assert.equal(errorValor("intervalo", 7.5), "Debe ser un número entero.");
  assert.equal(errorValor("consumoTonelada", 0), "");
  assert.equal(ayudaValor("capacidad"), "De 1,000 a 30,000 kg");
  assert.equal(ayudaValor("factorTrafico"), "De 1.00 a 3.00");
  assert.equal(ayudaValor("consumoVacio"), "De 0.05 a 2 L/km");
  assert.equal(ayudaValor("poblacion"), "De 3 a 500");
  for (const clave of Object.keys(LIMITES_VALORES)) assert.ok(LIMITES_VALORES[clave].min < LIMITES_VALORES[clave].max, clave);
});

test("formato estándar al salir del campo", () => {
  assert.equal(fmtValor("basura", 1110), "1,110");
  assert.equal(fmtValor("consumoVacio", 0.38), "0.38");
  assert.equal(fmtValor("factorTrafico", 1.5), "1.50");
  assert.equal(fmtValor("diesel", 26), "26.00");
  assert.equal(fmtValor("generaciones", 1000), "1,000");
});

test("los ejemplos del servidor están dentro de los rangos; un valor guardado fuera se nombra por paso", () => {
  for (const archivo of ["ejemplo_escenario", "demo_suchiapa"]) {
    const escenario = JSON.parse(readFileSync(new URL(`../../datos/${archivo}.json`, import.meta.url), "utf8"));
    assert.deepEqual(problemasValores(escenario), { escenario: [], flota: [], algoritmo: [] }, archivo);
    escenario.collection_points[0].waste_demand_kg = 50000;
    escenario.vehicles[0].fuel_increase_l_km_per_kg = 0.001; // 1 L/km por tonelada
    escenario.genetic_algorithm.generations = 5000;
    const p = problemasValores(escenario);
    assert.match(p.escenario[0], /: La basura debe estar entre 1 y 30,000 kg$/);
    assert.match(p.flota[0], /: El consumo extra debe estar entre 0 y 0.5 L\/km$/);
    assert.deepEqual(p.algoritmo, ["Las generaciones deben estar entre 1 y 1,000"]);
  }
});
