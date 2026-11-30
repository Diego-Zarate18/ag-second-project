// Vista 03 · Algoritmo: pesos de los objetivos, parámetros del algoritmo genético y revisión previa.
import { CONFIG } from "../../config.js";
import { estado, cambiarEscenario, irA, on } from "../estado.js";
import * as mapa from "../mapa.js";
import { accionDeProblema, irAProblema } from "./errores.js";
import { iniciarEjecucion } from "./ejecucion.js";
import { bloqueoEjecutar } from "../pasos.js";
import { ayudaValor, errorValor, fmtValor } from "../valores.js";
import { campo, esc, fmtKg, fmtNumero, horariosSalida, icono, leerNumero, marcarError } from "../util.js";

let ctx;
let quitarOyente = null;

const PESOS = [
  ["w_time", "Tiempo total", "clock"],
  ["w_cost", "Costo total", "coins"],
  ["w_distance", "Distancia total", "route"],
];

// [clave, etiqueta, unidad, rango (LIMITES_VALORES de config.js; las probabilidades van de 0 a 1)]
const { tamanoTorneo, penalizacion } = CONFIG.algoritmoFijo;
const PARAMETROS = [
  ["population_size", "Población", "rutas", "poblacion"],
  ["generations", "Generaciones", "", "generaciones"],
  ["crossover_probability", "Cruce", "", null],
  ["mutation_probability", "Mutación", "", null],
];

/** Mensaje de error de un parámetro, o "" si está bien. */
function errorParametro([, , , limite], valor) {
  if (limite) return errorValor(limite, valor);
  if (valor === null) return "Escribe un número válido.";
  return valor < 0 || valor > 1 ? "Debe estar entre 0 y 1." : "";
}

/** Torneo y penalización: de solo lectura, con candado, nota visible y su justificación (grafo). */
function campoFijo(id, etiqueta, valor, unidad, ayuda) {
  return `
    <div class="campo campo--solo-lectura" data-campo="${id}">
      <label class="campo__etiqueta" for="${id}">${esc(etiqueta)}</label>
      <div class="campo__caja">
        ${icono("lock", "icono campo__candado")}
        <input class="campo__entrada" id="${id}" type="text" value="${esc(valor)}" readonly aria-describedby="${id}-nota ${id}-ayuda">
        ${unidad ? `<span class="campo__unidad">${esc(unidad)}</span>` : ""}
      </div>
      <p class="campo__fijo" id="${id}-nota">Lo fija el algoritmo</p>
      <p class="campo__ayuda" id="${id}-ayuda">${esc(ayuda)}</p>
    </div>`;
}

export function montar(contexto) {
  ctx = contexto;
  ctx.der.hidden = false;
  mapa.dibujarEscenario(estado.escenario);
  pintarIzquierdo();
  pintarRevision();
  quitarOyente = on("validacion", pintarRevision);
  ctx.izq.oninput = pintarRevision; // después del manejador del campo: un campo marcado bloquea «Ejecutar»
}

export function desmontar() {
  ctx.izq.oninput = null;
  quitarOyente?.();
  mapa.limpiarRutas();
  ctx.der.hidden = true;
  ctx.der.innerHTML = "";
}

export function refrescar(origen) {
  if (origen !== "algoritmo" && origen !== "restablecer") pintarIzquierdo();
  pintarRevision();
}

// --- Pesos ---------------------------------------------------------------------
const pesos = () => estado.escenario.objective_weights;

function htmlPeso([clave, nombre, nombreIcono]) {
  const valor = pesos()[clave];
  return `
    <div class="peso">
      <div class="peso__cabecera">
        <label class="peso__nombre" for="peso-${clave}">${icono(nombreIcono)}${esc(nombre)}</label>
        <output class="peso__valor" id="valor-${clave}" for="peso-${clave}">${valor.toFixed(2)}</output>
      </div>
      <input class="deslizador" type="range" id="peso-${clave}" min="0" max="1" step="0.01" value="${valor.toFixed(2)}"
        style="--relleno:${(valor * 100).toFixed(1)}%" aria-valuetext="${Math.round(valor * 100)} %">
    </div>`;
}

function textoSuma() {
  const suma = PESOS.reduce((s, [clave]) => s + pesos()[clave], 0);
  return `Suman ${suma.toFixed(2)}`;
}

/** Ajusta los otros dos pesos en proporción para que la suma siga siendo 1. */
function repartir(clave, valor) {
  const otros = PESOS.map(([c]) => c).filter((c) => c !== clave);
  const resto = 1 - valor;
  const sumaOtros = otros.reduce((s, c) => s + pesos()[c], 0);
  const nuevos = { [clave]: valor };
  otros.forEach((c, i) => {
    nuevos[c] = sumaOtros > 0 ? (pesos()[c] / sumaOtros) * resto : resto / otros.length;
    if (i === otros.length - 1) nuevos[c] = 1 - valor - nuevos[otros[0]];
  });
  for (const c of Object.keys(nuevos)) nuevos[c] = Math.max(0, Math.round(nuevos[c] * 1e10) / 1e10);
  return nuevos;
}

