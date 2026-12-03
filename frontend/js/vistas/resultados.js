// Vista 05 · Resultados: hasta 3 soluciones, totales, camiones enviados y rutas por calle en el mapa.
// Al terminar la ejecución (no al recargar) los camiones recorren sus rutas con el reloj de la jornada.
import { DISTANCIA_AVISO_DEPOSITO_M, VELOCIDADES_ANIMACION } from "../../config.js";
import { estado, emitir, guardarSesion } from "../estado.js";
import { crearGraficaAptitud, enlazarBotonEje, htmlPanelGrafica } from "../graficas.js";
import * as mapa from "../mapa.js";
import { abrirComparar } from "./comparar.js";
import {
  anunciar, esc, estadoComparar, fmtAptitud, fmtDinero, fmtDuracion, fmtKg, fmtKm, fmtNumero, horaDeMinutos, icono, ilustracionCamion, nombreTipo,
  prefiereSinMovimiento,
} from "../util.js";

let ctx = null;
let grafica = null;

export function montar(contexto) {
  ctx = contexto;
  ctx.indicacion.className = "leyenda vidrio capa-flotante";
  ctx.indicacion.innerHTML = `<span><i class="m-deposito"></i>Depósito</span><span><i class="m-punto"></i>Punto (${estado.escenario.collection_points.length})</span><span><i class="m-ruta"></i>Ruta</span><span id="leyenda-acceso" hidden><i class="m-acceso"></i>Acceso sin calle</span>${mapa.hayTerritorio ? '<span><i class="m-territorio"></i>Suchiapa</span>' : ""}${mapa.htmlConmutadorCalles()}
    ${prefiereSinMovimiento() ? "" : `<span class="leyenda__recorrido">
      <span class="leyenda__reloj mono" id="reloj-recorrido" hidden aria-hidden="true">${icono("clock")}<span></span></span>
      <button class="boton boton--secundario boton--chico boton--icono-chico" type="button" id="boton-pausa" aria-label="Pausar recorrido" title="Pausar recorrido" disabled>${icono("pause")}</button>
      <button class="boton boton--secundario boton--chico" type="button" id="boton-repetir">${icono("rotate-ccw")}Repetir recorrido</button>
      ${htmlVelocidad()}
    </span>`}`;
  mapa.enlazarConmutadorCalles(ctx.indicacion);
  ctx.indicacion.hidden = false;
  ctx.indicacion.querySelector("#boton-repetir")?.addEventListener("click", reproducir);
  ctx.indicacion.querySelector("#boton-pausa")?.addEventListener("click", () => pintarPausa(!enPausa));
  const selector = ctx.indicacion.querySelector(".selector-velocidad");
  selector?.addEventListener("click", (e) => {
    const opcion = e.target.closest("[data-velocidad]");
    if (opcion) elegirVelocidad(opcion.dataset.velocidad);
  });
  selector?.addEventListener("keydown", (e) => {
    const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!paso) return;
    e.preventDefault();
    const claves = Object.keys(VELOCIDADES_ANIMACION);
    elegirVelocidad(claves[(claves.indexOf(estado.velocidadAnimacion) + paso + claves.length) % claves.length]);
    selector.querySelector(`[data-velocidad="${estado.velocidadAnimacion}"]`).focus();
  });
  mapa.dibujarEscenario(estado.escenario);
  pintar({ animar: true });
  pintarGrafica();
  if (estado.recorridoPendiente) {
    estado.recorridoPendiente = false; // solo justo al terminar; al recargar las rutas se ven fijas
    reproducir();
  }
}

function htmlVelocidad() {
  return `<span class="segmentado selector-velocidad" role="radiogroup" aria-label="Velocidad del recorrido">
    ${Object.entries(VELOCIDADES_ANIMACION).map(([clave, { nombre }]) => {
      const activa = clave === estado.velocidadAnimacion;
      return `<button class="segmentado__opcion" type="button" role="radio" data-velocidad="${clave}" aria-checked="${activa}" tabindex="${activa ? 0 : -1}">${nombre}</button>`;
    }).join("")}
  </span>`;
}

