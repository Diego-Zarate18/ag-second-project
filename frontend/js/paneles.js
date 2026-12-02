// Paneles laterales: ocultar y mostrar, ancho ajustable y márgenes para lo que flota sobre el mapa.
//
// El ancho y si está oculto se guardan en la sesión (estado.paneles) y se publican como variables CSS:
// --ancho-panel-izq/der (ancho del panel) y --borde-izq/der (hasta dónde llega lo que ocupa cada
// lado, para la indicación, el zoom, el encuadre del mapa y la ventana de un punto).
import { PANEL_ANCHO_INICIAL, PANEL_ANCHO_MAX, PANEL_ANCHO_MIN } from "../config.js";
import { estado, guardarSesion } from "./estado.js";

const MARGEN = 16; // separación del panel con la orilla de la pantalla y con lo que flota junto a él (diseño)
const PASO_TECLADO = 16; // flechas en el borde de arrastre (tarea 04, D4)
const ANCHO_PESTANA = 36; // la pestaña que queda al ocultar un panel

/** Ancho dentro de los límites de config.js. */
export const limitarAncho = (px) => Math.round(Math.min(PANEL_ANCHO_MAX, Math.max(PANEL_ANCHO_MIN, px)));

/** Hasta dónde ocupa un lado (px desde su orilla): panel visible, pestaña de panel oculto o nada. */
export function bordeOcupado({ oculto, ancho }, hayPanel) {
  if (!hayPanel) return MARGEN;
  return oculto ? MARGEN + ANCHO_PESTANA + 8 : MARGEN + ancho + MARGEN;
}

const LADOS = ["izq", "der"];
const $ = (id) => document.getElementById(id);
const nodos = (lado) => ({ panel: $(`panel-${lado}`), contenido: $(`contenido-${lado}`), plegar: $(`plegar-${lado}`), pestana: $(`mostrar-${lado}`), borde: $(`borde-${lado}`) });

/** Aplica ancho, oculto y márgenes; se llama al iniciar, al cambiar de vista y al ajustar un panel. */
export function actualizar() {
  const raiz = document.documentElement.style;
  for (const lado of LADOS) {
    const { panel, contenido, plegar, pestana, borde } = nodos(lado);
    const { oculto, ancho } = estado.paneles[lado];
    const hayPanel = !contenido.hidden;
    raiz.setProperty(`--ancho-panel-${lado}`, `${ancho}px`);
    raiz.setProperty(`--borde-${lado}`, `${bordeOcupado(estado.paneles[lado], hayPanel)}px`);
    panel.classList.toggle("panel--oculto", oculto);
    panel.inert = oculto; // oculto no recibe foco
    plegar.setAttribute("aria-expanded", String(!oculto));
    pestana.hidden = !(oculto && hayPanel);
    borde.setAttribute("aria-valuenow", String(ancho));
  }
}

function ocultar(lado, oculto) {
  const { plegar, pestana } = nodos(lado);
  estado.paneles[lado].oculto = oculto;
  actualizar();
  guardarSesion();
  (oculto ? pestana : plegar).focus();
}

function cambiarAncho(lado, px) {
  estado.paneles[lado].ancho = limitarAncho(px);
  actualizar();
}

export function iniciar() {
  for (const lado of LADOS) {
    const { plegar, pestana, borde } = nodos(lado);
    plegar.addEventListener("click", () => ocultar(lado, true));
    pestana.addEventListener("click", () => ocultar(lado, false));
    borde.setAttribute("aria-valuemin", String(PANEL_ANCHO_MIN));
    borde.setAttribute("aria-valuemax", String(PANEL_ANCHO_MAX));
    // Arrastrar: el ancho sigue al puntero (desde la orilla izquierda o derecha de la pantalla).
    borde.addEventListener("pointerdown", (e) => {
      borde.setPointerCapture(e.pointerId);
      document.body.classList.add("ajustando-panel");
    });
    borde.addEventListener("pointermove", (e) => {
      if (!borde.hasPointerCapture(e.pointerId)) return;
      cambiarAncho(lado, lado === "izq" ? e.clientX - MARGEN : window.innerWidth - MARGEN - e.clientX);
    });
    borde.addEventListener("lostpointercapture", () => {
      document.body.classList.remove("ajustando-panel");
      guardarSesion();
    });
    borde.addEventListener("dblclick", () => {
      cambiarAncho(lado, PANEL_ANCHO_INICIAL);
      guardarSesion();
    });
    borde.addEventListener("keydown", (e) => {
      const hacia = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!hacia) return;
      e.preventDefault();
      // El borde se mueve hacia donde apunta la flecha: a la derecha ensancha el izquierdo y angosta el derecho.
      cambiarAncho(lado, estado.paneles[lado].ancho + hacia * (lado === "izq" ? 1 : -1) * PASO_TECLADO);
      guardarSesion();
    });
  }
  actualizar();
}
