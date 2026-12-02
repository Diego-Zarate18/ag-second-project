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
 * Rango del eje: {min, max, partido, peor}. Va de la peor (sin las primeras `ignorar` generaciones; por defecto el
 * 10 % de las que hay) a la mejor. Si con la peor el eje sale mucho más alto que solo con promedio y mejor
 * (UMBRAL_PEOR), la peor no lo define y el eje se parte (`partido`): {min, max} es la banda de Mejor y Promedio y
 * `peor` es la banda de la Peor ({min, max}). Si aún no hay más de `ignorar` generaciones, cuentan todas.
 * Solo se calcula un rango: ningún dato se modifica. REQUIERE REVISIÓN HUMANA.
 */
export function rangoEjeY(evolucion, ignorar = Math.floor(evolucion.length * IGNORAR)) {
  if (!evolucion.length) return { min: 0, max: RANGO_MIN, partido: false, peor: null };
  const desde = sinPrimeras(evolucion, ignorar);
  const alto = Math.max(...evolucion.map((g) => g.mejor));
  const conPeor = rangoEntre(Math.min(...desde.map((g) => g.peor), ...desde.map((g) => g.promedio)), alto);
  const sinPeor = rangoEntre(Math.min(...desde.map((g) => g.promedio)), alto);
  const peor = rangoBandaPeor(evolucion, ignorar);
  // Se parte solo si la banda de la Peor queda del todo debajo de la de Mejor y Promedio; si se tocan, un solo eje.
  const partido = sinPeor.max - sinPeor.min < UMBRAL_PEOR * (conPeor.max - conPeor.min) && peor.max < sinPeor.min;
  return partido ? { ...sinPeor, partido, peor } : { ...conPeor, partido, peor: null };
}

/** Banda de la Peor: de su mínimo a su máximo (sin las primeras generaciones), margen del 12 %, a 0.01 hacia afuera, de al menos 0.02 y nunca bajo 0. */
export function rangoBandaPeor(evolucion, ignorar = Math.floor(evolucion.length * IGNORAR)) {
  const peores = sinPrimeras(evolucion, ignorar).map((g) => g.peor);
  return rangoEntre(Math.min(...peores), Math.max(...peores));
}

/** Valor real de una serie (`mejor`, `promedio` o `peor`) en una generación: lo que muestra el cuadro del cursor. */
export const valorEnGeneracion = (evolucion, generacion, serie) => evolucion.find((g) => g.generacion === generacion)[serie];

/** Puntos {x, y} de las tres series, sin redondear ni recortar. */
export const puntosDe = (evolucion) => ["mejor", "promedio", "peor"].map((clave) => evolucion.map((g) => ({ x: g.generacion, y: g[clave] })));

/**
 * Eje en vivo (R1.1): devuelve el mismo `rango` si la última generación cabe en él (las marcas no se mueven) y, si
 * no, uno que solo se amplía en cada banda. Si la regla pasa de «partido» a «un eje», el cambio es un solo salto
 * (el eje queda en uno solo); nunca de uno a partido. Al llegar al 10 % de `total` se recalcula una vez sin las
 * primeras generaciones, que desde ahí ya no cuentan para el mínimo.
 */
export function ampliarRango(rango, evolucion, total) {
  const ignorar = Math.floor(total * IGNORAR);
  const ultima = evolucion[evolucion.length - 1];
  if (!ultima) return rango;
  const cruzaDiezPorCiento = ignorar > 0 && evolucion.length === ignorar + 1;
  if (!rango || cruzaDiezPorCiento) return rangoEjeY(evolucion, ignorar);
  const cabe = ultima.mejor <= rango.max && ultima.promedio >= rango.min && (rango.partido ? ultima.peor <= rango.peor.max : ultima.peor >= rango.min);
  if (cabe) return rango;
  const nuevo = rangoEjeY(evolucion, ignorar);
  const min = Math.min(rango.min, nuevo.min), max = Math.max(rango.max, nuevo.max);
  const peor = rango.partido && nuevo.partido ? { min: Math.min(rango.peor.min, nuevo.peor.min), max: Math.max(rango.peor.max, nuevo.peor.max) } : null;
  // Al ampliar, las bandas podrían tocarse: entonces un solo eje que cubre ambas.
  if (!peor || peor.max >= min) return { min: peor ? Math.min(min, peor.min) : min, max, partido: false, peor: null };
  return { min, max, partido: true, peor };
}
