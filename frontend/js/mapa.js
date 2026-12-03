// Mapa con Leaflet: depósito, puntos, rutas de resultados y ventanas sobre el mapa.
import { ACCESO_ANIMACION, ACCESO_PARADA_ANIMACION, CONFIG, DISTANCIA_ACCESO_MIN_M, DISTANCIA_AVISO_PUNTO_M, ZOOM_CALLES, ZOOM_ETIQUETAS } from "../config.js";
import {
  accesoDeRuta, accesosDeParadas, fraccionRecorrido, paradasAtendidas, pausar, posicionConAcceso, prepararRuta, reanudar, relojConAccesos,
  servicioMin, tramosAcceso,
} from "./animacion.js";
import { crearIndice, distanciaACalle, lejosDeCalle, textoDistancia } from "./calles.js";
import { fueraDe } from "./territorio.js";
import { esc, fmtKg, fmtNumero, icono, prefiereSinMovimiento } from "./util.js";

// Límite municipal de Suchiapa (OSM, Tarea 09 D). Si no carga, el mapa sigue igual, sin contorno ni avisos.
const limite = await fetch("datos/suchiapa.geojson").then((r) => (r.ok ? r.json() : null)).catch(() => null);
const territorio = limite?.features?.[0]?.geometry?.coordinates ?? null; // MultiPolygon [lng, lat]

// Calles de OSM transitables en auto (Tarea 11, B): capa de líneas y el índice para medir la distancia. Si no carga, no hay capa ni avisos.
const callesGeo = await fetch("datos/calles_suchiapa.geojson").then((r) => (r.ok ? r.json() : null)).catch(() => null);
const lineasCalles = callesGeo?.features?.[0]?.geometry?.coordinates ?? null; // MultiLineString [lng, lat]
const indiceCalles = lineasCalles ? crearIndice(lineasCalles) : null;
let capaCalles = null;
let callesActivas = true; // el conmutador «Calles»; vale para todas las vistas
let distanciaCursor = null; // tooltip que sigue al cursor al colocar un punto

let mapa;
let capaPuntos;
let capaRutas;
let marcadorDeposito = null;
let marcadorTemporal = null;
const marcadores = new Map(); // point_id → marcador
let fueraMapa = { deposito: false, puntos: [] }; // lo que la API marcó fuera del mapa de Valhalla (Tarea 10, B)
let recorrido = null; // { cuadro, camiones: Map(vehicle_id → marcador), reloj, siguiente } mientras se anima
const manejadores = {};

// Estilos de ruta (grafo visual_direction.map): 5 px con borde de 10 px; 1 lima/negro, 2 negro/blanco,
// 3 gris discontinuo. Propuestos dentro de la paleta: 4 blanco con borde tinta y 5 grafito con borde lima.
export const ESTILOS_RUTA = [
  { relleno: "#c7ff2e", borde: "#0f0f0f", chip: "chip--lima" },
  { relleno: "#0f0f0f", borde: "#ffffff", chip: "chip--tinta" },
  { relleno: "#6b6b6b", borde: "#ffffff", discontinua: "8 7", chip: "chip--gris" },
  { relleno: "#ffffff", borde: "#0f0f0f", discontinua: "2 7", chip: "chip--blanco" },
  { relleno: "#2e2e2e", borde: "#c7ff2e", chip: "chip--tinta" },
];

