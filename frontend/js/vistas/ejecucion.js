// Vista 04 · Ejecución: fases, avance por generación (SSE) y gráfica de aptitud en vivo.
// También guarda la lógica de una ejecución: crearla, seguir sus eventos y reanudarla al recargar.
import * as api from "../api.js";
import { estado, emitir, irA, marcarHecho } from "../estado.js";
import { crearGraficaAptitud, enlazarBotonEje, htmlPanelGrafica } from "../graficas.js";
import * as mapa from "../mapa.js";
import { mostrarEscenarioImposible, mostrarServicioNoDisponible, mostrarSinSolucion } from "./errores.js";
import { anunciar, fmtAptitud, fmtDinero, fmtDuracion, fmtKm, fmtNumero, fmtTranscurrido, icono, notificar } from "../util.js";

const FASES = [
  ["validando", "Validar escenario"],
  ["calculando_matriz", "Calcular distancias por calle"],
  ["optimizando", "Evolucionar soluciones"],
  ["obteniendo_geometrias", "Preparar las 3 mejores soluciones"],
];

let ctx = null;
let grafica = null;
let fuente = null;
let reloj = null;
let pendienteDibujo = false;
let ultimoHito = 0; // avance anunciado a lectores de pantalla (cada 25 %), no en cada generación
// Al recargar, el navegador corta el SSE: no es una pérdida de la ejecución y no debe borrarla de la sesión.
let saliendo = false;
for (const tipo of ["beforeunload", "pagehide"]) window.addEventListener(tipo, () => { saliendo = true; });

// --- Lógica de la ejecución ---------------------------------------------------------
/** Inicia una ejecución con el escenario actual. */
export async function iniciarEjecucion() {
  if (estado.ejecucion && !estado.ejecucion.terminado) return;
  let respuesta;
  try {
    respuesta = await api.crearEjecucion(estado.escenario);
  } catch (error) {
    notificar({ titulo: "No se pudo iniciar", mensaje: error.message });
    return;
  }
  if (respuesta.problemas) {
    mostrarEscenarioImposible(respuesta.problemas);
    return;
  }
  marcarHecho("algoritmo"); // el paso Algoritmo se palomea al iniciar la ejecución
  seguir({ id: respuesta.id, inicio: Date.now() });
}

/** Retoma una ejecución guardada en la sesión (el servidor reenvía los eventos desde el principio). */
export function reanudar({ id, inicio }) {
  seguir({ id, inicio: inicio || Date.now() });
}

function seguir({ id, inicio }) {
  fuente?.close();
  estado.resultado = null;
  estado.solucion = 0;
  ultimoHito = 0;
  estado.ejecucion = { id, inicio, fase: "validando", fallo: null, progreso: null, evolucion: [], terminado: false };
  emitir("ejecucion");
  irA("ejecucion");
  anunciar("Ejecución iniciada.");
  fuente = api.escucharEventos(id, {
    fase: ({ fase }) => {
      estado.ejecucion.fase = fase;
      pintarFases();
      emitir("ejecucion");
    },
    progreso: (datos) => {
      const e = estado.ejecucion;
      e.fase = "optimizando";
      e.progreso = datos;
      e.evolucion.push({ generacion: datos.generacion, mejor: datos.aptitud_mejor, promedio: datos.aptitud_promedio, peor: datos.aptitud_peor });
      grafica?.agregar(datos.generacion, datos.aptitud_mejor, datos.aptitud_promedio, datos.aptitud_peor);
      const hito = Math.floor((datos.generacion / datos.total_generaciones) * 4) * 25;
      if (hito > ultimoHito && hito < 100) {
        ultimoHito = hito;
        anunciar(`Avance ${hito} %: generación ${datos.generacion} de ${datos.total_generaciones}.`);
      }
      programarDibujo();
    },
    terminado: () => terminar(id),
    error: (datos) => fallar(datos),
    desconexion: () => {
      if (saliendo || !estado.ejecucion || estado.ejecucion.terminado) return;
      estado.ejecucion = null;
      emitir("ejecucion");
      irA("algoritmo");
      notificar({ titulo: "Se perdió la ejecución", mensaje: "El servidor ya no tiene esta ejecución (¿se reinició?). Vuelve a ejecutar." });
    },
  });
}

// Un evento por generación puede llegar muy seguido: se pinta una vez por cuadro.
function programarDibujo() {
  if (pendienteDibujo) return;
  pendienteDibujo = true;
  requestAnimationFrame(() => {
    pendienteDibujo = false;
    grafica?.dibujar();
    emitir("progreso");
    pintarProgreso();
    pintarFases();
    pintarReloj();
  });
}