function pintarPesos() {
  for (const [clave] of PESOS) {
    const valor = pesos()[clave];
    const deslizador = ctx.izq.querySelector(`#peso-${clave}`);
    if (document.activeElement !== deslizador) deslizador.value = valor.toFixed(2);
    deslizador.style.setProperty("--relleno", `${(valor * 100).toFixed(1)}%`);
    deslizador.setAttribute("aria-valuetext", `${Math.round(valor * 100)} %`);
    ctx.izq.querySelector(`#valor-${clave}`).textContent = valor.toFixed(2);
  }
  ctx.izq.querySelector("#suma-pesos").textContent = textoSuma();
}

function pintarIzquierdo() {
  const ag = estado.escenario.genetic_algorithm;
  ctx.izq.innerHTML = `
    <div class="panel__encabezado">
      <h1 class="t-pantalla" id="titulo-panel">Algoritmo</h1>
      <p class="t-cuerpo secundario">Valores recomendados; cámbialos para experimentar.</p>
    </div>
    <div class="aviso aviso--advertencia solo-demo">${icono("info")}<div class="aviso__textos"><p class="aviso__mensaje">En modo demostración los parámetros no cambian el resultado.</p></div></div>
    <div class="seccion">
      <h2 class="t-seccion">Evolución</h2>
      <p class="t-etiqueta">Cuántas soluciones se prueban y por cuánto tiempo.</p>
    </div>
    <div class="filas">
      <div class="fila">${campoParametro(0, ag)}${campoParametro(1, ag)}</div>
      ${campoFijo("fijo-torneo", "Tamaño de torneo", tamanoTorneo, "",
        `Se comparan ${tamanoTorneo} soluciones al azar y gana la mejor según la regla de factibilidad.`)}
      ${campoFijo("fijo-penalizacion", "Penalización por regla rota", penalizacion, "λ",
        `La calificación F de la solución de referencia vale cerca de 1 por la normalización, así que con λ = ${penalizacion} una solución que rompe una regla queda por debajo de las válidas comparables. Una válida siempre gana a una inválida y las inválidas nunca entran a las mejores, así que λ solo ordena entre inválidas.`)}
    </div>
    <h2 class="t-seccion">Probabilidades</h2>
    <div class="fila">${campoParametro(2, ag)}${campoParametro(3, ag)}</div>
    <div class="seccion">
      <h2 class="t-seccion">Qué optimizar</h2>
      <p class="t-etiqueta">Peso de cada objetivo. Deben sumar 1.</p>
    </div>
    <div class="bloque pesos" role="group" aria-label="Pesos de los objetivos">
      ${PESOS.map(htmlPeso).join("")}
      <p class="suma-pesos">${icono("check")}<span id="suma-pesos">${textoSuma()}</span></p>
    </div>
    <div class="panel__pie">
      <div class="panel__navegacion">
        <button class="boton boton--fantasma" type="button" data-accion="ir-flota">${icono("arrow-left")}Flota y jornada</button>
        <button class="boton boton--fantasma" type="button" data-accion="restablecer">${icono("rotate-ccw")}Restablecer valores</button>
      </div>
    </div>`;

  ctx.izq.onclick = (e) => {
    const accion = e.target.closest("[data-accion]")?.dataset.accion;
    if (accion === "ir-flota") irA("flota");
    if (accion === "restablecer") restablecer();
  };
  for (const [clave] of PESOS) {
    ctx.izq.querySelector(`#peso-${clave}`).addEventListener("input", (e) => {
      const nuevos = repartir(clave, Number(e.target.value));
      cambiarEscenario((esc_) => { Object.assign(esc_.objective_weights, nuevos); }, "algoritmo");
      pintarPesos();
    });
  }
  PARAMETROS.forEach((parametro) => {
    const clave = parametro[0];
    const entrada = ctx.izq.querySelector(`#ag-${clave}`);
    entrada.addEventListener("input", (e) => {
      const valor = leerNumero(e.target.value);
      const error = errorParametro(parametro, valor);
      marcarError(ctx.izq, `ag-${clave}`, error);
      if (error) return;
      cambiarEscenario((esc_) => { esc_.genetic_algorithm[clave] = valor; }, "algoritmo");
    });
    // Un archivo cargado puede traer un valor fuera de los límites: se marca al pintar.
    marcarError(ctx.izq, `ag-${clave}`, errorParametro(parametro, estado.escenario.genetic_algorithm[clave]));
  });
}