export function iniciar(elemento) {
  mapa = L.map(elemento, { zoomControl: false, attributionControl: true, preferCanvas: false })
    .setView(CONFIG.mapa.centro, CONFIG.mapa.zoom);
  L.tileLayer(CONFIG.mapa.tiles, {
    subdomains: CONFIG.mapa.subdominios,
    maxZoom: CONFIG.mapa.zoomMaximo,
    maxNativeZoom: CONFIG.mapa.zoomNativoMaximo,
    attribution: CONFIG.mapa.atribucion,
  }).addTo(mapa);
  mapa.attributionControl.setPosition("bottomleft").setPrefix(false);
  dibujarTerritorio();
  dibujarCalles();
  capaRutas = L.layerGroup().addTo(mapa);
  capaPuntos = L.layerGroup().addTo(mapa);
  mapa.on("click", (e) => manejadores.clicMapa?.(e.latlng));
  // IDs de los puntos (Tarea 10, E): por debajo de ZOOM_ETIQUETAS se encimarían; siguen en el tooltip.
  const etiquetas = () => elemento.classList.toggle("mapa--sin-etiquetas", mapa.getZoom() < ZOOM_ETIQUETAS);
  mapa.on("zoomend", etiquetas);
  etiquetas();
  mapa.on("zoomend", actualizarCalles);
  mapa.on("mousemove", (e) => mostrarDistanciaCursor(e.latlng));
  mapa.on("mouseout", () => quitarDistanciaCursor());
  document.getElementById("zoom-mas").addEventListener("click", () => mapa.zoomIn());
  document.getElementById("zoom-menos").addEventListener("click", () => mapa.zoomOut());
  return mapa;
}

/**
 * Contorno fino del municipio y máscara gris suave fuera de él, en su propio panel debajo de rutas y
 * puntos, sin interacción (no tapa clics ni tooltips) y sin animación.
 */
function dibujarTerritorio() {
  if (!territorio) return;
  mapa.createPane("territorio").style.zIndex = 350; // debajo de overlayPane (400), donde van las rutas
  const renderer = L.svg({ pane: "territorio" });
  const aLatLng = (anillo) => anillo.map(([lng, lat]) => [lat, lng]);
  const mundo = [[-90, -360], [-90, 360], [90, 360], [90, -360]];
  L.polygon([mundo, ...territorio.map((poligono) => aLatLng(poligono[0]))], {
    renderer, interactive: false, stroke: false, fillColor: "#0f0f0f", fillOpacity: 0.06, // --tinta-06
  }).addTo(mapa);
  L.polygon(territorio.map((poligono) => poligono.map(aLatLng)), {
    renderer, interactive: false, fill: false, color: "#808080", weight: 1.5, opacity: 1, // --tenue
    attribution: "© OpenStreetMap",
  }).addTo(mapa);
}

/** Líneas finas debajo de rutas y puntos y encima de la máscara; sin interacción y en canvas (3,000 líneas pesan menos así). */
function dibujarCalles() {
  if (!lineasCalles) return;
  mapa.createPane("calles").style.zIndex = 360; // entre la máscara (350) y las rutas (400)
  capaCalles = L.polyline(lineasCalles.map((linea) => linea.map(([lng, lat]) => [lat, lng])), {
    renderer: L.canvas({ pane: "calles" }), interactive: false, color: "#808080", weight: 1.5, opacity: 1, // --tenue
    attribution: "© OpenStreetMap", smoothFactor: 1,
  });
  actualizarCalles();
}

function actualizarCalles() {
  if (!capaCalles) return;
  const ver = callesActivas && mapa.getZoom() >= ZOOM_CALLES;
  if (ver !== mapa.hasLayer(capaCalles)) ver ? capaCalles.addTo(mapa) : capaCalles.remove();
}

export const hayCalles = Boolean(lineasCalles);

/** Botón «Calles» para la leyenda (misma muestra que las demás entradas); "" si no hay capa. */
export const htmlConmutadorCalles = () => (lineasCalles
  ? `<button class="leyenda__conmutador" type="button" id="conmutador-calles" aria-pressed="${callesActivas}" title="Se ven desde el zoom ${ZOOM_CALLES}"><i class="m-calles"></i>Calles</button>`
  : "");

export function enlazarConmutadorCalles(raiz) {
  const boton = raiz.querySelector("#conmutador-calles");
  boton?.addEventListener("click", () => {
    callesActivas = !callesActivas;
    boton.setAttribute("aria-pressed", String(callesActivas));
    actualizarCalles();
  });
}

