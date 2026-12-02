# Tarea 06 · Gráfica de aptitud: que Mejor y Promedio se separen, sin tocar los datos

**Estado:** hecha
**Escrita:** 2026-12-02 · sesión de diseño
**Rama:** `development`. Copia principal, sin worktree. Si `origin/main` tiene commits que `development` no tiene (el PR ya se fusionó), haz `git merge origin/main` antes de empezar. Sin push.
**Grafo:** 2.4 (**no lo edites**) · **Contrato:** `ai/contrato.md` v1.2 (**no lo edites**)
**Skills:** `/ponytail` (nivel full). Para la interfaz usa las de CLAUDE.md (regla 8) que existan en la sesión; las que no existan, hazlas a mano y dilo en el reporte. Figma es la fuente visual, **no lo modifiques**: lista cada diferencia con el diseño para que el chat de diseño lo actualice.
**Dispositivo:** todo se hace con Node, pytest y el navegador. Valhalla es opcional (ver Parte C).

Es **una sola tarea con un único propósito**: ajustar el dibujo de la gráfica de aptitud para que Mejor y Promedio no se vean pegadas y se parezcan más al Figma. **No se cambia ningún dato ni ningún cálculo.** Haz solo lo que pide; sin ampliar el alcance. Si algo no cuadra, decide lo más simple y anótalo en «Dudas» del reporte.

## Lectura obligatoria
1. `CLAUDE.md` y `ai/README.md`.
2. `frontend/js/graficas.js` y `frontend/js/ejes.js` (el eje) y `frontend/pruebas/ejes.test.mjs`.
3. `ai/handoff/historial/reporte-05.md`, secciones de la gráfica (Parte A y Rondas 1 y 2), y `DESIGN.md`.
4. Figma (archivo `wKo4YY7ojVWUc3SnUS6O9q`, léelo con el MCP; carga `/figma-design-to-code` antes de `get_design_context`): tarjeta de Resultados `5:913` y en vivo `29:964`; trazos `5:938`–`5:940` y `29:997`–`29:999`. Si el MCP no responde, usa `docs/diseno/05-resultados.png` y `04-ejecucion-en-vivo.png` y dilo.

## El problema, medido por el chat de diseño
Con una corrida real (46 puntos, 600 generaciones) las líneas se ven así: Mejor ≈ 0.55 (llega en unas 15 generaciones y queda casi plana), Promedio ≈ 0.52 a 0.54 con ruido, **Peor ≈ 0.01**. El «eje acercado» actual toma como mínimo la Peor, así que va de 0.00 a 0.61 y Mejor y Promedio, separadas unas 0.02, ocupan unos 4 px de alto.

Por qué la Peor vale casi 0 (**es correcto, no se arregla**): `metricas` en `genetico/algoritmo.py` la mide después de la mutación y antes de la poda, y ahí hay hijos inválidos con penalización (aptitud = 1 / (1 + F + 10·V)).

El Figma se dibujó con `datos/ejemplo_resultado.json` (Mejor 0.31 → 0.53, Promedio 0.21 → 0.50, Peor 0.11 a 0.16), que no se parece a una corrida real. Esa forma no se puede ni se debe reproducir.

## Reglas que no se rompen
1. **Ningún dato cambia.** No se toca `backend/`, `datos/`, `ai/contrato.md` ni el JSON de resultados. `git diff --stat -- backend datos` debe quedar **vacío** al final. No se filtra, suaviza, recorta ni recalcula `mejor`, `promedio` ni `peor`.
2. **La Peor se dibuja con su valor real.** Si queda por debajo del eje visible, el lienzo la recorta (visual); el dato no se mueve. El cuadro del cursor y el PNG siguen mostrando el valor real (por ejemplo «Peor: 0.01»).
3. **«Ver desde 0» no cambia:** sigue mostrando las tres líneas completas de 0 a 0.6 (o más si la Mejor pasa de 0.6).
4. **No se agregan ejes cortados, escalas logarítmicas ni dos gráficas.**
5. Mantén lo que ya está aprobado: tamaños de tarjeta (440 × 203 y 560 × 268), trazos (Mejor 2.5 px `#0f0f0f`, Promedio 1.5 px `#6b6b6b`, Peor 1.5 px `#808080` `[3, 2]`), halos y curvas `monotone`.

---

## Parte A · El eje acercado se calcula con Mejor y Promedio

En `ejes.js`, el rango acercado decide **qué series lo definen**:

1. Calcula el rango como hoy (margen 12 %, redondeo a 0.01, rango mínimo 0.02, primeras generaciones fuera), pero con **dos variantes**: (a) con Peor, Promedio y Mejor; (b) solo con Promedio y Mejor.
2. **Regla de elección** (constante con nombre y comentario, `UMBRAL_PEOR = 0.5`): si `alto de (b) / alto de (a) < UMBRAL_PEOR`, usa (b) y marca `peorFuera = true`; si no, usa (a) como hoy. Así una corrida real (rango de (b) ≈ 0.08 contra ≈ 0.55 de (a)) se acerca, y `ejemplo_resultado.json` (≈ 0.32 contra ≈ 0.43) sigue mostrando las tres líneas como en Figma.
3. `rangoEjeY` devuelve `{ min, max, peorFuera }`. Un valor de `peor` por debajo de `min` no ensancha el rango en el caso (b).
4. **En vivo (`ampliarRango`):** el rango sigue sin brincar: solo se amplía (el mínimo solo baja, el máximo solo sube). Si al llegar más datos la regla cambia de (b) a (a), el rango se amplía; nunca se encoge. Conserva el recálculo único al pasar el 10 % de `total`.
5. Actualiza `ejes.test.mjs`: corrida real (usa la evolución de la Parte C), el ejemplo del Figma, rango plano, pocas generaciones y la regla de no encoger en vivo.

