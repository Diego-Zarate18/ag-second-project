// Vista 02 · Flota y jornada: camiones uno por uno (con duplicar), jornada, tráfico por franja y costos.
import { CONFIG } from "../../config.js";
import { estado, cambiarEscenario, irA, marcarHecho } from "../estado.js";
import * as mapa from "../mapa.js";
import { problemasPaso } from "../pasos.js";
import { coincideTipo, tipoPorCapacidad } from "../tipos.js";
import { ayudaValor, errorValor, fmtValor } from "../valores.js";
import {
  anunciar, campo, esc, fmtKg, fmtNumero, horaValida, horariosSalida, icono, ilustracionCamion, leerNumero, marcarError,
  minutosDeHora, nombreTipo, siguienteId,
} from "../util.js";

let ctx;
let seleccionado = 0;
let franja = null;
let eligiendoTipo = false; // «Agregar» abre la elección del tipo (no hay tipo por defecto)

// Campos editables del camión: [clave del contrato, etiqueta, unidad, factor de pantalla, rango (config.js)].
const CAMPOS_CAMION = [
  ["capacity_kg", "Capacidad", "kg", 1, "capacidad"],
  ["fixed_dispatch_cost_mxn", "Costo fijo por salida", "MXN", 1, "costoFijo"],
  ["crew_cost_per_hour_mxn", "Tripulación", "MXN/h", 1, "tripulacion"],
  ["fuel_empty_l_km", "Consumo en vacío", "L/km", 1, "consumoVacio"],
  // Se muestra por tonelada y se guarda por kilogramo (contrato §1).
  ["fuel_increase_l_km_per_kg", "Consumo extra por tonelada", "L/km", 1000, "consumoTonelada"],
];
// Un valor guardado fuera de rango (archivo cargado) se marca al pintar.
const enPantalla = (valor, factor) => Math.round(valor * factor * 1e9) / 1e9;

export function montar(contexto) {
  ctx = contexto;
  seleccionado = Math.min(seleccionado, Math.max(estado.escenario.vehicles.length - 1, 0));
  ctx.der.hidden = false;
  mapa.dibujarEscenario(estado.escenario);
  eligiendoTipo = false;
  pintarFlota();
  pintarJornada();
  // Después de los manejadores de cada campo: el motivo de «Siguiente» sigue a los campos marcados.
  ctx.izq.oninput = pintarSiguiente;
  ctx.der.oninput = pintarSiguiente;
}

export function desmontar() {
  ctx.izq.oninput = null;
  ctx.der.oninput = null;
  ctx.der.hidden = true;
  ctx.der.innerHTML = "";
}

export function refrescar(origen) {
  if (origen !== "flota") { // si vino de esta vista ya está pintado
    pintarFlota();
    pintarJornada();
  }
  pintarSiguiente();
}

/** «Siguiente: Algoritmo» se deshabilita con el motivo debajo mientras haya problemas del paso. */
function pintarSiguiente() {
  const boton = ctx.der.querySelector("[data-accion='ir-algoritmo']");
  if (!boton) return;
  const problemas = problemasPaso("flota", estado.escenario);
  // Un campo marcado no se guarda en el escenario: también bloquea.
  if (ctx.izq.querySelector(".campo--error") || ctx.der.querySelector(".campo--error")) problemas.push("Corrige los campos marcados");
  boton.disabled = problemas.length > 0;
  ctx.der.querySelector("#motivo-algoritmo").textContent = problemas.join(" · ");
}

function htmlAvisoTipo(camion) {
  if (coincideTipo(camion)) return "";
  const tipo = tipoPorCapacidad(camion.capacity_kg);
  return `<p class="aviso-tipo__texto">${icono("alert-triangle")}<span>Con ${fmtNumero(camion.capacity_kg)} kg el camión sería ${esc(nombreTipo(tipo))}.</span></p>
    <button class="boton boton--secundario boton--chico" type="button" data-accion="cambiar-etiqueta" data-tipo="${esc(tipo)}">Cambiar a ${esc(nombreTipo(tipo))}</button>`;
}

