// Gráficas con Chart.js: aptitud por generación, barras para comparar soluciones y descarga en PNG.
import { ESCALA_DESCARGA_PNG } from "../config.js";
import { fmtAptitud, fmtNumero, icono } from "./util.js";

const TINTA = "#0f0f0f";
const TENUE = "#808080";
const LIMA = "#c7ff2e";
const SECUNDARIO = "#4d4d4d";
const SOPORTE = "#e8e8e3";
const BLANCO = "#ffffff";
const MONO = { family: "Geist Mono", size: 10 };

const tituloEje = (texto) => ({ display: true, text: texto, color: SECUNDARIO, font: { family: "Geist", size: 11, weight: "500" }, padding: 2 });

// Cuadro al pasar el cursor (mismo estilo que el tooltip de los puntos del mapa).
const CUADRO = {
  backgroundColor: TINTA, titleColor: BLANCO, bodyColor: "rgba(255, 255, 255, 0.85)",
  titleFont: { family: "Geist", size: 12, weight: "600" }, bodyFont: { family: "Geist Mono", size: 11 },
  padding: 10, cornerRadius: 10, displayColors: false, caretSize: 0,
};

// Punto lima en la última generación y línea vertical punteada (diseño 04).
const marcaActual = {
  id: "marcaActual",
  afterDatasetsDraw(grafica, _args, opciones) {
    if (!opciones.activa) return;
    const meta = grafica.getDatasetMeta(0);
    const ultimo = meta.data[meta.data.length - 1];
    if (!ultimo) return;
    const { ctx, chartArea } = grafica;
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = TENUE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ultimo.x, chartArea.top);
    ctx.lineTo(ultimo.x, chartArea.bottom);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = LIMA;
    ctx.strokeStyle = TINTA;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ultimo.x, ultimo.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  },
};

export function crearGraficaAptitud(lienzo, { total, enVivo = false }) {
  const serie = (label, color, ancho, guiones) => ({
    label, data: [], borderColor: color, backgroundColor: color, borderWidth: ancho, borderDash: guiones,
    pointRadius: 0, pointHoverRadius: 3, tension: 0.2, fill: false,
  });
  const ejeY = enVivo ? { max: 0.6, stepSize: 0.2 } : { max: 0.6, stepSize: 0.3 };
  const grafica = new Chart(lienzo, {
    type: "line",
    data: {
      labels: [],
      datasets: [serie("Mejor", TINTA, 2), serie("Promedio", TENUE, 1.5), serie("Peor", TENUE, 1, [3, 3])],
    },
    options: {
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      parsing: false,
      normalized: true,
      // Con el cursor en cualquier lugar: la generación más cercana en x, con sus tres valores.
      interaction: { mode: "index", intersect: false, axis: "x" },
      plugins: {
        legend: { display: false, labels: { color: SECUNDARIO, font: { family: "Geist", size: 11 }, boxWidth: 16, boxHeight: 2 } },
        tooltip: {
          ...CUADRO,
          callbacks: {
            title: (items) => `Generación ${fmtNumero(items[0].parsed.x)}`,
            label: (item) => `${item.dataset.label}: ${fmtAptitud(item.parsed.y)}`,
          },
        },
        marcaActual: { activa: enVivo },
      },
      scales: {
        x: {
          type: "linear", min: 0, max: total,
          grid: { display: false },
          border: { display: false },
          ticks: { stepSize: enVivo ? 100 : total / 2, color: SECUNDARIO, font: MONO, maxRotation: 0 },
          title: tituloEje("Generación"),
        },
        y: {
          min: 0, max: ejeY.max,
          grid: { color: "rgba(15, 15, 15, 0.08)" },
          border: { display: false },
          ticks: { stepSize: ejeY.stepSize, color: SECUNDARIO, font: MONO, callback: (v) => v.toFixed(1) },
          title: tituloEje(["Aptitud", "(más alto es mejor)"]), // en dos líneas para que quepa en la altura
        },
      },
    },
    plugins: [marcaActual],
  });

  function ajustarMaximo(valor) {
    if (valor > grafica.options.scales.y.max) grafica.options.scales.y.max = Math.ceil(valor * 10) / 10;
  }

  return {
    /** Añade una generación sin animar (contrato: un evento progreso por generación). */
    agregar(generacion, mejor, promedio, peor) {
      const [m, p, w] = grafica.data.datasets;
      m.data.push({ x: generacion, y: mejor });
      p.data.push({ x: generacion, y: promedio });
      w.data.push({ x: generacion, y: peor });
      ajustarMaximo(mejor);
    },
    dibujar() {
      grafica.update("none");
    },
    cargar(evolucion) {
      const [m, p, w] = grafica.data.datasets;
      m.data = evolucion.map((g) => ({ x: g.generacion, y: g.mejor }));
      p.data = evolucion.map((g) => ({ x: g.generacion, y: g.promedio }));
      w.data = evolucion.map((g) => ({ x: g.generacion, y: g.peor }));
      ajustarMaximo(Math.max(0, ...evolucion.map((g) => g.mejor)));
      grafica.update("none");
    },
    descargar() {
      descargarPng(grafica, "Evolución de aptitud", "siruga-evolucion-aptitud.png");
    },
    destruir() {
      grafica.destroy();
    },
  };
}

