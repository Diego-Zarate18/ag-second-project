// Pasos de la barra superior: escenario vacío, problemas locales de cada paso, palomita y candado
// (funciones puras, sin DOM).
import { coincideTipo } from "./tipos.js";
import { problemasValores } from "./valores.js";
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
  const fueraDeRango = problemasValores(escenario); // un archivo puede traer valores fuera de los límites
  if (paso === "escenario") {
    if (!escenario.depot) problemas.push("Falta colocar el depósito");
    if (!escenario.collection_points.length) problemas.push("Agrega al menos un punto");
    problemas.push(...fueraDeRango.escenario);
  }
  if (paso === "flota") {
    if (!escenario.vehicles.length) problemas.push("Agrega al menos un camión");
    for (const v of escenario.vehicles) if (!coincideTipo(v)) problemas.push(`${v.vehicle_id} no coincide con su tipo`);
    problemas.push(...problemasJornada(escenario.workday), ...fueraDeRango.flota);
  }
  if (paso === "algoritmo") {
    problemas.push(...fueraDeRango.algoritmo);
    const ag = escenario.genetic_algorithm;
    const probabilidad = (v) => Number.isFinite(v) && v >= 0 && v <= 1;
    if (!probabilidad(ag.crossover_probability) || !probabilidad(ag.mutation_probability)) problemas.push("Las probabilidades deben estar entre 0 y 1");
  }
  return problemas;
}

/**
 * «Ejecutar» (barra superior y panel «Antes de ejecutar»), ronda 1, R5: bloqueado mientras haya un campo
 * marcado (lo que se ve no es lo que se guardó), un valor fuera de rango en cualquier paso, o la revisión
 * del servidor esté pendiente o no pase. `motivos` son los textos que se muestran.
 */
export function bloqueoEjecutar(escenario, validacion, camposMarcados) {
  const motivos = [...new Set([
    ...(camposMarcados ? ["Corrige los campos marcados"] : []),
    ...["escenario", "flota", "algoritmo"].flatMap((paso) => problemasPaso(paso, escenario)),
  ])];
  return { bloqueado: motivos.length > 0 || Boolean(validacion.pendiente) || !validacion.ok, motivos };
}

// Lo que la interfaz ya marca en la jornada (la factibilidad la revisa el servidor en el paso Algoritmo).
function problemasJornada(jornada) {
  const horas = [["departure_window_start", "primera salida"], ["departure_window_end", "última salida"], ["return_deadline", "cierre"]];
  const malas = horas.filter(([clave]) => !horaValida(jornada[clave]));
  const problemas = malas.map(([, nombre]) => `La hora de ${nombre} no tiene el formato HH:MM`);
  if (!malas.length && minutosDeHora(jornada.departure_window_end) < minutosDeHora(jornada.departure_window_start)) {
    problemas.push("La última salida es antes de la primera");
  }
  return problemas; // el intervalo lo revisa problemasValores (rango de config.js)
}

/** Palomita: el paso se dio por hecho («Siguiente») y no tiene problemas locales. */
export const conPalomita = (paso, hechos, escenario) => hechos.includes(paso) && !problemasPaso(paso, escenario).length;

/** Candado: un paso se abre si todos los anteriores tienen palomita. Resultados, solo con resultado. */
export function pasoHabilitado(paso, hechos, escenario, hayResultado) {
  if (paso === "resultados") return hayResultado;
  return PASOS.slice(0, PASOS.indexOf(paso)).every((anterior) => conPalomita(anterior, hechos, escenario));
}
