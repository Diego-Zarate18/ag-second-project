// Cliente de la API (contrato §5 y §6).
import { CONFIG } from "../config.js";

const base = CONFIG.api.base;

async function pedir(ruta, opciones = {}) {
  const respuesta = await fetch(`${base}${ruta}`, {
    headers: { "Content-Type": "application/json" },
    ...opciones,
  });
  let datos = null;
  try {
    datos = await respuesta.json();
  } catch { /* sin cuerpo JSON */ }
  return { estado: respuesta.status, datos };
}

export async function ejemplo() {
  const { estado, datos } = await pedir("/ejemplo");
  if (estado !== 200) throw new Error("No se pudo cargar el escenario de ejemplo.");
  return datos;
}

/** GET /api/salud → { api, valhalla, modo } (contrato v1.2). */
export async function salud() {
  const { estado, datos } = await pedir("/salud");
  if (estado !== 200) throw new Error(`La API respondió ${estado}.`);
  return datos;
}

/** POST /api/validar → { ok, problemas } (sin Valhalla). */
export async function validar(escenario, senal) {
  const { estado, datos } = await pedir("/validar", { method: "POST", body: JSON.stringify(escenario), signal: senal });
  if (estado === 200) return datos;
  if (estado === 422) return { ok: false, problemas: [], forma: datos?.detail || [] };
  throw new Error(datos?.detail || `La API respondió ${estado}.`);
}

/** POST /api/ejecuciones → { id } o { problemas } si el escenario es imposible. */
export async function crearEjecucion(escenario) {
  const { estado, datos } = await pedir("/ejecuciones", { method: "POST", body: JSON.stringify(escenario) });
  if (estado === 202) return { id: datos.id };
  if (estado === 422 && datos?.problemas) return { problemas: datos.problemas };
  throw new Error(typeof datos?.detail === "string" ? datos.detail : `La API respondió ${estado}.`);
}

export async function resultado(id) {
  const { estado, datos } = await pedir(`/ejecuciones/${encodeURIComponent(id)}/resultado`);
  return { estado, datos };
}

/**
 * Escucha el SSE de una ejecución. El servidor reenvía todo desde el principio en cada conexión
 * (o desde Last-Event-ID al reconectar), así que recargar la página no pierde el avance.
 */
export function escucharEventos(id, manejadores) {
  const fuente = new EventSource(`${base}/ejecuciones/${encodeURIComponent(id)}/eventos`);
  for (const tipo of ["fase", "progreso", "terminado", "error"]) {
    fuente.addEventListener(tipo, (evento) => {
      // Un "error" sin datos es de la conexión (EventSource), no un evento de SIRUGA.
      if (evento.data === undefined) return;
      if (tipo === "terminado" || tipo === "error") fuente.close();
      manejadores[tipo]?.(JSON.parse(evento.data));
    });
  }
  fuente.onerror = () => {
    if (fuente.readyState === EventSource.CLOSED) manejadores.desconexion?.();
  };
  return fuente;
}