const marcaIncoherente = (v) => (coincideTipo(v) ? "" : `<span class="marca-incoherente" title="No coincide con su tipo">${icono("alert-triangle")}<span class="solo-lectores">no coincide con su tipo</span></span>`);

function htmlElegirTipo(hayCamiones) {
  const tipos = Object.keys(CONFIG.tiposCamion);
  return `
    <div class="elegir-tipo" role="group" aria-labelledby="titulo-elegir-tipo">
      <p class="t-fuerte" id="titulo-elegir-tipo">${hayCamiones ? "Elige el tipo del nuevo camión" : "Elige el tipo del primer camión"}</p>
      <div class="segmentado">
        ${tipos.map((t) => `<button class="segmentado__opcion elegir-tipo__opcion" type="button" data-accion="agregar-tipo" data-tipo="${esc(t)}">
          <span>${esc(nombreTipo(t))}</span><span class="mono">${fmtKg(CONFIG.tiposCamion[t].capacity_kg)}</span></button>`).join("")}
      </div>
      ${hayCamiones ? `<button class="boton boton--fantasma boton--chico" type="button" data-accion="cancelar-tipo">Cancelar</button>` : ""}
    </div>`;
}

const vehiculos = () => estado.escenario.vehicles;
const capacidadMaxima = () => Math.max(...vehiculos().map((v) => v.capacity_kg || 0), 1);

function resumenFlota() {
  const lista = vehiculos();
  const total = lista.reduce((s, v) => s + (v.capacity_kg || 0), 0);
  return `${lista.length} ${lista.length === 1 ? "camión" : "camiones"} · ${fmtKg(total)} de capacidad`;
}

