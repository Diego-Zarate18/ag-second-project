// Distancia de un punto a la calle más cercana, sin servidor (Tarea 11, B). La red es la de OpenStreetMap
// (frontend/datos/calles_suchiapa.geojson), no la de Valhalla: el resultado es una estimación que orienta.
// Proyección plana local (metros), suficiente a esta escala (unos 20 km).
import { fmtNumero } from "./util.js";

const M_POR_GRADO = 111320;

/** Metros de un punto a un segmento (todo en metros planos) y el punto más cercano del segmento. */
export function distanciaASegmento([x, y], [x1, y1], [x2, y2]) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const t = dx || dy ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy))) : 0;
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return { metros: Math.hypot(x - cx, y - cy), x: cx, y: cy };
}

/**
 * Índice de cuadrícula de celdas de `celda` metros. `lineas`: [[lng, lat], …] por calle. Cada segmento
 * se guarda en las celdas que cubre su caja. shortcut: sin R-tree, basta con miles de segmentos; cambiar
 * si la red crece a cientos de miles.
 */
export function crearIndice(lineas, celda = 150) {
  const lat0 = lineas.length ? lineas[0][0][1] : 0;
  const kx = M_POR_GRADO * Math.cos((lat0 * Math.PI) / 180);
  const plano = ([lng, lat]) => [lng * kx, lat * M_POR_GRADO];
  const celdas = new Map();
  const cubre = [Infinity, Infinity, -Infinity, -Infinity]; // caja [oeste, sur, este, norte] de lo que hay dibujado
  let minI = Infinity, maxI = -Infinity, minJ = Infinity, maxJ = -Infinity;
  for (const linea of lineas) {
    for (const [lng, lat] of linea) {
      cubre[0] = Math.min(cubre[0], lng); cubre[1] = Math.min(cubre[1], lat); cubre[2] = Math.max(cubre[2], lng); cubre[3] = Math.max(cubre[3], lat);
    }
    for (let k = 1; k < linea.length; k++) {
      const a = plano(linea[k - 1]);
      const b = plano(linea[k]);
      const i0 = Math.floor(Math.min(a[0], b[0]) / celda), i1 = Math.floor(Math.max(a[0], b[0]) / celda);
      const j0 = Math.floor(Math.min(a[1], b[1]) / celda), j1 = Math.floor(Math.max(a[1], b[1]) / celda);
      minI = Math.min(minI, i0); maxI = Math.max(maxI, i1); minJ = Math.min(minJ, j0); maxJ = Math.max(maxJ, j1);
      for (let i = i0; i <= i1; i++) {
        for (let j = j0; j <= j1; j++) {
          const clave = `${i},${j}`;
          if (!celdas.has(clave)) celdas.set(clave, []);
          celdas.get(clave).push([a, b]);
        }
      }
    }
  }
  return { celda, kx, celdas, cubre, caja: { minI, maxI, minJ, maxJ }, vacio: celdas.size === 0 };
}

/**
 * {metros, lat, lng} de la calle más cercana a [lat, lng]. null si no hay red, si el punto queda fuera de la zona
 * que el archivo de calles cubre (Suchiapa + 2 km) o si la calle hallada está más lejos que la orilla de esa
 * zona: ahí no se puede estimar y mentiría («a 14 km»).
 */
export function distanciaACalle(indice, lat, lng) {
  const [oeste, sur, este, norte] = indice.cubre;
  if (indice.vacio || lng < oeste || lng > este || lat < sur || lat > norte) return null;
  const p = [lng * indice.kx, lat * M_POR_GRADO];
  const ci = Math.floor(p[0] / indice.celda);
  const cj = Math.floor(p[1] / indice.celda);
  const { minI, maxI, minJ, maxJ } = indice.caja;
  const tope = Math.max(Math.abs(ci - minI), Math.abs(ci - maxI), Math.abs(cj - minJ), Math.abs(cj - maxJ));
  let mejor = null;
  for (let r = 0; r <= tope; r++) {
    // Lo que falta por mirar está a más de (r - 1) celdas: si ya hay algo más cerca, se termina.
    if (mejor && mejor.metros <= (r - 1) * indice.celda) break;
    for (let i = ci - r; i <= ci + r; i++) {
      for (let j = cj - r; j <= cj + r; j++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r) continue; // solo el borde del anillo
        for (const [a, b] of indice.celdas.get(`${i},${j}`) ?? []) {
          const d = distanciaASegmento(p, a, b);
          if (!mejor || d.metros < mejor.metros) mejor = d;
        }
      }
    }
  }
  // Una calle fuera de la zona cubierta podría estar más cerca que la hallada: solo vale si la hallada no
  // queda más lejos que la orilla de la zona.
  const orilla = Math.min((lng - oeste) * indice.kx, (este - lng) * indice.kx, (lat - sur) * M_POR_GRADO, (norte - lat) * M_POR_GRADO);
  if (mejor.metros > orilla) return null;
  return { metros: mejor.metros, lat: mejor.y / M_POR_GRADO, lng: mejor.x / indice.kx };
}

/** Lo que queda a más de `umbral` metros de la calle: [{id, metros}], con «deposito» para el depósito. */
export function lejosDeCalle(escenario, indice, umbral) {
  if (!indice || indice.vacio) return [];
  const sitios = [...(escenario.depot ? [["deposito", escenario.depot]] : []), ...escenario.collection_points.map((p) => [p.point_id, p])];
  return sitios
    .map(([id, u]) => ({ id, metros: distanciaACalle(indice, u.latitude, u.longitude)?.metros }))
    .filter((x) => x.metros > umbral);
}

/** «a 35 m de la calle» (al colocar o mover). */
export const textoDistancia = (metros) => `a ${fmtNumero(metros)} m de la calle`;

/** «P07 está a 180 m de la calle», «El depósito está a 120 m de la calle». */
export function mensajeLejos({ id, metros }) {
  return `${id === "deposito" ? "El depósito" : id} está ${textoDistancia(metros)}`;
}
