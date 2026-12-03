// Vista 01 · Escenario: depósito y puntos sobre el mapa, con su basura estimada.
import { estado, cambiarEscenario, irA, marcarHecho, on } from "../estado.js";
import * as mapa from "../mapa.js";
import { DISTANCIA_AVISO_PUNTO_M } from "../../config.js";
import { mensajeLejos, textoDistancia } from "../calles.js";
import { fueraDelMapa, mensajeFuera, mensajeFueraDelMapa } from "../territorio.js";
import { esVacio, problemasPaso } from "../pasos.js";
import { ayudaValor, errorValor, fmtValor } from "../valores.js";
import { campo, esc, fmtCoord, fmtKg, fmtNumero, icono, leerNumero, marcarError, siguienteId } from "../util.js";

const MODOS = [
  { id: "deposito", texto: "Depósito", icono: "home", indicacion: "Haz clic en el mapa para colocar el depósito · solo puede haber uno", conDeposito: "Ya hay un depósito · usa «Mover» para cambiarlo" },
  { id: "agregar", texto: "Agregar punto", icono: "plus", indicacion: "Haz clic en el mapa para colocar un punto · arrastra uno existente para moverlo" },
  { id: "mover", texto: "Mover", icono: "move", indicacion: "Arrastra el depósito o un punto para moverlo" },
];

let modo = "agregar";
let ctx;
let ventana = null;
let quitarOyente = null;

export function montar(contexto) {
  ctx = contexto;
  if (!estado.escenario.depot) modo = "deposito"; // lo primero que falta es el depósito
  ctx.izq.innerHTML = `
    <div class="panel__encabezado">
      <h1 class="t-pantalla" id="titulo-panel">Escenario</h1>
      <p class="t-cuerpo secundario">Marca el depósito y los puntos de recolección en el mapa de Suchiapa.</p>
    </div>
    <button class="boton boton--secundario boton--ancho" type="button" id="cargar-ejemplo" hidden>${icono("upload")}Cargar ejemplo</button>
    <div class="seccion" style="gap:8px">
      <p class="t-etiqueta" id="etiqueta-modo">Modo del mapa</p>
      <div class="segmentado" role="radiogroup" aria-labelledby="etiqueta-modo">
        ${MODOS.map((m) => `<button class="segmentado__opcion" type="button" role="radio" data-modo="${m.id}" aria-checked="${m.id === modo}" tabindex="${m.id === modo ? 0 : -1}">${icono(m.icono)}${m.texto}</button>`).join("")}
      </div>
    </div>
    <p class="estado-deposito" id="estado-deposito"></p>
    <div class="aviso-territorio" id="aviso-territorio" aria-live="polite"></div>
    <div class="fila">
      <div class="dato"><p class="dato__etiqueta">${icono("map-pin")}Puntos</p><p class="dato__valor" id="total-puntos"></p></div>
      <div class="dato"><p class="dato__etiqueta">${icono("weight")}Basura total</p><p class="dato__valor" id="total-basura"></p></div>
    </div>
    <div class="seccion--titulo-fila seccion">
      <h2 class="t-fuerte">Puntos de recolección</h2><p class="t-etiqueta">basura estimada</p>
    </div>
    <div class="bloque lista-puntos" id="lista-puntos" tabindex="-1"></div>
    <div class="aviso">
      ${icono("info")}
      <div class="aviso__textos">
        <p class="aviso__titulo">El depósito es también el sitio de descarga</p>
        <p class="aviso__mensaje">Todos los camiones salen y regresan aquí. Solo puede haber un depósito.</p>
      </div>
    </div>
    <div class="panel__pie">
      <button class="boton boton--primario boton--ancho" type="button" id="siguiente-flota" aria-describedby="motivo-flota">${icono("arrow-right")}Siguiente: Flota y jornada</button>
      <p class="motivo" id="motivo-flota"></p>
    </div>`;

  ctx.izq.querySelector(".segmentado").addEventListener("click", (e) => {
    const boton = e.target.closest("[data-modo]");
    if (boton) cambiarModo(boton.dataset.modo);
  });
  ctx.izq.querySelector(".segmentado").addEventListener("keydown", teclasModo);
  ctx.izq.querySelector("#siguiente-flota").addEventListener("click", () => {
    if (problemasPaso("escenario", estado.escenario).length) return;
    marcarHecho("escenario");
    irA("flota");
  });
  ctx.izq.querySelector("#cargar-ejemplo").addEventListener("click", () => document.dispatchEvent(new Event("siruga:cargar-ejemplo")));
  ctx.izq.querySelector("#lista-puntos").addEventListener("click", (e) => {
    const boton = e.target.closest("[data-editar]");
    if (boton) editarPunto(boton.dataset.editar);
  });

  mapa.alEvento("clicMapa", clicMapa);
  actualizarCursor();
  mapa.alEvento("moverPunto", (id, latlng) => cambiarEscenario((esc_) => {
    const p = esc_.collection_points.find((x) => x.point_id === id);
    p.latitude = redondear(latlng.lat);
    p.longitude = redondear(latlng.lng);
  }, "escenario"));
  mapa.alEvento("moverDeposito", (latlng) => cambiarEscenario((esc_) => {
    esc_.depot = { latitude: redondear(latlng.lat), longitude: redondear(latlng.lng) };
  }, "escenario"));
  mapa.alEvento("clicPunto", (id) => editarPunto(id));
  document.addEventListener("siruga:editar-punto", alPedirEdicion);
  quitarOyente = on("validacion", () => pintarAvisoTerritorio(estado.escenario)); // el bloqueo llega de la API

  refrescar(); // también pinta la indicación
}