/** Cambiar la velocidad reinicia el recorrido desde el principio (solo cambia la duración en pantalla). */
function elegirVelocidad(clave) {
  estado.velocidadAnimacion = clave;
  guardarSesion();
  for (const opcion of ctx.indicacion.querySelectorAll("[data-velocidad]")) {
    const activa = opcion.dataset.velocidad === clave;
    opcion.setAttribute("aria-checked", String(activa));
    opcion.tabIndex = activa ? 0 : -1;
  }
  reproducir();
}

let enPausa = false;

/** Pausar o reanudar (R3): el botón cambia de ícono y de nombre; sin recorrido en curso queda deshabilitado. */
function pintarPausa(pausa, enCurso = true) {
  const boton = ctx?.indicacion.querySelector("#boton-pausa");
  if (!boton) return;
  enPausa = mapa.pausarRecorrido(pausa) && pausa;
  const texto = enPausa ? "Reanudar recorrido" : "Pausar recorrido";
  boton.disabled = !enCurso;
  boton.setAttribute("aria-label", texto);
  boton.title = texto;
  boton.innerHTML = icono(enPausa ? "play" : "pause");
}

/** Los camiones de la solución mostrada recorren sus rutas (nada con prefers-reduced-motion). Siempre sin pausa. */
function reproducir() {
  if (!ctx || prefiereSinMovimiento()) return;
  const reloj = ctx.indicacion.querySelector("#reloj-recorrido");
  enPausa = false;
  const lapso = mapa.recorrerCamiones(solucionActual(), estado.escenario, {
    alReloj: (minuto) => { reloj.lastElementChild.textContent = horaDeMinutos(minuto); },
    duracionS: (VELOCIDADES_ANIMACION[estado.velocidadAnimacion] ?? VELOCIDADES_ANIMACION.normal).segundos,
    alTerminar: () => pintarPausa(false, false),
  });
  pintarPausa(false, Boolean(lapso));
  reloj.hidden = !lapso;
  if (lapso) anunciar(`Recorrido de la solución ${solucionActual().rango}: de ${horaDeMinutos(lapso.inicio)} a ${horaDeMinutos(lapso.fin)}.`);
}

export function desmontar() {
  enPausa = false; // cambiar de vista deja la pausa limpia
  grafica?.destruir();
  grafica = null;
  mapa.limpiarRutas();
  ctx.grafica.hidden = true;
  ctx.grafica.innerHTML = "";
  ctx.indicacion.hidden = true;
  ctx = null;
}

export function refrescar() {}

const solucionActual = () => estado.resultado.soluciones[estado.solucion];

function htmlSelector() {
  const soluciones = estado.resultado.soluciones;
  if (soluciones.length < 2) return "";
  return `
    <div class="segmentado selector-solucion" role="radiogroup" aria-label="Solución">
      ${soluciones.map((s, i) => `
        <button class="segmentado__opcion" type="button" role="radio" data-solucion="${i}" aria-checked="${i === estado.solucion}" tabindex="${i === estado.solucion ? 0 : -1}">
          <span>Solución ${s.rango}</span><span class="mono">aptitud ${fmtAptitud(s.aptitud)}</span>
        </button>`).join("")}
    </div>`;
}

function htmlComparar() {
  const c = estadoComparar(estado.resultado.soluciones.length);
  if (!estado.resultado.soluciones.length) return "";
  return `<div class="panel__pie"><button class="boton boton--secundario boton--ancho boton--alto boton--comparar" type="button" id="boton-comparar"${c.desactivado ? ' disabled aria-disabled="true" aria-describedby="ayuda-comparar"' : ""}>${icono("table")}${c.texto}</button>${c.ayuda ? `<p class="t-etiqueta" id="ayuda-comparar">${c.ayuda}</p>` : ""}</div>`;
}

