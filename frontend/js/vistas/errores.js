// Diálogos: escenario imposible (07), sin solución válida (08) y servicio no disponible (reusa 08).
import { estado, irA } from "../estado.js";
import { esc, icono, fmtNumero, minutosDeHora } from "../util.js";

const ENFOCABLES = 'button:not([disabled]), [href], input:not([disabled]), select, [tabindex]:not([tabindex="-1"])';
let abierto = null;

/** Abre un diálogo modal con foco atrapado y Esc. Devuelve { cerrar, nodo }. */
export function abrirDialogo({ html, rol = "alertdialog", clase = "", idTitulo, idDescripcion, alCerrar, enfocar }) {
  abierto?.cerrar({ silencioso: true });
  const anterior = document.activeElement;
  const fondo = document.createElement("div");
  fondo.className = "fondo-dialogo";
  fondo.innerHTML = `<div class="dialogo ${clase}" role="${rol}" aria-modal="true" aria-labelledby="${idTitulo}" ${idDescripcion ? `aria-describedby="${idDescripcion}"` : ""}>${html}</div>`;
  const dialogo = fondo.firstElementChild;
  document.getElementById("capa-dialogos").append(fondo);

  function cerrar({ silencioso = false } = {}) {
    if (abierto?.nodo !== dialogo) return;
    abierto = null;
    document.removeEventListener("keydown", teclas, true);
    fondo.classList.add("saliendo");
    const quitar = () => fondo.remove();
    fondo.addEventListener("animationend", quitar, { once: true });
    setTimeout(quitar, 250);
    if (!silencioso) {
      alCerrar?.();
      if (anterior?.isConnected) anterior.focus();
    }
  }

  function teclas(evento) {
    if (evento.key === "Escape") {
      evento.preventDefault();
      cerrar();
    } else if (evento.key === "Tab") {
      const nodos = [...dialogo.querySelectorAll(ENFOCABLES)];
      if (!nodos.length) return;
      const primero = nodos[0];
      const ultimo = nodos[nodos.length - 1];
      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primero.focus();
      } else if (!dialogo.contains(document.activeElement)) {
        evento.preventDefault();
        primero.focus();
      }
    }
  }

  document.addEventListener("keydown", teclas, true);
  fondo.addEventListener("mousedown", (e) => { if (e.target === fondo) cerrar(); });
  abierto = { cerrar, nodo: dialogo };
  (dialogo.querySelector(enfocar || "[data-autofoco]") || dialogo.querySelector(ENFOCABLES))?.focus();
  return abierto;
}

export function cerrarDialogo() {
  abierto?.cerrar({ silencioso: true });
}

// --- Escenario imposible -------------------------------------------------------
const DESTINO_PASO = {
  sin_deposito: "escenario", sin_puntos: "escenario", coordenadas_invalidas: "escenario", demanda_invalida: "escenario",
  punto_excede_capacidad: "escenario", punto_sin_conexion: "escenario", punto_fuera_de_jornada: "escenario",
  sin_vehiculos: "flota", capacidad_invalida: "flota", flota_insuficiente: "flota",
  jornada_invalida: "flota", perfil_trafico_invalido: "flota", pesos_invalidos: "algoritmo",
};
const TITULOS = {
  sin_deposito: ["Falta el depósito", "home"],
  sin_puntos: ["No hay puntos de recolección", "map-pin"],
  sin_vehiculos: ["No hay camiones", "truck"],
  coordenadas_invalidas: ["Hay coordenadas inválidas", "map-pin"],
  demanda_invalida: ["Una cantidad de basura no es válida", "weight"],
  capacidad_invalida: ["Un camión tiene datos inválidos", "truck"],
  jornada_invalida: ["La jornada no es coherente", "clock"],
  perfil_trafico_invalido: ["El tráfico por franja no es válido", "gauge"],
  pesos_invalidos: ["Los pesos no suman 1", "scale"],
  punto_excede_capacidad: ["Un punto pesa más que cualquier camión", "weight"],
  flota_insuficiente: ["La basura no cabe en la flota", "truck"],
  punto_fuera_de_jornada: ["Un punto no alcanza a atenderse en la jornada", "clock"],
  punto_sin_conexion: ["Un punto no tiene camino por calle", "map-pin"],
};
// Tarea 10, B: mismo código que punto_sin_conexion (contrato cerrado), distinto motivo.
const FUERA_DEL_MAPA = ["Fuera del mapa de Valhalla", "map-pin"];
const NOMBRE_PASO = { escenario: "Escenario", flota: "Flota", algoritmo: "Algoritmo" };

