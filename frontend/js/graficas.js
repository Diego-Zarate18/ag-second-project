// Gráfica de aptitud (mejor, promedio y peor por generación) con Chart.js.

const TINTA = "#0f0f0f";
const TENUE = "#808080";
const LIMA = "#c7ff2e";
const SECUNDARIO = "#4d4d4d";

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
  const serie = (color, ancho, guiones) => ({
    data: [], borderColor: color, borderWidth: ancho, borderDash: guiones, pointRadius: 0, tension: 0.2, fill: false,
  });
  const ejeY = enVivo ? { max: 0.6, stepSize: 0.2 } : { max: 0.6, stepSize: 0.3 };
  const grafica = new Chart(lienzo, {
    type: "line",
    data: {
      labels: [],
      datasets: [serie(TINTA, 2), serie(TENUE, 1.5), serie(TENUE, 1, [3, 3])],
    },
    options: {
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      parsing: false,
      normalized: true,
      events: [],
      plugins: { legend: { display: false }, tooltip: { enabled: false }, marcaActual: { activa: enVivo } },
      scales: {
        x: {
          type: "linear", min: 0, max: total,
          grid: { display: false },
          border: { display: false },
          ticks: { stepSize: enVivo ? 100 : total / 2, color: SECUNDARIO, font: { family: "Geist Mono", size: 10 }, maxRotation: 0 },
        },
        y: {
          min: 0, max: ejeY.max,
          grid: { color: "rgba(15, 15, 15, 0.08)" },
          border: { display: false },
          ticks: { stepSize: ejeY.stepSize, color: SECUNDARIO, font: { family: "Geist Mono", size: 10 }, callback: (v) => v.toFixed(1) },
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
    destruir() {
      grafica.destroy();
    },
  };
}

/** Panel de la gráfica: cabecera con leyenda, lienzo y pie. */
export function htmlPanelGrafica({ enVivo, pie, pieDerecha = "" }) {
  return `
    <div class="grafica__cabecera">
      <h2 class="t-seccion" id="titulo-grafica">Evolución de aptitud</h2>
      <div class="grafica__leyenda" aria-hidden="true">
        <span><i class="muestra"></i>Mejor</span>
        <span><i class="muestra muestra--promedio"></i>Promedio</span>
        <span><i class="muestra muestra--peor"></i>Peor</span>
      </div>
    </div>
    <div class="grafica__lienzo"><canvas role="img" aria-label="Aptitud mejor, promedio y peor por generación${enVivo ? ", en vivo" : ""}"></canvas></div>
    <div class="grafica__pie"><span>${pie}</span><span class="mono" id="grafica-pie-derecha">${pieDerecha}</span></div>`;
}