function pintarFlota() {
  const lista = vehiculos();
  const actual = lista[seleccionado];
  const otros = lista.map((v, i) => ({ v, i })).filter(({ i }) => i !== seleccionado);
  const tipos = Object.keys(CONFIG.tiposCamion);

  ctx.izq.innerHTML = `
    <div class="panel__encabezado panel__encabezado--fila">
      <div class="panel__encabezado">
        <h1 class="t-pantalla" id="titulo-panel">Flota</h1>
        <p class="t-cuerpo secundario" id="resumen-flota">${resumenFlota()}</p>
      </div>
      <button class="boton boton--secundario" type="button" data-accion="agregar" ${lista.length ? "" : "hidden"}>${icono("plus")}Agregar</button>
    </div>
    ${!lista.length || eligiendoTipo ? htmlElegirTipo(lista.length > 0) : ""}
    ${actual ? `
    <section class="camion-editor" aria-labelledby="titulo-camion">
      <div class="camion-cabecera">
        ${ilustracionCamion(actual.capacity_kg, capacidadMaxima())}
        <div class="camion-cabecera__textos">
          <h2 class="camion-cabecera__nombre" id="titulo-camion"><span class="chip chip--tinta">${esc(actual.vehicle_id)}</span>${esc(nombreTipo(actual.vehicle_type))}</h2>
          <p class="mono secundario" id="capacidad-actual">${fmtKg(actual.capacity_kg)} · editando</p>
        </div>
        ${icono("chevron-down")}
      </div>
      <div class="filas">
        <div class="fila">
          <div class="campo">
            <label class="campo__etiqueta" for="campo-tipo">Tipo</label>
            <div class="campo__caja">
              <select class="campo__entrada" id="campo-tipo">
                ${tipos.map((t) => `<option value="${esc(t)}" ${t === actual.vehicle_type ? "selected" : ""}>${esc(nombreTipo(t))}</option>`).join("")}
              </select>
              ${icono("chevron-down", "icono campo__flecha")}
            </div>
          </div>
          ${campoCamion(actual, 0, 'aria-describedby="aviso-tipo"')}
        </div>
        <div class="aviso-tipo" id="aviso-tipo" aria-live="polite">${htmlAvisoTipo(actual)}</div>
        <div class="fila">${campoCamion(actual, 1)}${campoCamion(actual, 2)}</div>
        <div class="fila">${campoCamion(actual, 3)}${campoCamion(actual, 4)}</div>
      </div>
      <div class="camion-acciones">
        <button class="boton boton--fantasma" type="button" data-accion="eliminar">${icono("trash")}Eliminar</button>
        <button class="boton boton--secundario" type="button" data-accion="duplicar" data-indice="${seleccionado}">${icono("copy")}Duplicar camión</button>
      </div>
    </section>` : ""}
    <ul class="lista-camiones" role="list" aria-label="Otros camiones" style="margin:0;padding:0;list-style:none">
      ${otros.map(({ v, i }) => `
        <li class="fila-camion">
          ${ilustracionCamion(v.capacity_kg, capacidadMaxima(), true)}
          <span class="fila-camion__textos">
            <span class="fila-camion__nombre"><span class="chip chip--soporte">${esc(v.vehicle_id)}</span>${esc(nombreTipo(v.vehicle_type))}${marcaIncoherente(v)}</span>
            <span class="mono secundario">${fmtKg(v.capacity_kg)}</span>
          </span>
          <button class="boton boton--fantasma boton--icono" type="button" data-accion="duplicar" data-indice="${i}" aria-label="Duplicar ${esc(v.vehicle_id)}">${icono("copy")}</button>
          <button class="boton boton--fantasma boton--icono" type="button" data-accion="editar" data-indice="${i}" aria-label="Editar ${esc(v.vehicle_id)}">${icono("chevron-right")}</button>
        </li>`).join("")}
    </ul>`;

  ctx.izq.onclick = (e) => {
    const boton = e.target.closest("[data-accion]");
    if (!boton) return;
    const indice = Number(boton.dataset.indice);
    if (boton.dataset.accion === "agregar") elegirTipo(true);
    if (boton.dataset.accion === "cancelar-tipo") elegirTipo(false);
    if (boton.dataset.accion === "agregar-tipo") agregarCamion(boton.dataset.tipo);
    if (boton.dataset.accion === "cambiar-etiqueta") cambiarEtiqueta(boton.dataset.tipo);
    if (boton.dataset.accion === "duplicar") duplicarCamion(indice);
    if (boton.dataset.accion === "editar") seleccionar(indice);
    if (boton.dataset.accion === "eliminar") eliminarCamion();
  };
  ctx.izq.querySelector("#campo-tipo")?.addEventListener("change", (e) => cambiarTipo(e.target.value));
  for (const [clave, , , factor, limite] of CAMPOS_CAMION) {
    ctx.izq.querySelector(`#camion-${clave}`)?.addEventListener("input", (e) => editarCampoCamion(clave, factor, limite, e.target.value));
  }
  pintarSiguiente();
}

function campoCamion(camion, indice, atributos = "") {
  const [clave, etiqueta, unidad, factor, limite] = CAMPOS_CAMION[indice];
  const valor = enPantalla(camion[clave], factor);
  return campo({ id: `camion-${clave}`, etiqueta, unidad, valor: fmtValor(limite, valor), atributos, limite, ayuda: ayudaValor(limite), error: errorValor(limite, valor) });
}

function editarCampoCamion(clave, factor, limite, texto) {
  const valor = leerNumero(texto);
  const error = errorValor(limite, valor);
  marcarError(ctx.izq, `camion-${clave}`, error); // fuera de rango no se guarda y bloquea «Siguiente»
  if (error) return;
  cambiarEscenario((esc_) => { esc_.vehicles[seleccionado][clave] = valor / factor; }, "flota");
  if (clave === "capacity_kg") {
    ctx.izq.querySelector("#resumen-flota").textContent = resumenFlota();
    ctx.izq.querySelector("#capacidad-actual").textContent = `${fmtKg(valor)} · editando`;
    ctx.izq.querySelector("#aviso-tipo").innerHTML = htmlAvisoTipo(vehiculos()[seleccionado]);
  }
}

