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
*Nota (Tarea 13): el archivo de candidatas pasó de 300 a 1000; ver 5.6.*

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

## 5. Con más puntos

*Hecho en la Tarea 12 (2026-12-03) con `scripts/medir_tamano.py` (reutiliza `archivo_en_memoria` y las matrices guardadas de los scripts anteriores). No se cambió el motor, el contrato, el grafo ni ningún parámetro: BC-R21 sigue en 20 %, piso de 3 y archivo de 300. Las opciones de 5.5 se probaron solo en memoria y se restauran al terminar.* **REQUIERE REVISIÓN HUMANA** (veredictos y opción recomendada).

**Qué se preguntó.** El usuario vio que con más puntos (69 puntos, 13 camiones, mínimo del 12 % entonces) las tres soluciones se parecen más (aptitudes 0.537 / 0.536 / 0.535). La hipótesis de partida era que el archivo de 300 se llena de vecinas casi iguales de la mejor.

### 5.1 Método
- **Escenario base.** `datos/siruga-escenario-2026-12-03 (1).json` (el más grande que dejó el usuario: **49 puntos**, 39,129 kg, 13 camiones, salida 06:00–09:00, cierre 14:00; sin versionar). No hay uno de 69 puntos: los de **55 y 69** se generaron.
- **Tamaños 20, 30, 42, 49, 55 y 69 puntos.** 20 ⊂ 30 ⊂ 42 ⊂ 49 son muestras al azar de los 49 puntos del usuario (semilla 12). 55 y 69 son los 49 más 6 y 20 puntos nuevos (semilla 12): sobre calles de `frontend/datos/calles_suchiapa.geojson`, dentro de la caja de `valhalla/caja.txt` y de la zona de los puntos del usuario (± 0.03°), con kilos tomados al azar de los 49 existentes. Los 20 nuevos alcanzan la jornada con matrices reales (BC-R11), así que no hizo falta escalar la flota (13 camiones) ni la jornada. Los escenarios se guardaron en `scripts/salida/t12/` (no se versiona).
- **Condiciones iguales en todo.** Población 200, 600 generaciones, cruza 0.85, mutación 0.20 (los del escenario de 42 puntos de las tareas 07 a 11; el escenario de 49 trae 300 × 800, cruza 0.9 y mutación 0.4, que no se usaron), pesos 1/3 cada uno, matrices reales de Valhalla (una consulta por escenario). **Semillas 1 a 10** en cada tamaño: 60 corridas. Las 60 salieron «con solución».
- **Para H4**, el escenario original de 42 puntos (`datos/siruga-escenario-2026-12-03.json`, 12 camiones) con las matrices **nuevas** (zona ampliada) y con las **viejas** (`scripts/salida/matrices_viejas_antes_de_ampliar.json`), semillas 1 a 10: 20 corridas más.
- Se repitieron las 80 corridas y salió lo mismo cifra por cifra (el motor es determinista con la semilla). 8 procesos a la vez en un equipo de 16 núcleos: los **tiempos** sirven para comparar el orden de magnitud, no al segundo.

### 5.2 Resultados por tamaño
*10 corridas por fila. «Movidos» = puntos que cada candidata del archivo cambia de camión frente a la mejor. «Vecinas» = candidatas que mueven 3 o menos. Las columnas «con 12 %» y «con 30 %» son solo cálculo sobre el mismo archivo (mínimo `max(3, round(p·n))`); «gen. ≤ 2» es la generación media en que la población entera llega a 2 repartos o menos (entre paréntesis, cuántas de las 10 corridas lo logran).*

