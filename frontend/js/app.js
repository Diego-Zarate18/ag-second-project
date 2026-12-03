// Arranque de la interfaz: mapa, barra superior (pasos, guardar/cargar, ejecutar), vistas y validación.
import { CONFIG } from "../config.js";
import * as api from "./api.js";
import * as archivo from "./archivo.js";
import { estado, emitir, guardarSesion, irA, leerSesion, on } from "./estado.js";
import * as mapa from "./mapa.js";
import * as paneles from "./paneles.js";
import { bloqueoEjecutar, conPalomita, escenarioVacio, esVacio, pasoHabilitado } from "./pasos.js";
import { errorValor, fmtValor } from "./valores.js";
import { fueraDelMapa } from "./territorio.js";
import { normalizarTipos } from "./tipos.js";
import { anunciar, debounce, fmtKg, fmtNumero, fmtTranscurrido, icono, leerNumero, notificar } from "./util.js";
import * as escenario from "./vistas/escenario.js";
import * as flota from "./vistas/flota.js";
import * as algoritmo from "./vistas/algoritmo.js";
import * as ejecucion from "./vistas/ejecucion.js";
import * as resultados from "./vistas/resultados.js";

const VISTAS = { escenario, flota, algoritmo, ejecucion, resultados };
const PASOS = [
  ["escenario", "Escenario"],
  ["flota", "Flota y jornada"],
  ["algoritmo", "Algoritmo"],
  ["resultados", "Resultados"],
];

const $ = (id) => document.getElementById(id);
// Las vistas pintan dentro del contenido de cada panel; el panel guarda el botón de ocultar y el borde.
const ctx = { izq: $("contenido-izq"), der: $("contenido-der"), indicacion: $("indicacion"), grafica: $("grafica") };
let vistaActual = null;

// --- Vistas ------------------------------------------------------------------------
function mostrarVista(paso) {
  vistaActual?.desmontar();
  ctx.izq.onclick = null;
  ctx.der.onclick = null;
  vistaActual = VISTAS[paso];
  // Reinicia la animación de entrada del panel al cambiar de vista.
  const panel = $("panel-izq");
  panel.style.animation = "none";
  panel.getBoundingClientRect();
  panel.style.animation = "";
  vistaActual.montar(ctx);
  paneles.actualizar(); // el panel derecho aparece o no según la vista
  ctx.izq.scrollTop = 0;
  pintarBarra();
}

// --- Barra superior ------------------------------------------------------------------
const habilitado = (id) => pasoHabilitado(id, estado.pasosHechos, estado.escenario, Boolean(estado.resultado));

function pintarPasos() {
  const ejecutando = Boolean(estado.ejecucion);
  const indiceActual = PASOS.findIndex(([id]) => id === estado.paso);
  $("pasos").innerHTML = PASOS.map(([id, nombre], i) => {
    const actual = !ejecutando && i === indiceActual;
    const hecho = !actual && (ejecutando ? i < 3 : conPalomita(id, estado.pasosHechos, estado.escenario));
    const candado = !ejecutando && !habilitado(id);
    const motivo = candado ? (id === "resultados" ? "Disponible al terminar una ejecución" : "Completa los pasos anteriores") : "";
    return `<button class="paso${actual ? " paso--actual" : ""}${hecho ? " paso--hecho" : ""}" type="button" data-paso="${id}"
      ${actual ? 'aria-current="step"' : ""} ${ejecutando || candado ? "disabled" : ""} ${motivo ? `title="${motivo}"` : ""}>
      ${hecho ? icono("check") : candado ? icono("lock") : `<span class="paso__num">${i + 1}</span>`}${nombre}${hecho ? '<span class="solo-lectores"> (hecho)</span>' : ""}${motivo ? `<span class="solo-lectores"> (${motivo})</span>` : ""}</button>`;
  }).join("");
}

function pintarCta() {
  const boton = $("boton-ejecutar");
  const v = estado.validacion;
  if (estado.ejecucion) {
    boton.disabled = true;
    boton.innerHTML = `${icono("loader", "icono icono-gira")}Ejecutando…`;
    return;
  }
  const listo = estado.paso === "algoritmo" || estado.paso === "resultados";
  const marcados = Boolean(document.querySelector(".panel .campo--error"));
  const { bloqueado, motivos } = bloqueoEjecutar(estado.escenario, v, marcados);
  boton.disabled = !listo || bloqueado;
  boton.innerHTML = `${icono("play")}${estado.resultado ? "Ejecutar de nuevo" : "Ejecutar"}`;
  boton.title = !listo ? "Disponible en el paso Algoritmo" : motivos.join(" · ");
}

