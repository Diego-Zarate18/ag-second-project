// Configuración de la interfaz: proveedor de mapa, rutas de la API y valores típicos por tipo de camión.
export const CONFIG = {
  api: {
    base: "/api",
  },
  mapa: {
    // Esri «Light Gray Canvas»: gris claro y con poco ruido, deja que destaquen las rutas lima y negras
    // del diseño, y no pide llave de API. (CARTO Positron ahora exige llave y dibuja «API KEY REQUIRED».)
    tiles: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    subdominios: "",
    atribucion: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
    zoomMaximo: 19,
    // Esri no tiene teselas más allá del zoom 16: de ahí en adelante se amplían las de ese nivel.
    zoomNativoMaximo: 16,
    // Vista inicial antes de tener escenario: centro de Suchiapa.
    centro: [16.6244, -93.1031],
    zoom: 14,
  },
  // Valores típicos al elegir «Tipo» en la flota (grafo: data_contract.inputs.vehicles.example).
  tiposCamion: {
    compacto: { capacity_kg: 5000, fuel_empty_l_km: 0.30, fuel_increase_l_km_per_kg: 0.00003, fixed_dispatch_cost_mxn: 900, crew_cost_per_hour_mxn: 225 },
    mediano: { capacity_kg: 8000, fuel_empty_l_km: 0.38, fuel_increase_l_km_per_kg: 0.00003, fixed_dispatch_cost_mxn: 1200, crew_cost_per_hour_mxn: 260 },
    grande: { capacity_kg: 12000, fuel_empty_l_km: 0.45, fuel_increase_l_km_per_kg: 0.00003, fixed_dispatch_cost_mxn: 1600, crew_cost_per_hour_mxn: 300 },
  },
  // Parámetros del algoritmo que el diseño muestra pero que no son parte del escenario (contrato §1):
  // los fija el algoritmo (grafo: genetic_algorithm). Se muestran solo como referencia.
  algoritmoFijo: { tamanoTorneo: 3, penalizacion: 10 },
  // Límites de la interfaz para evitar ejecuciones absurdas; no vienen del grafo. El mínimo de la
  // población es el tamaño de torneo: con menos, el torneo de 3 no se puede hacer (Tarea 04, C4).
  // Máximos (ronda 1, R4): 1,000 × 2,000 = 2 millones de evaluaciones tardó 253 s (≈126 s por millón,
  // ejemplo de 35 puntos) y 200 × 900 tardó 42 s en la demo de 40 puntos y 10 camiones (≈233 s por
  // millón: crece con el escenario). La meta orientativa (Tarea 02) es ≈2 min; 500 × 1,000 = 500,000
  // evaluaciones tardó 57 s en la demo de 40 puntos y 10 camiones (modo real; ai/handoff/reporte.md).
  limitesAlgoritmo: { poblacionMax: 500, generacionesMax: 1000 },
  esperaValidarMs: 300,
};

// Rango de cada campo numérico, en las unidades que ve el usuario (ronda 1, R6). Supuestos de sentido
// común para atrapar errores de captura (un cero de más); no son datos oficiales ni salen del grafo.
// Se cambian solo aquí. `texto` abre el mensaje de error; `decimales` fija cómo se escribe el valor.
export const LIMITES_VALORES = {
  basura: { min: 1, max: 30000, unidad: "kg", texto: "La basura debe estar" },
  capacidad: { min: 1000, max: 30000, unidad: "kg", texto: "La capacidad debe estar" },
  costoFijo: { min: 0, max: 20000, unidad: "MXN", texto: "El costo fijo debe estar" },
  tripulacion: { min: 0, max: 2000, unidad: "MXN/h", texto: "La tripulación debe estar" },
  consumoVacio: { min: 0.05, max: 2, unidad: "L/km", texto: "El consumo en vacío debe estar" },
  consumoTonelada: { min: 0, max: 0.5, unidad: "L/km", texto: "El consumo extra debe estar" },
  intervalo: { min: 1, max: 120, unidad: "min", texto: "El intervalo debe estar", entero: true },
  factorTrafico: { min: 1, max: 3, unidad: "", texto: "El factor debe estar", decimales: 2 }, // 1.00 es el mínimo del contrato
  diesel: { min: 1, max: 100, unidad: "MXN/L", texto: "El precio del diésel debe estar", decimales: 2 },
  servicioFijo: { min: 0, max: 120, unidad: "min", texto: "El servicio fijo debe estar" },
  servicioKg: { min: 0, max: 0.1, unidad: "min/kg", texto: "El servicio por kg debe estar" },
  poblacion: { min: CONFIG.algoritmoFijo.tamanoTorneo, max: CONFIG.limitesAlgoritmo.poblacionMax, unidad: "", texto: "La población debe estar", entero: true },
  generaciones: { min: 1, max: CONFIG.limitesAlgoritmo.generacionesMax, unidad: "", texto: "Las generaciones deben estar", entero: true },
};

