# Tarea 06b · Gráfica de aptitud: eje partido en dos bandas (Mejor y Promedio arriba, Peor abajo)

**Estado:** hecha
**Escrita:** 2026-12-02 · sesión de diseño
**Rama:** `development`. Copia principal, sin worktree. Si `origin/main` tiene commits que `development` no tiene, haz `git merge origin/main` antes de empezar. Sin push.
**Grafo:** 2.4 (**no lo edites**) · **Contrato:** `ai/contrato.md` v1.2 (**no lo edites**)
**Skills:** `/ponytail` (nivel full). Para la interfaz usa las de CLAUDE.md (regla 8) que existan en la sesión; las que no existan, hazlas a mano y dilo en el reporte. Figma es la fuente visual: **no lo modifiques**.
**Dispositivo:** Node, pytest y navegador. Valhalla es opcional (ver Parte C).

Es **una sola tarea con un único propósito**: que en la gráfica de aptitud se vean **las tres líneas** (Mejor, Promedio y Peor) **y separadas**, como en la propuesta aprobada en Figma. **No se cambia ningún dato ni ningún cálculo del motor.**

## Contexto (por qué la Tarea 06 no bastó)
La Tarea 06 acercó el eje a Mejor y Promedio y dejó la Peor **fuera de escala** con una marca de texto. El usuario quiere ver las tres líneas. Con datos reales (Mejor ≈ 0.53, Promedio ≈ 0.50, Peor ≈ 0.01) un eje lineal único no puede mostrar las tres separadas, así que se **parte el eje en dos bandas**, cada una con su propia escala. La Peor es un dato correcto (se mide antes de la poda e incluye hijos inválidos con penalización): **no se toca**.

## Lectura obligatoria
1. `CLAUDE.md`, `ai/README.md`.
2. `frontend/js/graficas.js`, `frontend/js/ejes.js`, `frontend/pruebas/ejes.test.mjs`, `frontend/pruebas/datos.test.mjs`.
3. `ai/handoff/historial/06-grafica-eje-acercado.md` y `reporte-06.md` (lo que ya se hizo: `UMBRAL_PEOR`, `peorFuera`, plugin `marcaPeorFuera`).
4. **Referencia visual: `docs/diseno/10-grafica-eje-partido.png`** (a la izquierda, «Hoy»; a la derecha, **«Propuesta»**, la que se implementa). Está en Figma, archivo `wKo4YY7ojVWUc3SnUS6O9q`, frame `67:603` (propuesta `67:649`, hoy `67:608`). El MCP de Figma no respondió en la tarea anterior (Dev Mode apagado): intenta leerlo con `/figma-design-to-code`; si no responde, usa el PNG y dilo. Los datos del dibujo son **de ejemplo con la forma de una corrida real**, no una corrida.

## La propuesta (medidas del Figma, tarjeta de Resultados 440 × 203, área de curvas de 116 px)
| Elemento | Medida |
|---|---|
| Banda de arriba (Mejor y Promedio) | de y 6 a y 80 (74 px, ≈ 64 % del área). Escala acercada (`rango` sin Peor de `ejes.js`), 2 marcas en el eje (máximo y mínimo; en el ejemplo 0.54 y 0.47) y línea guía intermedia |
| Hueco con corte | de y 80 a y 92 (12 px, ≈ 10 %), con el símbolo de corte «≈» a la izquierda: dos trazos diagonales cortos (x 0 a 6, y 82 a 90), 1.2 px, `#4d4d4d` |
| Banda de abajo (Peor) | de y 92 a y 110 (18 px, ≈ 16 %). Escala propia: de 0 al máximo de la Peor con margen, redondeada a 0.01 (en el ejemplo 0.00 y 0.03); 2 marcas |
| Etiquetas del eje | 24 px de ancho, alineadas a la derecha, Geist Mono 10 px, como las actuales |
| Guías | `rgba(15, 15, 15, 0.08)`, 1 px, en los límites de cada banda |
| Trazos | los de siempre: Mejor 2.5 px `#0f0f0f`, Promedio 1.5 px `#6b6b6b`, Peor 1.5 px `#808080` `[3, 2]` |