/** Elegir un tipo en el selector rellena todos sus valores típicos. */
function cambiarTipo(tipo) {
  cambiarEscenario((esc_) => {
    Object.assign(esc_.vehicles[seleccionado], CONFIG.tiposCamion[tipo], { vehicle_type: tipo });
  }, "flota");
  pintarFlota();
  ctx.izq.querySelector("#campo-tipo").focus();
}

/** «Cambiar a …»: solo la etiqueta; la capacidad y los demás valores se quedan. */
function cambiarEtiqueta(tipo) {
  cambiarEscenario((esc_) => { esc_.vehicles[seleccionado].vehicle_type = tipo; }, "flota");
  pintarFlota();
  ctx.izq.querySelector("#campo-tipo").focus();
  anunciar(`${vehiculos()[seleccionado].vehicle_id} ahora es ${nombreTipo(tipo)}.`);
}

function elegirTipo(abrir) {
  eligiendoTipo = abrir;
  pintarFlota();
  ctx.izq.querySelector(abrir ? "[data-accion='agregar-tipo']" : "[data-accion='agregar']")?.focus();
}

function seleccionar(indice) {
  seleccionado = indice;
  pintarFlota();
  ctx.izq.querySelector("#campo-tipo")?.focus();
}

function agregarCamion(tipo) {
  const id = siguienteId("V", vehiculos().map((v) => v.vehicle_id));
  cambiarEscenario((esc_) => {
    esc_.vehicles.push({ vehicle_id: id, vehicle_type: tipo, ...CONFIG.tiposCamion[tipo] });
  }, "flota");
  eligiendoTipo = false;
  seleccionar(vehiculos().length - 1);
}

function duplicarCamion(indice) {
  const original = vehiculos()[indice];
  const id = siguienteId("V", vehiculos().map((v) => v.vehicle_id));
  cambiarEscenario((esc_) => { esc_.vehicles.push({ ...original, vehicle_id: id }); }, "flota");
  seleccionar(vehiculos().length - 1);
}

function eliminarCamion() {
  const id = vehiculos()[seleccionado]?.vehicle_id;
  cambiarEscenario((esc_) => { esc_.vehicles.splice(seleccionado, 1); }, "flota");
  seleccionado = Math.max(0, seleccionado - 1);
  pintarFlota();
  ctx.izq.querySelector(vehiculos().length ? "[data-accion='agregar']" : "[data-accion='agregar-tipo']").focus();
  if (id) document.getElementById("anuncios").textContent = `${id} eliminado.`;
}

// --- Jornada, tráfico y costos ------------------------------------------------
function textoHorarios() {
  const horas = horariosSalida(estado.escenario.workday);
  if (!horas.length) return "Revisa la jornada: no hay horarios de salida posibles";
  if (horas.length === 1) return `1 horario de salida posible: ${horas[0]}`;
  const muestra = horas.length > 3 ? `${horas[0]}, ${horas[1]} … ${horas[horas.length - 1]}` : horas.join(", ");
  return `${horas.length} horarios de salida posibles: ${muestra}`;
}

function rango(f) {
  return `${f.start.slice(0, 2)}–${f.end.slice(0, 2)}`;
}

function htmlTrafico() {
  const perfil = estado.escenario.traffic_profile;
  const maximo = Math.max(...perfil.map((f) => f.factor), 1.6);
  return perfil.map((f, i) => `
    <button class="franja" type="button" data-franja="${i}" aria-pressed="${franja === i}" aria-label="Franja ${f.start} a ${f.end}, factor ${f.factor.toFixed(2)}. Editar">
      <span class="franja__valor mono">${f.factor.toFixed(2)}</span>
      <span class="franja__barra" style="height:${Math.round(28 + ((f.factor - 1) / (maximo - 1)) * 39)}px"></span>
      <span class="franja__rango mono">${rango(f)}</span>
    </button>`).join("");
}