// Ancho de los paneles laterales (px): el de hoy al iniciar y los límites al arrastrar su borde.
export const PANEL_ANCHO_INICIAL = 420;
export const PANEL_ANCHO_MIN = 320;
export const PANEL_ANCHO_MAX = 560;

// Velocidades del recorrido animado de los camiones: cuántos segundos dura en pantalla toda la jornada
// (de la primera salida al último regreso). Son valores de presentación, no datos: no cambian el reloj.
export const VELOCIDADES_ANIMACION = {
  lenta: { nombre: "Lenta", segundos: 80 },
  normal: { nombre: "Normal", segundos: 40 },
  rapida: { nombre: "Rápida", segundos: 20 },
};
export const VELOCIDAD_ANIMACION_INICIAL = "normal";
// Tramo de acceso (Tarea 09, TD-23): recta del marcador del depósito a la calle donde Valhalla empieza
// la ruta. Se dibuja solo si esa calle queda a más de estos metros (por debajo no se distingue).
export const DISTANCIA_ACCESO_MIN_M = 10;
// Tarea 10, Parte C: en el recorrido, el camión cruza el acceso de una parada (calle ↔ marcador) en esta
// fracción de su servicio al llegar y otra al irse. Valor de presentación: no suma minutos ni detiene el reloj.
export const ACCESO_PARADA_ANIMACION = 0.2;
// Tarea 10, Parte E: el ID de cada punto (P07) se ve junto al marcador desde este zoom; por debajo se
// encima con 42 puntos repartidos entre Tuxtla y Chiapa de Corzo y se oculta (sigue en el tooltip).
export const ZOOM_ETIQUETAS = 12;
// Por encima de estos metros entre el depósito y su calle, Resultados avisa (no bloquea). Es la misma
// constante que DISTANCIA_AVISO_DEPOSITO_M de backend/siruga/api/ejecuciones.py: cambia las dos.
export const DISTANCIA_AVISO_DEPOSITO_M = 100;
// En el recorrido animado el camión cruza el tramo de acceso con el reloj detenido (0 min): cada salida
// o regreso con acceso toma esta fracción de la animación (0.015 × 40 s ≈ 0.6 s), y entre todos como
// máximo `maximoTotal`. Valores de presentación, no datos.
export const ACCESO_ANIMACION = { fraccion: 0.015, maximoTotal: 0.25 };
// Gráfica de aptitud: como máximo se dibujan estas generaciones (reales, repartidas por igual, siempre
// con la primera y la última; plugin «decimation» de Chart.js, algoritmo lttb). Valor de presentación:
// con más, las curvas se amontonan en una banda gruesa (ronda 1, R11). Los datos completos no cambian.
export const PUNTOS_MAX_GRAFICA = 150;
// Las gráficas se descargan a 3× su tamaño en pantalla para que el PNG se vea nítido.
export const ESCALA_DESCARGA_PNG = 3;
// Tarea 11, B: las calles de OpenStreetMap (frontend/datos/calles_suchiapa.geojson) se ven desde este zoom.
export const ZOOM_CALLES = 14;
// Por encima de estos metros entre un punto (o el depósito) y la calle más cercana de esa red, el escenario
// avisa; no bloquea. Es una estimación: la red de Valhalla no es exactamente esta.
export const DISTANCIA_AVISO_PUNTO_M = 100;
