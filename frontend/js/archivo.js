// Guardar y cargar el escenario (contrato §1) como archivo JSON, sin pasar por el servidor.

const FORMATO_VERSION = 1;
const NUM = "número";
const TXT = "texto";
const HORA = "hora";

// Forma exacta del archivo: mismos campos que backend/siruga/contrato.py (Escenario, extra="forbid").
const FORMA = {
  formato_version: NUM,
  zona: TXT,
  depot: { latitude: NUM, longitude: NUM, _nulo: true },
  collection_points: [{ point_id: TXT, latitude: NUM, longitude: NUM, waste_demand_kg: NUM }],
  vehicles: [{
    vehicle_id: TXT, vehicle_type: TXT, capacity_kg: NUM, fuel_empty_l_km: NUM,
    fuel_increase_l_km_per_kg: NUM, fixed_dispatch_cost_mxn: NUM, crew_cost_per_hour_mxn: NUM,
    _opcionales: ["vehicle_type"],
  }],
  workday: { departure_window_start: HORA, departure_window_end: HORA, return_deadline: HORA, step_minutes: NUM },
  traffic_profile: [{ start: HORA, end: HORA, factor: NUM }],
  cost_parameters: { fuel_price_mxn_l: NUM, service_time_fixed_min: NUM, service_time_min_per_kg: NUM },
  objective_weights: { w_time: NUM, w_cost: NUM, w_distance: NUM },
  genetic_algorithm: { population_size: NUM, generations: NUM, crossover_probability: NUM, mutation_probability: NUM },
};

function revisar(valor, forma, ruta) {
  if (Array.isArray(forma)) {
    if (!Array.isArray(valor)) throw new Error(`«${ruta}» debe ser una lista.`);
    valor.forEach((item, i) => revisar(item, forma[0], `${ruta}[${i + 1}]`));
    return;
  }
  if (typeof forma === "object") {
    if (valor === null && forma._nulo) return;
    if (!valor || typeof valor !== "object" || Array.isArray(valor)) throw new Error(`«${ruta}» debe ser un objeto.`);
    const esperados = Object.keys(forma).filter((k) => !k.startsWith("_"));
    const opcionales = forma._opcionales || [];
    for (const clave of Object.keys(valor)) {
      if (!esperados.includes(clave)) throw new Error(`El campo «${ruta ? `${ruta}.` : ""}${clave}» no se reconoce.`);
    }
    for (const clave of esperados) {
      if (!(clave in valor)) {
        if (opcionales.includes(clave)) continue;
        throw new Error(`Falta el campo «${ruta ? `${ruta}.` : ""}${clave}».`);
      }
      if (opcionales.includes(clave) && valor[clave] === null) continue;
      revisar(valor[clave], forma[clave], ruta ? `${ruta}.${clave}` : clave);
    }
    return;
  }
  const ok = forma === NUM ? typeof valor === "number" && Number.isFinite(valor)
    : forma === HORA ? typeof valor === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(valor)
      : typeof valor === "string";
  if (!ok) throw new Error(`«${ruta}» debe ser ${forma === HORA ? "una hora HH:MM" : `un ${forma}`}.`);
}

/** Devuelve el escenario validado o lanza un Error con un mensaje claro. */
export function validarArchivo(datos) {
  if (!datos || typeof datos !== "object") throw new Error("El archivo no contiene un escenario.");
  if (datos.formato_version !== FORMATO_VERSION) {
    throw new Error(`El archivo es de otra versión (formato_version ${datos.formato_version ?? "ausente"}); se esperaba ${FORMATO_VERSION}.`);
  }
  revisar(datos, FORMA, "");
  // Contrato §1: ids únicos (con uno repetido el motor mezclaría dos puntos sin avisar).
  for (const [lista, clave, nombre] of [["collection_points", "point_id", "punto"], ["vehicles", "vehicle_id", "camión"]]) {
    const ids = datos[lista].map((x) => x[clave]);
    const repetido = ids.find((id, i) => ids.indexOf(id) !== i);
    if (repetido !== undefined) throw new Error(`El id de ${nombre} «${repetido}» está repetido. Cada uno debe ser único.`);
  }
  return datos;
}

export function guardar(escenario) {
  const datos = { ...escenario, formato_version: FORMATO_VERSION };
  const blob = new Blob([JSON.stringify(datos, null, 2)], { type: "application/json" });
  const enlace = document.createElement("a");
  const fecha = new Date().toISOString().slice(0, 10);
  enlace.href = URL.createObjectURL(blob);
  enlace.download = `siruga-escenario-${fecha}.json`;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
}

/** Lee un archivo elegido por el usuario. Resuelve { escenario } o { error }. */
export async function cargar(archivo) {
  try {
    const texto = await archivo.text();
    let datos;
    try {
      datos = JSON.parse(texto);
    } catch {
      throw new Error("El archivo no es un JSON válido.");
    }
    return { escenario: validarArchivo(datos) };
  } catch (error) {
    return { error: error.message };
  }
}
