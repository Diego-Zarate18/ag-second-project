# Diversidad de las tres mejores soluciones

Este documento explica por qué SIRUGA mostraba tres soluciones casi iguales, qué se midió y qué se cambió. Se escribe en tres momentos: **antes** de medir (la explicación a partir del código), **la medición** y **los ajustes** con su resultado.

## 1. Antes de medir: por qué las tres soluciones se parecen

*Escrito el 2026-12-02 por el chat de diseño, a partir del código de `development` (commit `1959b0d`) y de una corrida del usuario: 42 puntos, 25,910 kg, 12 camiones disponibles, población 200, 600 generaciones, cruza 0.85, mutación 0.20 y pesos 0.33 / 0.33 / 0.34.*

En esa corrida las tres soluciones tuvieron aptitud 0.520, 0.520 y 0.519, los mismos 6 camiones y casi las mismas rutas en el mapa: la Solución 3 solo cambia un tramo cerca del depósito. **No es un error en los datos ni en el algoritmo:** es el resultado esperado de tres decisiones de diseño que, juntas, eligen variantes de un mismo plan.

### 1.1 La regla para elegir las tres pide poca diferencia
`motor.elegir_mejores` aplica BC-R21: la primera es la de mayor aptitud y cada una de las siguientes es la primera candidata que **mueve al menos `MIN_PUNTOS_MOVIDOS = 3` puntos de camión** frente a las ya elegidas. Con 42 puntos, eso es el 7 %: en el mapa, mover tres puntos entre rutas casi no se nota. El valor 3 se eligió en la Tarea 03 porque con 5 ya salían menos de tres soluciones (ver 1.2).

### 1.2 Las candidatas son todas vecinas de la mejor
Las tres se eligen del **archivo** (`best_archive`), que guarda solo las **30 mejores soluciones válidas** de toda la ejecución (`TAMANO_ARCHIVO_CANDIDATAS = 30`), una por reparto. Al final de la corrida, las 30 de mayor aptitud son casi siempre retoques de la mejor (un punto que cambia de camión, dos rutas que intercambian un par). Entre ellas no hay ninguna muy distinta, así que ningún umbral más alto puede encontrarla: por eso con un mínimo de 5 «se perdían soluciones».

### 1.3 La población converge muy pronto a un solo valle
- **Poda (μ+λ):** cada generación sobreviven las 200 mejores entre padres e hijos; lo bueno nunca se pierde, pero lo distinto y un poco peor sí.
- **Torneo de 3:** favorece a las mejores al elegir padres.
- **Siembra heurística:** el 20 % de la población inicial sale del vecino más cercano, que ya es buena desde el inicio y atrae a las demás hacia su zona.
- **Repetidos por forma, no por reparto:** la poda quita solo las soluciones idénticas; varias variantes del mismo reparto pueden ocupar la población.

La gráfica de aptitud lo muestra: la Mejor deja de subir hacia la generación 15 y el Promedio queda pegado a ella. La población entera explora un solo valle.

### 1.4 Qué significa
Las tres soluciones no son tres planes alternativos: son el mismo plan con retoques pequeños, y con una diferencia de aptitud menor al 0.2 %. El algoritmo **sí encontró una zona muy buena**; lo que falta es buscar alternativas que difieran de verdad cuando el usuario quiere comparar.

### 1.5 Hipótesis que la medición debe confirmar o descartar
- H1. Las 30 candidatas del archivo mueven pocos puntos frente a la mejor (casi todas, 1 a 4).
- H2. Con un archivo más grande y un mínimo proporcional a los puntos (por ejemplo, 20 %) salen tres soluciones claramente distintas sin cambiar la primera, con poca pérdida de aptitud.
- H3. Con semillas distintas la mejor solución cambia de reparto: hay varios valles buenos.
- H4. La siembra heurística y la poda por forma reducen la diversidad de la población.

## 2. Medición

*Hecha en la Tarea 07 (2026-12-02). No se cambió ningún valor del motor: las variantes se probaron solo en memoria desde `scripts/medir_diversidad.py` y `scripts/medir_parecido.py --archivo N`. Las corridas completas están en `ai/handoff/historial/medicion-07.md`.*