function pintarJornada() {
  const { workday: j, cost_parameters: c } = estado.escenario;
  const f = franja === null ? null : estado.escenario.traffic_profile[franja];
  ctx.der.innerHTML = `
    <div class="panel__encabezado">
      <h2 class="t-seccion">Jornada</h2>
      <p class="t-cuerpo secundario">Los camiones salen entre la primera y la última salida, y deben volver antes del cierre.</p>
    </div>
    <div class="filas">
      <div class="fila">
        ${campo({ id: "j-departure_window_start", etiqueta: "Primera salida", valor: j.departure_window_start, modo: "numeric", atributos: 'placeholder="HH:MM"' })}
        ${campo({ id: "j-departure_window_end", etiqueta: "Última salida", valor: j.departure_window_end, modo: "numeric", atributos: 'placeholder="HH:MM"' })}
      </div>
      <div class="fila">
        ${campo({ id: "j-return_deadline", etiqueta: "Cierre de jornada", valor: j.return_deadline, modo: "numeric", atributos: 'placeholder="HH:MM"' })}
        ${campo({ id: "j-step_minutes", etiqueta: "Intervalo de salidas", valor: fmtValor("intervalo", j.step_minutes), unidad: "min", modo: "numeric", limite: "intervalo", ayuda: ayudaValor("intervalo"), error: errorValor("intervalo", j.step_minutes) })}
      </div>
    </div>
    <p class="salidas-posibles">${icono("clock")}<span id="horarios-salida">${textoHorarios()}</span></p>
    <div class="separador"></div>
    <div class="seccion seccion--titulo-fila">
      <div class="seccion">
        <h2 class="t-seccion">Tráfico por franja</h2>
        <p class="t-etiqueta">El factor dice cuánto más tarda un trayecto en esa franja que sin tráfico. 1.00 = sin tráfico (tiempo normal). 1.55 = 55 % más lento: un trayecto de 10 min tarda 15.5 min. Se multiplica por el tiempo base de cada tramo, el que calcula Valhalla sin tráfico.</p>
      </div>
      <button class="boton boton--fantasma" type="button" data-accion="restablecer-trafico">${icono("rotate-ccw")}Restablecer</button>
    </div>
    <div class="bloque trafico" role="group" aria-label="Factor de tráfico por franja horaria">${htmlTrafico()}</div>
    ${f ? `<div class="editor-franja">${campo({ id: "factor-franja", etiqueta: `Factor de ${f.start} a ${f.end}`, valor: fmtValor("factorTrafico", f.factor), limite: "factorTrafico", ayuda: ayudaValor("factorTrafico"), error: errorValor("factorTrafico", f.factor) })}</div>` : ""}
    <div class="separador"></div>
    <h2 class="t-seccion">Costos</h2>
    <div class="filas">
      <div class="fila">
        ${campoCosto("fuel_price_mxn_l", "Precio del diésel", "MXN/L")}
        ${campoCosto("service_time_fixed_min", "Servicio fijo por punto", "min")}
      </div>
      <div class="fila">
        ${campoCosto("service_time_min_per_kg", "Servicio por kg", "min/kg")}
        <p class="nota-costos">El costo de cada camión se calcula con su costo fijo, su consumo según la carga y las horas de tripulación.</p>
      </div>
    </div>
    <div class="panel__pie">
      <div class="panel__navegacion">
        <button class="boton boton--fantasma" type="button" data-accion="ir-escenario">${icono("arrow-left")}Escenario</button>
        <button class="boton boton--primario" type="button" data-accion="ir-algoritmo" aria-describedby="motivo-algoritmo">${icono("arrow-right")}Siguiente: Algoritmo</button>
      </div>
      <p class="motivo" id="motivo-algoritmo"></p>
    </div>`;

  ctx.der.onclick = (e) => {
    const barra = e.target.closest("[data-franja]");
    if (barra) {
      const i = Number(barra.dataset.franja);
      franja = franja === i ? null : i;
      pintarJornada();
      (ctx.der.querySelector("#factor-franja") || ctx.der.querySelector(`[data-franja="${i}"]`)).focus();
      return;
    }
    const accion = e.target.closest("[data-accion]")?.dataset.accion;
    if (accion === "restablecer-trafico") restablecerTrafico();
    if (accion === "ir-escenario") irA("escenario");
    if (accion === "ir-algoritmo") {
      if (problemasPaso("flota", estado.escenario).length) return;
      marcarHecho("flota");
      irA("algoritmo");
    }
  };
  for (const clave of ["departure_window_start", "departure_window_end", "return_deadline"]) {
    ctx.der.querySelector(`#j-${clave}`).addEventListener("input", (e) => editarHora(clave, e.target.value.trim()));
  }
  ctx.der.querySelector("#j-step_minutes").addEventListener("input", (e) => {
    const valor = leerNumero(e.target.value);
    const error = errorValor("intervalo", valor);
    marcarError(ctx.der, "j-step_minutes", error);
    if (error) return;
    cambiarEscenario((esc_) => { esc_.workday.step_minutes = valor; }, "flota");
    ctx.der.querySelector("#horarios-salida").textContent = textoHorarios();
  });
  ctx.der.querySelector("#factor-franja")?.addEventListener("input", (e) => {
    const valor = leerNumero(e.target.value);
    const error = errorValor("factorTrafico", valor);
    marcarError(ctx.der, "factor-franja", error);
    if (error) return;
    cambiarEscenario((esc_) => { esc_.traffic_profile[franja].factor = valor; }, "flota");
    ctx.der.querySelector(".trafico").innerHTML = htmlTrafico();
  });
  for (const [clave, limite] of Object.entries(LIMITE_COSTO)) {
    ctx.der.querySelector(`#c-${clave}`).addEventListener("input", (e) => {
      const valor = leerNumero(e.target.value);
      const error = errorValor(limite, valor);
      marcarError(ctx.der, `c-${clave}`, error);
      if (!error) cambiarEscenario((esc_) => { esc_.cost_parameters[clave] = valor; }, "flota");
    });
  }
  pintarSiguiente();
}