export function desmontar() {
  cerrarVentana();
  ctx.indicacion.hidden = true;
  mapa.verDistanciaCursor(false);
  for (const nombre of ["clicMapa", "moverPunto", "moverDeposito", "clicPunto"]) mapa.alEvento(nombre, null);
  document.removeEventListener("siruga:editar-punto", alPedirEdicion);
  quitarOyente?.();
}

/** Se llama cuando el escenario cambió (aquí o al cargar un archivo). */
export function refrescar() {
  const escenario = estado.escenario;
  mapa.dibujarEscenario(escenario, { editable: true });
  const total = escenario.collection_points.reduce((s, p) => s + p.waste_demand_kg, 0);
  ctx.izq.querySelector("#total-puntos").textContent = fmtNumero(escenario.collection_points.length);
  ctx.izq.querySelector("#total-basura").textContent = fmtKg(total);
  ctx.izq.querySelector("#estado-deposito").innerHTML = escenario.depot
    ? `${icono("check")}<span>Depósito: colocado</span>`
    : `${icono("home")}<span>Depósito: sin colocar</span>`;
  ctx.izq.querySelector("#cargar-ejemplo").hidden = !esVacio(escenario);
  const problemas = problemasPaso("escenario", escenario);
  ctx.izq.querySelector("#siguiente-flota").disabled = problemas.length > 0;
  ctx.izq.querySelector("#motivo-flota").textContent = problemas.join(" · ");
  pintarIndicacion();
  actualizarCursor();
  pintarAvisoTerritorio(escenario);
  const puntos = escenario.collection_points;
  ctx.izq.querySelector("#lista-puntos").innerHTML = puntos.length
    ? puntos.map((p) => `
      <div class="fila-punto" data-punto="${esc(p.point_id)}">
        <span class="chip chip--blanco">${esc(p.point_id)}</span>
        <span class="mono coords">${fmtCoord(p.latitude)}, ${fmtCoord(p.longitude)}</span>
        <span class="mono">${fmtKg(p.waste_demand_kg)}</span>
        <button class="boton boton--fantasma boton--icono" type="button" data-editar="${esc(p.point_id)}" aria-label="Editar ${esc(p.point_id)}">${icono("pencil")}</button>
      </div>`).join("") + (puntos.length > 7 ? `<p class="t-etiqueta lista-puntos__pie">${puntos.length} puntos · desplázate para ver el resto</p>` : "")
    : `<p class="t-etiqueta lista-puntos__pie">Aún no hay puntos. Elige «Agregar punto» y haz clic en el mapa.</p>`;
}

/**
 * Fuera de Suchiapa: aviso, no bloquea (Tarea 09, D). Fuera del mapa de Valhalla: bloquea «Ejecutar»; lo
 * dice la API en su validación (Tarea 10, B). Los dos marcan el punto con el mismo anillo.
 */