| Puntos | Camiones usados (S1) | Espacio (puntos × cam.) | **Soluciones** (media; 0/1/2/3) | Mínimo 20 % | Con 12 % | Con 30 % | Vecinas ≤ 3 | Mueven ≥ mínimo | Mediana de movidos (% de n) | Máx. movidos | Gen. ≤ 2 repartos | Tiempo (s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 20 | 2.0 | 40 | 3.0 (0/0/0/10) | 4 | 3.0 | 3.0 | 51 % | 48.7 % | 3.4 (17 %) | 11 | nunca (0/10) | 23 |
| 30 | 3.0 | 90 | 3.0 (0/0/0/10) | 6 | 3.0 | 2.9 | 39 % | 38.9 % | 4.6 (15 %) | 18 | 78 (6/10) | 37 |
| 42 | 4.0 | 168 | 3.0 (0/0/0/10) | 8 | 3.0 | 1.8 | 34 % | 29.2 % | 6.0 (14 %) | 24 | 76 (10/10) | 29 |
| 49 | 4.0 | 196 | 2.6 (0/1/2/7) | 10 | 3.0 | 1.8 | 31 % | 23.8 % | 6.4 (13 %) | 19 | 76 (9/10) | 54 |
| 55 | 5.0 | 275 | **1.3** (0/7/3/0) | 11 | 2.8 | 1.0 | 56 % | 0.2 % | 3.4 (6 %) | 14 | 109 (10/10) | 39 |
| 69 | 6.0 | 414 | **1.0** (0/10/0/0) | 14 | 2.0 (0/2/6/2) | 1.0 | 56 % | 0.0 % | 3.4 (5 %) | 10 | 161 (8/10) | 54 |
| 42 original, matrices viejas | 6.0 | 252 | 3.0 (0/0/0/10) | 8 | 3.0 | 2.1 | 37 % | 14.9 % | 4.3 (10 %) | 18 | 37 (10/10) | 54 |
| 42 original, matrices nuevas | 11.0 | 462 | **1.6** (0/5/4/1) | 8 | 2.8 | 1.0 | 59 % | 2.9 % | 3.5 (8 %) | 10 | 88 (5/10) | 91 |

Cuántas candidatas (10 corridas juntas, % de 2,990) mueven N puntos frente a la mejor:

| Puntos | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10–14 | 15 o más |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 20 | 4 | 18 | 29 | 24 | 12 | 5 | 3 | 2 | 1 | 1 | 0 |
| 30 | 6 | 13 | 19 | 14 | 9 | 8 | 7 | 6 | 5 | 12 | 2 |
| 42 | 9 | 14 | 11 | 10 | 9 | 9 | 9 | 8 | 6 | 10 | 4 |
| 49 | 6 | 11 | 14 | 11 | 9 | 7 | 6 | 6 | 6 | 20 | 4 |
| 55 | 12 | 21 | 23 | 18 | 13 | 7 | 4 | 1 | 1 | 1 | 0 |
| 69 | 11 | 24 | 21 | 19 | 11 | 8 | 4 | 2 | 0 | 0 | 0 |
| 42 orig. viejas | 21 | 10 | 6 | 11 | 19 | 12 | 6 | 6 | 3 | 6 | 0 |
| 42 orig. nuevas | 9 | 26 | 25 | 16 | 11 | 7 | 3 | 2 | 1 | 0 | 0 |

Las tres elegidas con el mínimo del motor (solo corridas con 2 o más): pérdida de aptitud de la 2 y la 3 y puntos movidos entre pares.

| Puntos | Corridas con ≥ 2 | Pérdida % (media; máx.) | Movidos entre pares (media; mín.) |
|---|---|---|---|
| 20 | 10 | 0.53; 0.86 | 4.0; 4 |
| 30 | 10 | 2.70; 4.64 | 7.9; 6 |
| 42 | 10 | 0.51; 1.54 | 9.9; 8 |
| 49 | 9 | 0.80; 2.62 | 11.3; 10 |
| 55 | 3 | 0.51; 0.85 | 12.0; 11 |
| 69 | 0 | — | — |
| 42 orig. viejas | 10 | 0.47; 1.56 | 9.4; 8 |
| 42 orig. nuevas | 5 | 0.70; 1.85 | 8.4; 8 |

**Diversidad de la población** (repartos distintos / formas canónicas distintas / puntos movidos frente a la mejor de la población; media de 10 corridas). «Gen. 0» es la población inicial.

| Puntos | gen. 0 | gen. 50 | gen. 100 | gen. 300 | gen. 600 |
|---|---|---|---|---|---|
| 20 | 185 / 198 / 9.0 | 12 / 200 / 1.4 | 12 / 200 / 1.4 | 11 / 200 / 1.4 | 10 / 200 / 1.4 |
| 30 | 196 / 200 / 15.0 | 5 / 200 / 1.5 | 4 / 200 / 0.7 | 3 / 200 / 0.5 | 3 / 200 / 0.3 |
| 42 | 199 / 200 / 23.8 | 8 / 200 / 0.8 | 2 / 200 / 0.3 | 1 / 200 / 0.1 | 1 / 200 / 0.1 |
| 49 | 200 / 200 / 28.7 | 8 / 200 / 1.1 | 4 / 200 / 0.5 | 2 / 200 / 0.1 | 2 / 200 / 0.2 |
| 55 | 200 / 200 / 32.6 | 11 / 200 / 1.0 | 4 / 200 / 0.4 | 2 / 200 / 0.0 | 2 / 200 / 0.0 |
| 69 | 200 / 200 / 42.9 | 43 / 200 / 3.1 | 8 / 200 / 1.1 | 3 / 200 / 0.3 | 3 / 200 / 0.3 |
| 42 orig. viejas | 199 / 200 / 24.6 | 2 / 200 / 0.1 | 1 / 200 / 0.0 | 1 / 200 / 0.0 | 1 / 200 / 0.0 |
| 42 orig. nuevas | 200 / 200 / 25.3 | 31 / 200 / 2.7 | 11 / 200 / 0.9 | 14 / 200 / 1.0 | 18 / 200 / 1.2 |

**Camiones.** La flota tiene 13 camiones de solo 5 clases equivalentes (BC-R19; 12 y 5 en el escenario original). En todos los tamaños, **las candidatas del archivo usan casi siempre los mismos camiones que la mejor** (promedio por candidata: 2.2, 3.0, 4.0, 4.0, 5.0 y 6.0 frente a 2, 3, 4, 4, 5 y 6 de la mejor; con las matrices nuevas, 11.1 frente a 11).

**Qué mueve la fracción de candidatas que llegan al mínimo** (correlación de Spearman con esa fracción, 80 corridas): puntos −0.75, camiones usados −0.75, **vecinos de un solo punto `n × (camiones − 1)` −0.84**, puntos por camión −0.16.

### 5.3 Veredicto por hipótesis
- **H1 · Archivo saturado de vecinas: confirmada, pero depende más del vecindario que de n.** Al pasar de 20 a 69 puntos, las candidatas que mueven el mínimo bajan de 48.7 % a 0.0 % y la mediana de movidos se queda en 3.4 mientras n se triplica (17 % de los puntos con 20; 5 % con 69). No baja de forma suave: con 42 y 49 puntos aún hay 29 % y 24 %, y con 55 y 69 casi ninguna (0.2 % y 0.0 %). Lo que mejor lo explica (nuevo, ver abajo) es `n × (camiones − 1)`, el número de cambios posibles de un punto a otro camión: con 220 o más (el archivo tiene 300 plazas) salen 1.6 soluciones o menos; con 210 o menos, 2.6 o más. Una prueba directa: con archivo de **1000** en lugar de 300, con 69 puntos las candidatas que mueven el mínimo pasan de 0.0 % a 3.7 % y las soluciones de 1.0 a 2.3.
- **H2 · Convergencia más temprana o más fuerte con más puntos: descartada.** La población llega a 2 repartos o menos hacia la generación 76 con 42 y 49 puntos y **más tarde con más puntos** (109 con 55, 161 con 69; en la 50 todavía quedan 43 repartos con 69 frente a 8 con 42). Al final todas convergen igual de fuerte: con 30 o más puntos quedan 1 a 3 repartos (18 en el escenario de 42 con matrices nuevas) a 0.0–1.2 puntos de la mejor, sin relación con n. Con 20 puntos quedan 10 repartos, a 1.4 puntos.
- **H3 · El 20 % exige demasiado a n grande: confirmada en parte.** Con 69 puntos el 20 % es 14 y da 1.0 soluciones; un mínimo fijo de 8 da 2.0 (0/2/6/2) y uno de 5 da 3.0 en las 10 corridas (pérdida 0.13 %, 5.4 puntos entre pares). Pero bajar el mínimo no es neutro: 5 de 69 es el 7 %, menos que el 12 % que el usuario ya rechazó (4.1). Una regla por camiones («la mitad de una ruta típica», ½ · puntos / camiones de la S1, entre 3 y 6 aquí) da 2.8 soluciones con 69 puntos, pero las separa solo 6.6 puntos y con las matrices nuevas del 42 da un mínimo de 3 (3.3 puntos entre pares).
- **H4 · Efecto del mapa o del escenario, no del tamaño: confirmada.** Con los **mismos 42 puntos, kilos y flota**, las matrices viejas dan 3.0 soluciones (10/10 con tres) y las nuevas 1.6 (0/5/4/1); las que mueven ≥ 8 pasan de 14.9 % a 2.9 % y los camiones usados de 6 a 11. Y el 42 de la familia de 49 puntos (otro depósito y otros kilos) da 3.0. El efecto de la zona es tan grande como el de pasar de 42 a 55 puntos. **Límite:** los 55 y 69 puntos incluyen puntos generados, y no pude separar «más puntos» de «estos puntos nuevos»; el caso de 42 con matrices nuevas, con puntos reales, se comporta igual que el de 55, y eso apoya que no es un defecto de los generados.
- **N1 · Nueva: lo que cuenta es `n × (camiones − 1)`**, no n solo (ρ = −0.84 frente a −0.75; 80 corridas). Es una correlación, aunque la prueba del archivo de 1000 (H1) apunta en la misma dirección.
- **N2 · Nueva: la forma canónica no ve el colapso.** En cualquier generación medida hay 200 formas canónicas distintas (BC-R19 cuenta el orden de las paradas) mientras los repartos son 1 a 3 desde la generación 300 en los tamaños de 30 a 69 (con 20 puntos, 10; con las matrices nuevas del 42, 14 a 18). La poda cuida que no haya formas repetidas, pero 200 variantes de orden del mismo reparto cuentan como 200 distintas. Esto concuerda con 1.3 (repetidos por forma, no por reparto), que ahora está medido.
- **N3 · Nueva: el archivo no trae alternativas con otro número de camiones.** Las candidatas usan casi los mismos camiones que la mejor (ver arriba). Las «alternativas» son siempre el mismo plan con retoques de reparto, no otro plan.

**REQUIERE REVISIÓN HUMANA** (veredictos).

### 5.4 Opciones (ninguna implementada)
*Mediciones sobre 69 y 55 puntos y sobre el 42 original con matrices nuevas, semillas 1 a 10, misma semilla que el motor actual. En las 30 corridas de archivo 1000 y en las 10 de nichos, la Solución 1 queda idéntica (Δ aptitud 0.00 %): la búsqueda no cambia, solo qué se guarda.*

| Opción | Soluciones (media) | Pérdida % de la 2 y la 3 (media; máx.) | Movidos entre pares (media; mín.) | Tiempo | Dónde ya se sabe el efecto y dónde no |
|---|---|---|---|---|---|
| **Hoy** (archivo 300, mínimo 20 %) | 69 pts: 1.0 · 55: 1.3 · 42 nuevas: 1.6 | 69: —; 55: 0.51; 0.85 (3 corridas); 42 n.: 0.70; 1.85 (5 corridas) | 69: —; 55: 12.0; 11; 42 n.: 8.4; 8 | 54 / 39 / 91 s | — |
| **A. Mínimo más bajo** (fijo 5, o ½ ruta típica) | Con 5: 3.0 en 69 y 55, 2.8 en 42 n. Con ½ ruta: 2.8 / 3.0 / 3.0 | 69 con 5: 0.13; 0.57. Con ½ ruta: 0.19; 0.57 / 0.36; 0.76 / 0.02; 0.13 | 69 con 5: 5.4; 5. Con ½ ruta: 6.6; 6 / 6.3; 6 / 3.3; 3 | Ninguno | Se sabe cuántas salen y qué pierden. **No se sabe** si se ven distintas: el 12 % (5 de 42) ya se juzgó parecido, y 5 de 69 es menos. Cambia 1 constante |
| **B. Archivo de 1000** (con el 20 %) | 69: **2.3** (0/2/3/5) · 55: **2.9** · 42 n.: **3.0** | 69: 0.93; 1.61 · 55: 1.03; 2.21 · 42 n.: 0.60; 1.85 | 69: 16.3; 14 · 55: 11.9; 11 · 42 n.: 8.4; 8 | 55 / 41 / 110 s (sin cambio medible; el 110 corrió con 6 procesos más) | Se sabe en estos tres escenarios. **No se sabe** con más de 69 puntos ni la memoria (no se midió). Con el 12 %, 3.0 en 69 y 55. Cambia 1 constante (`TAMANO_ARCHIVO_CANDIDATAS`) |
| **C. Archivo con nichos** (descarta candidatas a menos de 5 puntos movidos de otra guardada) | 42 n.: **3.0** (10/10) | 42 n.: **2.27; 5.62** | 42 n.: 10.0; 8 | **289 s (3.2 veces más)** | Solo medido en el 42 con matrices nuevas. **No se midió en 55 ni 69**: no terminó ni una corrida en más de 30 min y se detuvo. El archivo queda en 22 candidatas y la pérdida sube. Cambia el algoritmo (`Archivo.agregar`) |

Sin medir (no se probaron aquí): **penalizar repartos repetidos en la población**, **torneo menor** e **islas con migración nula**. El dato que las apoya es N2 (200 formas frente a 1–3 repartos), pero su efecto sobre cuántas soluciones salen **no se conoce**.

**Recomendación: B, archivo de 1000.** Es la opción con más efecto por menos cambio: con 69 puntos sube las soluciones de 1.0 a 2.3 sin tocar la Solución 1 (30 de 30 corridas iguales), y con el 42 de matrices nuevas, de 1.6 a 3.0, con la misma separación (8.4 puntos entre pares) y pérdida media de 0.60 %. Es una sola constante, no cambia la búsqueda y el tiempo no cambió dentro del ruido. Aun así con 69 puntos no llega a 3 en todas las corridas con el 20 % (da 2.3); para eso haría falta además un mínimo de 9 o menos (13 % de 69; 3.0 con archivo 1000), proporción parecida al 12 % que el usuario ya rechazó en 42 puntos (4.1); este documento no la recomienda sin ver el mapa. A queda como alternativa si basta con el conteo; C se descarta por tiempo y pérdida. **REQUIERE REVISIÓN HUMANA**

### 5.5 Límites
- 10 semillas por tamaño; las diferencias de una décima en las medias no son firmes.
- Los tamaños 55 y 69 usan puntos generados (5.1 y H4); no se separó ese efecto del tamaño.
- Los tiempos salen de 8 a 14 procesos en paralelo; el orden de magnitud sirve, el segundo no.
- La memoria se midió con una sola corrida (69 puntos, semilla 1), ver 5.6.
- No se midió el aspecto en el mapa de las alternativas: eso lo decide el usuario mirándolas.

### 5.6 Aplicado (Tarea 13)
`TAMANO_ARCHIVO_CANDIDATAS` pasó de 300 a 1000 en `backend/siruga/genetico/parametros.py`; es el único cambio al motor (el 20 %, el piso de 3 y el resto igual). Semillas 1 a 10, matrices reales de Valhalla, una corrida a la vez (`scripts/medir_tamano.py`). Antes = archivo de 300 de la Tarea 12.

| Escenario | Soluciones (media) antes → después | Pérdida % de la 2 y la 3 (media; máx.) antes → después | Movidos entre pares (media; mín.) después | Solución 1 igual |
|---|---|---|---|---|
| 42 puntos, matrices nuevas | 1.6 → **3.0** (10/10 con 3) | 0.70; 1.85 → 0.60; 1.85 | 8.4; 8 | 10 de 10 |
| 49 puntos | 2.6 → **3.0** (10/10 con 3) | 0.80; 2.62 → 0.79; 2.62 | 11.1; 10 | 10 de 10 |
| 69 puntos | 1.0 → **2.3** (0/2/3/5 corridas con 0/1/2/3 de más) | sin alternativas → 0.93; 1.61 | 16.3; 14 | 10 de 10 |

Las cifras de la Tarea 12 se repiten (69: 1.0 → 2.3; 42 nuevas: 1.6 → 3.0; Solución 1 sin cambio).

- **Tiempo del motor, 69 puntos, semillas 1 a 5, una corrida a la vez:** 32.9 s con 300 y 34.8 s con 1000 (+6 %, dentro del ruido: por semilla va de 30.1 a 47.2 s).
- **Memoria, 69 puntos, semilla 1 (una corrida):** pico del proceso 56 MB con 300 y 70 MB con 1000 (+14 MB; el proceso ya usaba 25 MB antes del motor).
- **Pruebas:** `pytest` 172 en verde con Valhalla encendido; ninguna prueba dependía de 300.
- **No cambia:** con 69 puntos 2 de 10 corridas siguen con 1 sola solución; para llegar a 3 en todas haría falta bajar el mínimo (ver 5.4).
