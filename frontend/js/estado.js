// Un solo estado de la interfaz y avisos de cambio (sin framework).
//
// Eventos: "escenario" (cambió algún dato del escenario), "paso", "validacion", "ejecucion",
// "resultado", "solucion".

import { PANEL_ANCHO_INICIAL, VELOCIDAD_ANIMACION_INICIAL } from "../config.js";

const CLAVE_SESION = "siruga.sesion";
const oyentes = new Map();

export const estado = {
  escenario: null, // forma del contrato §1
  ejemplo: null, // escenario de GET /api/ejemplo (para restablecer valores)
  paso: "escenario", // escenario | flota | algoritmo | ejecucion | resultados
  validacion: { ok: true, problemas: [], pendiente: true },
  ejecucion: null, // { id, inicio, fase, progreso, eventos[], terminado, error }
  resultado: null,
  resultadoId: null,
  duracionMs: null, // duración de la última ejecución (para la barra superior) // ejecución cuyo resultado se muestra (para recuperarlo al recargar)
  solucion: 0,
  recorridoPendiente: false, // la ejecución acaba de terminar: animar los camiones (no se guarda en la sesión)
  pasosHechos: [], // pasos dados por hechos con su «Siguiente» (la palomita también pide que no tengan problemas)
  cambiosSinGuardar: false, // hay cambios desde el último «Guardar», «Cargar» o el inicio (aviso al cerrar la pestaña)
  velocidadAnimacion: VELOCIDAD_ANIMACION_INICIAL, // clave de VELOCIDADES_ANIMACION; se recuerda en la sesión
  ejeDesdeCero: false, // gráfica de aptitud (en vivo y en Resultados): eje de 0 a 0.6 en vez de acercado; se recuerda en la sesión
  paneles: { // se recuerda en la sesión y se mantiene al cambiar de vista
    izq: { oculto: false, ancho: PANEL_ANCHO_INICIAL },
    der: { oculto: false, ancho: PANEL_ANCHO_INICIAL },
  },
};

export function on(evento, fn) {
  if (!oyentes.has(evento)) oyentes.set(evento, new Set());
  oyentes.get(evento).add(fn);
  return () => oyentes.get(evento).delete(fn);
}

export function emitir(evento, datos) {
  for (const fn of oyentes.get(evento) || []) fn(datos);
  if (evento === "escenario" || evento === "paso" || evento === "ejecucion" || evento === "resultado") guardarSesion();
}

/** Cambia el escenario con una función y avisa a quien escuche "escenario". */
export function cambiarEscenario(fn, origen) {
  fn(estado.escenario);
  estado.cambiosSinGuardar = true;
  emitir("escenario", origen);
}

export function irA(paso) {
  if (estado.paso === paso) return;
  estado.paso = paso;
  emitir("paso", paso);
}

/** Marca un paso como hecho (su botón «Siguiente» o, en Algoritmo, iniciar la ejecución). */
export function marcarHecho(paso) {
  if (!estado.pasosHechos.includes(paso)) estado.pasosHechos.push(paso);
  guardarSesion();
}

// La sesión del navegador guarda el escenario y la ejecución en curso: recargar no pierde nada.
export function guardarSesion() {
  try {
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify({
      escenario: estado.escenario,
      paso: estado.paso,
      ejecucion: estado.ejecucion ? { id: estado.ejecucion.id, inicio: estado.ejecucion.inicio } : null,
      resultadoId: estado.resultado ? estado.resultadoId : null,
      pasosHechos: estado.pasosHechos,
      paneles: estado.paneles,
      velocidadAnimacion: estado.velocidadAnimacion,
      ejeDesdeCero: estado.ejeDesdeCero,
    }));
  } catch { /* sin almacenamiento: no pasa nada */ }
}

export function leerSesion() {
  try {
    return JSON.parse(sessionStorage.getItem(CLAVE_SESION)) || null;
  } catch {
    return null;
  }
}
