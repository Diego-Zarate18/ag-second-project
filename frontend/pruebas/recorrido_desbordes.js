// Recorrido de desbordes (Tarea 04, ronda 1, R1): por vista y ancho de panel, compara scrollWidth con
// clientWidth de cada panel y revisa que la caja de cada elemento quepa en su contenedor. Se usa en el
// navegador con la interfaz abierta y un resultado cargado:
//   const { recorrer } = await import("/pruebas/recorrido_desbordes.js"); await recorrer();
// Devuelve { vista: { ancho: [problemas] } } (lista vacía = ok). No es parte de la interfaz.

export const auditar = () => {
  const problemas = [];
  const nombre = (el) => (el.id ? `#${el.id}` : "") + "." + String(el.className?.baseVal ?? el.className).split(" ").filter(Boolean).slice(0, 2).join(".") + (el.textContent ? ` «${el.textContent.trim().replace(/\s+/g, " ").slice(0, 30)}»` : "");
  const raices = [...document.querySelectorAll(".panel__contenido, .ventana-punto, .dialogo, .grafica, #indicacion, .barra")].filter((r) => r.getClientRects().length && !r.hidden && !r.closest("[hidden]") && !r.closest(".panel--oculto"));
  for (const raiz of raices) {
    const caja = raiz.getBoundingClientRect();
    if (raiz.scrollWidth > raiz.clientWidth + 1) problemas.push(`${nombre(raiz).slice(0, 40)}: desplazamiento horizontal ${raiz.scrollWidth} > ${raiz.clientWidth}`);
    for (const el of raiz.querySelectorAll("*")) {
      if (el.closest(".solo-lectores") || (el.closest("svg") && el.tagName !== "svg")) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const cs = getComputedStyle(el);
      if (cs.position === "absolute" || cs.position === "fixed") continue;
      const padre = el.parentElement.getBoundingClientRect();
      const margenNegativo = parseFloat(cs.marginLeft) < 0 || parseFloat(cs.marginRight) < 0;
      const fuera = margenNegativo ? r.left < caja.left - 1 || r.right > caja.right + 1 : r.left < padre.left - 1 || r.right > padre.right + 1;
      if (fuera) problemas.push(`${nombre(raiz).slice(0, 25)} › ${nombre(el)} se sale de ${nombre(el.parentElement).slice(0, 30)} (${Math.round(r.left - padre.left)}, ${Math.round(r.right - padre.right)})`);
      if ((el.tagName === "INPUT" && el.type !== "range") && el.scrollWidth > el.clientWidth + 1) problemas.push(`${nombre(raiz).slice(0, 25)} › valor cortado en #${el.id}: «${el.value}»`);
    }
    // El pie fijo debe tapar lo que pasa por debajo: nada visible entre su borde inferior y el del panel.
    const pie = raiz.querySelector(":scope > .panel__pie");
    if (pie && raiz.classList.contains("panel__contenido")) {
      const p = pie.getBoundingClientRect();
      if (Math.abs(p.bottom - caja.bottom) > 1) problemas.push(`${nombre(raiz).slice(0, 25)} › el pie no llega al borde del panel (${Math.round(caja.bottom - p.bottom)} px)`);
      const fondo = getComputedStyle(pie).backgroundColor;
      if (!/^rgb\(/.test(fondo)) problemas.push(`${nombre(raiz).slice(0, 25)} › el pie no es opaco (${fondo})`);
    }
  }
  return problemas;
};
// Con la ventana en segundo plano el navegador frena los temporizadores y no da cuadros de animación;
// un MessageChannel no se frena: con él se esperan los pasos y se emulan los cuadros.
const ceder = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
const pausa = async (ms) => { const fin = performance.now() + ms; while (performance.now() < fin) await ceder(); };

export async function asegurarCuadros() {
  const corre = await Promise.race([new Promise((r) => requestAnimationFrame(() => r(true))), pausa(500).then(() => false)]);
  if (!corre) window.requestAnimationFrame = (fn) => { pausa(16).then(() => fn(performance.now())); return 0; };
  return corre;
}

export const recorrer = async (anchos = [320, 420, 560]) => {
  await asegurarCuadros();
  const E = await import("/js/estado.js");
  const P = await import("/js/paneles.js");
  const errores = await import("/js/vistas/errores.js");
  const espera = (ms = 150) => pausa(ms);
  const tabla = {};
  const anotar = (vista, ancho) => { (tabla[vista] ??= {})[ancho] = auditar(); };
  for (const ancho of anchos) {
    E.estado.paneles.izq.ancho = E.estado.paneles.der.ancho = ancho;
    P.actualizar();
    for (const paso of ["escenario", "flota", "algoritmo", "resultados"]) {
      E.irA(paso); await espera(250);
      anotar(paso, ancho); // arriba: el pie fijo queda sobre el contenido
      const arriba = tabla[paso][ancho];
      for (const c of document.querySelectorAll(".panel__contenido")) c.scrollTop = c.scrollHeight;
      await espera(50);
      anotar(paso, ancho);
      tabla[paso][ancho] = [...new Set([...arriba, ...tabla[paso][ancho]])];
      if (paso === "escenario") {
        document.querySelector("[data-modo='agregar']").click();
        const m = document.getElementById("mapa").getBoundingClientRect();
        const x = m.left + m.width * 0.6, y = m.top + m.height * 0.5;
        for (const t of ["mousedown", "mouseup", "click"]) document.querySelector(".leaflet-container").dispatchEvent(new MouseEvent(t, { bubbles: true, clientX: x, clientY: y, button: 0 }));
        await espera(200); anotar("nuevo punto", ancho);
        document.querySelector(".ventana-punto [data-accion='cancelar']")?.click();
        document.dispatchEvent(new CustomEvent("siruga:editar-punto", { detail: E.estado.escenario.collection_points[0].point_id }));
        await espera(300); anotar("editar punto", ancho);
        document.querySelector(".ventana-punto [data-accion='cancelar']")?.click();
      }
      if (paso === "flota") { // el editor de franja abierto
        document.querySelector("[data-franja='2']")?.click(); await espera(100); anotar("flota (franja)", ancho);
      }
      if (paso === "resultados") {
        document.getElementById("boton-comparar")?.click(); await espera(300); anotar("comparar", ancho);
        errores.cerrarDialogo(); await espera(250);
      }
    }
    const guardado = E.estado.ejecucion;
    const evolucion = Array.from({ length: 250 }, (_, i) => ({ generacion: i + 1, mejor: 0.3 + i / 1000, promedio: 0.25 + i / 1100, peor: 0.1 + i / 1500 }));
    E.estado.ejecucion = { id: "prueba", inicio: Date.now() - 65000, fase: "optimizando", fallo: null, terminado: false, evolucion,
      progreso: { generacion: 250, total_generaciones: 1000, aptitud_mejor: 0.549, aptitud_promedio: 0.48, aptitud_peor: 0.27, tiempo_min: 1001, costo_mxn: 12345, distancia_km: 123.4, camiones_enviados: 3 } };
    E.irA("ejecucion"); await espera(250); anotar("ejecución en vivo", ancho);
    E.estado.ejecucion = guardado; E.irA("algoritmo"); await espera(200);
    errores.mostrarEscenarioImposible([
      { codigo: "punto_excede_capacidad", point_id: "P12", vehicle_id: null, mensaje: "P12 tiene 13,500 kg y el camión más grande carga 12,000 kg.", detalle: {} },
      { codigo: "flota_insuficiente", point_id: null, vehicle_id: null, mensaje: "Hay 41,500 kg de basura y entre todos los camiones cargan 38,000 kg.", detalle: {} }]);
    await espera(300); anotar("error: escenario imposible", ancho); errores.cerrarDialogo(); await espera(250);
    errores.mostrarSinSolucion({ mejor_no_valida: { camiones: [{ vehicle_id: "V3", salida: "06:00", regreso: "14:22" }], violaciones: [{ tipo: "regreso_tardio", vehicle_id: "V3", minutos: 22, mensaje: "" }] } }, () => {});
    await espera(300); anotar("error: sin solución", ancho); errores.cerrarDialogo(); await espera(250);
    errores.mostrarServicioNoDisponible("No se pudo conectar con http://localhost:8002.", () => {});
    await espera(300); anotar("error: servicio", ancho); errores.cerrarDialogo(); await espera(250);
  }
  E.irA("resultados");
  return tabla;
};