/** Metros a la calle más cercana de [lat, lng] (null sin red); es una estimación con la red de OSM, no la de Valhalla. */
export const metrosACalle = (lat, lng) => (indiceCalles ? distanciaACalle(indiceCalles, lat, lng)?.metros ?? null : null);

/** Lo que queda a más de DISTANCIA_AVISO_PUNTO_M de la calle: [{id, metros}] (el depósito es «deposito»). */
export const lejosDeLaCalle = (escenario) => lejosDeCalle(escenario, indiceCalles, DISTANCIA_AVISO_PUNTO_M);

let colocando = false;
/** Con true, el cursor muestra «a N m de la calle» sobre el mapa (al colocar un punto o el depósito). */
export function verDistanciaCursor(si) {
  colocando = si;
  if (!si) quitarDistanciaCursor();
}

function mostrarDistanciaCursor(latlng) {
  if (!colocando || !indiceCalles) return;
  distanciaCursor ??= L.tooltip({ className: "tooltip-punto", direction: "right", offset: [14, 0], permanent: true });
  distanciaCursor.setLatLng(latlng).setContent(textoDistancia(metrosACalle(latlng.lat, latlng.lng)));
  if (!mapa.hasLayer(distanciaCursor)) distanciaCursor.addTo(mapa);
}

function quitarDistanciaCursor() {
  distanciaCursor?.remove();
}

export const hayTerritorio = Boolean(territorio);

/** Lo que queda fuera de Suchiapa ({deposito, puntos}), o null si no hay límite cargado. */
export const fueraDeSuchiapa = (escenario) => (territorio ? fueraDe(escenario, territorio) : null);

/** clicMapa(latlng), moverPunto(id, latlng), moverDeposito(latlng), clicPunto(id) */
export function alEvento(nombre, fn) {
  manejadores[nombre] = fn;
}

export function aPantalla(latlng) {
  return mapa.latLngToContainerPoint(latlng);
}

export function dibujarEscenario(escenario, { editable = false } = {}) {
  const fuera = fueraDeSuchiapa(escenario);
  const claseFuera = (si) => (si ? " marcador--fuera" : "");
  const lejos = new Set(indiceCalles ? lejosDeLaCalle(escenario).map((x) => x.id) : []);
  const claseCalle = (id) => (lejos.has(id) ? " marcador--lejos-calle" : "");
  capaPuntos.clearLayers();
  marcadores.clear();
  marcadorDeposito = null;
  if (escenario.depot) {
    const icono = L.divIcon({ className: `marcador-deposito${claseCalle("deposito")}${claseFuera(fuera?.deposito)}${fueraMapa.deposito ? " marcador--fuera-mapa" : ""}`, html: '<img src="img/deposito.svg" alt="">', iconSize: [50, 50] });
    marcadorDeposito = L.marker([escenario.depot.latitude, escenario.depot.longitude], {
      icon: icono, draggable: editable, keyboard: false, title: "Depósito", zIndexOffset: 1000,
    }).addTo(capaPuntos);
    marcadorDeposito.on("drag", () => distanciaAlArrastrar(marcadorDeposito)).on("dragend", () => {
      marcadorDeposito.unbindTooltip();
      manejadores.moverDeposito?.(marcadorDeposito.getLatLng());
    });
  }
  for (const punto of escenario.collection_points) {
    const marcador = L.marker([punto.latitude, punto.longitude], {
      icon: L.divIcon({
        className: `marcador-punto${claseCalle(punto.point_id)}${claseFuera(fuera?.puntos.includes(punto.point_id))}${fueraMapa.puntos.includes(punto.point_id) ? " marcador--fuera-mapa" : ""}`,
        html: `<span class="marcador-punto__id" aria-hidden="true">${esc(punto.point_id)}</span>`,
        iconSize: [12, 12],
      }),
      draggable: editable,
      keyboard: false,
      title: `${punto.point_id} · ${fmtKg(punto.waste_demand_kg)}`,
    }).addTo(capaPuntos);
    marcador.on("drag", () => distanciaAlArrastrar(marcador)).on("dragend", () => {
      marcador.unbindTooltip();
      manejadores.moverPunto?.(punto.point_id, marcador.getLatLng());
    });
    marcador.on("click", (e) => {
      L.DomEvent.stopPropagation(e);
      manejadores.clicPunto?.(punto.point_id);
    });
    marcadores.set(punto.point_id, marcador);
  }
}