function pintarAvisoTerritorio(escenario) {
  const fuera = mapa.fueraDeSuchiapa(escenario);
  const texto = fuera ? mensajeFuera(fuera) : "";
  const fueraMapa = estado.validacion.pendiente ? "" : mensajeFueraDelMapa(fueraDelMapa(estado.validacion.problemas));
  const bloque = (titulo, mensaje) => `<div class="aviso aviso--advertencia">${icono("alert-triangle")}<div class="aviso__textos"><p class="aviso__titulo">${esc(titulo)}</p><p class="aviso__mensaje">${mensaje}</p></div></div>`;
  const lejos = mapa.lejosDeLaCalle(escenario);
  const lineas = lejos.slice(0, 6).map(mensajeLejos).join(" · ") + (lejos.length > 6 ? ` · y ${lejos.length - 6} más` : "");
  ctx.izq.querySelector("#aviso-territorio").innerHTML = [
    lejos.length && bloque(lejos.length === 1 ? mensajeLejos(lejos[0]) : `${lejos.length} sitios a más de ${DISTANCIA_AVISO_PUNTO_M} m de la calle`,
      `${lejos.length === 1 ? "" : `${esc(lineas)}. `}Es una estimación con las calles de OpenStreetMap; puedes ejecutar igual.`),
    fueraMapa && bloque(fueraMapa, "No se puede ejecutar: muévelos dentro de la zona de trabajo (Suchiapa, Tuxtla y Chiapa de Corzo)."),
    texto && bloque(texto, "Puedes ejecutar igual mientras estén dentro del mapa de Valhalla."),
  ].filter(Boolean).join("");
}

function redondear(valor) {
  return Math.round(valor * 1e6) / 1e6;
}

/** El cursor dice a cuántos metros de la calle está solo cuando un clic colocaría algo y no hay ventana abierta. */
function actualizarCursor() {
  mapa.verDistanciaCursor(!ventana && (modo === "agregar" || (modo === "deposito" && !estado.escenario.depot)));
}

function cambiarModo(nuevo) {
  modo = nuevo;
  for (const boton of ctx.izq.querySelectorAll("[data-modo]")) {
    const activo = boton.dataset.modo === modo;
    boton.setAttribute("aria-checked", activo);
    boton.tabIndex = activo ? 0 : -1;
  }
  cerrarVentana();
  pintarIndicacion();
  actualizarCursor();
}

function teclasModo(evento) {
  const orden = MODOS.map((m) => m.id);
  const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[evento.key];
  if (!delta) return;
  evento.preventDefault();
  const siguiente = orden[(orden.indexOf(modo) + delta + orden.length) % orden.length];
  cambiarModo(siguiente);
  ctx.izq.querySelector(`[data-modo="${siguiente}"]`).focus();
}

function pintarIndicacion() {
  const actual = MODOS.find((m) => m.id === modo);
  ctx.indicacion.className = "indicacion vidrio capa-flotante";
  const texto = actual.conDeposito && estado.escenario.depot ? actual.conDeposito : actual.indicacion;
  ctx.indicacion.innerHTML = `${icono(modo === "deposito" ? "home" : modo === "mover" ? "move" : "map-pin")}<span>${texto}</span>${mapa.htmlConmutadorCalles()}`;
  mapa.enlazarConmutadorCalles(ctx.indicacion);
  ctx.indicacion.hidden = false;
}

function clicMapa(latlng) {
  if (ventana) return cerrarVentana();
  if (modo === "deposito") {
    if (estado.escenario.depot) return; // ya hay uno: se cambia con «Mover»
    cambiarEscenario((esc_) => { esc_.depot = { latitude: redondear(latlng.lat), longitude: redondear(latlng.lng) }; }, "escenario");
    cambiarModo("agregar");
  } else if (modo === "agregar") {
    abrirVentana({ latlng });
  }
}

function alPedirEdicion(evento) {
  editarPunto(evento.detail);
}

export function editarPunto(id) {
  const punto = estado.escenario.collection_points.find((p) => p.point_id === id);
  if (!punto) return;
  mapa.resaltarPunto(id);
  ctx.izq.querySelector(`[data-punto="${id}"]`)?.scrollIntoView({ block: "nearest" });
  // Espera al desplazamiento del mapa para colocar la ventana junto al punto.
  requestAnimationFrame(() => abrirVentana({ punto }));
}

