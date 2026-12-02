// Pruebas de los tipos de camión (Tarea 04, B). Correr: node --test frontend/pruebas/tipos.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";

import { CONFIG } from "../config.js";
import { problemasPaso } from "../js/pasos.js";
import { bandasTipo, normalizarTipos, tipoPorCapacidad } from "../js/tipos.js";

test("fronteras: punto medio entre valores típicos, la frontera es del tipo menor", () => {
  const casos = [[3000, "compacto"], [6500, "compacto"], [6501, "mediano"], [10000, "mediano"], [10001, "grande"], [12000, "grande"]];
  for (const [kg, tipo] of casos) assert.equal(tipoPorCapacidad(kg), tipo, `${kg} kg`);
  assert.deepEqual(bandasTipo().map((b) => [b.tipo, b.hasta]), [["compacto", 6500], ["mediano", 10000], ["grande", Infinity]]);
});

test("las bandas siguen a config.js si cambian los valores típicos", () => {
  const tipos = structuredClone(CONFIG.tiposCamion);
  tipos.mediano.capacity_kg = 9000;
  assert.deepEqual(bandasTipo(tipos).map((b) => b.hasta), [7000, 10500, Infinity]);
  assert.equal(tipoPorCapacidad(6800, tipos), "compacto");
  assert.equal(tipoPorCapacidad(10400, tipos), "mediano");
});

const camion = (id, tipo, kg) => ({ vehicle_id: id, vehicle_type: tipo, capacity_kg: kg, fuel_empty_l_km: 0.3,
  fuel_increase_l_km_per_kg: 0.00003, fixed_dispatch_cost_mxn: 900, crew_cost_per_hour_mxn: 225 });

test("normalizar al cargar: sin tipo, tipo raro e incoherente; no toca la capacidad", () => {
  const escenario = { vehicles: [camion("V1", null, 5000), camion("V2", "volteo", 12000), camion("V3", "mediano", 3000), camion("V4", "grande", 12000)] };
  const sinTipo = { ...camion("V5", "x", 8000) };
  delete sinTipo.vehicle_type;
  escenario.vehicles.push(sinTipo);
  assert.equal(normalizarTipos(escenario), 4);
  assert.deepEqual(escenario.vehicles.map((v) => [v.vehicle_type, v.capacity_kg]),
    [["compacto", 5000], ["grande", 12000], ["compacto", 3000], ["grande", 12000], ["mediano", 8000]]);
  assert.equal(normalizarTipos(escenario), 0);
});

const JORNADA = { departure_window_start: "06:00", departure_window_end: "09:00", return_deadline: "14:00", step_minutes: 15 };

test("problemas del paso Flota", () => {
  const resto = { collection_points: [], traffic_profile: [], cost_parameters: { fuel_price_mxn_l: 26, service_time_fixed_min: 3, service_time_min_per_kg: 0.01 },
    genetic_algorithm: { population_size: 200, generations: 500 } };
  const flota = (vehicles, workday = JORNADA) => problemasPaso("flota", { ...resto, vehicles, workday });
  assert.deepEqual(flota([camion("V1", "compacto", 5000)]), []);
  assert.deepEqual(flota([]), ["Agrega al menos un camión"]);
  assert.deepEqual(flota([camion("V1", "compacto", 5000), camion("V7", "mediano", 3000)]), ["V7 no coincide con su tipo"]);
  const v = [camion("V1", "compacto", 5000)];
  assert.deepEqual(flota(v, { ...JORNADA, departure_window_end: "05:00" }), ["La última salida es antes de la primera"]);
  assert.deepEqual(flota(v, { ...JORNADA, return_deadline: "2:00" }), ["La hora de cierre no tiene el formato HH:MM"]);
  assert.deepEqual(flota(v, { ...JORNADA, step_minutes: 7.5 }), ["Debe ser un número entero"]);
  assert.deepEqual(flota(v, { ...JORNADA, step_minutes: 0 }), ["El intervalo debe estar entre 1 y 120 min"]);
});

test("al restaurar la sesión solo se completan los tipos que faltan", () => {
  const escenario = { vehicles: [camion("V1", null, 5000), camion("V2", "compacto", 6501)] };
  assert.equal(normalizarTipos(escenario, undefined, { soloSinTipo: true }), 1);
  assert.deepEqual(escenario.vehicles.map((v) => v.vehicle_type), ["compacto", "compacto"]); // V2 sigue incoherente
});