function htmlCamion(camion, i, capacidadMaxima) {
  const estilo = mapa.ESTILOS_RUTA[i % mapa.ESTILOS_RUTA.length];
  const vehiculo = estado.escenario.vehicles.find((v) => v.vehicle_id === camion.vehicle_id);
  const uso = camion.capacidad_kg ? Math.min(camion.carga_kg / camion.capacidad_kg, 1) : 0;
  return `
    <li class="tarjeta-camion" data-camion="${i}" tabindex="0">
      ${ilustracionCamion(camion.capacidad_kg, capacidadMaxima)}
      <div class="tarjeta-camion__cuerpo">
        <div class="tarjeta-camion__fila">
          <span class="tarjeta-camion__nombre"><span class="chip ${estilo.chip}">${esc(camion.vehicle_id)}</span>${esc(nombreTipo(vehiculo?.vehicle_type))} · ${camion.puntos.length} puntos</span>
          <span class="tarjeta-camion__horas">${camion.salida} → ${camion.regreso}</span>
        </div>
        <div class="carga" role="img" aria-label="Carga ${fmtKg(camion.carga_kg)} de ${fmtKg(camion.capacidad_kg)} (${Math.round(uso * 100)} %)" title="${fmtKg(camion.carga_kg)} de ${fmtKg(camion.capacidad_kg)}"><div class="carga__relleno" style="transform:scaleX(${uso})"></div></div>
        <p class="tarjeta-camion__datos"><span>${fmtNumero(camion.carga_kg)} / ${fmtKg(camion.capacidad_kg)}</span><span>${fmtKm(camion.distancia_km)} · ${fmtDinero(camion.costo_mxn)}</span></p>
      </div>
    </li>`;
}

