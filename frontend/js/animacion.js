// Posición de un camión sobre su ruta a una hora de la jornada (funciones puras, sin Leaflet ni DOM).
//
// Con los datos del resultado: salida, llegadas (antes del servicio), regreso y geometría. Entre dos
// paradas el camión avanza por la geometría en proporción a la distancia; en cada punto se queda su
// tiempo de servicio. Las horas van en minutos desde las 00:00.

/** Servicio de un punto en minutos (BC-H12): fijo + por kg, con los cost_parameters del escenario. */
export function servicioMin(costos, demandaKg) {
  return costos.service_time_fixed_min + costos.service_time_min_per_kg * demandaKg;
}

const minutos = (hora) => {
  const [h, m] = String(hora).split(":").map(Number);
  return h * 60 + m;
};

// Distancia relativa entre dos [lat, lng]; solo se usan proporciones, basta la aproximación plana.
function distancia([la1, lo1], [la2, lo2]) {
  const dx = (lo2 - lo1) * Math.cos(((la1 + la2) / 2) * (Math.PI / 180));
  return Math.hypot(la2 - la1, dx);
}

/**
 * Vértice de la geometría donde queda cada parada. Aproximación: el vértice más cercano a la parada,
 * buscando siempre hacia adelante desde la parada anterior y dejando al menos un vértice por cada
 * parada que falta (así el orden se respeta aunque la línea pase dos veces cerca del mismo punto).
 * En empate gana el primero.
 */
export function verticesDeParadas(geometria, coordenadas) {
  const indices = [];
  let desde = 0;
  coordenadas.forEach((c, k) => {
    // shortcut: una parada sin coordenadas (modo demo con otro escenario) queda en el vértice anterior.
    if (!c) return indices.push(desde);
    const hasta = geometria.length - 1 - (coordenadas.length - k);
    let mejor = Math.min(desde, Math.max(hasta, 0));
    for (let i = desde; i <= hasta; i++) {
      if (distancia(geometria[i], c) < distancia(geometria[mejor], c)) mejor = i;
    }
    indices.push(mejor);
    desde = mejor;
  });
  return indices;
}

/**
 * Prepara la ruta de un camión. `coordenadas` y `servicios` van en el orden de `camion.puntos`.
 * Devuelve tramos {t0, t1, d0, d1}: de la hora t0 a t1 el camión va de la distancia d0 a d1 sobre la
 * geometría (d0 = d1 en una parada).
 */
export function prepararRuta(camion, coordenadas, servicios) {
  const geometria = camion.geometria || [];
  const acumulada = [0];
  for (let i = 1; i < geometria.length; i++) acumulada.push(acumulada[i - 1] + distancia(geometria[i - 1], geometria[i]));
  const salida = minutos(camion.salida);
  const regreso = minutos(camion.regreso);
  const vertices = verticesDeParadas(geometria, coordenadas);
  const tramos = [];
  let t = salida;
  let d = 0;
  camion.llegadas.forEach((hora, k) => {
    const siguiente = k + 1 < camion.llegadas.length ? minutos(camion.llegadas[k + 1]) : regreso;
    const llegada = Math.max(minutos(hora), t); // las horas vienen redondeadas al minuto
    const dParada = acumulada[vertices[k]] ?? d;
    tramos.push({ t0: t, t1: llegada, d0: d, d1: dParada });
    const sale = Math.min(llegada + servicios[k], siguiente);
    tramos.push({ t0: llegada, t1: sale, d0: dParada, d1: dParada });
    t = sale;
    d = dParada;
  });
  tramos.push({ t0: t, t1: Math.max(regreso, t), d0: d, d1: acumulada[acumulada.length - 1] ?? 0 });
  return { salida, regreso, geometria, acumulada, tramos };
}

function puntoEnDistancia({ geometria, acumulada }, d) {
  if (!geometria.length) return null;
  let i = 1;
  while (i < acumulada.length - 1 && acumulada[i] < d) i++;
  const largo = acumulada[i] - acumulada[i - 1];
  const f = largo > 0 ? Math.min(Math.max((d - acumulada[i - 1]) / largo, 0), 1) : 1;
  const [a, b] = [geometria[i - 1], geometria[i] ?? geometria[i - 1]];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

/**
 * Reloj del recorrido con pausa (R3). `reloj` = { arranque, pausadoMs, pausaDesde } en ms del reloj del
 * navegador: el tiempo en pausa no cuenta. Devuelve la fracción recorrida (0 a 1) a la hora `ahora`.
 */
export function fraccionRecorrido({ arranque, pausadoMs = 0, pausaDesde = null }, ahora, duracionMs) {
  const corrido = (pausaDesde ?? ahora) - arranque - pausadoMs;
  return Math.min(Math.max(corrido / duracionMs, 0), 1);
}
export const pausar = (reloj, ahora) => (reloj.pausaDesde === null ? { ...reloj, pausaDesde: ahora } : reloj);
export const reanudar = (reloj, ahora) =>
  (reloj.pausaDesde === null ? reloj : { ...reloj, pausadoMs: reloj.pausadoMs + (ahora - reloj.pausaDesde), pausaDesde: null });

/** [lat, lng] del camión a la hora `t` (minutos); null antes de su salida; en el depósito al regresar. */
export function posicion(ruta, t) {
  if (t < ruta.salida || !ruta.geometria.length) return null;
  if (t >= ruta.regreso) return ruta.geometria[ruta.geometria.length - 1];
  const tramo = ruta.tramos.find((x) => t < x.t1) ?? ruta.tramos[ruta.tramos.length - 1];
  const f = tramo.t1 > tramo.t0 ? (t - tramo.t0) / (tramo.t1 - tramo.t0) : 1;
  return puntoEnDistancia(ruta, tramo.d0 + (tramo.d1 - tramo.d0) * Math.min(Math.max(f, 0), 1));
}
