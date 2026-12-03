// Territorio de Suchiapa (Tarea 09, Parte D): punto dentro del límite municipal, sin Valhalla.
// El límite es el de OpenStreetMap (frontend/datos/suchiapa.geojson, valhalla/contorno.ps1); no está
// verificado contra el del INEGI. Solo avisa: lo que bloquea es quedar fuera del mapa de Valhalla (la caja de
// valhalla/caja.txt), que revisa la API y llega como problema (Tarea 10, Parte B).

// ¿El punto (x, y) está sobre el segmento a-b? (con tolerancia de ~1 cm en grados)
function enSegmento([x, y], [x1, y1], [x2, y2]) {
  const cruz = (x - x1) * (y2 - y1) - (y - y1) * (x2 - x1);
  if (Math.abs(cruz) > 1e-14) return false;
  return Math.min(x1, x2) - 1e-12 <= x && x <= Math.max(x1, x2) + 1e-12 && Math.min(y1, y2) - 1e-12 <= y && y <= Math.max(y1, y2) + 1e-12;
}

/**
 * ¿[lat, lng] cae dentro de un MultiPolygon de GeoJSON (coordenadas [lng, lat])? Regla par-impar sobre
 * todos los anillos de cada parte, así los huecos quedan fuera. El borde cuenta como dentro.
 */
export function dentroDe([lat, lng], multipoligono) {
  const p = [lng, lat];
  return multipoligono.some((poligono) => {
    let dentro = false;
    for (const anillo of poligono) {
      for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
        const [xi, yi] = anillo[i];
        const [xj, yj] = anillo[j];
        if (enSegmento(p, anillo[j], anillo[i])) return true;
        if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) dentro = !dentro;
      }
    }
    return dentro;
  });
}

/** Lo que queda fuera: {deposito: bool, puntos: [ids]}. */
export function fueraDe(escenario, multipoligono) {
  const fuera = (u) => !dentroDe([u.latitude, u.longitude], multipoligono);
  return {
    deposito: Boolean(escenario.depot && fuera(escenario.depot)),
    puntos: escenario.collection_points.filter(fuera).map((p) => p.point_id),
  };
}

const lista = (nombres) => (nombres.length < 2 ? nombres.join("") : `${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1]}`);

const NOMBRES_MAX = 6; // con más, «… y N más» para que el aviso no ocupe el panel

/** «P07 está fuera de Suchiapa (aviso)», «El depósito, P07 y P12 están fuera de Suchiapa (aviso)»; "" si no hay. */
export function mensajeFuera({ deposito, puntos }, donde = "fuera de Suchiapa (aviso)") {
  const todos = [...(deposito ? ["el depósito"] : []), ...puntos];
  const nombres = todos.length > NOMBRES_MAX ? [...todos.slice(0, NOMBRES_MAX - 1), `${todos.length - NOMBRES_MAX + 1} más`] : todos;
  if (!nombres.length) return "";
  const texto = `${lista(nombres)} ${nombres.length === 1 ? "está" : "están"} ${donde}`;
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Lo que la API marcó fuera del mapa de Valhalla ({deposito, puntos}) en sus problemas de validación. */
export function fueraDelMapa(problemas = []) {
  const fuera = problemas.filter((p) => p.detalle?.fuera_del_mapa);
  return { deposito: fuera.some((p) => !p.point_id), puntos: fuera.filter((p) => p.point_id).map((p) => p.point_id) };
}

/** «P34 y P22 están fuera del mapa de Valhalla (no se puede calcular)»; "" si no hay. */
export const mensajeFueraDelMapa = (fuera) => mensajeFuera(fuera, "fuera del mapa de Valhalla (no se puede calcular)");