function abrirVentana({ latlng, punto }) {
  cerrarVentana();
  const nuevo = !punto;
  const id = nuevo ? siguienteId("P", estado.escenario.collection_points.map((p) => p.point_id)) : punto.point_id;
  const lat = nuevo ? latlng.lat : punto.latitude;
  const lng = nuevo ? latlng.lng : punto.longitude;
  if (nuevo) mapa.ponerTemporal(latlng);
  const metros = mapa.metrosACalle(lat, lng);
  actualizarCursor();

  ventana = document.createElement("form");
  ventana.className = "ventana-punto capa-flotante";
  ventana.setAttribute("role", "dialog");
  ventana.setAttribute("aria-labelledby", "titulo-ventana-punto");
  ventana.noValidate = true;
  ventana.innerHTML = `
    <div class="panel__encabezado" style="gap:2px">
      <h2 class="t-fuerte" id="titulo-ventana-punto">${nuevo ? "Nuevo punto" : "Editar punto"} · ${esc(id)}</h2>
      <p class="mono secundario">${fmtCoord(lat)}, ${fmtCoord(lng)}</p>
      ${metros === null ? "" : `<p class="${metros > DISTANCIA_AVISO_PUNTO_M ? "motivo" : "t-etiqueta"}">${textoDistancia(metros)}</p>`}
    </div>
    ${campo({ id: "demanda-punto", etiqueta: "Basura estimada", valor: nuevo ? "" : fmtValor("basura", punto.waste_demand_kg), unidad: "kg", modo: "decimal", limite: "basura", ayuda: ayudaValor("basura") })}
    <div class="ventana-punto__acciones">
      ${nuevo ? "" : `<button class="boton boton--fantasma boton--eliminar" type="button" data-accion="eliminar">${icono("trash")}Eliminar</button>`}
      <button class="boton boton--fantasma" type="button" data-accion="cancelar">Cancelar</button>
      <button class="boton boton--primario" type="submit">${icono(nuevo ? "check" : "check")}${nuevo ? "Agregar" : "Guardar"}</button>
    </div>`;
  document.body.append(ventana);
  colocarVentana(ventana, mapa.aPantalla([lat, lng]));

  const entrada = ventana.querySelector("#demanda-punto");
  entrada.focus();
  entrada.select();
  entrada.addEventListener("input", () => marcarError(ventana, "demanda-punto", ""));
  ventana.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      cerrarVentana(true);
    }
  });
  ventana.addEventListener("click", (e) => {
    const accion = e.target.closest("[data-accion]")?.dataset.accion;
    if (accion === "cancelar") cerrarVentana(true);
    if (accion === "eliminar") {
      cambiarEscenario((esc_) => {
        esc_.collection_points = esc_.collection_points.filter((p) => p.point_id !== id);
      }, "escenario");
      cerrarVentana(true);
    }
  });
  ventana.addEventListener("submit", (e) => {
    e.preventDefault();
    const kg = leerNumero(entrada.value);
    const error = errorValor("basura", kg);
    if (error) {
      marcarError(ventana, "demanda-punto", error);
      entrada.focus();
      return;
    }
    cambiarEscenario((esc_) => {
      if (nuevo) {
        esc_.collection_points.push({ point_id: id, latitude: redondear(lat), longitude: redondear(lng), waste_demand_kg: kg });
      } else {
        esc_.collection_points.find((p) => p.point_id === id).waste_demand_kg = kg;
      }
    }, "escenario");
    cerrarVentana(true);
  });
}

function colocarVentana(nodo, punto) {
  const ancho = nodo.offsetWidth; // el real (CSS), no un valor supuesto
  const alto = nodo.offsetHeight;
  let x = punto.x + 32;
  let y = punto.y - 59;
  if (x + ancho > window.innerWidth - 70) x = punto.x - ancho - 32;
  x = Math.max(mapa.margenPanel("izq"), x);
  y = Math.min(Math.max(92, y), window.innerHeight - alto - 16);
  nodo.style.left = `${x}px`;
  nodo.style.top = `${y}px`;
}

function cerrarVentana(devolverFoco = false) {
  if (!ventana) return;
  ventana.remove();
  ventana = null;
  mapa.quitarTemporal();
  actualizarCursor();
  if (devolverFoco) ctx.izq.querySelector(".segmentado [aria-checked='true']")?.focus();
}