function pintar({ animar }) {
  const s = solucionActual();
  const t = s.totales;
  const capacidadMaxima = Math.max(...estado.escenario.vehicles.map((v) => v.capacity_kg), 1);
  ctx.izq.innerHTML = `
    <div class="panel__encabezado">
      <h1 class="t-pantalla" id="titulo-panel">Resultados</h1>
      <p class="t-cuerpo secundario">${esc(estado.escenario.zona.split(",")[0])} · ${estado.escenario.collection_points.length} puntos · ${t.camiones_disponibles} camiones disponibles</p>
    </div>
    <div class="aviso aviso--advertencia solo-demo">${icono("info")}<div class="aviso__textos"><p class="aviso__mensaje">Resultado de ejemplo: no cambia con tus datos. Para optimizar de verdad, inicia el servidor en modo real.</p></div></div>
    ${htmlSelector()}
    <div class="totales">
      <div class="fila">
        <div class="dato"><p class="dato__etiqueta">${icono("clock")}Tiempo total</p><p class="dato__valor">${fmtDuracion(t.tiempo_min)}</p></div>
        <div class="dato"><p class="dato__etiqueta">${icono("coins")}Costo total</p><p class="dato__valor">${fmtDinero(t.costo_mxn)}</p></div>
      </div>
      <div class="fila">
        <div class="dato"><p class="dato__etiqueta">${icono("route")}Distancia total</p><p class="dato__valor">${fmtKm(t.distancia_km)}</p></div>
        <div class="dato"><p class="dato__etiqueta">${icono("truck")}Camiones enviados</p><p class="dato__valor">${t.camiones_enviados} de ${t.camiones_disponibles}</p></div>
      </div>
    </div>
    <div class="seccion seccion--titulo-fila">
      <h2 class="t-seccion">Camiones enviados</h2>
      <p class="t-etiqueta">salida → regreso</p>
    </div>
    <ul class="lista-tarjetas" role="list" style="margin:0;padding:0;list-style:none;gap:8px">${s.camiones.map((c, i) => htmlCamion(c, i, capacidadMaxima)).join("")}</ul>
    ${s.no_enviados.length ? `<p class="t-etiqueta">No enviados: ${s.no_enviados.map((id) => `${esc(id)} ${esc(nombreTipo(estado.escenario.vehicles.find((v) => v.vehicle_id === id)?.vehicle_type).toLowerCase())}`).join(" · ")}</p>` : ""}
    ${htmlComparar()}`;

  const selector = ctx.izq.querySelector(".selector-solucion");
  selector?.addEventListener("click", (e) => {
    const boton = e.target.closest("[data-solucion]");
    if (boton) elegir(Number(boton.dataset.solucion));
  });
  selector?.addEventListener("keydown", (e) => {
    const n = estado.resultado.soluciones.length;
    const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!paso) return;
    e.preventDefault();
    elegir((estado.solucion + paso + n) % n);
  });
  ctx.izq.querySelector("#boton-comparar")?.addEventListener("click", () => abrirComparar(elegir));
  const { deposito: tramos, paradas } = mapa.dibujarRutas(s, estado.escenario, { animar });
  ctx.indicacion.querySelector("#leyenda-acceso").hidden = !tramos.length && !paradas;
  // Tarea 10, D: pasar el ratón o el foco por la tarjeta de un camión lo resalta en el mapa.
  for (const tarjeta of ctx.izq.querySelectorAll(".tarjeta-camion")) {
    const indice = Number(tarjeta.dataset.camion);
    tarjeta.addEventListener("mouseenter", () => mapa.resaltarCamion(indice));
    tarjeta.addEventListener("focus", () => mapa.resaltarCamion(indice));
    tarjeta.addEventListener("mouseleave", () => mapa.resaltarCamion(null));
    tarjeta.addEventListener("blur", () => mapa.resaltarCamion(null));
  }
  // Tarea 09, Parte B: el contrato no tiene avisos; la distancia sale de la geometría (empieza en la calle
  // que Valhalla eligió para el depósito, la misma que /locate).
  const metros = Math.max(0, ...tramos.map((x) => x.metros));
  if (metros > DISTANCIA_AVISO_DEPOSITO_M) {
    ctx.izq.querySelector(".panel__encabezado").insertAdjacentHTML("afterend", `<div class="aviso aviso--advertencia">${icono("alert-triangle")}<div class="aviso__textos"><p class="aviso__mensaje">${esc(mensajeDepositoLejos(metros))}</p></div></div>`);
  }
}

export const mensajeDepositoLejos = (metros) =>
  `El depósito está a ${fmtNumero(metros)} m de la calle más cercana; las rutas salen desde esa calle. Muévelo a una calle si quieres más precisión.`;

/** Cambia la solución mostrada (también desde «Comparar»). */
export function elegir(indice) {
  if (!ctx || indice === estado.solucion) return;
  estado.solucion = indice;
  emitir("solucion", indice);
  pintar({ animar: true });
  reproducir();
  ctx.izq.querySelector(`[data-solucion="${indice}"]`)?.focus();
}

function pintarGrafica() {
  const evolucion = estado.resultado.evolucion;
  const total = evolucion.length ? evolucion[evolucion.length - 1].generacion : estado.escenario.genetic_algorithm.generations;
  const mejor = evolucion.length ? evolucion[evolucion.length - 1].mejor : 0;
  ctx.grafica.className = "grafica vidrio capa-flotante";
  ctx.grafica.innerHTML = htmlPanelGrafica({ enVivo: false, pie: `${fmtNumero(total)} generaciones`, pieDerecha: `mejor ${fmtAptitud(mejor)}` });
  ctx.grafica.hidden = false;
  grafica = crearGraficaAptitud(ctx.grafica.querySelector("canvas"), { total, enVivo: false });
  grafica.cargar(evolucion);
  ctx.grafica.querySelector("#descargar-aptitud").addEventListener("click", () => grafica.descargar());
  enlazarBotonEje(ctx.grafica, grafica);
}
