// Eje vertical acercado de la gráfica de aptitud (Tarea 05, Parte A; Ronda 1, R1). Funciones puras.

const MARGEN = 0.12; // del rango, arriba y abajo (R1.3)
const RANGO_MIN = 0.02; // una línea plana no se amplifica
const IGNORAR = 0.1; // las primeras generaciones son muy malas y aplastan la escala

const centesimas = (x) => Math.round(x * 100) / 100;

/**
 * Rango {min, max} del eje acercado: de la peor (sin las primeras `ignorar` generaciones; por defecto el
 * 10 % de las que hay) a la mejor, con un margen del 12 % del rango, redondeado a 0.01 hacia afuera y con
 * un rango mínimo de 0.02. Si aún no hay más de `ignorar` generaciones, cuentan todas.
 */
export function rangoEjeY(evolucion, ignorar = Math.floor(evolucion.length * IGNORAR)) {
  if (!evolucion.length) return { min: 0, max: RANGO_MIN };
  const desde = evolucion.length > ignorar ? evolucion.slice(ignorar) : evolucion;
  const bajo = Math.min(...desde.map((g) => g.peor));
  const alto = Math.max(...evolucion.map((g) => g.mejor));
  const margen = (alto - bajo) * MARGEN;
  let min = Math.max(0, centesimas(Math.floor((bajo - margen) * 100 + 1e-9) / 100));
  let max = centesimas(Math.ceil((alto + margen) * 100 - 1e-9) / 100);
  if (max - min < RANGO_MIN - 1e-9) {
    min = Math.max(0, centesimas(Math.floor(((bajo + alto) / 2 - RANGO_MIN / 2) * 100 + 1e-9) / 100));
    max = centesimas(min + RANGO_MIN);
  }
  return { min, max };
}

/**
 * Eje acercado en vivo (R1.1): devuelve el mismo `rango` si la última generación cabe en él (las marcas no
 * se mueven) y, si no, uno que solo se amplía. Al llegar al 10 % de `total` se recalcula una vez sin las
 * primeras generaciones, que desde ahí ya no cuentan para el mínimo.
 */
export function ampliarRango(rango, evolucion, total) {
  const ignorar = Math.floor(total * IGNORAR);
  const ultima = evolucion[evolucion.length - 1];
  if (!ultima) return rango;
  const cruzaDiezPorCiento = ignorar > 0 && evolucion.length === ignorar + 1;
  if (!rango || cruzaDiezPorCiento) return rangoEjeY(evolucion, ignorar);
  if (ultima.mejor <= rango.max && ultima.peor >= rango.min) return rango;
  const nuevo = rangoEjeY(evolucion, ignorar);
  return { min: Math.min(rango.min, nuevo.min), max: Math.max(rango.max, nuevo.max) };
}