**Escenario.** `datos/siruga-escenario-2026-12-03.json`, el escenario que el usuario guardó (42 puntos, 25,910 kg, 12 camiones, población 200, 600 generaciones, cruza 0.85, mutación 0.20, pesos 0.33 / 0.33 / 0.34). No existía `escenario_usuario_42.json`, que es el nombre que pedía la tarea. Matrices reales de Valhalla. Semillas 1 a 5, las mismas en todo. La Solución 1 de la semilla 1 (aptitud 0.5201, 6 camiones) coincide con la corrida del usuario (0.520). **REQUIERE REVISIÓN HUMANA** (conclusiones sobre aptitud).

**Cómo se midió.** La búsqueda no depende del tamaño del archivo, así que cada combinación de archivo y semilla se corrió una vez y los mínimos se probaron sobre sus candidatas con la misma regla (`elegir_mejores`). En cada fila se comprobó que la Solución 1 no cambia.

### 2.1 Qué hay en el archivo hoy (H1)
*Muestra cuánto se separan de la mejor las 29 candidatas restantes del archivo de 30, sumando las 5 semillas (145 candidatas).*

| Mueven frente a la mejor | 1 punto | 2 | 3 | 4 | 5–9 | 10 o más |
|---|---|---|---|---|---|---|
| Candidatas | 81 | 1 | 14 | 22 | 24 | 3 |

Por semilla, la mediana de puntos movidos es 1 o 3 y el máximo, entre 6 y 11. Las tres elegidas con el mínimo actual (3) mueven entre 3 y 11 puntos entre sí (casi siempre 4) y pierden como máximo 0.13 % de aptitud.

### 2.2 Elegir distinto sin cambiar la búsqueda (H2)
*Muestra, por tamaño de archivo y mínimo de puntos movidos, cuántas soluciones salen (media de las 5 semillas), cuánto pierden la 2 y la 3 frente a la 1 y cuánto se separan. En todas las filas la Solución 1 es la misma.*

| Archivo | Mínimo | Soluciones | Pérdida % (media; máx.) | Puntos movidos entre pares (media; mín.) | ¿Siempre 3, ≤ 2 %, ≥ 8? |
|---|---|---|---|---|---|
| 30 | 3 (hoy) | 3.0 | 0.08; 0.13 | 4.8; 3 | no |
| 30 | 5 | 3.0 | 0.11; 0.17 | 6.9; 5 | no |
| 30 | 8 | 1.6 | 0.14; 0.17 | 9.0; 8 | no |
| 30 | 13 | 1.0 | — | — | no |
| 100 | 5 | 3.0 | 0.11; 0.17 | 6.9; 5 | no |
| 100 | 8 | 2.6 | 0.28; 0.64 | 10.0; 8 | no |
| 100 | 13 | 1.2 | 0.35; 0.35 | 14.0; 14 | no |
| 300 | 5 | 3.0 | 0.11; 0.17 | 6.9; 5 | no |
| 300 | 8 | 3.0 | 0.42; 1.31 | 10.1; 8 | **sí** |
| 300 | 10 | 3.0 | 0.64; 1.41 | 11.8; 10 | **sí** |
| 300 | 13 | 2.4 | 1.10; 1.75 | 14.4; 13 | no |

(Las filas de archivo 30 y 100 con mínimo 3 y 10 están en la medición completa.) El tiempo por corrida fue de 30 a 57 s en todas las combinaciones, sin relación con el tamaño del archivo (la diferencia es ruido del equipo).

### 2.3 ¿Hay varios valles? (H3)
*Compara la Solución 1 de cada semilla con la de las demás.*

Las 5 semillas llegan al mismo plan: entre cualquier par de semillas se mueven 0 o 4 puntos (mediana 4), con 6 camiones en todas, y el mismo tiempo (2,506.94 min) y la misma distancia (710.97 km). Solo cambian el costo (25,227 a 26,933 MXN) y la aptitud (0.5178 a 0.5222).

### 2.4 Diversidad durante la búsqueda (H4)
*Muestra cuántos repartos distintos hay entre los 200 individuos y cuántos puntos se separan en promedio de la mejor, con la siembra heurística actual (20 %) y sin ella (0 %). Media de las 5 semillas; cada celda: repartos distintos / puntos movidos.*

