# Tarea 12 · Medir por qué con más puntos las soluciones se parecen más

**Estado:** lista
**Escrita:** 2026-12-03 · sesión de diseño
**Rama:** `development`. Copia principal, sin worktree. Si `origin/main` tiene commits que `development` no tiene, haz `git merge origin/main` antes de empezar. Sin push.
**Grafo:** 2.5 (**no lo edites**) · **Contrato:** `ai/contrato.md` v1.2 (**no lo edites**)
**Skills:** `/ponytail` (nivel full). No hay interfaz: ninguna de diseño aplica; dilo.
**Dispositivo:** necesita Valhalla encendido (Windows con Docker Desktop). **No reconstruyas tiles.**

Es **una sola tarea con un único propósito: medir.** **No cambia el algoritmo, el contrato, la interfaz ni los parámetros** (BC-R21 sigue en 20 %, piso de 3, archivo de 300). Como la Tarea 07: medir, documentar, proponer opciones con números; el arreglo, si hace falta, es la Tarea 13.

## Lo que observó el usuario
Con más puntos, las tres mejores soluciones se parecen más (confirmado por él con 69 puntos y 13 camiones, mínimo del 12 % entonces; aptitudes 0.537 / 0.536 / 0.535 y rutas casi iguales en el mapa). Con 42 puntos y el mínimo del 20 %, las Tareas 07 y 08 midieron soluciones bastante distintas, pero con 1 sola en algunas corridas (Tarea 11). **Hipótesis de partida, sin medir:** al crecer el número de puntos, el archivo de 300 candidatas se llena de vecinas casi iguales de la mejor (cada intercambio de 1 o 2 puntos da un reparto «nuevo»), y quedan pocos repartos realmente lejanos. El chat de diseño **no sabe si es así**.

## Lectura obligatoria
`CLAUDE.md`, `ai/prompt-universal.md`, `ai/README.md`, `SIRUGA_grafo_conocimiento.json` (BC-R21, BC-R19, BC-R15, `genetic_algorithm`), `docs/diversidad-de-soluciones.md` completo (secciones 1 a 4), `ai/handoff/historial/medicion-07.md`, `reporte-07.md`, `reporte-08.md`, `reporte-11.md`, y los scripts `scripts/medir_diversidad.py`, `medir_parecido.py` y `medir_zona.py` (**reutilízalos**, no escribas otros desde cero).

## Reglas
1. **Cero cambios** en `backend/siruga/genetico/`, `datos/` existentes, contrato y grafo (diff vacío al final). Los scripts nuevos o ampliados van en `scripts/`; los resultados en `scripts/salida/` (sin versionar) y las cifras en el documento.
2. Mismas condiciones en todo: matrices reales de Valhalla, población 200, 600 generaciones, mismos parámetros. Semillas fijas y listadas en el documento.
3. Cada afirmación del documento lleva un número medido. Lo que no se pudo medir se dice.

## Parte A · Escenarios de tamaño creciente
1. Escenario principal: si el usuario dejó su escenario de 69 puntos en `datos/` (busca `datos/siruga-escenario-*.json` y toma el de mayor número de puntos), úsalo. **Si no hay ninguno con más de 42 puntos,** genera de forma reproducible los de más tamaño con una semilla fija: toma el de 42 puntos y agrega puntos dentro de la caja de `valhalla/caja.txt`, sobre calles de `frontend/datos/calles_suchiapa.geojson` (para que Valhalla no los mueva lejos) y con kilos como los existentes. Guárdalos en `scripts/salida/` y dilo en «Dudas»; no los metas en `datos/`.
2. Tamaños: **20, 30, 42, 55 y 69** puntos (o el máximo disponible), con la flota y la jornada del escenario del usuario escaladas solo si hace falta para que sean factibles (anota cómo).
3. Para cada tamaño: **10 corridas** (semillas 1 a 10), con el algoritmo actual. Calcula matrices una vez por escenario.

## Parte B · Qué medir en cada corrida
1. **Soluciones que salen** (0 a 3) con el 20 % real que usa el motor (`min_puntos_movidos(n)`), y cuántas saldrían con 12 % y con 30 % (solo cálculo sobre el archivo, sin cambiar el motor).
2. **El archivo de 300:** cuántos repartos factibles distintos hay y la **distribución de puntos movidos frente a la mejor** (mínimo, mediana, máximo; histograma por cubetas de 1 punto). Qué fracción son «vecinas» (movidas ≤ 3 puntos) y qué fracción mueven ≥ el mínimo exigido. **Esta es la medición de la hipótesis.**
3. **Distancia entre las tres elegidas** (puntos movidos entre cada par) y su aptitud relativa a la mejor.
4. **Convergencia:** generación en la que la población llega a 1 o 2 repartos (como en 2.4 del documento), y diversidad de la población en las generaciones 0, 50, 100, 300 y 600.
5. **Tiempo del motor** y tamaño del espacio (puntos × camiones usados).
6. **Control:** cuántos de los camiones se usan (con más puntos, más camiones iguales o equivalentes pueden hacer que dos repartos sean «el mismo» según BC-R19; comprueba si la forma canónica reduce los repartos distintos).

## Parte C · Hipótesis y veredicto
Para cada una, qué dato la confirma o la descarta, y el veredicto:
- **H1 · Archivo saturado de vecinas:** al crecer n, la fracción de candidatas con ≥ mínimo de puntos movidos baja y la mediana de puntos movidos no sube proporcionalmente a n.
- **H2 · Convergencia más temprana o más fuerte con más puntos** (población de 200 fija frente a espacio mayor).
- **H3 · El mínimo proporcional (20 %) exige demasiado a n grande** y la proporción debería depender de otra cosa (p. ej. de los camiones usados). Comprueba cuántas soluciones saldrían con mínimos fijos de 5, 8 y 14 con n = 69.
- **H4 · Efecto del mapa o del escenario, no del tamaño:** repite el tamaño de 42 puntos con las matrices viejas guardadas (`scripts/salida/matrices_viejas_antes_de_ampliar.json`) y con las nuevas, para separar «tamaño» de «zona ampliada».
Añade otras que veas en los datos, marcadas como nuevas.

## Parte D · Documentar
Agrega a `docs/diversidad-de-soluciones.md` una sección **5. Con más puntos** con: el método (tamaños, semillas, condiciones), una tabla por tamaño (soluciones que salen, vecinas, mediana de puntos movidos, convergencia, tiempo), el veredicto por hipótesis y **3 opciones con sus cifras** (dónde ya sabes el efecto y dónde no), sin implementarlas. Opciones a considerar, por si los datos las apoyan: archivo que descarta candidatas cercanas a las ya guardadas (nichos), mínimo que depende de camiones usados, islas con migración nula, torneo menor o penalizar repartos repetidos. Di cuál recomiendas y por qué, con un número.

## Parte E · Comprobación
`pytest` y los `*.test.mjs` siguen en verde; diff vacío en `backend/siruga/genetico/`, `datos/`, contrato y grafo; Valhalla apagado.

## Paso final · Reporte
- Commits sin coautores y sin `push`: `docs: soluciones con más puntos` (el documento y los scripts) y `docs(handoff): reporte tarea 12`.
- `ai/handoff/reporte.md` (resumen de 10 líneas, tabla de la Parte B para los 5 tamaños, veredicto de H1 a H4, opciones, dudas, skills), copia a `historial/reporte-12.md`, **Estado** «hecha». «REQUIERE REVISIÓN HUMANA» junto al veredicto y a la opción recomendada.
