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

// -- Tramo de acceso (Tarea 09, TD-23) --------------------------------------------------------------
// Valhalla acerca el depósito a la calle más cercana: la geometría empieza y termina en esa calle, no
// en el marcador. El tramo de acceso es la recta marcador ↔ calle; no entra en distancia ni tiempo.

/** Metros en línea recta entre dos [lat, lng] (haversine). */
export function distanciaM([la1, lo1], [la2, lo2]) {
  const rad = Math.PI / 180;
  const h = Math.sin(((la2 - la1) * rad) / 2) ** 2
    + Math.cos(la1 * rad) * Math.cos(la2 * rad) * Math.sin(((lo2 - lo1) * rad) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

/** {salida, regreso}: el extremo de la geometría que queda a más de `minimoM` del depósito, o null. */
export function accesoDeRuta(deposito, geometria, minimoM) {
  const lejos = (p) => (p && distanciaM(deposito, p) > minimoM ? p : null);
  return { salida: lejos(geometria?.[0]), regreso: lejos(geometria?.[geometria.length - 1]) };
}

/** Tramos de acceso distintos de una solución: [{punto, metros}], uno por cada extremo distinto. */
export function tramosAcceso(deposito, geometrias, minimoM) {
  const tramos = new Map();
  for (const geometria of geometrias) {
    const { salida, regreso } = accesoDeRuta(deposito, geometria, minimoM);
    for (const punto of [salida, regreso]) {
      if (punto) tramos.set(punto.join(), { punto, metros: Math.round(distanciaM(deposito, punto)) });
    }
  }
  return [...tramos.values()];
}

/**
 * Reloj del recorrido con accesos: en cada hora de `eventos` (salidas y regresos con tramo de acceso)
 * el reloj se detiene una fracción `pausa` de la animación mientras el camión cruza el tramo. Así el
 * acceso dura 0 min en el reloj. Devuelve {t, evento, p} para la fracción `f` (0 a 1): `evento` es la
 * hora detenida (o null) y `p` cuánto lleva del tramo (0 a 1).
 */
export function relojConAccesos(f, inicio, fin, eventos, pausa) {
  const horas = [...new Set(eventos)].sort((a, b) => a - b);
  const libre = 1 - pausa * horas.length;
  const lapso = fin - inicio || 1;
  const hora = (g, k) => Math.min(inicio + ((g - k * pausa) / libre) * lapso, fin);
  for (const [k, h] of horas.entries()) {
    const fe = ((h - inicio) / lapso) * libre + k * pausa;
    if (f < fe) return { t: hora(f, k), evento: null, p: 0 };
    if (f < fe + pausa) return { t: h, evento: h, p: (f - fe) / pausa };
  }
  return { t: hora(f, horas.length), evento: null, p: 0 };
}

const entre = (a, b, p) => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p];

/**
 * Posición con tramo de acceso: sale del marcador, cruza a la calle, sigue la ruta y entra al marcador.
 * Con `paradas` (accesosDeParadas) y `fraccionParada`, en cada parada con acceso el camión cruza de la
 * calle al marcador y vuelve dentro de su tiempo de servicio (sin detener el reloj ni sumar minutos).
 */
export function posicionConAcceso(ruta, deposito, acceso, { t, evento, p }, paradas = [], fraccionParada = 0) {
  if (acceso.salida && evento === ruta.salida) return entre(deposito, acceso.salida, p);
  if (acceso.regreso && evento === ruta.regreso) return entre(acceso.regreso, deposito, p);
  if (acceso.regreso && t >= ruta.regreso) return deposito;
  const k = paradaEnServicio(ruta, t);
  const tramo = paradas[k] && ruta.tramos[2 * k + 1];
  if (tramo && fraccionParada > 0) {
    const f = (t - tramo.t0) / (tramo.t1 - tramo.t0 || 1);
    if (f < fraccionParada) return entre(paradas[k].calle, paradas[k].marcador, f / fraccionParada);
    if (f > 1 - fraccionParada) return entre(paradas[k].marcador, paradas[k].calle, (f - 1 + fraccionParada) / fraccionParada);
    return paradas[k].marcador;
  }
  return posicion(ruta, t);
}

// -- Acceso y estado de cada parada (Tarea 10, Partes C y E) ------------------------------------------
// La parada k se atiende en el tramo ruta.tramos[2k + 1] (d0 = d1): de la llegada al fin del servicio.

/** Índice de la parada en servicio a la hora `t`, o -1. */
function paradaEnServicio(ruta, t) {
  for (let k = 0; 2 * k + 1 < ruta.tramos.length; k++) {
    const { t0, t1 } = ruta.tramos[2 * k + 1];
    if (t >= t0 && t < t1) return k;
  }
  return -1;
}

/**
 * Por parada (orden de `coordenadas`): {marcador, calle, metros} si el vértice de la geometría donde queda
 * (verticesDeParadas, el mismo donde se detiene el camión) está a más de `minimoM`; si no, null.
 */
export function accesosDeParadas(geometria, coordenadas, minimoM) {
  if (!geometria?.length) return coordenadas.map(() => null);
  const vertices = verticesDeParadas(geometria, coordenadas);
  return coordenadas.map((c, k) => {
    const calle = geometria[vertices[k]];
    const metros = c && calle ? distanciaM(c, calle) : 0;
    return metros > minimoM ? { marcador: c, calle, metros: Math.round(metros) } : null;
  });
}

/**
 * Cuántas paradas ya están atendidas a la hora `t` (en orden): el camión llegó a su marcador, al empezar
 * el servicio o, si hay acceso, al terminar de cruzarlo. Al regresar, todas.
 */
export function paradasAtendidas(ruta, t, paradas = [], fraccionParada = 0) {
  let n = 0;
  for (let k = 0; 2 * k + 1 < ruta.tramos.length; k++) {
    const { t0, t1 } = ruta.tramos[2 * k + 1];
    if (t < t0 + (paradas[k] ? fraccionParada * (t1 - t0) : 0) && t < ruta.regreso) break;
    n++;
  }
  return n;
}