/** Mientras se arrastra un marcador, su tooltip dice a cuántos metros de la calle va. */
function distanciaAlArrastrar(marcador) {
  const { lat, lng } = marcador.getLatLng();
  const metros = metrosACalle(lat, lng);
  if (metros === null) return;
  if (!marcador.getTooltip()) marcador.bindTooltip("", { className: "tooltip-punto", direction: "right", offset: [14, 0], permanent: true }).openTooltip();
  marcador.setTooltipContent(textoDistancia(metros));
}

/**
 * Anillo de aviso en el depósito y los puntos fuera del mapa de Valhalla (`fuera` = fueraDelMapa de los
 * problemas de la API). Se recuerda para los siguientes dibujos del escenario.
 */
export function marcarFueraDelMapa(fuera) {
  fueraMapa = fuera;
  marcadorDeposito?.getElement()?.classList.toggle("marcador--fuera-mapa", fuera.deposito);
  for (const [id, marcador] of marcadores) marcador.getElement()?.classList.toggle("marcador--fuera-mapa", fuera.puntos.includes(id));
}

/** Lo que ocupa cada lado sobre el mapa (variables CSS que publica paneles.js). */
export const margenPanel = (lado) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(`--borde-${lado}`)) || 0;

export function encuadrar(escenario) {
  const puntos = escenario.collection_points.map((p) => [p.latitude, p.longitude]);
  if (escenario.depot) puntos.push([escenario.depot.latitude, escenario.depot.longitude]);
  if (!puntos.length) return;
  mapa.fitBounds(L.latLngBounds(puntos), {
    paddingTopLeft: [margenPanel("izq"), 140], // sigue al ancho real del panel (y si está oculto)
    paddingBottomRight: [80, 60],
    maxZoom: 16,
    animate: false,
  });
}

export function ponerTemporal(latlng) {
  quitarTemporal();
  marcadorTemporal = L.marker(latlng, {
    icon: L.divIcon({ className: "marcador-nuevo", iconSize: [22, 22] }),
    keyboard: false,
    interactive: false,
  }).addTo(capaPuntos);
}

export function quitarTemporal() {
  marcadorTemporal?.remove();
  marcadorTemporal = null;
}

// Clases que dibujarRutas y el recorrido ponen a los marcadores de los puntos.
const CLASE_DE_RUTA = /^(r\d|capa-camion|camion-\d+|pendiente|atendido)$/;

export function limpiarRutas() {
  detenerRecorrido();
  resaltarCamion(null);
  capaRutas.clearLayers();
  for (const marcador of marcadores.values()) {
    const elemento = marcador.getElement();
    for (const clase of [...(elemento?.classList ?? [])]) if (CLASE_DE_RUTA.test(clase)) elemento.classList.remove(clase);
    marcador.unbindTooltip();
  }
}

/**
 * Resalta un camión (índice en la solución): su ruta, sus puntos, su etiqueta y sus accesos al 100 %; lo
 * demás atenuado (Tarea 10, D). null quita el resalte. La transición de 150 ms está en CSS.
 */
export function resaltarCamion(indice) {
  const contenedor = mapa?.getContainer();
  if (!contenedor) return;
  contenedor.classList.toggle("mapa--resaltando", indice !== null);
  for (const nodo of contenedor.querySelectorAll(".capa-camion.resaltado")) nodo.classList.remove("resaltado");
  if (indice !== null) for (const nodo of contenedor.querySelectorAll(`.camion-${indice}`)) nodo.classList.add("resaltado");
}