/** Destino para corregir un problema: { paso, punto, texto, icono }. Lo usa también la revisión previa. */
export function accionDeProblema(problema) {
  const paso = DESTINO_PASO[problema.codigo] || "escenario";
  if (problema.point_id && paso === "escenario") {
    return { paso, punto: problema.point_id, texto: `Editar ${problema.point_id}`, icono: "pencil" };
  }
  return { paso, texto: `Ir a ${NOMBRE_PASO[paso]}`, icono: "arrow-right" };
}

export function irAProblema(problema) {
  const accion = accionDeProblema(problema);
  irA(accion.paso);
  if (accion.punto) document.dispatchEvent(new CustomEvent("siruga:editar-punto", { detail: accion.punto }));
}

export function mostrarEscenarioImposible(problemas) {
  const filas = problemas.map((p, i) => {
    const [titulo, nombreIcono] = (p.detalle?.fuera_del_mapa && FUERA_DEL_MAPA) || TITULOS[p.codigo] || ["Hay un dato que corregir", "alert-triangle"];
    const accion = accionDeProblema(p);
    return `
      <div class="problema">
        ${icono(nombreIcono)}
        <div class="problema__textos"><p class="problema__titulo">${esc(titulo)}</p><p class="problema__detalle">${esc(p.mensaje)}</p></div>
        <button class="boton boton--secundario" type="button" data-problema="${i}">${icono(accion.icono)}${esc(accion.texto)}</button>
      </div>`;
  }).join("");
  const { cerrar, nodo } = abrirDialogo({
    clase: "dialogo--imposible",
    idTitulo: "titulo-imposible",
    idDescripcion: "desc-imposible",
    enfocar: "[data-problema]",
    html: `
      <div class="dialogo__icono dialogo__icono--aviso">${icono("alert-triangle", "icono icono-24")}</div>
      <div class="dialogo__texto">
        <h2 class="t-pantalla" id="titulo-imposible">Este escenario no tiene solución</h2>
        <p class="dialogo__descripcion" id="desc-imposible">No iniciamos el algoritmo: con estos datos ninguna combinación de rutas puede cumplir las reglas. Corrige esto y vuelve a ejecutar.</p>
      </div>
      <div class="problemas">${filas}</div>
      <div class="dialogo__acciones">
        <button class="boton boton--fantasma" type="button" data-cerrar>Cerrar</button>
        <button class="boton boton--primario" type="button" data-ir="escenario">${icono("arrow-left")}Ir a Escenario</button>
      </div>`,
  });
  nodo.addEventListener("click", (e) => {
    const boton = e.target.closest("button");
    if (!boton) return;
    if (boton.dataset.problema) {
      cerrar({ silencioso: true });
      irAProblema(problemas[Number(boton.dataset.problema)]);
    } else if (boton.dataset.ir) {
      cerrar({ silencioso: true });
      irA(boton.dataset.ir);
    } else if ("cerrar" in boton.dataset) {
      cerrar();
    }
  });
}

