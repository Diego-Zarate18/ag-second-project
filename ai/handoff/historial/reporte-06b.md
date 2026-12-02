# Reporte · Tarea 06b · Gráfica de aptitud con eje partido

**Estado:** hecha

## Resumen (10 líneas)
1. La gráfica ahora parte el eje en dos bandas en un solo lienzo de Chart.js: Mejor y Promedio arriba (acercado), Peor abajo con su propia escala.
2. Proporciones 64 / 10 / 16 con un hueco entre bandas (tercer eje apilado vacío) y el símbolo «≈» dibujado en el lienzo; sale en el PNG.
3. Cada serie se recorta a su banda (Chart.js ya recorta al área de su propio eje): el Promedio de las primeras generaciones no invade el hueco ni la banda de abajo.
4. Se partió con la regla que ya existía (`UMBRAL_PEOR`); `peorFuera` pasó a llamarse `partido`. Si los tres valores caben juntos, queda un solo eje como antes. «Ver desde 0» no cambió.
5. Función nueva `rangoBandaPeor` en `ejes.js`: de 0 al máximo de la Peor (sin el primer 10 %) + 12 %, redondeado a 0.01 hacia afuera, mínimo 0.02.
6. En vivo las dos bandas solo se amplían; de «partido» a «un eje» es un solo salto y nunca de uno a partido. Corrida sintética de 600 generaciones: 4 cambios de rango.
7. Separación Mejor–Promedio (gen. 300): 41 px en Resultados (antes ~4) y 56 px en vivo (antes ~5). La Peor se ve completa dentro de su banda.
8. Quité la marca «Peor ↓ …» (`marcaPeorFuera`, `rangoPeor`, `textoPeorFuera`). `aria-label` y título del PNG nuevos.
9. Node: 51 pruebas en verde; `pytest`: 152 pasaron; `git diff --stat -- backend datos` vacío. Nada se tocó en el motor ni en los datos.
10. API, servidores y Valhalla apagados. Sin `push`. Los datos de la «Peor baja» son **sintéticos** (ver Parte C).

## Por parte
| Parte | Hecho |
|---|---|
| A | `graficas.js`: ejes apilados `yPeor`, `yHueco` y `y` (Chart.js apila de abajo hacia arriba en el orden declarado, por eso `y` va al final). Al partir se cambia `yAxisID` de la Peor y los pesos; al volver, la Peor regresa a `y` y los otros dos ejes no ocupan lugar. Plugin `corteEje` dibuja el «≈». Un solo lienzo. **REQUIERE REVISIÓN HUMANA** |
| B | `aria-label` «…; la peor aptitud se muestra en una banda aparte con otra escala». Título del PNG «Evolución de aptitud · Eje partido». Corte `#4d4d4d` (8.1:1) y etiquetas igual que antes |
| C | Ver abajo. Datos: `frontend/pruebas/evolucion_sintetica_peor_baja.json` (**sintética**) |
| D | `ejes.test.mjs` (banda de la Peor: 0.002–0.028, plana, pocas generaciones; en vivo solo se amplía; un solo salto) y `datos.test.mjs` (evolución congelada con `Object.freeze`, valores sin redondeo, cuadro del cursor con el `peor` real) |

## Regla que decide el corte y rangos — REQUIERE REVISIÓN HUMANA
- `UMBRAL_PEOR = 0.3` y `rangoEntre` / `rangoBandaPeor` en `frontend/js/ejes.js`. La regla no cambió; solo pasa de «dejar fuera» a «partir».
- Con la corrida real de la demo (Peor 0.25–0.48) la regla también parte, y la banda de abajo queda de 0 a 0.54 con la Peor dentro. Se ve bien, pero ahí partir no era necesario; decidir si se quiere otra regla.

## Mediciones (px entre centros de trazo, gen. 300; tamaños fijos 440 × 203 y 560 × 268)
| Dato | Antes | Después |
|---|---|---|
| Separación Mejor–Promedio, Resultados | ~4 px | **41.2 px** (≥ 18; Figma ≈ 20) |
| Separación Mejor–Promedio, en vivo | ~5 px | **56.3 px** (≥ 25) |
| La Peor | fuera de escala | visible en su banda (y 165.8 dentro de 155.4–187), sin invadir el hueco |
| Ejemplo (`ejemplo_resultado.json`) | un solo eje | un solo eje, 12.2 px, igual que antes |
| 50 generaciones | – | partido, 16.5 px |
| En vivo, cambios del rango (600 gen.) | – | 4 |

Las bandas miden 71 % / 11 % / 18 % del área (64:10:16 normalizado), igual a las de Figma (74 : 12 : 18 de 104 px).

## Diezmado (solo medir)
Con la corrida sintética (600 gen., ruido blanco) `lttb` dibuja 150 puntos del Promedio: rango real 0.4801–0.515, dibujado 0.4801–0.5149 (no se pierde ningún extremo), pero la desviación estándar pasa de 0.0106 a 0.0132: **exagera** la oscilación porque `lttb` elige los puntos más extremos. Con datos reales suaves esto casi no se nota. No se tocó `PUNTOS_MAX_GRAFICA`.

