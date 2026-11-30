// Pasos de la barra superior: escenario vacío, problemas locales de cada paso, palomita y candado
// (funciones puras, sin DOM).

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
  return problemas;
}

/** Palomita: el paso se dio por hecho («Siguiente») y no tiene problemas locales. */
export const conPalomita = (paso, hechos, escenario) => hechos.includes(paso) && !problemasPaso(paso, escenario).length;

/** Candado: un paso se abre si todos los anteriores tienen palomita. Resultados, solo con resultado. */
export function pasoHabilitado(paso, hechos, escenario, hayResultado) {
  if (paso === "resultados") return hayResultado;
  return PASOS.slice(0, PASOS.indexOf(paso)).every((anterior) => conPalomita(anterior, hechos, escenario));
}