function puntoMedio(linea) {
  return linea[Math.floor(linea.length / 2)] || linea[0];
}

function animarTrazo(capa) {
  const ruta = capa.getElement?.();
  if (!ruta || prefiereSinMovimiento() || capa.options.dashArray) return;
  const largo = ruta.getTotalLength();
  ruta.style.strokeDasharray = `${largo}`;
  ruta.style.strokeDashoffset = `${largo}`;
  ruta.getBoundingClientRect();
  ruta.classList.add("ruta-dibujando");
  ruta.style.strokeDashoffset = "0";
  ruta.addEventListener("transitionend", () => {
    ruta.style.strokeDasharray = "";
    ruta.classList.remove("ruta-dibujando");
  }, { once: true });
}

const latlngDeposito = (escenario) => (escenario.depot ? [escenario.depot.latitude, escenario.depot.longitude] : null);

/** Tramo de acceso: recta punteada fina del marcador a la calle; no es ruta evaluada (no se anima ni lleva borde). */
function dibujarAcceso(desde, { punto, metros }, className = "") {
  L.polyline([desde, punto], { color: "#4d4d4d", weight: 2, opacity: 1, dashArray: "2 5", lineCap: "round", className }) // --secundario
    .bindTooltip(`Acceso sin calle: ${fmtNumero(metros)} m (no entra en distancia ni tiempo)`, { className: "tooltip-punto", sticky: true })
    .addTo(capaRutas);
}

/**
 * Dibuja las rutas de una solución (con geometría) con su estilo, etiqueta «V#» y paradas, y los tramos
 * de acceso al depósito y a cada parada debajo de todo. Devuelve {deposito: tramos del depósito ([] si no
 * hay), paradas: cuántas paradas tienen tramo}.
 */
export function dibujarRutas(solucion, escenario, { animar = true } = {}) {
  limpiarRutas();
  const deposito = latlngDeposito(escenario);
  const tramos = deposito ? tramosAcceso(deposito, solucion.camiones.map((c) => c.geometria || []).filter((g) => g.length > 1), DISTANCIA_ACCESO_MIN_M) : [];
  for (const tramo of tramos) dibujarAcceso(deposito, tramo); // primero: queda debajo de las rutas
  const puntos = new Map(escenario.collection_points.map((p) => [p.point_id, p]));
  let paradasConAcceso = 0;
  solucion.camiones.forEach((camion, i) => {
    const estilo = ESTILOS_RUTA[i % ESTILOS_RUTA.length];
    const linea = camion.geometria || [];
    if (linea.length < 2) return;
    const capa = `capa-camion camion-${i}`; // para el resalte por camión (Parte D)
    const coordenadas = camion.puntos.map((id) => (puntos.has(id) ? [puntos.get(id).latitude, puntos.get(id).longitude] : null));
    for (const acceso of accesosDeParadas(linea, coordenadas, DISTANCIA_ACCESO_MIN_M)) {
      if (!acceso) continue;
      dibujarAcceso(acceso.marcador, { punto: acceso.calle, metros: acceso.metros }, capa);
      paradasConAcceso++;
    }
    const opciones = { lineCap: "round", lineJoin: "round", interactive: false, className: capa };
    const borde = L.polyline(linea, { ...opciones, color: estilo.borde, weight: 10, opacity: 1 }).addTo(capaRutas);
    const relleno = L.polyline(linea, { ...opciones, color: estilo.relleno, weight: 5, opacity: 1, dashArray: estilo.discontinua }).addTo(capaRutas);
    const etiqueta = L.marker(puntoMedio(linea), {
      icon: L.divIcon({ className: `etiqueta-ruta ${capa}`, html: `<span class="chip chip--ruta ${estilo.chip}">${esc(camion.vehicle_id)}</span>`, iconSize: null }),
      keyboard: true, // enfocable: con el teclado también resalta su camión
      title: `Resaltar la ruta de ${camion.vehicle_id}`,
    }).addTo(capaRutas);
    etiqueta.on("mouseover", () => resaltarCamion(i)).on("mouseout", () => resaltarCamion(null));
    etiqueta.getElement()?.addEventListener("focus", () => resaltarCamion(i));
    etiqueta.getElement()?.addEventListener("blur", () => resaltarCamion(null));
    if (animar) {
      animarTrazo(borde);
      animarTrazo(relleno);
    }
    camion.puntos.forEach((id, k) => {
      const marcador = marcadores.get(id);
      if (!marcador) return;
      marcador.getElement()?.classList.add(`r${i % ESTILOS_RUTA.length}`, "capa-camion", `camion-${i}`);
      const llegada = camion.llegadas?.[k] ? ` · llega ${esc(camion.llegadas[k])}` : "";
      marcador.bindTooltip(
        `${esc(id)} · ${fmtKg(puntos.get(id)?.waste_demand_kg ?? 0)}<span class="mono">${esc(camion.vehicle_id)} · parada ${k + 1} de ${camion.puntos.length}${llegada}</span>`,
        { className: "tooltip-punto", direction: "right", offset: [10, 0] },
      );
    });
    marcadorDeposito?.setZIndexOffset(1000);
  });
  // Un punto sin camión (no debería pasar en una solución factible) queda neutro y lo dice su tooltip.
  const atendidos = new Set(solucion.camiones.flatMap((c) => c.puntos));
  for (const [id, marcador] of marcadores) {
    if (atendidos.has(id)) continue;
    marcador.bindTooltip(`${esc(id)} · sin atender<span class="mono">ningún camión pasa por este punto</span>`, { className: "tooltip-punto", direction: "right", offset: [10, 0] });
  }
  return { deposito: tramos, paradas: paradasConAcceso };
}