## Parte B · Marca de «Peor fuera de escala»

Cuando `peorFuera` sea verdadero, el usuario debe saber que la Peor existe y dónde está, sin inventar nada:

1. Un plugin de Chart.js (como `marcaActual`) dibuja pegado al borde inferior del área de curvas, a la derecha, una flecha hacia abajo y el texto «Peor ↓ 0.00–0.03» (mínimo y máximo reales de `peor` después de las primeras generaciones, 2 decimales, Geist Mono 11 px, `#808080`... si no llega a 3:1 sobre blanco usa `#6b6b6b`).
2. Se dibuja en el lienzo, así que **sale también en el PNG descargado**. El título del PNG pasa a «Evolución de aptitud · Eje acercado · Peor fuera de escala» solo cuando `peorFuera` es verdadero.
3. El pie conserva «Eje acercado». No agregues más texto al pie (ya está lleno en vivo).
4. `aria-label` del lienzo: agrega «la peor aptitud queda fuera de escala» cuando aplique.
5. No debe tapar el último punto de Mejor ni la marca de la generación actual.

## Parte C · Comprobar con datos reales, no con el ejemplo

1. Genera una evolución **real** sin Valhalla: `motor.ejecutar` con `datos/demo_suchiapa.json` y las matrices ya guardadas en `scripts/salida/matrices_demo_suchiapa_*.json` (usa el archivo que corresponda a la huella actual de la demo; si ninguno coincide, genera con Valhalla encendido o repórtalo). Semilla fija, 200 × 600. Guarda **solo** `evolucion` en `frontend/pruebas/evolucion_real.json` (es el insumo de las pruebas de Node).
2. Anota en el reporte los valores de `mejor`, `promedio` y `peor` en las generaciones 1, 10, 15, 100, 300 y 600.
3. Verifica en el navegador (modo demo para el flujo; para ver la forma real, una página temporal fuera del repositorio que use `graficas.js` con ese JSON, o `SIRUGA_MODO=real` si tienes Valhalla): Resultados y en vivo, acercado y «Ver desde 0», con 50, 300 y 600 generaciones, a 1280 × 720 y 1440 × 900.
4. **Mide y reporta** (px entre el centro de los trazos, en la generación 300, acercado):

   | Dato | Antes | Debe quedar |
   |---|---|---|
   | Separación Mejor–Promedio en Resultados (tarjeta de 440 × 203) | ~4 px (medida a ojo) | **≥ 20 px** |
   | Separación Mejor–Promedio en vivo (560 × 268) | ~4 px | **≥ 25 px** |

   Compara también con la separación en Figma (`5:938`–`5:940`) y di cuánto difiere.
5. Con `ejemplo_resultado.json` la gráfica **debe verse como hoy** (tres líneas, sin marca de Peor).

## Parte D · Prueba de que los datos no cambian

1. Prueba de Node: congela con `Object.freeze` (profundo) la evolución real y la del ejemplo, ejecuta `rangoEjeY`, `ampliarRango` y `cargar`/`agregar` de la gráfica (o sus partes puras), y comprueba que `JSON.stringify` es idéntico antes y después y que `completos` conserva cada valor sin redondeo.
2. Prueba de Node de la regla: cada serie conserva su valor en el cuadro del cursor (la función del tooltip devuelve el `peor` real aunque quede fuera del eje).
3. `pytest` completo en verde, igual que antes de empezar, y `git diff --stat -- backend datos` vacío.
4. Descarga el PNG con `peorFuera` y sin él y revisa que las tres series y la marca se vean como se describe.

## Paso final · Comprobaciones y reporte
- Node (todos los `*.test.mjs`) y `pytest` en verde; API y Valhalla apagados al final.
- Capturas en `ai/handoff/capturas/t06-*.png` (no se versionan): antes y después, Resultados y en vivo, acercado y desde 0, y el PNG descargado.
- Commits sin coautores y sin `push`: `fix(interfaz): eje acercado a Mejor y Promedio; la Peor se marca fuera de escala`, `test(interfaz): la gráfica no altera los datos de la evolución` y el del reporte `docs(handoff): reporte tarea 06`.
- Escribe `ai/handoff/reporte.md` (resumen de 10 líneas al inicio, tabla por parte, mediciones antes y después, diferencias con Figma, dudas, skills usadas), cópialo a `ai/handoff/historial/reporte-06.md` y cambia **Estado** de este archivo a «hecha». Escribe «REQUIERE REVISIÓN HUMANA» junto a todo lo que toque el cálculo del rango del eje y la regla `UMBRAL_PEOR`.