async function terminar(id) {
  const { estado: codigo, datos } = await api.resultado(id);
  estado.ejecucion.terminado = true;
  if (codigo !== 200) {
    estado.ejecucion = null;
    emitir("ejecucion");
    notificar({ titulo: "No se pudo leer el resultado", mensaje: `La API respondió ${codigo}.` });
    irA("algoritmo");
    return;
  }
  if (datos.estado === "con_solucion") {
    estado.resultado = datos;
    estado.resultadoId = id;
    estado.duracionMs = Date.now() - estado.ejecucion.inicio;
    estado.solucion = 0;
    estado.recorridoPendiente = true; // Resultados anima los camiones al abrirse (D4)
    estado.ejecucion = null;
    emitir("resultado");
    emitir("ejecucion");
    anunciar("Ejecución terminada. Se muestran los resultados.");
    irA("resultados");
    return;
  }
  estado.ejecucion = null;
  emitir("ejecucion");
  irA("algoritmo");
  // Se muestra la mejor solución no válida en el mapa, para ver qué camión rompe la regla.
  if (datos.mejor_no_valida) mapa.dibujarRutas(datos.mejor_no_valida, estado.escenario);
  mostrarSinSolucion(datos, iniciarEjecucion);
}

function fallar(datos) {
  const fase = estado.ejecucion.fase;
  estado.ejecucion.terminado = true;
  estado.ejecucion.fallo = fase;
  pintarFases();
  estado.ejecucion = null;
  emitir("ejecucion");
  if (datos.tipo === "escenario_imposible") {
    irA("algoritmo");
    mostrarEscenarioImposible(datos.problemas);
  } else {
    irA("algoritmo");
    mostrarServicioNoDisponible(datos.motivo, iniciarEjecucion);
  }
}

// --- Vista ------------------------------------------------------------------------
export function montar(contexto) {
  ctx = contexto;
  const e = estado.ejecucion;
  const total = estado.escenario.genetic_algorithm.generations;
  mapa.limpiarRutas();
  mapa.dibujarEscenario(estado.escenario);

  ctx.indicacion.className = "indicacion vidrio capa-flotante";
  ctx.indicacion.innerHTML = `<span class="en-vivo">En vivo</span><span>Las rutas aparecen en el mapa al terminar</span>`;
  ctx.indicacion.hidden = false;

  ctx.izq.innerHTML = `
    <div class="panel__encabezado">
      <h1 class="t-pantalla" id="titulo-panel">Optimizando rutas</h1>
      <p class="t-cuerpo secundario" id="subtitulo-ejecucion">Preparando…</p>
    </div>
    <div class="bloque progreso">
      <div class="progreso__cifras">
        <p class="t-numero-grande" id="porcentaje">0 %</p>
        <p class="t-etiqueta" id="restante"></p>
      </div>
      <div class="barra-progreso" role="progressbar" aria-labelledby="titulo-panel" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="0" id="barra-progreso">
        <div class="barra-progreso__avance" id="avance"></div>
      </div>
    </div>
    <ol class="fases" id="fases" style="margin:0;padding:0;list-style:none"></ol>
    <div class="seccion seccion--titulo-fila"><h2 class="t-fuerte">Mejor solución hasta ahora</h2><p class="mono secundario" id="vivo-aptitud"></p></div>
    <div class="filas">
      <div class="fila">
        <div class="dato"><p class="dato__etiqueta">${icono("clock")}Tiempo total</p><p class="dato__valor" id="vivo-tiempo">—</p></div>
        <div class="dato"><p class="dato__etiqueta">${icono("coins")}Costo total</p><p class="dato__valor" id="vivo-costo">—</p></div>
      </div>
      <div class="fila">
        <div class="dato"><p class="dato__etiqueta">${icono("route")}Distancia total</p><p class="dato__valor" id="vivo-distancia">—</p></div>
        <div class="dato"><p class="dato__etiqueta">${icono("truck")}Camiones enviados</p><p class="dato__valor" id="vivo-camiones">—</p></div>
      </div>
    </div>
    <div class="aviso">
      ${icono("info")}
      <div class="aviso__textos">
        <p class="aviso__titulo">Deja esta pestaña abierta</p>
        <p class="aviso__mensaje">El avance llega en vivo. Al terminar verás las 3 mejores soluciones.</p>
      </div>
    </div>`;

  ctx.grafica.className = "grafica grafica--vivo vidrio capa-flotante";
  ctx.grafica.innerHTML = htmlPanelGrafica({ enVivo: true, pie: "generaciones · se dibuja una más cada vez que llega un evento", pieDerecha: "" });
  ctx.grafica.hidden = false;
  grafica = crearGraficaAptitud(ctx.grafica.querySelector("canvas"), { total, enVivo: true });
  if (e?.evolucion.length) {
    grafica.cargar(e.evolucion);
  }
  enlazarBotonEje(ctx.grafica, grafica);
  pintarFases();
  pintarProgreso();
  reloj = setInterval(pintarReloj, 1000);
  pintarReloj();
}