| Siembra | gen. 1 | gen. 15 | gen. 50 | gen. 150 | gen. 300 | gen. 600 |
|---|---|---|---|---|---|---|
| 20 % (actual) | 199 / 24.5 | 85 / 4.5 | 2 / 0.1 | 1 / 0.0 | 1 / 0.0 | 1 / 0.0 |
| 0 % | 200 / 26.4 | 134 / 10.0 | 5 / 4.7 | 1 / 0.1 | 1 / 0.0 | 1 / 0.0 |

Sin siembra heurística, la Solución 1 queda en 0.5188 de aptitud media (con 20 %: 0.5197); las tres elegidas siguen separándose entre 3 y 11 puntos.

### 2.5 Veredicto por hipótesis
- **H1: confirmada.** 81 de 145 candidatas (56 %) mueven un solo punto, y solo 3 (2 %) mueven 10 o más.
- **H2: confirmada con matices.** Con archivo 300 y mínimo 8 o 10 salen siempre 3 soluciones separadas por 8 o más puntos y sin cambiar la primera; con archivo 30 o 100 no alcanza. La pérdida de aptitud llega a 1.3–1.4 % en alguna semilla (por debajo del 2 %). Un mínimo de 13 ya no siempre da 3.
- **H3: descartada.** Las semillas encuentran el mismo plan, no varios.
- **H4: confirmada en parte.** La población se reduce a 1 o 2 repartos hacia la generación 50 (muy antes de la 600). La siembra heurística no es la causa: sin ella pasa lo mismo, solo unas generaciones más tarde. Esta tarea no probó la poda ni el torneo, así que su peso queda **no concluyente**.

**REQUIERE REVISIÓN HUMANA** (conclusiones sobre aptitud).

### 2.6 Opciones con los datos
*No se eligió ni se aplicó ninguna: la decisión es del usuario.* **REQUIERE REVISIÓN HUMANA**

| Opción | Soluciones | Pérdida de aptitud (media; máx.) | Diferencia lograda (puntos movidos, media) | ¿Cambia la Solución 1? | Costo en tiempo |
|---|---|---|---|---|---|
| A. Archivo 300 y mínimo 8 | 3 en las 5 semillas | 0.42 %; 1.31 % | 10.1 | No | Sin diferencia medible (≈ 42 s) |
| B. Archivo 300 y mínimo 10 | 3 en las 5 semillas | 0.64 %; 1.41 % | 11.8 | No | Sin diferencia medible |
| C. Solo subir el mínimo a 5 (archivo 30) | 3 en las 5 semillas | 0.11 %; 0.17 % | 6.9 | No | Ninguno |

Las opciones A y B cambian dos constantes del motor; la C, una. Ninguna cambia que todas las semillas lleguen al mismo plan (H3).

## 3. Ajustes y resultado

*Hecho en la Tarea 08 (2026-12-02). Corridas completas en `scripts/salida/medicion-08.md` (no se versiona) y en `ai/handoff/historial/reporte-08.md`.*

### 3.1 Qué se cambió y por qué
El usuario eligió la **opción A** de 2.6 el 2026-12-02: es la que da siempre tres soluciones separadas por 8 o más puntos con menos pérdida de aptitud. Se cambiaron dos cosas en `backend/siruga/genetico/parametros.py`, y nada más del motor:

- **Archivo de candidatas: 30 → 300** (`TAMANO_ARCHIVO_CANDIDATAS`). Con 30 solo había retoques de la mejor (H1); con 300 ya hay candidatas que mueven 8 o más puntos.
- **Mínimo de puntos movidos proporcional** (`min_puntos_movidos`): el **20 %** de los puntos de recolección, redondeado al entero más cercano y **nunca menos de 3** (el valor fijo anterior). Con 42 puntos da 8 (el valor medido en 2.2); con 46, 9; con 34, 7. El 20 % de un número entero nunca termina justo en .5, así que el redondeo de Python no cambia ningún caso. **REQUIERE REVISIÓN HUMANA**