const LIMITE_COSTO = { fuel_price_mxn_l: "diesel", service_time_fixed_min: "servicioFijo", service_time_min_per_kg: "servicioKg" };

function campoCosto(clave, etiqueta, unidad) {
  const limite = LIMITE_COSTO[clave];
  const valor = estado.escenario.cost_parameters[clave];
  return campo({ id: `c-${clave}`, etiqueta, unidad, valor: fmtValor(limite, valor), limite, ayuda: ayudaValor(limite), error: errorValor(limite, valor) });
}

function editarHora(clave, texto) {
  if (!horaValida(texto)) {
    marcarError(ctx.der, `j-${clave}`, "Usa el formato HH:MM, por ejemplo 06:00.");
    return;
  }
  marcarError(ctx.der, `j-${clave}`, "");
  cambiarEscenario((esc_) => { esc_.workday[clave] = texto; }, "flota");
  const j = estado.escenario.workday;
  const incoherente = minutosDeHora(j.departure_window_end) < minutosDeHora(j.departure_window_start);
  marcarError(ctx.der, "j-departure_window_end", incoherente ? "Debe ser igual o posterior a la primera salida." : "");
  ctx.der.querySelector("#horarios-salida").textContent = textoHorarios();
}

function restablecerTrafico() {
  const perfil = estado.ejemplo?.traffic_profile;
  if (!perfil) return;
  cambiarEscenario((esc_) => { esc_.traffic_profile = perfil.map((f) => ({ ...f })); }, "flota");
  franja = null;
  pintarJornada();
  ctx.der.querySelector("[data-accion='restablecer-trafico']").focus();
}