export function desmontar() {
  clearInterval(reloj);
  grafica?.destruir();
  grafica = null;
  ctx.grafica.hidden = true;
  ctx.grafica.innerHTML = "";
  ctx.indicacion.hidden = true;
  ctx = null;
}

export function refrescar() {}

function pintarReloj() {
  const e = estado.ejecucion;
  if (!ctx || !e) return;
  const transcurrido = Date.now() - e.inicio;
  const p = e.progreso;
  const total = p?.total_generaciones || estado.escenario.genetic_algorithm.generations;
  ctx.izq.querySelector("#subtitulo-ejecucion").textContent =
    `Generación ${fmtNumero(p?.generacion || 0)} de ${fmtNumero(total)} · ${fmtTranscurrido(transcurrido)} transcurridos`;
  // Estimación simple por lo transcurrido: (tiempo / generaciones hechas) × generaciones que faltan.
  const restante = p?.generacion ? (transcurrido / p.generacion) * (p.total_generaciones - p.generacion) : null;
  ctx.izq.querySelector("#restante").textContent = restante === null ? "" : `≈ ${fmtTranscurrido(restante)} restantes`;
}

function pintarFases() {
  const e = estado.ejecucion;
  if (!ctx || !e) return;
  const actual = FASES.findIndex(([id]) => id === e.fase);
  ctx.izq.querySelector("#fases").innerHTML = FASES.map(([id, nombre], i) => {
    const fallida = e.fallo === id;
    const clase = fallida ? "fase--fallida" : i < actual ? "fase--hecha" : i === actual ? "fase--actual" : "";
    const marca = fallida ? icono("circle-x") : i < actual ? icono("check") : i === actual ? icono("loader", "icono icono-gira") : i + 1;
    const p = e.progreso;
    const enCurso = id === "optimizando" && p ? `gen. ${fmtNumero(p.generacion)} / ${fmtNumero(p.total_generaciones)}` : "en curso";
    const texto = fallida ? "falló" : i < actual ? "listo" : i === actual ? enCurso : "pendiente";
    return `<li class="fase ${clase}" ${i === actual ? 'aria-current="step"' : ""}>
      <span class="fase__estado" aria-hidden="true">${marca}</span><span class="fase__nombre">${nombre}</span>
      <span class="mono secundario">${texto}</span></li>`;
  }).join("");
}

function pintarProgreso() {
  const e = estado.ejecucion;
  if (!ctx || !e) return;
  const total = e.progreso?.total_generaciones || estado.escenario.genetic_algorithm.generations;
  const actual = e.progreso?.generacion || 0;
  const fraccion = total ? actual / total : 0;
  ctx.izq.querySelector("#porcentaje").textContent = `${Math.round(fraccion * 100)} %`;
  ctx.izq.querySelector("#avance").style.transform = `scaleX(${fraccion})`;
  const barra = ctx.izq.querySelector("#barra-progreso");
  barra.setAttribute("aria-valuemax", total);
  barra.setAttribute("aria-valuenow", actual);
  const p = e.progreso;
  if (p) {
    ctx.izq.querySelector("#vivo-tiempo").textContent = p.tiempo_min == null ? "—" : fmtDuracion(p.tiempo_min);
    ctx.izq.querySelector("#vivo-costo").textContent = p.costo_mxn == null ? "—" : fmtDinero(p.costo_mxn);
    ctx.izq.querySelector("#vivo-distancia").textContent = p.distancia_km == null ? "—" : fmtKm(p.distancia_km);
    ctx.izq.querySelector("#vivo-aptitud").textContent = `aptitud ${fmtAptitud(p.aptitud_mejor)}`;
    ctx.izq.querySelector("#vivo-camiones").textContent = p.camiones_enviados == null ? "—" : `${p.camiones_enviados} de ${estado.escenario.vehicles.length}`;
    const pie = ctx.grafica.querySelector("#grafica-pie-derecha");
    if (pie) pie.textContent = `gen. ${fmtNumero(p.generacion)}`;
  }
}