En la tarjeta en vivo (560 × 268, curvas de 170 px) conserva **las mismas proporciones** (64 % / 10 % / 16 %).

## Reglas que no se rompen
1. **Ningún dato cambia.** No se toca `backend/`, `datos/`, `ai/contrato.md` ni el JSON de resultados. `git diff --stat -- backend datos` debe quedar **vacío**. No se filtra, suaviza, recorta ni recalcula `mejor`, `promedio` ni `peor`.
2. Cada serie se dibuja con su valor real en su banda. El cuadro del cursor muestra los tres valores reales (como hoy), esté la serie en la banda que esté.
3. **Cuándo se parte:** con la regla ya existente (`UMBRAL_PEOR`, `peorFuera` → renómbralo `partido` si prefieres). Si los tres valores caben juntos (como `datos/ejemplo_resultado.json`), se dibuja **un solo eje como hoy**, sin partir. **«Ver desde 0» no cambia:** un solo eje de 0 a 0.6 con las tres líneas completas.
4. No hay escala logarítmica, ni dos gráficas, ni dos lienzos: **un solo lienzo de Chart.js** (versión 4.6.2 en `frontend/vendor/chartjs`).
5. Se mantienen los tamaños de tarjeta (440 × 203 y 560 × 268), los trazos, las curvas `monotone` y el resto de lo aprobado.

---

## Parte A · Dos ejes apilados en un solo lienzo
1. Usa los ejes apilados de Chart.js 4 (`stack` y `stackWeight` en las escalas). `y` queda para Mejor y Promedio; agrega `yPeor` para la Peor (`yAxisID`). Cuando **no** se parte, la Peor va en `y` y `yPeor` se oculta (`display: false`); el cambio entre un modo y otro debe funcionar al vuelo.
2. Proporciones 64 % / 10 % / 16 % (con el hueco). Si Chart.js no deja un hueco entre ejes apilados, consíguelo de la forma más simple (por ejemplo un tercer eje apilado vacío entre los dos, o `grace`), y dilo en el reporte.
3. **Recorte por banda:** lo que cae fuera de su banda **no se pinta** ni en el hueco ni en la otra banda. Caso real: las primeras generaciones del Promedio quedan por debajo de la banda de arriba y no deben invadir el hueco ni la banda de abajo. Si Chart.js recorta solo con el área completa, usa un plugin que aplique `ctx.clip()` con el rectángulo de la banda de cada serie (en `beforeDatasetDraw`). Es un recorte visual: el dato no se mueve.
4. **Rango de la banda de abajo** (función pura nueva en `ejes.js`): de 0 al máximo de `peor` (sin las primeras generaciones, mismo `IGNORAR`) más margen del 12 %, redondeado a 0.01 hacia afuera, con rango mínimo de 0.02.
5. **En vivo:** las dos bandas **solo se amplían** (el mínimo solo baja, el máximo solo sube), igual que hoy; las marcas no deben brincar a cada generación. Si la regla pasa de «un eje» a «partido» durante la corrida, el cambio es un solo salto (al cruzar el 10 % de `total`, que ya recalcula el rango), no uno por generación.
6. Quita la marca de texto «Peor ↓ …» (`marcaPeorFuera`) y su código: la banda de abajo la reemplaza. La marca de la generación actual (punto lima) sigue en Mejor.
7. Dibuja el símbolo de corte «≈» y las guías en el lienzo (plugin), para que salgan en el PNG.

## Parte B · Textos, accesibilidad y PNG
1. `aria-label` del lienzo cuando esté partido: «…; la peor aptitud se muestra en una banda aparte con otra escala».
2. El título del PNG pasa a «Evolución de aptitud · Eje partido» (cuando esté partido) y el PNG sale con las dos bandas, el corte y las marcas.
3. El pie no cambia. El botón «Ver desde 0» (y «Ver acercado») sigue igual.
4. Contraste de las etiquetas y del corte ≥ 3:1 sobre el fondo de la tarjeta.

