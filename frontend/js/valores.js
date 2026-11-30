// Rango y formato de los campos numéricos (ronda 1, R6), con LIMITES_VALORES de config.js. Funciones puras.
import { LIMITES_VALORES } from "../config.js";

/** Valor con el formato estándar del campo: separador de miles y sin decimales de más (o los fijos). */
export function fmtValor(clave, valor) {
  const { decimales } = LIMITES_VALORES[clave];
  return Number(valor).toLocaleString("en-US", { minimumFractionDigits: decimales ?? 0, maximumFractionDigits: decimales ?? 6 });
}

const conUnidad = (clave, texto) => (LIMITES_VALORES[clave].unidad ? `${texto} ${LIMITES_VALORES[clave].unidad}` : texto);

/** Ayuda bajo el campo: «De 1,000 a 30,000 kg». */
export const ayudaValor = (clave) => conUnidad(clave, `De ${fmtValor(clave, LIMITES_VALORES[clave].min)} a ${fmtValor(clave, LIMITES_VALORES[clave].max)}`);

/** Mensaje de error de un valor leído con leerNumero (null = no es un número), o "" si está bien. */
export function errorValor(clave, valor) {
  const { min, max, entero, texto } = LIMITES_VALORES[clave];
  if (valor === null || !Number.isFinite(valor)) return "Escribe un número válido.";
  if (entero && !Number.isInteger(valor)) return "Debe ser un número entero.";
  if (valor < min || valor > max) return `${conUnidad(clave, `${texto} entre ${fmtValor(clave, min)} y ${fmtValor(clave, max)}`)}.`;
  return "";
}

// Campos del camión: [campo del contrato, límite, factor de pantalla] (el consumo extra se ve por tonelada).
const CAMIONES = [["capacity_kg", "capacidad", 1], ["fixed_dispatch_cost_mxn", "costoFijo", 1], ["crew_cost_per_hour_mxn", "tripulacion", 1],
  ["fuel_empty_l_km", "consumoVacio", 1], ["fuel_increase_l_km_per_kg", "consumoTonelada", 1000]];

/**
 * Valores guardados fuera de rango (por ejemplo, de un archivo cargado), agrupados por paso:
 * { escenario: [...], flota: [...], algoritmo: [...] } con mensajes que nombran el punto, camión o franja.
 */
export function problemasValores(escenario) {
  const revisar = (clave, valor, quien) => {
    const error = errorValor(clave, Math.round(valor * 1e9) / 1e9);
    return error ? [`${quien ? `${quien}: ` : ""}${error.replace(/\.$/, "")}`] : [];
  };
  const c = escenario.cost_parameters;
  return {
    escenario: escenario.collection_points.flatMap((p) => revisar("basura", p.waste_demand_kg, p.point_id)),
    flota: [
      ...escenario.vehicles.flatMap((v) => CAMIONES.flatMap(([campo, clave, factor]) => revisar(clave, v[campo] * factor, v.vehicle_id))),
      ...revisar("intervalo", escenario.workday.step_minutes),
      ...escenario.traffic_profile.flatMap((f) => revisar("factorTrafico", f.factor, `Tráfico ${f.start}–${f.end}`)),
      ...revisar("diesel", c.fuel_price_mxn_l),
      ...revisar("servicioFijo", c.service_time_fixed_min),
      ...revisar("servicioKg", c.service_time_min_per_kg),
    ],
    algoritmo: [
      ...revisar("poblacion", escenario.genetic_algorithm.population_size),
      ...revisar("generaciones", escenario.genetic_algorithm.generations),
    ],
  };
}
