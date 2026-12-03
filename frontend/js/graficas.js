// Gráficas con Chart.js: aptitud por generación, barras para comparar soluciones y descarga en PNG.
import { ESCALA_DESCARGA_PNG, PUNTOS_MAX_GRAFICA } from "../config.js";
import { ampliarRango, puntosDe, rangoEjeY, valorEnGeneracion } from "./ejes.js";
import { estado, guardarSesion } from "./estado.js";
import { fmtAptitud, fmtNumero, icono } from "./util.js";

const TINTA = "#0f0f0f";
const TENUE = "#808080";
const LIMA = "#c7ff2e";
const SECUNDARIO = "#4d4d4d";
const GRIS_PROMEDIO = "#6b6b6b"; // --ruta-gris: 5.3:1 sobre blanco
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

// Proporciones del eje (con el hueco entre las bandas): 64 % / 10 % / 16 % del área (Figma 67:649).
const PESOS_PARTIDO = { y: 64, yHueco: 10, yPeor: 16 };

// Marcas del eje x en vivo: 100 como en el diseño (500 generaciones); con más, cada 200 o 500; con pocas, 20 o 10.
const pasoEje = (total) => (total > 1000 ? 500 : total > 500 ? 200 : total > 100 ? 100 : total > 50 ? 20 : 10);
// En vivo, cada `pasoEje` hasta el total; en Resultados, 0, la mitad y el total (como antes).
function marcasEje(total, enVivo) {
  if (!enVivo) return [0, total / 2, total];
  const marcas = [];
  for (let v = 0; v <= total; v += pasoEje(total)) marcas.push(v);
  return marcas;
}

// Eje vertical «desde 0»: de 0 a 0.6; crece si la mejor pasa de 0.6.
const EJE_DESDE_CERO = 0.6;
const decimas = (x) => Math.round(x * 10) / 10;
const centesimas = (x) => Math.round(x * 100) / 100;
// 3 marcas en el eje y, como Figma (R0.4): abajo, en medio y arriba. Acercado con 2 decimales, desde 0 con 1.
const marcasY = (min, max, desdeCero) => [min, desdeCero ? decimas((min + max) / 2) : centesimas((min + max) / 2), max];

