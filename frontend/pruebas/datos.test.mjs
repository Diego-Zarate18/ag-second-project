// La gráfica de aptitud no altera los datos de la evolución (Tarea 06, Parte D). Correr: node --test frontend/pruebas/datos.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { ampliarRango, puntosDe, rangoBandaPeor, rangoEjeY, valorEnGeneracion } from "../js/ejes.js";

const leer = (ruta) => JSON.parse(readFileSync(new URL(ruta, import.meta.url), "utf8"));
const congelar = (x) => { Object.values(x).forEach((v) => typeof v === "object" && congelar(v)); return Object.freeze(x); };
const conjuntos = { real: leer("./evolucion_real.json"), sintetica_peor_baja: leer("./evolucion_sintetica_peor_baja.json"), ejemplo: leer("../../datos/ejemplo_resultado.json").evolucion };

for (const [nombre, original] of Object.entries(conjuntos)) {
  test(`${nombre}: rango, ampliación y puntos no modifican ni redondean la evolución`, () => {
    const antes = JSON.stringify(original);
    const evolucion = congelar(structuredClone(original)); // si algo la escribe, lanza
    rangoEjeY(evolucion);
    rangoBandaPeor(evolucion);
    let rango = null;
    const vistas = [];
    for (const g of evolucion) { vistas.push(g); rango = ampliarRango(rango, vistas, evolucion.length); }
    const puntos = puntosDe(evolucion);
    assert.equal(JSON.stringify(evolucion), antes);
    ["mejor", "promedio", "peor"].forEach((clave, i) => assert.deepEqual(puntos[i].map((p) => p.y), evolucion.map((g) => g[clave])));
  });

  test(`${nombre}: el cuadro del cursor da el valor real de cada serie, esté o no dentro del eje`, () => {
    for (const g of conjuntos[nombre].filter((_, i) => i % 37 === 0)) {
      ["mejor", "promedio", "peor"].forEach((s) => assert.equal(valorEnGeneracion(conjuntos[nombre], g.generacion, s), g[s]));
    }
  });
}

test("el rango no cambia los valores aunque la serie esté en la banda de abajo", () => {
  const evolucion = congelar(structuredClone(conjuntos.sintetica_peor_baja));
  const { peor } = rangoEjeY(evolucion);
  assert.ok(peor.max < 0.1);
  // el cuadro del cursor lee la evolución, no el lienzo: devuelve el peor real, sin redondeo
  for (const g of evolucion) assert.equal(valorEnGeneracion(evolucion, g.generacion, "peor"), g.peor);
});
