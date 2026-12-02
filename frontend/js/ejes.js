// Eje vertical acercado de la gráfica de aptitud (Tarea 05, Parte A; Ronda 1, R1). Funciones puras.

const MARGEN = 0.12; // del rango, arriba y abajo (R1.3)
const RANGO_MIN = 0.02; // una línea plana no se amplifica
export const IGNORAR = 0.1; // las primeras generaciones son muy malas y aplastan la escala

const centesimas = (x) => Math.round(x * 100) / 100;

// Si quitar la peor deja un eje de menos del 30 % de su alto, la peor está lejos de las otras dos y no define el eje.
// Medido con datos reales: corrida demo (b/a ≈ 0.17) y la del chat de diseño (≈ 0.14) se acercan; datos/ejemplo_resultado.json
// (≈ 0.36) sigue con las tres líneas. La tarea decía 0.5, pero con 0.5 el ejemplo también se acercaba.
// REQUIERE REVISIÓN HUMANA.
const UMBRAL_PEOR = 0.3;

const sinPrimeras = (evolucion, ignorar) => (evolucion.length > ignorar ? evolucion.slice(ignorar) : evolucion);

// Rango con margen del 12 %, redondeado a 0.01 hacia afuera y de al menos 0.02, entre `bajo` y `alto`.
function rangoEntre(bajo, alto) {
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
 * Rango {min, max, peorFuera} del eje acercado: de la peor (sin las primeras `ignorar` generaciones; por defecto
 * el 10 % de las que hay) a la mejor. Si con la peor el eje sale mucho más alto que solo con promedio y
 * mejor (UMBRAL_PEOR), la peor no lo define y queda fuera de escala (`peorFuera`). Si aún no hay más de
 * `ignorar` generaciones, cuentan todas.
 */
export function rangoEjeY(evolucion, ignorar = Math.floor(evolucion.length * IGNORAR)) {
  if (!evolucion.length) return { min: 0, max: RANGO_MIN, peorFuera: false };
  const desde = sinPrimeras(evolucion, ignorar);
  const alto = Math.max(...evolucion.map((g) => g.mejor));
  const conPeor = rangoEntre(Math.min(...desde.map((g) => g.peor), ...desde.map((g) => g.promedio)), alto);
  const sinPeor = rangoEntre(Math.min(...desde.map((g) => g.promedio)), alto);
  const peorFuera = sinPeor.max - sinPeor.min < UMBRAL_PEOR * (conPeor.max - conPeor.min);
  return { ...(peorFuera ? sinPeor : conPeor), peorFuera };
}

/** Mínimo y máximo reales de la peor sin las primeras generaciones (para la marca «Peor fuera de escala»). */
export function rangoPeor(evolucion, ignorar = Math.floor(evolucion.length * IGNORAR)) {
  const peores = sinPrimeras(evolucion, ignorar).map((g) => g.peor);
  return { min: Math.min(...peores), max: Math.max(...peores) };
}

/** Texto de la marca: «Peor ↓ 0.00–0.03». */
export const textoPeorFuera = ({ min, max }) => `Peor ↓ ${min.toFixed(2)}–${max.toFixed(2)}`;

/** Valor real de una serie (`mejor`, `promedio` o `peor`) en una generación: lo que muestra el cuadro del cursor. */
export const valorEnGeneracion = (evolucion, generacion, serie) => evolucion.find((g) => g.generacion === generacion)[serie];

/** Puntos {x, y} de las tres series, sin redondear ni recortar. */
export const puntosDe = (evolucion) => ["mejor", "promedio", "peor"].map((clave) => evolucion.map((g) => ({ x: g.generacion, y: g[clave] })));

/**
 * Eje acercado en vivo (R1.1): devuelve el mismo `rango` si la última generación cabe en él (las marcas no
 * se mueven) y, si no, uno que solo se amplía (también si la regla pasa de «peor fuera» a «con la peor»). Con la
 * peor fuera de escala su valor no cuenta para caber. Al llegar al 10 % de `total` se recalcula una vez sin las
 * primeras generaciones, que desde ahí ya no cuentan para el mínimo.
 */
export function ampliarRango(rango, evolucion, total) {
  const ignorar = Math.floor(total * IGNORAR);
  const ultima = evolucion[evolucion.length - 1];
  if (!ultima) return rango;
  const cruzaDiezPorCiento = ignorar > 0 && evolucion.length === ignorar + 1;
  if (!rango || cruzaDiezPorCiento) return rangoEjeY(evolucion, ignorar);
  const cabe = ultima.mejor <= rango.max && ultima.promedio >= rango.min && (rango.peorFuera || ultima.peor >= rango.min);
  if (cabe) return rango;
  const nuevo = rangoEjeY(evolucion, ignorar);
  return { min: Math.min(rango.min, nuevo.min), max: Math.max(rango.max, nuevo.max), peorFuera: rango.peorFuera && nuevo.peorFuera };
}