### 3.2 Antes y después
*Escenario del usuario (42 puntos), semillas 1 a 5, 200 × 600, matrices de Valhalla. «Antes» es la fila archivo 30, mínimo 3 de 2.2; «después», el motor ya cambiado.*

| | Soluciones (media; mín.) | Pérdida de aptitud de la 2 y la 3 (media; máx.) | Puntos movidos entre pares (media; mín.) | Tramos compartidos entre pares (media) |
|---|---|---|---|---|
| Antes (archivo 30, mínimo 3) | 3.0; 3 | 0.08 %; 0.13 % | 4.8; 3 | 34 de 48 (71 %) |
| Después (archivo 300, mínimo 8) | 3.0; 3 | 0.42 %; 1.31 % | 10.1; 8 | 21 de 48 (44 %) |

El «después» coincide cifra por cifra con la fila archivo 300, mínimo 8 de la Tarea 07 (aptitudes, pérdida, puntos movidos y tramos de cada semilla).

Con los otros escenarios (no se midieron antes ni se calibró nada para ellos):

| Escenario | Mínimo | Soluciones | Pérdida (media; máx.) | Puntos movidos (media; mín.) |
|---|---|---|---|---|
| `demo_suchiapa.json` (46 puntos) | 9 | 3 en las 5 semillas | 0.71 %; 1.49 % | 15.4; 9 |
| `ejemplo_escenario.json` (34 puntos, matrices de ejemplo) | 7 | 3 en las 5 semillas | 0.56 %; 1.32 % | 10.7; 7 |

### 3.3 Lo que no cambia
- **La Solución 1:** en las 5 semillas tiene la misma aptitud, los mismos totales y el mismo reparto con archivo 30 y con archivo 300 (0.5201, 0.5201, 0.5181, 0.5178 y 0.5222, las mismas de 2.2).
- **La búsqueda:** cruza, mutaciones, torneo, poda, siembra y evaluación son las mismas; solo cambia cuántas candidatas se guardan y cómo se eligen las tres.
- **El tiempo:** con las mismas semillas, 43.5 s por corrida con archivo 30 y 44.7 s con 300 (+2.8 %, dentro del ruido del equipo: por semilla va de −10 % a +19 %).

### 3.4 Límites conocidos
- El 20 % se midió con 42 puntos. Con 34 y 46 puntos se reporta el resultado, pero no se calibró.
- El escenario tiene un óptimo claro (H3): todas las semillas llegan al mismo plan. La 2 y la 3 son alternativas algo peores (hasta 1.3 % menos aptitud), no empates.
- La población converge hacia la generación 50 (H4) y eso no se cambió: las alternativas salen del archivo, no de una búsqueda más diversa.

### 3.5 Para la defensa
Ahora las tres soluciones son distintas porque se eligen entre 300 candidatas y cada una debe cambiar de camión al menos el 20 % de los puntos: entre cualquier par se mueven en promedio 10.1 puntos (antes 4.8), y comparten el 44 % de los tramos en lugar del 71 %, con una pérdida media de aptitud de solo 0.42 %.

## 4. Con la zona ampliada

*Hecho en la Tarea 11 (2026-12-03) con `scripts/medir_zona.py`; no se cambió ningún valor del motor.* **REQUIERE REVISIÓN HUMANA** (causa de la solución única).

**Qué se vio.** Con el escenario del usuario (`datos/siruga-escenario-2026-12-03.json`: 42 puntos, 12 camiones, 200 × 600) y las matrices de Valhalla **de la zona ampliada** (Tarea 10), el botón «Comparar las N soluciones» no aparecía porque `resultado.soluciones.length` era 1: la interfaz solo lo mostraba con 2 o más. No se había perdido el botón. (Las matrices de antes de ampliar la zona, guardadas en `scripts/salida/`, daban 3 soluciones en 4 de 4 semillas medidas, con candidatas que movían hasta 14–16 puntos; por eso la Tarea 08 no lo vio. Con las nuevas, la Solución 1 usa 11 de 12 camiones.)

**Cuántas soluciones salen.** Una corrida por fila, archivo de 300 candidatas, mínimo `min_puntos_movidos` = 8 (el 20 % de 42). «Movidos» son los puntos que cada candidata cambia de camión frente a la mejor.