// --- Sin solución válida y servicio no disponible ------------------------------------
function dialogoConRegla({ idTitulo, titulo, descripcion, reglas, sugerenciasTitulo, sugerencias, acciones, alAccion }) {
  const { cerrar, nodo } = abrirDialogo({
    clase: "dialogo--error",
    idTitulo,
    idDescripcion: `${idTitulo}-desc`,
    enfocar: "[data-autofoco]",
    html: `
      <div class="dialogo__icono dialogo__icono--error">${icono("circle-x", "icono icono-24")}</div>
      <div class="dialogo__texto">
        <h2 class="t-pantalla" id="${idTitulo}">${esc(titulo)}</h2>
        <p class="dialogo__descripcion" id="${idTitulo}-desc">${esc(descripcion)}</p>
      </div>
      ${reglas.map((r) => `
        <div class="problema problema--error">${icono(r.icono)}
          <div class="problema__textos"><p class="problema__titulo">${esc(r.titulo)}</p><p class="problema__detalle">${esc(r.detalle)}</p></div>
        </div>`).join("")}
      <div class="sugerencias">
        <p class="t-fuerte">${esc(sugerenciasTitulo)}</p>
        ${sugerencias.map((s) => `<p class="sugerencia">${icono("lightbulb")}<span>${esc(s)}</span></p>`).join("")}
      </div>
      <div class="dialogo__acciones">
        <button class="boton boton--fantasma" type="button" data-accion="cerrar">Cerrar</button>
        ${acciones.map((a, i) => `<button class="boton ${a.clase}" type="button" data-accion="${a.id}" ${i === acciones.length - 1 ? "data-autofoco" : ""}>${icono(a.icono)}${esc(a.texto)}</button>`).join("")}
      </div>`,
  });
  nodo.addEventListener("click", (e) => {
    const boton = e.target.closest("[data-accion]");
    if (!boton) return;
    if (boton.dataset.accion === "cerrar") return cerrar();
    cerrar({ silencioso: true });
    alAccion(boton.dataset.accion);
  });
}

export function mostrarSinSolucion(resultado, ejecutarDeNuevo) {
  const escenario = estado.escenario;
  const cierre = escenario.workday.return_deadline;
  const generaciones = escenario.genetic_algorithm.generations;
  const camiones = new Map((resultado.mejor_no_valida?.camiones || []).map((c) => [c.vehicle_id, c]));
  const reglas = (resultado.mejor_no_valida?.violaciones || []).map((v) => {
    const camion = camiones.get(v.vehicle_id);
    if (v.tipo === "regreso_tardio" && camion) {
      const minutos = Math.round(v.minutos ?? minutosDeHora(camion.regreso) - minutosDeHora(cierre));
      return {
        icono: "clock",
        titulo: `${v.vehicle_id} regresa a las ${camion.regreso}`,
        detalle: `El cierre de jornada es a las ${cierre}. Le faltan ${minutos} minutos aun saliendo a las ${camion.salida}.`,
      };
    }
    return { icono: v.tipo === "capacidad_excedida" ? "weight" : "map-pin", titulo: v.mensaje, detalle: "" };
  });
  dialogoConRegla({
    idTitulo: "titulo-sin-solucion",
    titulo: "No se encontró una solución válida",
    descripcion: `Después de ${fmtNumero(generaciones)} generaciones, la mejor solución todavía rompe una regla, así que no la mostramos como resultado.`,
    reglas,
    sugerenciasTitulo: "Qué puedes intentar",
    sugerencias: [
      "Retrasar el cierre de jornada o adelantar la primera salida",
      "Agregar un camión o aumentar la capacidad de uno",
      `Aumentar las generaciones (por ejemplo, a ${fmtNumero(generaciones * 2)})`,
    ],
    acciones: [
      { id: "ajustar", texto: "Ajustar escenario", icono: "arrow-left", clase: "boton--secundario" },
      { id: "repetir", texto: "Ejecutar de nuevo", icono: "rotate-ccw", clase: "boton--primario" },
    ],
    alAccion: (accion) => (accion === "ajustar" ? irA("escenario") : ejecutarDeNuevo()),
  });
}

export function mostrarServicioNoDisponible(motivo, reintentar) {
  dialogoConRegla({
    idTitulo: "titulo-servicio",
    titulo: "No se pudo calcular las rutas",
    descripcion: "El servicio de rutas no respondió. No inventamos distancias ni rutas, así que la ejecución se detuvo.",
    reglas: [{ icono: "route", titulo: "Valhalla no está disponible", detalle: motivo }],
    sugerenciasTitulo: "Qué verificar",
    sugerencias: [
      "Que Docker Desktop esté abierto y el contenedor siruga-valhalla encendido",
      "Que http://localhost:8002/status responda en el navegador",
      "Tu conexión a internet, si el mapa tampoco carga",
    ],
    acciones: [{ id: "reintentar", texto: "Reintentar", icono: "rotate-ccw", clase: "boton--primario" }],
    alAccion: () => reintentar(),
  });
}