// Valor escrito sobre cada barra: el dato se lee directo, no solo por la altura o el color.
const valorEncima = {
  id: "valorEncima",
  afterDatasetsDraw(grafica, _args, opciones) {
    const { ctx } = grafica;
    const datos = grafica.data.datasets[0].data;
    ctx.save();
    ctx.font = "500 10px 'Geist Mono'";
    ctx.fillStyle = TINTA;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    grafica.getDatasetMeta(0).data.forEach((barra, i) => ctx.fillText(opciones.formato(datos[i]), barra.x, barra.y - 4));
    ctx.restore();
  },
};

/**
 * Barras de una variable por solución. `resaltada` es la solución que se ve en el mapa: lima, como su
 * pestaña elegida; las demás, en el gris claro de las pestañas sin elegir.
 */
export function crearGraficaBarras(lienzo, { etiquetas, valores, resaltada, ejeY, formato }) {
  const grafica = new Chart(lienzo, {
    type: "bar",
    data: {
      labels: etiquetas,
      datasets: [{
        data: valores,
        backgroundColor: valores.map((_, i) => (i === resaltada ? LIMA : SOPORTE)),
        borderColor: TINTA, borderWidth: 1.5, borderRadius: 6, borderSkipped: "bottom", maxBarThickness: 56,
      }],
    },
    options: {
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: { ...CUADRO, callbacks: { label: (item) => formato(item.parsed.y) } },
        valorEncima: { formato },
      },
      scales: {
        x: {
          grid: { display: false }, border: { color: "rgba(15, 15, 15, 0.14)" },
          ticks: { color: TINTA, font: { family: "Geist", size: 10, weight: "600" }, maxRotation: 0, autoSkip: false },
        },
        y: {
          beginAtZero: true, grace: "14%", // desde cero para no exagerar diferencias; el margen deja lugar al valor
          grid: { color: "rgba(15, 15, 15, 0.08)" }, border: { display: false },
          ticks: { color: SECUNDARIO, font: MONO, maxTicksLimit: 4 },
          title: tituloEje(ejeY),
        },
      },
    },
    plugins: [valorEncima],
  });
  return {
    descargar: (titulo, archivo) => descargarPng(grafica, titulo, archivo),
    destruir: () => grafica.destroy(),
  };
}

/**
 * Guarda la gráfica como PNG con el propio <canvas>: la vuelve a dibujar a ESCALA_DESCARGA_PNG, sobre
 * fondo blanco sólido, con su título y, si tiene varias series, su leyenda.
 */
function descargarPng(grafica, titulo, archivo) {
  const escala = ESCALA_DESCARGA_PNG;
  const proporcion = grafica.options.devicePixelRatio;
  const leyenda = grafica.options.plugins.legend;
  grafica.options.devicePixelRatio = escala;
  leyenda.display = grafica.data.datasets.length > 1;
  grafica.tooltip?.setActiveElements([], { x: 0, y: 0 });
  grafica.resize();
  grafica.update("none");
  const fuente = grafica.canvas;
  const margen = 20 * escala;
  const alturaTitulo = 28 * escala;
  const salida = document.createElement("canvas");
  salida.width = fuente.width + 2 * margen;
  salida.height = fuente.height + alturaTitulo + 2 * margen;
  const ctx = salida.getContext("2d");
  ctx.fillStyle = BLANCO;
  ctx.fillRect(0, 0, salida.width, salida.height);
  ctx.fillStyle = TINTA;
  ctx.font = `600 ${16 * escala}px Geist`;
  ctx.textBaseline = "top";
  ctx.fillText(titulo, margen, margen);
  ctx.drawImage(fuente, margen, margen + alturaTitulo);
  grafica.options.devicePixelRatio = proporcion;
  leyenda.display = false;
  grafica.resize();
  grafica.update("none");
  salida.toBlob((blob) => {
    const enlace = document.createElement("a");
    enlace.href = URL.createObjectURL(blob);
    enlace.download = archivo;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  }, "image/png");
}

/** Botón «Descargar» de una gráfica: solo ícono, con nombre accesible. */
export const htmlBotonDescargar = (nombre, atributos = "") =>
  `<button class="boton boton--fantasma boton--icono" type="button" ${atributos} aria-label="Descargar ${nombre} como imagen PNG" title="Descargar PNG">${icono("download")}</button>`;

/** Panel de la gráfica: cabecera con leyenda, lienzo y pie. El botón de descarga solo aparece al terminar. */
export function htmlPanelGrafica({ enVivo, pie, pieDerecha = "" }) {
  return `
    <div class="grafica__cabecera">
      <h2 class="t-seccion" id="titulo-grafica">Evolución de aptitud</h2>
      <div class="grafica__acciones">
        <div class="grafica__leyenda" aria-hidden="true">
          <span><i class="muestra"></i>Mejor</span>
          <span><i class="muestra muestra--promedio"></i>Promedio</span>
          <span><i class="muestra muestra--peor"></i>Peor</span>
        </div>
        ${enVivo ? "" : htmlBotonDescargar("la gráfica de evolución de aptitud", 'id="descargar-aptitud"')}
      </div>
    </div>
    <div class="grafica__lienzo"><canvas role="img" aria-label="Aptitud mejor, promedio y peor por generación${enVivo ? ", en vivo" : ""}"></canvas></div>
    <div class="grafica__pie"><span>${pie}</span><span class="mono" id="grafica-pie-derecha">${pieDerecha}</span></div>`;
}
