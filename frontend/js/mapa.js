// Mapa con Leaflet: depósito, puntos, rutas de resultados y ventanas sobre el mapa.
import { CONFIG } from "../config.js";
import { esc, prefiereSinMovimiento } from "./util.js";

let mapa;
let capaPuntos;
let capaRutas;
let marcadorDeposito = null;
let marcadorTemporal = null;
const marcadores = new Map(); // point_id → marcador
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
  capaRutas = L.layerGroup().addTo(mapa);
  capaPuntos = L.layerGroup().addTo(mapa);
  mapa.on("click", (e) => manejadores.clicMapa?.(e.latlng));
  document.getElementById("zoom-mas").addEventListener("click", () => mapa.zoomIn());
  document.getElementById("zoom-menos").addEventListener("click", () => mapa.zoomOut());
  return mapa;
}

/** clicMapa(latlng), moverPunto(id, latlng), moverDeposito(latlng), clicPunto(id) */
export function alEvento(nombre, fn) {
  manejadores[nombre] = fn;
}

export function aPantalla(latlng) {
  return mapa.latLngToContainerPoint(latlng);
}

export function dibujarEscenario(escenario, { editable = false } = {}) {
  capaPuntos.clearLayers();
  marcadores.clear();
  marcadorDeposito = null;
  if (escenario.depot) {
    const icono = L.divIcon({ className: "marcador-deposito", html: '<img src="img/deposito.svg" alt="">', iconSize: [50, 50] });
    marcadorDeposito = L.marker([escenario.depot.latitude, escenario.depot.longitude], {
      icon: icono, draggable: editable, keyboard: false, title: "Depósito", zIndexOffset: 1000,
    }).addTo(capaPuntos);
    marcadorDeposito.on("dragend", () => manejadores.moverDeposito?.(marcadorDeposito.getLatLng()));
  }
  for (const punto of escenario.collection_points) {
    const marcador = L.marker([punto.latitude, punto.longitude], {
      icon: L.divIcon({ className: "marcador-punto", iconSize: [12, 12] }),
      draggable: editable,
      keyboard: false,
      title: `${punto.point_id} · ${punto.waste_demand_kg} kg`,
    }).addTo(capaPuntos);
    marcador.on("dragend", () => manejadores.moverPunto?.(punto.point_id, marcador.getLatLng()));
    marcador.on("click", (e) => {
      L.DomEvent.stopPropagation(e);
      manejadores.clicPunto?.(punto.point_id);
    });
    marcadores.set(punto.point_id, marcador);
  }
}

export function encuadrar(escenario) {
  const puntos = escenario.collection_points.map((p) => [p.latitude, p.longitude]);
  if (escenario.depot) puntos.push([escenario.depot.latitude, escenario.depot.longitude]);
  if (!puntos.length) return;
  mapa.fitBounds(L.latLngBounds(puntos), {
    paddingTopLeft: [452, 140],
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

export function limpiarRutas() {
  capaRutas.clearLayers();
  for (const marcador of marcadores.values()) {
    marcador.getElement()?.classList.remove("r0", "r1", "r2", "r3", "r4");
    marcador.unbindTooltip();
  }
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

/** Dibuja las rutas de una solución (con geometría) con su estilo, etiqueta «V#» y paradas. */
export function dibujarRutas(solucion, escenario, { animar = true } = {}) {
  limpiarRutas();
  const demandas = new Map(escenario.collection_points.map((p) => [p.point_id, p.waste_demand_kg]));
  solucion.camiones.forEach((camion, i) => {
    const estilo = ESTILOS_RUTA[i % ESTILOS_RUTA.length];
    const linea = camion.geometria || [];
    if (linea.length < 2) return;
    const opciones = { lineCap: "round", lineJoin: "round", interactive: false };
    const borde = L.polyline(linea, { ...opciones, color: estilo.borde, weight: 10, opacity: 1 }).addTo(capaRutas);
    const relleno = L.polyline(linea, { ...opciones, color: estilo.relleno, weight: 5, opacity: 1, dashArray: estilo.discontinua }).addTo(capaRutas);
    L.marker(puntoMedio(linea), {
      icon: L.divIcon({ className: "etiqueta-ruta", html: `<span class="chip chip--ruta ${estilo.chip}">${esc(camion.vehicle_id)}</span>`, iconSize: null }),
      interactive: false,
      keyboard: false,
    }).addTo(capaRutas);
    if (animar) {
      animarTrazo(borde);
      animarTrazo(relleno);
    }
    camion.puntos.forEach((id, k) => {
      const marcador = marcadores.get(id);
      if (!marcador) return;
      marcador.getElement()?.classList.add(`r${i % ESTILOS_RUTA.length}`);
      marcador.bindTooltip(
        `${esc(id)} · ${(demandas.get(id) ?? 0).toLocaleString("en-US")} kg<span class="mono">${esc(camion.vehicle_id)} · parada ${k + 1} de ${camion.puntos.length}</span>`,
        { className: "tooltip-punto", direction: "right", offset: [10, 0] },
      );
    });
    marcadorDeposito?.setZIndexOffset(1000);
  });
}

export function resaltarPunto(id) {
  const marcador = marcadores.get(id);
  if (marcador) mapa.panTo(marcador.getLatLng(), { animate: !prefiereSinMovimiento() });
}
