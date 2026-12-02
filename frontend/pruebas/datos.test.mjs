// La gráfica de aptitud no altera los datos de la evolución (Tarea 06, Parte D). Correr: node --test frontend/pruebas/datos.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { ampliarRango, puntosDe, rangoEjeY, rangoPeor, textoPeorFuera, valorEnGeneracion } from "../js/ejes.js";

const leer = (ruta) => JSON.parse(readFileSync(new URL(ruta, import.meta.url), "utf8"));
const congelar = (x) => { Object.values(x).forEach((v) => typeof v === "object" && congelar(v)); return Object.freeze(x); };
const conjuntos = { real: leer("./evolucion_real.json"), ejemplo: leer("../../datos/ejemplo_resultado.json").evolucion };

for (const [nombre, original] of Object.entries(conjuntos)) {
  test(`${nombre}: rango, ampliación y puntos no modifican ni redondean la evolución`, () => {
    const antes = JSON.stringify(original);
    const evolucion = congelar(structuredClone(original)); // si algo la escribe, lanza
    rangoEjeY(evolucion);
    rangoPeor(evolucion);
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

test("la marca muestra el mínimo y el máximo reales de la peor", () => {
  const { min, max } = rangoPeor(conjuntos.real);
  assert.equal(textoPeorFuera({ min, max }), `Peor ↓ ${min.toFixed(2)}–${max.toFixed(2)}`);
});