/** Vuelve a los valores por defecto (los de GET /api/ejemplo). */
function restablecer() {
  const ejemplo = estado.ejemplo;
  if (!ejemplo) return;
  cambiarEscenario((esc_) => {
    esc_.objective_weights = { ...ejemplo.objective_weights };
    esc_.genetic_algorithm = { ...ejemplo.genetic_algorithm };
  }, "restablecer");
  pintarIzquierdo();
  ctx.izq.querySelector("[data-accion='restablecer']").focus();
}

function campoParametro(indice, ag) {
  const [clave, etiqueta, unidad, limite] = PARAMETROS[indice];
  const valor = limite ? fmtValor(limite, ag[clave]) : Number(ag[clave]).toFixed(2);
  return campo({ id: `ag-${clave}`, etiqueta, valor, ayuda: limite ? ayudaValor(limite) : "De 0 a 1", unidad, limite: limite || "", modo: limite ? "numeric" : "decimal" });
}

// --- Revisión previa (POST /api/validar, sin Valhalla) --------------------------
function itemsOk() {
  const esc_ = estado.escenario;
  const basura = esc_.collection_points.reduce((s, p) => s + (p.waste_demand_kg || 0), 0);
  const capacidad = esc_.vehicles.reduce((s, v) => s + (v.capacity_kg || 0), 0);
  const mayor = Math.max(0, ...esc_.vehicles.map((v) => v.capacity_kg || 0));
  const salidas = horariosSalida(esc_.workday).length;
  return [
    `${esc_.collection_points.length} puntos · ${fmtKg(basura)} de basura`,
    `Capacidad de la flota: ${fmtKg(capacidad)} · alcanza`,
    `Ningún punto supera al camión más grande (${fmtKg(mayor)})`,
    `Jornada ${esc_.workday.departure_window_start}–${esc_.workday.return_deadline} · ${salidas} horarios de salida`,
  ];
}

function pintarRevision() {
  if (!ctx || estado.paso !== "algoritmo") return;
  const { pendiente, ok, problemas = [], forma = [] } = estado.validacion;
  const enfocado = document.activeElement?.dataset?.problema;
  const circulo = (tipo, nombre) => `<span class="estado-circulo estado-circulo--${tipo}">${icono(nombre)}</span>`;
  let items;
  if (pendiente) {
    items = `<li class="revision__item">${icono("loader", "icono icono-gira")}<span>Revisando el escenario…</span></li>`;
  } else if (ok) {
    items = itemsOk().map((t) => `<li class="revision__item">${circulo("ok", "check")}<span>${esc(t)}</span></li>`).join("");
  } else {
    items = [
      ...problemas.map((p, i) => `<li class="revision__item revision__item--aviso">${circulo("aviso", "alert-triangle")}
          <span>${esc(p.mensaje)} · <button class="enlace" type="button" data-problema="${i}">${esc(accionDeProblema(p).texto)}</button></span></li>`),
      ...(forma.length ? [`<li class="revision__item revision__item--aviso">${circulo("aviso", "alert-triangle")}<span>Hay ${forma.length} ${forma.length === 1 ? "dato incompleto" : "datos incompletos"} en el escenario</span></li>`] : []),
    ].join("");
  }
  items += `<li class="revision__item secundario">${circulo("info", "info")}<span>Las distancias por calle se calculan al iniciar</span></li>`;
  const marcados = Boolean(ctx.izq.querySelector(".campo--error"));
  const { bloqueado, motivos } = bloqueoEjecutar(estado.escenario, estado.validacion, marcados);
  if (motivos.length) {
    items = motivos.map((t) => `<li class="revision__item revision__item--aviso">${circulo("aviso", "alert-triangle")}<span>${esc(t)}</span></li>`).join("") + items;
  }
  const listo = !bloqueado;
  ctx.der.innerHTML = `
    <div class="panel__encabezado">
      <h2 class="t-seccion">Antes de ejecutar</h2>
      <p class="t-cuerpo secundario">Revisamos que el escenario tenga solución posible.</p>
    </div>
    <ul class="bloque revision" role="list" aria-live="polite" style="margin:0;list-style:none">${items}</ul>
    <p class="estimado">${icono("clock")}<span>${textoEstimado()}</span></p>
    <div class="panel__pie">
      <button class="boton boton--primario boton--ancho boton--alto" type="button" data-accion="ejecutar" ${listo ? "" : "disabled"}>${icono("play")}Ejecutar algoritmo</button>
    </div>`;
  ctx.der.onclick = (e) => {
    const enlace = e.target.closest("[data-problema]");
    if (enlace) irAProblema(problemas[Number(enlace.dataset.problema)]);
    if (e.target.closest("[data-accion='ejecutar']")) iniciarEjecucion();
  };
  if (enfocado !== undefined) ctx.der.querySelector(`[data-problema="${enfocado}"]`)?.focus();
}

function textoEstimado() {
  const { population_size: p, generations: g } = estado.escenario.genetic_algorithm;
  return `Se prueban ${fmtNumero(p * g)} soluciones (${fmtNumero(p)} × ${fmtNumero(g)}). Verás el avance en vivo.`;
}