| Semilla | Candidatas en el archivo | Movidos frente a la mejor (mediana) | Movidos (máx.) | Candidatas que mueven ≥ 8 | **Soluciones** | Con mínimo 3 / 5 / 6 | Pérdida de aptitud de la 2 y la 3 (%) |
|---|---|---|---|---|---|---|---|
| 1 | 300 | 3 | 6 | 0 | **1** | 3 / 2 / 2 | — |
| 2 | 300 | 4 | 8 | 3 | **3** | 3 / 3 / 3 | 1.53; 1.85 |
| 3 | 300 | 2 | 7 | 0 | **1** | 3 / 3 / 2 | — |
| 4 | 300 | 3 | 8 | 1 | **2** | 3 / 3 / 3 | 0.26 |
| 5 | 300 | 3 | 7 | 0 | **1** | 3 / 3 / 3 | — |
| sin | 300 | 3 | 7 | 0 | **1** | 3 / 3 / 3 | — |
| sin | 300 | 3 | 10 | 17 | **2** | 3 / 3 / 3 | 0.32 |
| sin | 300 | 4 | 9 | 2 | **2** | 3 / 3 / 3 | 0.05 |
| sin | 300 | 4 | 9 | 11 | **2** | 3 / 3 / 3 | 0.11 |
| sin | 300 | 2 | 8 | 2 | **2** | 3 / 3 / 3 | 0.50 |

**Causa (hipótesis confirmada en parte).** El archivo sí se llena (300 repartos factibles distintos en todas las corridas), pero con la zona ampliada son todos vecinos de la mejor: la mediana es de 2 a 4 puntos movidos y casi ninguno llega a 8. El filtro de BC-R21 los descarta por parecidos, no por infactibles. Con 11 de 12 camiones en uso y rutas más largas, casi cualquier cambio grande rompe la jornada o la capacidad, y el algoritmo converge a un solo plan (como en 2.4). En 10 corridas salió 1 solución cuatro veces, 2 cinco veces y 3 solo una vez; sin semilla ninguna dio 3.

**Opciones (ninguna aplicada).** Cambian `min_puntos_movidos` (`backend/siruga/genetico/parametros.py`) y son decisión del usuario:
- Bajar el mínimo al 12–14 % de los puntos (5 o 6 con 42): con 5 salen 3 soluciones en 9 de 10 corridas y con 3 en las 10, pero separadas por menos puntos (en 2.2 el 3 «casi no se nota» en el mapa).
- Dejarlo y aceptar 1 o 2 soluciones, con el botón desactivado y su explicación (lo que hace la interfaz ahora).
- Atacar la causa (más diversidad en la búsqueda, p. ej. más archivo o reiniciar parte de la población): toca el algoritmo y no se midió aquí.

### 4.1 Prueba del mínimo del 12 % (revertida)
*El 2026-12-03 se probó bajar el mínimo a 5 (con 42 puntos) y el usuario lo revirtió ese mismo día: con ese mínimo las tres soluciones se parecían demasiado en el mapa. Vuelve el 20 %.* Lo que sigue es la medición de esa prueba. `PROPORCION_MIN_PUNTOS_MOVIDOS` pasó de 0.20 a **0.12** (piso de 3 igual): con 42 puntos da 5; con 34, 4; con 46, 6. Fue el único cambio al motor, ya deshecho; el grafo (BC-R21) siempre dijo 20 %.

Resultado con el escenario del usuario, semillas 1 a 5 (mismas matrices):

| Semilla | Soluciones | Pérdida de aptitud de la 2 y la 3 (%) |
|---|---|---|
| 1 | 2 | 0.00 |
| 2 | 3 | 0.18; 0.18 |
| 3 | 3 | 0.21; 0.26 |
| 4 | 3 | 0.08; 0.08 |
| 5 | 3 | 0.03; 0.05 |

Antes (mínimo 8) salían 1, 3, 1, 2 y 1. Ahora nunca sale 1 en estas semillas. Cada solución cambia al menos 5 de 42 puntos de camión frente a las otras, así que son más parecidas entre sí que con 8 (ver 2.2).
