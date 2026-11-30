// Vista 06 · Comparar soluciones: barras de tiempo, costo y distancia, y la tabla lado a lado como
// alternativa en texto (se resalta el mejor valor único por fila).
import { estado } from "../estado.js";
import { crearGraficaBarras, htmlBotonDescargar } from "../graficas.js";
import { abrirDialogo } from "./errores.js";
import { esc, fmtAptitud, fmtDinero, fmtDuracion, fmtKm, fmtNumero, horaDeMinutos, icono, minutosDeHora } from "../util.js";

const ultimoRegreso = (s) => Math.max(...s.camiones.map((c) => minutosDeHora(c.regreso)));

// [etiqueta, icono, valor, formato, mayorEsMejor]
const FILAS = [
  ["Aptitud", "dna", (s) => s.aptitud, fmtAptitud, true],
  ["Tiempo total", "clock", (s) => s.totales.tiempo_min, fmtDuracion, false],
  ["Costo", "coins", (s) => s.totales.costo_mxn, fmtDinero, false],
  ["Distancia", "route", (s) => s.totales.distancia_km, fmtKm, false],
  ["Camiones enviados", "truck", (s) => s.totales.camiones_enviados, (v) => String(v), false],
  ["Último regreso", "home", ultimoRegreso, horaDeMinutos, false],
];

// [clave, título, título del eje, valor, formato]
const GRAFICAS = [
  ["tiempo", "Tiempo total", "Tiempo (min)", (s) => s.totales.tiempo_min, (v) => `${fmtNumero(v)} min`],
  ["costo", "Costo total", "Costo (MXN)", (s) => s.totales.costo_mxn, fmtDinero],
  ["distancia", "Distancia total", "Distancia (km)", (s) => s.totales.distancia_km, fmtKm],
];

function htmlGraficas(soluciones) {
  return `<div class="comparar-graficas">${GRAFICAS.map(([clave, titulo, , valor, formato]) => {
    const descripcion = `${titulo} por solución: ${soluciones.map((s) => `Solución ${s.rango}, ${formato(valor(s))}`).join("; ")}.`;
    return `<figure class="comparar-grafica">
        <figcaption class="comparar-grafica__cabecera"><span class="t-seccion">${esc(titulo)}</span>
          ${htmlBotonDescargar(`la gráfica de ${titulo.toLowerCase()}`, `data-descargar="${clave}"`)}</figcaption>
        <div class="comparar-grafica__lienzo"><canvas data-grafica="${clave}" role="img" aria-label="${esc(descripcion)}"></canvas></div>
      </figure>`;
  }).join("")}</div>`;
}

/** Índice del mejor valor si es único; null si hay empate. */
function mejorUnico(valores, mayorEsMejor) {
  const objetivo = mayorEsMejor ? Math.max(...valores) : Math.min(...valores);
  const indices = valores.map((v, i) => (Math.abs(v - objetivo) < 1e-9 ? i : -1)).filter((i) => i >= 0);
  return indices.length === 1 ? indices[0] : null;
}

export function abrirComparar(elegir) {
  const soluciones = estado.resultado.soluciones;
  const sel = estado.solucion;
  const col = (i) => (i === sel ? ' class="col-sel"' : "");
  const cuerpo = FILAS.map(([etiqueta, nombreIcono, valor, formato, mayor]) => {
    const valores = soluciones.map(valor);
    const mejor = mejorUnico(valores, mayor);
    return `<tr>
      <th scope="row"><span class="indicador">${icono(nombreIcono)}${esc(etiqueta)}</span></th>
      ${valores.map((v, i) => `<td${col(i)}><span class="valor${i === mejor ? " mejor-valor" : ""}">${esc(formato(v))}</span>${i === mejor ? '<span class="solo-lectores"> (mejor)</span>' : ""}</td>`).join("")}
    </tr>`;
  }).join("");
  const acciones = soluciones.map((s, i) => `<td${col(i)}>
      <button class="boton ${i === sel ? "boton--primario" : "boton--secundario"}" type="button" data-ver="${i}" ${i === sel ? 'aria-current="true" data-autofoco' : ""}>
        ${i === sel ? `${icono("check")}En el mapa` : `${icono("arrow-right")}Ver en el mapa`}
      </button></td>`).join("");

  let graficas = {};
  // Se destruyen al terminar la salida del diálogo (la quita a los 250 ms).
  const destruir = () => setTimeout(() => Object.values(graficas).forEach((g) => g.destruir()), 250);
  const { cerrar, nodo } = abrirDialogo({
    rol: "dialog",
    clase: "dialogo--comparar",
    idTitulo: "titulo-comparar",
    idDescripcion: "desc-comparar",
    html: `
      <div class="dialogo__encabezado">
        <div class="dialogo__texto">
          <h2 class="t-pantalla" id="titulo-comparar">Comparar soluciones</h2>
          <p class="dialogo__descripcion" id="desc-comparar">Las ${soluciones.length} mejores soluciones con reparto distinto. En lima, la que ves en el mapa; en la tabla resaltamos el mejor valor de cada fila.</p>
        </div>
        <button class="boton boton--fantasma boton--icono" type="button" data-cerrar aria-label="Cerrar">${icono("x")}</button>
      </div>
      ${htmlGraficas(soluciones)}
      <table class="tabla-comparar">
        <caption class="solo-lectores">Indicadores por solución</caption>
        <thead><tr>
          <td></td>
          ${soluciones.map((s, i) => `<th scope="col"${col(i)}><span class="t-seccion">Solución ${s.rango}</span> ${s.rango === 1 ? '<span class="insignia-mejor">Mejor aptitud</span>' : ""}</th>`).join("")}
        </tr></thead>
        <tbody>${cuerpo}<tr><td></td>${acciones}</tr></tbody>
      </table>
      <p class="nota">${icono("info")}<span>Tiempo, costo, distancia, camiones y último regreso: menor es mejor. Aptitud: mayor es mejor. Si hay empate no se resalta.</span></p>`,
    alCerrar: destruir,
  });
  graficas = Object.fromEntries(GRAFICAS.map(([clave, , ejeY, valor, formato]) => [clave, crearGraficaBarras(
    nodo.querySelector(`[data-grafica="${clave}"]`),
    { etiquetas: soluciones.map((s) => `Solución ${s.rango}`), valores: soluciones.map(valor), resaltada: sel, ejeY, formato },
  )]));
  nodo.addEventListener("click", (e) => {
    const boton = e.target.closest("button");
    if (!boton) return;
    if ("cerrar" in boton.dataset) return cerrar();
    if (boton.dataset.descargar) {
      const [clave, titulo] = GRAFICAS.find(([c]) => c === boton.dataset.descargar);
      return graficas[clave].descargar(titulo, `siruga-comparacion-${clave}.png`);
    }
    if (boton.dataset.ver !== undefined) {
      const indice = Number(boton.dataset.ver);
      cerrar({ silencioso: true });
      destruir();
      elegir(indice);
    }
  });
}
