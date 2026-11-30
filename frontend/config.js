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
  limitesAlgoritmo: { poblacionMax: 1000, generacionesMax: 2000 },
  esperaValidarMs: 300,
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
// Las gráficas se descargan a 3× su tamaño en pantalla para que el PNG se vea nítido.
export const ESCALA_DESCARGA_PNG = 3;