## Parte C · Comprobar con datos reales
1. En tus corridas reales la Peor ronda 0.01, pero `frontend/pruebas/evolucion_real.json` (demo, matrices `e7b44b6c`, semilla 42) la trae en 0.43 a 0.48. **Averigua por qué difieren** (matrices, semilla, escenario o versión del motor) y anótalo en «Dudas»; **no cambies el motor**. Si Valhalla está encendido, corre una evolución real con la demo (200 × 600) y guárdala como `frontend/pruebas/evolucion_real_peor_baja.json` (solo `evolucion`). Si no puedes, crea `frontend/pruebas/evolucion_sintetica_peor_baja.json` con la forma de la corrida del usuario (Mejor 0.505 a 0.527, Promedio ruidoso entre 0.48 y 0.515, Peor entre 0.002 y 0.028) y **dilo claramente** en el reporte y en el nombre de la prueba.
2. Verifica en el navegador (modo demo para el flujo; para la forma real, una página temporal fuera del repositorio con `graficas.js`): Resultados y en vivo, partido, un solo eje y «Ver desde 0», con 50, 300 y 600 generaciones, a 1280 × 720 y 1440 × 900.
3. **Mide y reporta** (px entre los centros de los trazos, generación 300):

   | Dato | Hoy | Debe quedar |
   |---|---|---|
   | Separación Mejor–Promedio, Resultados (440 × 203) | ~4 px | **≥ 18 px** (Figma ≈ 20) |
   | Separación Mejor–Promedio, en vivo (560 × 268) | ~5 px | **≥ 25 px** |
   | La Peor | fuera de escala | **visible en su banda**, sin invadir el hueco |

4. Con `ejemplo_resultado.json` la gráfica **debe verse como hoy**: un solo eje, tres líneas, sin corte.
5. **Diezmado (solo medir, no cambiar):** compara los puntos que `lttb` dibuja del Promedio (`PUNTOS_MAX_GRAFICA = 150`) con las 600 generaciones reales y reporta si alguna oscilación real se pierde o se exagera. No toques `PUNTOS_MAX_GRAFICA` en esta tarea.

## Parte D · Pruebas de que los datos no cambian
1. Node: con la evolución congelada (`Object.freeze` profundo), `rangoEjeY`, el rango de la Peor, `ampliarRango` y `cargar`/`agregar` no la mutan (`JSON.stringify` idéntico antes y después) y los puntos de cada serie conservan cada valor sin redondeo.
2. Node: el rango de la banda de abajo (casos: Peor 0.002–0.028, Peor plana, pocas generaciones) y que en vivo solo se amplía.
3. Node: el cuadro del cursor devuelve el `peor` real aunque la serie esté en la banda de abajo.
4. `pytest` completo igual que antes y `git diff --stat -- backend datos` vacío.
5. Descarga el PNG partido y sin partir y revisa que se vean como la referencia.

## Paso final · Comprobaciones y reporte
- Node (todos los `*.test.mjs`) y `pytest` en verde; API y Valhalla apagados al final.
- Capturas en `ai/handoff/capturas/t06b-*.png` (no se versionan): Resultados y en vivo, partido, un solo eje y desde 0, y el PNG descargado, junto a la referencia.
- Commits sin coautores y sin `push`: `fix(interfaz): eje partido en dos bandas, la Peor visible en su banda`, `test(interfaz): la gráfica partida no altera los datos` y `docs(handoff): reporte tarea 06b`.
- Escribe `ai/handoff/reporte.md` (resumen de 10 líneas al inicio, tabla por parte, mediciones antes y después, diferencias con la referencia de Figma, dudas, skills usadas), cópialo a `ai/handoff/historial/reporte-06b.md` y cambia **Estado** de este archivo a «hecha». Escribe «REQUIERE REVISIÓN HUMANA» junto a la regla que decide cuándo se parte el eje y el cálculo de los rangos de las bandas.
