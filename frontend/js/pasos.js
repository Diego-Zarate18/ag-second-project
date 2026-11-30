// Pasos de la barra superior: escenario vacío, problemas locales de cada paso, palomita y candado
// (funciones puras, sin DOM).
import { CONFIG } from "../config.js";
import { coincideTipo } from "./tipos.js";
import { horaValida, minutosDeHora } from "./util.js";

export const PASOS = ["escenario", "flota", "algoritmo", "resultados"];

/** Escenario sin depósito, puntos ni camiones; lo demás (jornada, tráfico, costos…) viene del ejemplo. */
export function escenarioVacio(ejemplo) {
  return { ...structuredClone(ejemplo), depot: null, collection_points: [], vehicles: [] };
}

export const esVacio = (escenario) => !escenario.depot && !escenario.collection_points.length && !escenario.vehicles.length;

/** Motivos que impiden avanzar desde un paso (solo lo que se revisa en la interfaz, sin el servidor). */
export function problemasPaso(paso, escenario) {
  const problemas = [];
  if (paso === "escenario") {
    if (!escenario.depot) problemas.push("Falta colocar el depósito");
    if (!escenario.collection_points.length) problemas.push("Agrega al menos un punto");
  }
  if (paso === "flota") {
    if (!escenario.vehicles.length) problemas.push("Agrega al menos un camión");
    for (const v of escenario.vehicles) if (!coincideTipo(v)) problemas.push(`${v.vehicle_id} no coincide con su tipo`);
    problemas.push(...problemasJornada(escenario.workday));
  }
  if (paso === "algoritmo") problemas.push(...problemasParametros(escenario.genetic_algorithm));
  return problemas;
}

// Límites de la interfaz (config.js) para los parámetros guardados; un archivo puede traer otros.
function problemasParametros(ag) {
  const { poblacionMax, generacionesMax } = CONFIG.limitesAlgoritmo;
  const entre = (v, min, max, entero) => Number.isFinite(v) && v >= min && v <= max && (!entero || Number.isInteger(v));
  const problemas = [];
  const poblacionMin = CONFIG.algoritmoFijo.tamanoTorneo;
  if (!entre(ag.population_size, poblacionMin, poblacionMax, true)) problemas.push(`La población debe estar entre ${poblacionMin} y ${poblacionMax.toLocaleString("en-US")}`);
  if (!entre(ag.generations, 1, generacionesMax, true)) problemas.push(`Las generaciones deben estar entre 1 y ${generacionesMax.toLocaleString("en-US")}`);
  if (!entre(ag.crossover_probability, 0, 1) || !entre(ag.mutation_probability, 0, 1)) problemas.push("Las probabilidades deben estar entre 0 y 1");
  return problemas;
}

// Lo que la interfaz ya marca en la jornada (la factibilidad la revisa el servidor en el paso Algoritmo).
function problemasJornada(jornada) {
  const horas = [["departure_window_start", "primera salida"], ["departure_window_end", "última salida"], ["return_deadline", "cierre"]];
  const malas = horas.filter(([clave]) => !horaValida(jornada[clave]));
  const problemas = malas.map(([, nombre]) => `La hora de ${nombre} no tiene el formato HH:MM`);
  if (!malas.length && minutosDeHora(jornada.departure_window_end) < minutosDeHora(jornada.departure_window_start)) {
    problemas.push("La última salida es antes de la primera");
  }
  if (!(Number.isInteger(jornada.step_minutes) && jornada.step_minutes > 0)) {
    problemas.push("El intervalo de salidas debe ser un número entero mayor que 0");
  }
  return problemas;
}

/** Palomita: el paso se dio por hecho («Siguiente») y no tiene problemas locales. */
export const conPalomita = (paso, hechos, escenario) => hechos.includes(paso) && !problemasPaso(paso, escenario).length;

/** Candado: un paso se abre si todos los anteriores tienen palomita. Resultados, solo con resultado. */
export function pasoHabilitado(paso, hechos, escenario, hayResultado) {
  if (paso === "resultados") return hayResultado;
  return PASOS.slice(0, PASOS.indexOf(paso)).every((anterior) => conPalomita(anterior, hechos, escenario));
}
