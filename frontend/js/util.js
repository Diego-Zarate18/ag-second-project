// Utilidades de formato y de interfaz.

const numero = new Intl.NumberFormat("en-US");

export function fmtNumero(valor, decimales = 0) {
  return Number(valor).toLocaleString("en-US", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
}
export const fmtKg = (kg) => `${numero.format(Math.round(kg))} kg`;
export const fmtDinero = (mxn) => `$${numero.format(Math.round(mxn))}`;
export const fmtKm = (km) => `${fmtNumero(km, 1)} km`;
export const fmtAptitud = (v) => fmtNumero(v, 3); // aptitud: siempre 3 decimales en pantalla
export const fmtCoord = (v) => fmtNumero(v, 4).replace(",", "").replace("-", "−");

export function fmtDuracion(minutos) {
  const total = Math.round(minutos);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? `${h} h ${m} min` : `${m} min`;
}

export function fmtTranscurrido(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const min = Math.floor(s / 60);
  return min ? `${min} min ${String(s % 60).padStart(2, "0")} s` : `${s} s`;
}

export function minutosDeHora(hora) {
  const [h, m] = String(hora).split(":").map(Number);
  return h * 60 + m;
}
export function horaDeMinutos(minutos) {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
export const horaValida = (texto) => /^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(texto);

/** Horarios de salida posibles según la ventana y el paso de la jornada. */
export function horariosSalida(jornada) {
  const inicio = minutosDeHora(jornada.departure_window_start);
  const fin = minutosDeHora(jornada.departure_window_end);
  const paso = Number(jornada.step_minutes);
  if (!(paso > 0) || fin < inicio) return [];
  const lista = [];
  for (let t = inicio; t <= fin; t += paso) lista.push(horaDeMinutos(t));
  return lista;
}

export function esc(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

export function icono(nombre, clase = "icono") {
  return `<svg class="${clase}" aria-hidden="true" focusable="false"><use href="img/iconos.svg#i-${nombre}"></use></svg>`;
}

export function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

export function siguienteId(prefijo, existentes) {
  const max = existentes.reduce((m, id) => Math.max(m, Number(String(id).replace(/\D/g, "")) || 0), 0);
  return `${prefijo}${String(max + 1).padStart(prefijo === "P" ? 2 : 1, "0")}`;
}

/** Ancho del camión isométrico: proporcional a la capacidad (grafo: «tamaño proporcional»; medidas de Figma). */
export function anchoCamion(capacidad, capacidadMaxima, anchoCaja) {
  const proporcion = Math.max(0.35, Math.min(1, capacidad / Math.max(capacidadMaxima, 1)));
  return Math.round(anchoCaja * 0.8 * proporcion ** 0.37 * 10) / 10;
}

export function ilustracionCamion(capacidad, capacidadMaxima, chica = false) {
  const caja = chica ? 46 : 64;
  return `<span class="ilustracion${chica ? " ilustracion--chica" : ""}" aria-hidden="true"><img src="img/camion.svg" alt="" width="${anchoCamion(capacidad, capacidadMaxima, caja)}"></span>`;
}

export const nombreTipo = (tipo) => (tipo ? tipo.charAt(0).toUpperCase() + tipo.slice(1) : "");

export function anunciar(texto) {
  const region = document.getElementById("anuncios");
  if (region) region.textContent = texto;
}

export function notificar({ titulo, mensaje, tipo = "error", ms = 6000 }) {
  const contenedor = document.getElementById("notificaciones");
  const nodo = document.createElement("div");
  const nombreIcono = tipo === "error" ? "circle-x" : tipo === "advertencia" ? "alert-triangle" : "info";
  nodo.className = `aviso aviso--${tipo}`;
  nodo.innerHTML = `${icono(nombreIcono)}<div class="aviso__textos"><p class="aviso__titulo">${esc(titulo)}</p><p class="aviso__mensaje">${esc(mensaje)}</p></div>`;
  contenedor.append(nodo);
  setTimeout(() => nodo.remove(), ms);
}

export const prefiereSinMovimiento = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Componente «Campo» (Figma 23:54): etiqueta visible, unidad a la derecha, ayuda o error debajo. */
export function campo({ id, etiqueta, valor = "", unidad = "", ayuda = "", tipo = "text", modo = "decimal", atributos = "", error = "", soloLectura = false, limite = "" }) {
  // Con `limite` (clave de LIMITES_VALORES), al salir del campo se reescribe con el formato estándar (app.js).
  if (limite) atributos += ` data-limite="${limite}"`;
  const idAyuda = `${id}-ayuda`;
  const texto = error || ayuda;
  return `
    <div class="campo${error ? " campo--error" : ""}${soloLectura ? " campo--solo-lectura" : ""}" data-campo="${id}">
      <label class="campo__etiqueta" for="${id}">${esc(etiqueta)}</label>
      <div class="campo__caja">
        <input class="campo__entrada" id="${id}" type="${tipo}" inputmode="${modo}" value="${esc(valor)}" autocomplete="off"
          ${texto ? `aria-describedby="${idAyuda}"` : ""} ${error ? 'aria-invalid="true"' : ""} ${soloLectura ? "readonly" : ""} ${atributos}>
        ${unidad ? `<span class="campo__unidad">${esc(unidad)}</span>` : ""}
      </div>
      ${texto ? `<p class="campo__ayuda" id="${idAyuda}" data-original="${esc(ayuda)}">${esc(texto)}</p>` : ""}
    </div>`;
}

/** Marca o limpia el error de un campo ya pintado, sin volver a pintarlo (no se pierde el foco). */
export function marcarError(contenedor, id, mensaje) {
  const nodo = contenedor.querySelector(`[data-campo="${id}"]`);
  if (!nodo) return;
  const entrada = nodo.querySelector("input, select");
  let ayuda = nodo.querySelector(".campo__ayuda");
  nodo.classList.toggle("campo--error", Boolean(mensaje));
  entrada.toggleAttribute("aria-invalid", Boolean(mensaje));
  if (mensaje) {
    if (!ayuda) {
      ayuda = document.createElement("p");
      ayuda.className = "campo__ayuda";
      ayuda.id = `${id}-ayuda`;
      nodo.append(ayuda);
      entrada.setAttribute("aria-describedby", ayuda.id);
    }
    ayuda.textContent = mensaje;
  } else if (ayuda?.dataset.original) {
    ayuda.textContent = ayuda.dataset.original;
  } else if (ayuda) {
    ayuda.remove();
    entrada.removeAttribute("aria-describedby");
  }
}

/**
 * Lee un número de un campo; devuelve null si no es válido. La coma solo vale como separador de miles
 * entre grupos de 3 dígitos («12,000», «1,200,000»); sin notación científica ni «Infinity» (ronda 1, R6).
 */
export function leerNumero(texto) {
  const limpio = String(texto).trim();
  if (!/^-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$|^-?\.\d+$/.test(limpio)) return null;
  return Number(limpio.replace(/,/g, ""));
}

/** Estado del botón «Comparar» según cuántas soluciones salieron (Tarea 11): siempre visible con resultado; sin 2 o más, apagado y con la razón. */
export const estadoComparar = (n) => ({
  texto: n < 2 ? "Comparar las soluciones" : `Comparar las ${n} soluciones`,
  desactivado: n < 2,
  ayuda: n === 1 ? "Solo se encontró 1 solución. Ejecuta de nuevo para obtener más." : "",
});
