// Tipo de camión según su capacidad (funciones puras). Las fronteras salen de CONFIG.tiposCamion: el
// punto medio entre las capacidades típicas de tipos consecutivos; la frontera pertenece al tipo menor.
import { CONFIG } from "../config.js";

/** [{ tipo, hasta }] de menor a mayor capacidad típica; el último no tiene tope (hasta = Infinity). */
export function bandasTipo(tiposCamion = CONFIG.tiposCamion) {
  const orden = Object.entries(tiposCamion).sort((a, b) => a[1].capacity_kg - b[1].capacity_kg);
  return orden.map(([tipo, tipicos], i) => ({
    tipo,
    hasta: i + 1 < orden.length ? (tipicos.capacity_kg + orden[i + 1][1].capacity_kg) / 2 : Infinity,
  }));
}

export function tipoPorCapacidad(kg, tiposCamion = CONFIG.tiposCamion) {
  return bandasTipo(tiposCamion).find((banda) => kg <= banda.hasta).tipo;
}

export const coincideTipo = (vehiculo, tiposCamion = CONFIG.tiposCamion) =>
  vehiculo.vehicle_type === tipoPorCapacidad(vehiculo.capacity_kg, tiposCamion);

/**
 * Al cargar un archivo o el ejemplo: a los camiones sin tipo, con un tipo desconocido o que no
 * coincide con su capacidad les pone el tipo de su capacidad (no toca la capacidad ni lo demás).
 * Cambia el escenario y devuelve cuántos camiones cambiaron de tipo. Con `soloSinTipo` (al restaurar
 * la sesión) solo completa los que no tienen un tipo conocido: un incoherente lo está corrigiendo el usuario.
 */
export function normalizarTipos(escenario, tiposCamion = CONFIG.tiposCamion, { soloSinTipo = false } = {}) {
  let cambiados = 0;
  for (const vehiculo of escenario.vehicles) {
    if (soloSinTipo ? Object.hasOwn(tiposCamion, vehiculo.vehicle_type ?? "") : coincideTipo(vehiculo, tiposCamion)) continue;
    vehiculo.vehicle_type = tipoPorCapacidad(vehiculo.capacity_kg, tiposCamion);
    cambiados++;
  }
  return cambiados;
}