export function resaltarPunto(id) {
  const marcador = marcadores.get(id);
  if (marcador) mapa.panTo(marcador.getLatLng(), { animate: !prefiereSinMovimiento() });
}

/** Detiene la animación de los camiones y los quita del mapa (sin cuadros colgados). */
export function detenerRecorrido() {
  if (!recorrido) return;
  cancelAnimationFrame(recorrido.cuadro);
  for (const marcador of recorrido.camiones.values()) marcador.remove();
  for (const marcador of marcadores.values()) marcador.getElement()?.classList.remove("pendiente", "atendido");
  recorrido = null;
}

function marcadorCamion(estilo, id, latlng, capa) {
  return L.marker(latlng, {
    icon: L.divIcon({
      className: `camion-recorrido ${capa}`,
      html: `<span class="camion-recorrido__insignia" style="--relleno:${estilo.relleno};--borde:${estilo.borde}">${icono("truck")}</span>`,
      iconSize: [28, 28],
    }),
    interactive: false,
    keyboard: false,
    title: id,
    zIndexOffset: 900,
  }).addTo(capaRutas);
}

/**
 * Los camiones de la solución recorren sus rutas ya dibujadas con un mismo reloj de jornada, de la
 * primera salida al último regreso, en `duracionS` segundos. alReloj(minuto) avisa cada minuto nuevo.
 * Devuelve {inicio, fin} en minutos, o null si no hay geometría.
 */