function pintarEstado() {
  const e = estado.escenario;
  const nodo = $("barra-estado");
  if (estado.ejecucion) {
    const p = estado.ejecucion.progreso;
    nodo.textContent = p ? `Ejecutando · generación ${p.generacion} de ${p.total_generaciones}` : "Ejecutando · preparando…";
    return;
  }
  if (estado.paso === "resultados" && estado.resultado) {
    const g = estado.resultado.evolucion.length;
    nodo.textContent = `Terminado · ${fmtNumero(g)} generaciones${estado.duracionMs ? ` · ${fmtTranscurrido(estado.duracionMs)}` : ""}`;
  } else if (estado.paso === "algoritmo") {
    const v = estado.validacion;
    nodo.textContent = v.pendiente ? "Revisando…" : v.ok ? "Listo para ejecutar" : "Hay datos por corregir";
  } else if (estado.paso === "flota" && e) {
    const capacidad = e.vehicles.reduce((s, v) => s + (v.capacity_kg || 0), 0);
    nodo.textContent = `${e.vehicles.length} camiones · ${fmtKg(capacidad)} de capacidad`;
  } else {
    nodo.textContent = e ? `${e.collection_points.length} puntos · ${e.vehicles.length} camiones` : "";
  }
}

function pintarBarra() {
  pintarPasos();
  pintarCta();
  pintarEstado();
  const bloqueado = Boolean(estado.ejecucion);
  $("boton-guardar").disabled = bloqueado || !estado.escenario || esVacio(estado.escenario);
  $("boton-cargar").disabled = bloqueado;
}

// --- Validación previa (debounce) ------------------------------------------------
let controlador = null;
const validarAhora = async () => {
  controlador?.abort();
  controlador = new AbortController();
  try {
    const respuesta = await api.validar(estado.escenario, controlador.signal);
    estado.validacion = { ok: respuesta.ok, problemas: respuesta.problemas || [], forma: respuesta.forma || [], pendiente: false };
  } catch (error) {
    if (error.name === "AbortError") return;
    estado.validacion = { ok: false, problemas: [], forma: [], pendiente: false };
    notificar({ titulo: "No se pudo revisar el escenario", mensaje: error.message });
  }
  emitir("validacion");
};
const validarPronto = debounce(validarAhora, CONFIG.esperaValidarMs);

function alCambiarEscenario(origen) {
  estado.validacion = { ...estado.validacion, pendiente: true };
  emitir("validacion");
  validarPronto();
  vistaActual?.refrescar(origen);
  pintarBarra(); // la palomita y el candado de los pasos dependen del escenario
}

/**
 * Reemplaza el escenario (archivo o ejemplo): pone a cada camión el tipo de su capacidad si no lo tiene
 * o no coincide, reinicia los pasos hechos y vuelve a Escenario. Devuelve el texto de los tipos cambiados.
 */
function reemplazarEscenario(nuevo) {
  const cambiados = normalizarTipos(nuevo);
  estado.escenario = nuevo;
  estado.resultado = null;
  estado.solucion = 0;
  estado.pasosHechos = [];
  estado.cambiosSinGuardar = false;
  irA("escenario");
  alCambiarEscenario("archivo");
  mapa.encuadrar(nuevo);
  guardarSesion(); // si ya estaba en Escenario, irA no guarda
  if (!cambiados) return "";
  return cambiados === 1 ? " · 1 camión cambió de tipo según su capacidad" : ` · ${cambiados} camiones cambiaron de tipo según su capacidad`;
}

// --- Guardar y cargar ----------------------------------------------------------------
function conectarArchivo() {
  $("boton-guardar").addEventListener("click", () => {
    archivo.guardar(estado.escenario);
    estado.cambiosSinGuardar = false;
    anunciar("Escenario guardado como archivo JSON.");
  });
  $("boton-cargar").addEventListener("click", () => $("entrada-archivo").click());
  $("entrada-archivo").addEventListener("change", async (e) => {
    const elegido = e.target.files[0];
    e.target.value = "";
    if (!elegido) return;
    const { escenario: cargado, error } = await archivo.cargar(elegido);
    if (error) {
      notificar({ titulo: "No se pudo cargar el archivo", mensaje: error });
      return;
    }
    const tipos = reemplazarEscenario(cargado);
    notificar({ titulo: "Escenario cargado", mensaje: `${elegido.name} · ${cargado.collection_points.length} puntos${tipos}`, tipo: "info", ms: tipos ? 6000 : 3500 });
  });
  // «Cargar ejemplo» del panel Escenario (solo aparece con el escenario vacío).
  document.addEventListener("siruga:cargar-ejemplo", () => {
    const tipos = reemplazarEscenario(structuredClone(estado.ejemplo));
    notificar({ titulo: "Ejemplo cargado", mensaje: `${estado.escenario.collection_points.length} puntos · ${estado.escenario.vehicles.length} camiones${tipos}`, tipo: "info", ms: tipos ? 6000 : 3500 });
  });
  // Recargar no pierde nada (la sesión se guarda); el aviso es para cerrar la pestaña con cambios sin guardar.
  window.addEventListener("beforeunload", (e) => {
    if (!estado.cambiosSinGuardar || esVacio(estado.escenario)) return;
    e.preventDefault();
    e.returnValue = "";
  });
}