## Diferencias con la referencia de Figma
- El MCP de Figma no se consultó otra vez; se usó `docs/diseno/10-grafica-eje-partido.png`.
- Las etiquetas del eje de arriba son 2 (máximo y mínimo) con guía en medio, como en la propuesta. El título «Aptitud» sigue en el eje (no aparece en el dibujo de Figma).
- El «≈» está 42 px a la izquierda del borde derecho del eje (a la izquierda de las etiquetas, para no taparlas); en Figma son dos trazos de 6 px en el borde izquierdo.
- Los dibujos son de lienzo de página temporal (440 × 203 y 560 × 268), no de la tarjeta completa en pantalla, salvo el recorrido abajo.
- Con un solo eje, el lienzo mide ~6 px menos de margen izquierdo que antes (48.7 contra 55.2 px). No se encontró la causa (la forma de apilar escalas de Chart.js); no hay cortes de texto.

## Parte C · Peor 0.01 contra 0.43
- Corrí el motor real (Valhalla encendido, demo de 46 puntos, 200 × 600): Peor 0.25–0.48, igual que `evolucion_real.json`. Por eso **no** guardé `evolucion_real_peor_baja.json`: no tiene la Peor baja.
- En el código, `peor` es la aptitud del último según `ev.clave` antes de la poda (`metricas` en `genetico/algoritmo.py`). Una Peor de 0.01 corresponde a un hijo inválido con penalización; la demo no produce hijos así. No pude confirmar qué difiere en la corrida del usuario (escenario, flota más justa o matrices distintas); no cambié el motor.
- Hice `evolucion_sintetica_peor_baja.json` (Mejor 0.505–0.527, Promedio 0.48–0.515 tras las primeras generaciones, Peor 0.002–0.028). **Es sintética**, hecha con una semilla fija; las pruebas lo dicen en el nombre.

## Dudas
- Si la regla de corte debe cambiar para que la corrida demo (Peor 0.43) no se parta. Hoy se parte.
- Qué escenario usó el usuario para ver Peor ≈ 0.01.
- El recorrido de 1280 × 720 y 1440 × 900 se hizo en la app en modo demo (un solo eje, sin errores de consola, «Ver desde 0» funciona) y en la real (partido, sin errores). No hubo 300 y 600 generaciones en la app completa con la Peor baja: solo en la página temporal.
- No descargué el PNG con el botón real; llamé a `descargar()` y guardé el Blob de salida. Capturas en `ai/handoff/capturas/t06b-*.png` (no versionadas).
- El `git commit` mostró un aviso de saltos de línea (LF→CRLF) en `graficas.js`; no cambié nada.

## Skills
`/ponytail` (full). `/ui-ux-pro-max`, `/impeccable`, `/animate`, `/improve-animations`, `/figma-design-to-code`, `/figma-code-connect`: no usadas; el cambio es de cálculo y de ejes del lienzo, sin diseño nuevo ni animaciones nuevas, y no se tocó Figma ni Code Connect.

## Ajustes posteriores — REQUIERE REVISIÓN HUMANA
- **Símbolo «≈» quitado a propósito** (commit `da355fd`): las dos líneas atravesadas en el eje no se querían. El hueco entre bandas se queda.
- **Anotación del pie:** con el eje partido, `#nota-eje` dice «Eje partido» en lugar de «Eje acercado» (reemplaza, no suma); con un solo eje sigue «Eje acercado» y con «Ver desde 0» no se muestra. «Eje partido · escalas distintas» **no cabe**: en Resultados (pie de 402 px) el grupo derecho se salía 44 px; en vivo el pie ya iba lleno. Por eso el pie dice «Eje partido» (una línea, sin desbordar, medido a 402 y 518 px) y «escalas distintas» queda en el `title` de la nota. El `aria-label` y el título del PNG no dependían de ese texto y no cambiaron.
- **Regla del corte corregida (`ejes.js`):** la banda de la Peor va de su mínimo a su máximo (sin el primer 10 %), margen 12 %, a 0.01 hacia afuera, mínimo 0.02 y no menor que 0. Solo se parte si su máximo queda por debajo del mínimo de la banda de arriba; si se tocan o se cruzan, un solo eje con las tres líneas. `UMBRAL_PEOR` no cambió. En vivo las bandas solo se amplían; si al ampliarse se tocan, pasan a un solo eje (un solo salto, nunca de uno a partido).
- **Discrepancia con lo pedido:** con Peor 0.002–0.028 la regla literal da 0.00 a **0.04** (0.028 + 12 % de 0.026 = 0.0311 → 0.04), no 0.03. Con máximo 0.026 sí sale 0.00–0.03. No cambié el redondeo; hay que decidir si se quiere. La serie sintética (máx. 0.0279) también da 0.04.
- Con la Peor real de la demo (0.25–0.48) y Mejor/Promedio en 0.51–0.53 ya no se parte: queda un solo eje.
- Pruebas: Node 52 en verde, `pytest` 152; `git diff --stat -- backend datos` vacío.
- **Banda de la Peor con sus dos marcas:** con la banda de ~18–21 px Chart.js ocultaba una de las dos etiquetas por `autoSkip` (comprobado: `ticks` quedaba en 1 a 440 × 130–160). `yPeor.ticks.autoSkip: false` lo corrige sin tocar bandas, hueco ni fuente; se ven «0.00» y el máximo, junto a «0.47»/«0.48» de la banda de arriba sin taparse. Prueba: `banda_peor.test.mjs` (revisa el código, no el lienzo). Capturas `t06c-*.png`.
