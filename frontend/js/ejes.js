// Eje vertical acercado de la gráfica de aptitud en Resultados (Tarea 05, Parte A). Función pura.

const MARGEN = 0.05; // del rango, arriba y abajo
const RANGO_MIN = 0.02; // una línea plana no se amplifica
const IGNORAR = 0.1; // las primeras generaciones son muy malas y aplastan la escala

const centesimas = (x) => Math.round(x * 100) / 100;

/**
 * Rango {min, max} del eje acercado: de la peor (desde el 10 % de las generaciones) a la mejor, con un
 * margen del 5 % del rango, redondeado a 0.01 hacia afuera y con un rango mínimo de 0.02.
 */
export function rangoEjeY(evolucion) {
  if (!evolucion.length) return { min: 0, max: RANGO_MIN };
  const desde = evolucion.slice(Math.floor(evolucion.length * IGNORAR));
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
