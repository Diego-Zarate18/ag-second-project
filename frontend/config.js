// Configuración de la interfaz: proveedor de mapa, rutas de la API y valores típicos por tipo de camión.
export const CONFIG = {
  api: {
    base: "/api",
  },
  mapa: {
    // CARTO Positron: claro y con poco ruido, deja que destaquen las rutas lima y negras del diseño.
    tiles: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
    subdominios: "abcd",
    atribucion: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    zoomMaximo: 19,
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
  esperaValidarMs: 300,
};