// --- Arranque -------------------------------------------------------------------------
async function arrancar() {
  mapa.iniciar($("mapa"));
  $("pasos").addEventListener("click", (e) => {
    const boton = e.target.closest("[data-paso]");
    if (boton && !boton.disabled) irA(boton.dataset.paso);
  });
  $("boton-ejecutar").addEventListener("click", () => ejecucion.iniciarEjecucion());
  // Después del manejador de cada campo: un campo marcado bloquea «Ejecutar» (ronda 1, R5).
  document.addEventListener("input", pintarCta);
  // Al salir de un campo con valor válido se reescribe con el formato estándar: «1110» pasa a «1,110» (R6).
  document.addEventListener("focusout", (e) => {
    const limite = e.target.dataset?.limite;
    const valor = limite ? leerNumero(e.target.value) : null;
    if (limite && !errorValor(limite, valor)) e.target.value = fmtValor(limite, valor);
  });
  conectarArchivo();

  on("paso", mostrarVista);
  on("escenario", alCambiarEscenario);
  on("validacion", () => {
    pintarCta();
    pintarEstado();
    if (!estado.validacion.pendiente) mapa.marcarFueraDelMapa(fueraDelMapa(estado.validacion.problemas)); // Tarea 10, B
  });
  on("ejecucion", pintarBarra);
  on("resultado", pintarBarra);
  on("progreso", pintarEstado);

  try {
    estado.ejemplo = await api.ejemplo();
  } catch (error) {
    notificar({ titulo: "No se pudo conectar con SIRUGA", mensaje: `${error.message} Revisa que el servidor esté encendido.`, ms: 15000 });
    return;
  }
  // Modo del servidor (contrato v1.2): en «demo» se muestran el distintivo y los avisos (.solo-demo).
  // No se espera: /api/salud también pregunta a Valhalla y puede tardar.
  api.salud().then(({ modo }) => document.body.classList.toggle("modo-demo", modo === "demo")).catch(() => {});
  const sesion = leerSesion();
  // Sin sesión se empieza de cero: sin depósito, puntos ni camiones (lo demás, del ejemplo).
  estado.escenario = sesion?.escenario ? structuredClone(sesion.escenario) : escenarioVacio(estado.ejemplo);
  estado.pasosHechos = sesion?.pasosHechos || [];
  if (sesion?.paneles) estado.paneles = sesion.paneles;
  if (sesion?.velocidadAnimacion) estado.velocidadAnimacion = sesion.velocidadAnimacion;
  estado.ejeDesdeCero = Boolean(sesion?.ejeDesdeCero);
  paneles.iniciar();
  normalizarTipos(estado.escenario, undefined, { soloSinTipo: true }); // una sesión de antes de la Tarea 04 pudo quedar sin tipo
  // El resultado no se guarda en la sesión, solo su id: se vuelve a pedir al servidor (sigue en memoria
  // mientras no se reinicie). Si ya no existe, se vuelve a Algoritmo.
  if (sesion?.resultadoId) {
    const { estado: codigo, datos } = await api.resultado(sesion.resultadoId);
    if (codigo === 200 && datos.estado === "con_solucion") {
      estado.resultado = datos;
      estado.resultadoId = sesion.resultadoId;
    }
  }
  let paso = sesion?.paso || "escenario";
  if (paso === "ejecucion" || (paso === "resultados" && !estado.resultado)) paso = "algoritmo";
  if (!habilitado(paso)) paso = "escenario";
  estado.paso = paso;
  mostrarVista(paso);
  mapa.encuadrar(estado.escenario);
  validarAhora();
  if (sesion?.ejecucion?.id) ejecucion.reanudar(sesion.ejecucion);
}

arrancar();