export function crearGraficaAptitud(lienzo, { total, enVivo = false }) {
  // Curva "monotone": pasa por cada generación dibujada y entre dos no sube ni baja más allá de ellas.
  // Se distinguen por grosor y trazo, no solo por tono (Tarea 05, A2); `order` menor se dibuja encima.
  const serie = (label, color, ancho, guiones, order) => ({
    label, data: [], borderColor: color, backgroundColor: color, borderWidth: ancho, borderDash: guiones, order,
    yAxisID: "y", borderJoinStyle: "round", borderCapStyle: "round", cubicInterpolationMode: "monotone",
    pointRadius: 0, pointHoverRadius: 3, fill: false,
  });
  // Datos completos de cada serie (mejor, promedio, peor); Chart.js dibuja como máximo PUNTOS_MAX_GRAFICA.
  let completos = [[], [], []];
  let evolucion = [];
  let desdeCero = false;
  const etiquetaBase = lienzo.getAttribute("aria-label");
  let partido = false; // eje partido: la peor va en su propia banda, con otra escala
  let rangoVivo = null; // eje acercado en vivo: solo se amplía (R1.1)
  let cambiosEje = 0; // cuántas veces cambió el rango en vivo (R1.7)
  const grafica = new Chart(lienzo, {
    type: "line",
    data: {
      labels: [],
      // Mejor queda en el índice 0 (marcaActual lo usa).
      datasets: [
        // Peor sin extremos redondeados: alargarían cada guion y taparían los huecos de [3, 2].
        serie("Mejor", TINTA, 2.5, [], 0), serie("Promedio", GRIS_PROMEDIO, 1.5, [], 1),
        { ...serie("Peor", TENUE, 1.5, [3, 2], 2), borderCapStyle: "butt" },
      ],
    },
    options: {
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      parsing: false,
      normalized: true,
      layout: { padding: { top: 8, right: 6 } }, // el punto de la generación actual no se corta (R1.5)
      // Con el cursor en cualquier lugar: la generación más cercana en x, con sus tres valores.
      interaction: { mode: "index", intersect: false, axis: "x" },
      plugins: {
        decimation: { enabled: true, algorithm: "lttb", samples: PUNTOS_MAX_GRAFICA, threshold: PUNTOS_MAX_GRAFICA },
        // Solo para el PNG: cada muestra es un trazo con el grosor y el trazo de su línea (A3).
        legend: {
          display: false,
          labels: {
            color: SECUNDARIO, font: { family: "Geist", size: 11 }, usePointStyle: true, pointStyle: "line", pointStyleWidth: 24,
          },
        },
        tooltip: {
          ...CUADRO,
          callbacks: {
            title: (items) => `Generación ${fmtNumero(items[0].parsed.x)}`,
            // lttb elige generaciones distintas en cada serie: el valor se lee de la generación del título, no del punto.
            label: (item) => {
              const generacion = item.chart.data.datasets[0].data[item.dataIndex].x; // la del título (Mejor)
              return `${item.dataset.label}: ${fmtAptitud(valorEnGeneracion(evolucion, generacion, item.dataset.label.toLowerCase()))}`;
            },
          },
        },
        marcaActual: { activa: enVivo },
      },
      scales: {
        x: {
          // R8: un margen de 1 % a la derecha deja la última generación dentro del área (antes caía justo en
          // su borde: el cuadro solo responde dentro del área y la 500 ocupaba menos de 1 px).
          type: "linear", min: 0, max: total * 1.01,
          grid: { display: false, drawTicks: false }, // sin la marca de 8 px bajo el área: más alto para las curvas (R0.4)
          border: { display: false },
          ticks: { color: SECUNDARIO, font: MONO, maxRotation: 0, padding: 2 },
          // Marcas fijas (el máximo del eje lleva el margen de R8, no debe salir como marca).
          afterBuildTicks: (eje) => { eje.ticks = marcasEje(total, enVivo).map((value) => ({ value })); },
          // Sin título: el pie ya dice «500 generaciones» o «gen. 548» (R0.4).
        },
        yPeor: {
          stack: "aptitud", stackWeight: 0, min: 0, max: 0.02,
          grid: { color: "rgba(15, 15, 15, 0.08)" }, border: { display: false },
          ticks: { color: SECUNDARIO, font: MONO, autoSkip: false, callback: (v) => v.toFixed(2) }, // sin autoSkip: la banda es baja y Chart.js ocultaría una de las dos marcas
          afterBuildTicks: (eje) => { eje.ticks = [eje.min, eje.max].map((value) => ({ value })); },
          afterFit: (eje) => { if (partido) eje.width = 52; },
        },
        // Hueco entre las bandas: un eje apilado sin marcas ni guías.
        yHueco: { stack: "aptitud", stackWeight: 0, min: 0, max: 1, grid: { display: false }, border: { display: false }, ticks: { display: false }, afterBuildTicks: (eje) => { eje.ticks = []; }, afterFit: (eje) => { if (partido) eje.width = 52; } },
        // Chart.js apila de abajo hacia arriba en el orden en que se declaran: y (Mejor y Promedio) queda arriba.
        y: {
          min: 0, max: EJE_DESDE_CERO,
          grid: { color: "rgba(15, 15, 15, 0.08)" },
          border: { display: false },
          stack: "aptitud", stackWeight: 100,
          ticks: { color: SECUNDARIO, font: MONO, callback: (v) => v.toFixed(desdeCero ? 1 : 2) },
          afterBuildTicks: (eje) => { eje.ticks = marcasY(eje.min, eje.max, desdeCero).map((value) => ({ value })); },
          afterFit: (eje) => { if (partido) eje.width = 52; }, // las bandas comparten el ancho de las etiquetas; un solo eje queda como antes
          title: tituloEje("Aptitud"), // una línea; «más alto es mejor» va en el aria-label del lienzo (R0.4)
        },
      },
    },
    // Dibujada en el canvas: sale igual en vivo, en Resultados y en el PNG.
    plugins: [marcaActual, {
      id: "etiquetaPeor",
      afterDatasetsDraw(g) {
        if (!partido) return;
        const { ctx, chartArea, scales } = g;
        ctx.save();
        ctx.font = "400 12px 'Geist Mono'";
        ctx.fillStyle = SECUNDARIO;
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        // En el hueco, sobre la banda: no tapa la línea ni las marcas; algo a la derecha para no chocar con la caída inicial del Promedio.
        ctx.fillText("Peor · otra escala", chartArea.left + 0.12 * (chartArea.right - chartArea.left), scales.yPeor.top - 2);
        ctx.restore();
      },
    }],
  });

  // Acercado (Resultados: rangoEjeY; en vivo: el rango que solo se amplía) o de 0 a 0.6, que crece si la mejor pasa de 0.6.
  // Partido: Mejor y Promedio en `y`, la Peor en `yPeor`; si no, las tres en `y` y las otras dos escalas no ocupan lugar.
  function aplicarEje() {
    const { y, yHueco, yPeor } = grafica.options.scales;
    const mejor = Math.max(0, ...evolucion.map((g) => g.mejor));
    let bajo = null;
    if (desdeCero) Object.assign(y, { min: 0, max: Math.max(EJE_DESDE_CERO, Math.ceil(mejor * 10) / 10) });
    else {
      const { min, max, peor } = enVivo ? (rangoVivo ?? { min: 0, max: EJE_DESDE_CERO }) : rangoEjeY(evolucion);
      Object.assign(y, { min, max });
      bajo = peor ?? null;
    }
    partido = Boolean(bajo);
    const nota = lienzo.parentElement.parentElement.querySelector("#nota-eje");
    // Reemplaza, no suma: el pie está lleno. «Eje partido · escalas distintas» no cabe (se salía 44 px a 440 px de tarjeta), va en el title.
    if (nota) { nota.textContent = partido ? " · Eje partido" : " · Eje acercado"; nota.title = partido ? "Eje partido · escalas distintas" : ""; }
    if (partido) Object.assign(yPeor, { min: bajo.min, max: bajo.max });
    const pesos = partido ? PESOS_PARTIDO : { y: 100, yHueco: 0, yPeor: 0 };
    y.stackWeight = pesos.y; yHueco.stackWeight = pesos.yHueco; yPeor.stackWeight = pesos.yPeor;
    yHueco.display = yPeor.display = partido;
    grafica.data.datasets[2].yAxisID = partido ? "yPeor" : "y";
    lienzo.setAttribute("aria-label", partido ? `${etiquetaBase}; la peor aptitud se muestra en una banda aparte con otra escala` : etiquetaBase);
  }

  // El plugin de diezmado reemplaza `data` por los puntos dibujados: se le vuelven a dar los completos.
  function dibujar() {
    grafica.data.datasets.forEach((d, i) => { d.data = completos[i]; });
    grafica.update("none");
  }

  return {
    /** Añade una generación sin animar (contrato: un evento progreso por generación). */
    agregar(generacion, mejor, promedio, peor) {
      [mejor, promedio, peor].forEach((y, i) => completos[i].push({ x: generacion, y }));
      evolucion.push({ generacion, mejor, promedio, peor });
      const nuevo = ampliarRango(rangoVivo, evolucion, total);
      const cambio = nuevo !== rangoVivo;
      if (cambio) cambiosEje++;
      rangoVivo = nuevo;
      if (desdeCero ? mejor > grafica.options.scales.y.max : cambio) aplicarEje();
    },
    dibujar,
    cargar(datos) {
      evolucion = [...datos]; // copia: en vivo, la vista también agrega a su propio arreglo
      completos = puntosDe(evolucion);
      if (enVivo) rangoVivo = ampliarRango(null, evolucion, total);
      aplicarEje();
      dibujar();
    },
    /** Alterna entre el eje acercado y el de 0 a 0.6 (mismo estado en vivo y en Resultados). */
    verDesdeCero(valor) {
      desdeCero = valor;
      aplicarEje();
      dibujar();
    },
    /** Para medir (R1.7): cuántas veces cambió el rango del eje en vivo y cuál es. */
    ejeVivo: () => ({ cambios: cambiosEje, ...rangoVivo }),
    descargar() {
      // El PNG sale como se ve, con la nota si el eje está acercado (A5).
      descargarPng(grafica, desdeCero ? "Evolución de aptitud" : partido ? "Evolución de aptitud · Eje partido" : "Evolución de aptitud · Eje acercado", "siruga-evolucion-aptitud.png");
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
  grafica.setActiveElements([]); // sin los puntos del cursor en el PNG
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

/** «Ver desde 0» / «Ver acercado» y la nota «Eje acercado» (R0.3, R1.2): el mismo estado en vivo y en Resultados. */
export function enlazarBotonEje(raiz, grafica) {
  const boton = raiz.querySelector("#eje-desde-cero");
  const aplicar = () => {
    boton.textContent = estado.ejeDesdeCero ? "Ver acercado" : "Ver desde 0";
    raiz.querySelector("#nota-eje").hidden = estado.ejeDesdeCero;
    grafica.verDesdeCero(estado.ejeDesdeCero);
  };
  boton.addEventListener("click", () => {
    estado.ejeDesdeCero = !estado.ejeDesdeCero;
    guardarSesion();
    aplicar();
  });
  aplicar();
}

/**
 * Panel de la gráfica: cabecera con leyenda, lienzo y pie. «Ver desde 0» va en la cabecera en vivo y en el
 * pie en Resultados, donde no cabe junto a la descarga (R0.3). El botón de descarga solo aparece al terminar.
 */
export function htmlPanelGrafica({ enVivo, pie, pieDerecha = "" }) {
  const botonEje = '<button class="boton boton--texto" type="button" id="eje-desde-cero">Ver desde 0</button>';
  return `
    <div class="grafica__cabecera">
      <h2 class="t-seccion" id="titulo-grafica">Evolución de aptitud</h2>
      ${enVivo ? botonEje : ""}
      <div class="grafica__acciones">
        <div class="grafica__leyenda" aria-hidden="true">
          <span><i class="muestra"></i>Mejor</span>
          <span><i class="muestra muestra--promedio"></i>Promedio</span>
          <span><i class="muestra muestra--peor"></i>Peor</span>
        </div>
        ${enVivo ? "" : htmlBotonDescargar("la gráfica de evolución de aptitud", 'id="descargar-aptitud"')}
      </div>
    </div>
    <div class="grafica__lienzo"><canvas role="img" aria-label="Aptitud mejor, promedio y peor por generación${enVivo ? ", en vivo" : ""}; más alto es mejor"></canvas></div>
    <div class="grafica__pie"><span>${pie}<span class="grafica__nota" id="nota-eje"> · Eje acercado</span></span><span class="grafica__pie-derecha"><span class="mono" id="grafica-pie-derecha">${pieDerecha}</span>${enVivo ? "" : botonEje}</span></div>`;
}
