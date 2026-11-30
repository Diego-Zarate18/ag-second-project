// Pruebas de los pasos (Tarea 04, A). Correr: node --test frontend/pruebas/pasos.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";

import { conPalomita, escenarioVacio, esVacio, pasoHabilitado, PASOS, problemasPaso } from "../js/pasos.js";

const EJEMPLO = {
  formato_version: 1, zona: "Suchiapa", depot: { latitude: 16.6, longitude: -93.1 },
  collection_points: [{ point_id: "P01", latitude: 16.61, longitude: -93.1, waste_demand_kg: 500 }],
  vehicles: [{ vehicle_id: "V1", vehicle_type: "compacto", capacity_kg: 5000, fuel_empty_l_km: 0.3,
    fuel_increase_l_km_per_kg: 0.00003, fixed_dispatch_cost_mxn: 900, crew_cost_per_hour_mxn: 225 }],
  workday: { departure_window_start: "06:00", departure_window_end: "09:00", return_deadline: "14:00", step_minutes: 15 },
  traffic_profile: [{ start: "00:00", end: "24:00", factor: 1 }],
  cost_parameters: { fuel_price_mxn_l: 26, service_time_fixed_min: 3, service_time_min_per_kg: 0.01 },
  objective_weights: { w_time: 0.5, w_cost: 0.25, w_distance: 0.25 },
  genetic_algorithm: { population_size: 200, generations: 500, crossover_probability: 0.85, mutation_probability: 0.2 },
};

test("escenarioVacio no trae depósito, puntos ni camiones y conserva lo demás", () => {
  const vacio = escenarioVacio(EJEMPLO);
  assert.equal(vacio.depot, null);
  assert.deepEqual([vacio.collection_points, vacio.vehicles], [[], []]);
  for (const clave of ["formato_version", "zona", "workday", "traffic_profile", "cost_parameters", "objective_weights", "genetic_algorithm"]) {
    assert.deepEqual(vacio[clave], EJEMPLO[clave]);
  }
  vacio.workday.return_deadline = "13:00";
  assert.equal(EJEMPLO.workday.return_deadline, "14:00"); // es una copia
  assert.ok(esVacio(vacio) && !esVacio(EJEMPLO));
});

test("problemas del paso Escenario", () => {
  const vacio = escenarioVacio(EJEMPLO);
  assert.deepEqual(problemasPaso("escenario", vacio), ["Falta colocar el depósito", "Agrega al menos un punto"]);
  assert.deepEqual(problemasPaso("escenario", { ...vacio, depot: EJEMPLO.depot }), ["Agrega al menos un punto"]);
  assert.deepEqual(problemasPaso("escenario", { ...vacio, collection_points: EJEMPLO.collection_points }), ["Falta colocar el depósito"]);
  assert.deepEqual(problemasPaso("escenario", EJEMPLO), []);
  assert.deepEqual(problemasPaso("algoritmo", EJEMPLO), []);
});

test("candado y palomita: romper un paso lo quita y bloquea los siguientes; repararlo los devuelve", () => {
  const hechos = ["escenario", "flota"];
  const habilitados = (esc) => PASOS.filter((p) => pasoHabilitado(p, hechos, esc, false));
  assert.deepEqual(habilitados(EJEMPLO), ["escenario", "flota", "algoritmo"]);
  const roto = { ...EJEMPLO, collection_points: [] };
  assert.ok(!conPalomita("escenario", hechos, roto));
  assert.deepEqual(habilitados(roto), ["escenario"]);
  assert.ok(conPalomita("escenario", hechos, EJEMPLO)); // al reparar vuelve sin volver a pulsar «Siguiente»
});

test("orden de las pestañas habilitadas", () => {
  assert.deepEqual(PASOS.filter((p) => pasoHabilitado(p, [], EJEMPLO, false)), ["escenario"]);
  assert.deepEqual(PASOS.filter((p) => pasoHabilitado(p, ["escenario"], EJEMPLO, false)), ["escenario", "flota"]);
  assert.deepEqual(PASOS.filter((p) => pasoHabilitado(p, ["flota"], EJEMPLO, false)), ["escenario"]); // falta el anterior
  assert.ok(pasoHabilitado("resultados", [], EJEMPLO, true) && !pasoHabilitado("resultados", PASOS, EJEMPLO, false));
});

test("límites del algoritmo (config.js): población desde el tamaño de torneo", () => {
  const con = (cambio) => problemasPaso("algoritmo", { ...EJEMPLO, genetic_algorithm: { ...EJEMPLO.genetic_algorithm, ...cambio } });
  assert.deepEqual(con({}), []);
  assert.deepEqual(con({ population_size: 3, generations: 2000 }), []);
  assert.deepEqual(con({ population_size: 2 }), ["La población debe estar entre 3 y 1,000"]);
  assert.deepEqual(con({ population_size: 1001 }), ["La población debe estar entre 3 y 1,000"]);
  assert.deepEqual(con({ generations: 2001 }), ["Las generaciones deben estar entre 1 y 2,000"]);
  assert.deepEqual(con({ generations: 2.5 }), ["Las generaciones deben estar entre 1 y 2,000"]);
  assert.deepEqual(con({ mutation_probability: 1.2 }), ["Las probabilidades deben estar entre 0 y 1"]);
});