export function recorrerCamiones(solucion, escenario, { alReloj, duracionS, alTerminar } = {}) {
  detenerRecorrido();
  const puntos = new Map(escenario.collection_points.map((p) => [p.point_id, p]));
  const deposito = latlngDeposito(escenario);
  const rutas = solucion.camiones.map((camion, i) => {
    const coordenadas = camion.puntos.map((id) => (puntos.has(id) ? [puntos.get(id).latitude, puntos.get(id).longitude] : null));
    return {
      acceso: deposito ? accesoDeRuta(deposito, camion.geometria, DISTANCIA_ACCESO_MIN_M) : { salida: null, regreso: null },
      paradas: accesosDeParadas(camion.geometria, coordenadas, DISTANCIA_ACCESO_MIN_M),
      id: camion.vehicle_id,
      capa: `capa-camion camion-${i}`,
      estilo: ESTILOS_RUTA[i % ESTILOS_RUTA.length],
      nodos: camion.puntos.map((id) => marcadores.get(id)?.getElement()), // mismo orden que las paradas
      atendidas: 0,
      ruta: prepararRuta(camion, coordenadas, camion.puntos.map((id) => servicioMin(escenario.cost_parameters, puntos.get(id)?.waste_demand_kg ?? 0))),
    };
  }).filter((r) => r.ruta.geometria.length > 1);
  if (!rutas.length) return null;
  const inicio = Math.min(...rutas.map((r) => r.ruta.salida));
  const fin = Math.max(...rutas.map((r) => r.ruta.regreso));
  const eventos = rutas.flatMap(({ ruta, acceso }) => [acceso.salida && ruta.salida, acceso.regreso && ruta.regreso]).filter((h) => h !== null);
  const pausa = eventos.length ? Math.min(ACCESO_ANIMACION.fraccion, ACCESO_ANIMACION.maximoTotal / new Set(eventos).size) : 0;
  // Tarea 10, E: los puntos empiezan pendientes (contorno) y se rellenan cuando su camión llega al marcador.
  for (const nodo of rutas.flatMap((r) => r.nodos)) {
    nodo?.classList.remove("atendido");
    nodo?.classList.add("pendiente");
  }
  const camiones = new Map();
  let minutoPrevio = null;
  const cuadro = (ahora) => {
    if (recorrido?.camiones !== camiones || recorrido.reloj.pausaDesde !== null) return; // detenido o en pausa
    recorrido.reloj.arranque ??= ahora;
    const f = fraccionRecorrido(recorrido.reloj, ahora, duracionS * 1000);
    // Reloj lineal (la jornada avanza a ritmo constante) que se detiene mientras un camión cruza su acceso.
    const reloj = relojConAccesos(f, inicio, fin, eventos, pausa);
    const { t } = reloj;
    for (const r of rutas) {
      const { id, estilo, ruta, acceso, paradas, capa } = r;
      const lugar = posicionConAcceso(ruta, deposito, acceso, reloj, paradas, ACCESO_PARADA_ANIMACION);
      const marcador = camiones.get(id);
      if (!lugar) {
        marcador?.remove(); // aún no sale
        camiones.delete(id);
      } else if (marcador) marcador.setLatLng(lugar);
      else camiones.set(id, marcadorCamion(estilo, id, lugar, capa));
      const atendidas = paradasAtendidas(ruta, t, paradas, ACCESO_PARADA_ANIMACION);
      for (; r.atendidas < atendidas; r.atendidas++) r.nodos[r.atendidas]?.classList.replace("pendiente", "atendido");
    }
    const minuto = Math.floor(t);
    if (minuto !== minutoPrevio) alReloj?.((minutoPrevio = minuto));
    recorrido.cuadro = f < 1 ? requestAnimationFrame(cuadro) : null;
    if (f >= 1) alTerminar?.();
  };
  recorrido = { cuadro: requestAnimationFrame(cuadro), camiones, siguiente: cuadro, reloj: { arranque: null, pausadoMs: 0, pausaDesde: null } };
  return { inicio, fin };
}

/** Congela (true) o continúa (false) el recorrido en curso desde donde quedó. Devuelve si hay uno en curso. */
export function pausarRecorrido(enPausa) {
  if (!recorrido?.cuadro || recorrido.reloj.arranque === null) return false;
  const ahora = performance.now();
  if (enPausa) {
    recorrido.reloj = pausar(recorrido.reloj, ahora);
  } else if (recorrido.reloj.pausaDesde !== null) {
    recorrido.reloj = reanudar(recorrido.reloj, ahora);
    cancelAnimationFrame(recorrido.cuadro);
    recorrido.cuadro = requestAnimationFrame(recorrido.siguiente);
  }
  return true;
}
