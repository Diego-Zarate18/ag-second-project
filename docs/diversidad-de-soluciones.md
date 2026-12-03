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

*Pendiente (Tarea 07).*

## 3. Ajustes y resultado

*Pendiente: depende de la conclusión de la medición.*
