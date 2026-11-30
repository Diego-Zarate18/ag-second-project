# Tarea 03 · Tres mejores soluciones distintas, hora de llegada, gráficas y animación de camiones

**Estado:** pendiente (se copia a `ai/handoff/siguiente.md` cuando la Tarea 02 esté validada)
**Escrita:** 2026-11-29 · sesión de diseño
**Rama:** `development`. Copia principal, sin worktree (si tu sesión empieza en un worktree y no puedes escribir en la copia principal, dilo al inicio del reporte, como en la Tarea 02).
**Grafo:** 2.4 · **Contrato:** `ai/contrato.md` v1.1
**Skills:** `/ponytail` (nivel full). En la Parte D, de las skills de CLAUDE.md (regla 8) usa las que existan en la sesión; las que no existan, hazlas a mano y dilo en el reporte (en la Tarea 01 no existían `/ui-ux-pro-max`, `/impeccable`, `/animate` ni `/improve-animations`). Estos elementos **no están en Figma**: no modifiques el archivo de Figma; reutiliza los tokens y componentes de `DESIGN.md` y `frontend/css/`. Code Connect no se intenta (la Tarea 01 comprobó que el plan no permite publicar).
**Dispositivo:** Partes A–C: Python puro con los datos de ejemplo; la medición con la demo real y la Parte D en modo real necesitan Windows con Docker Desktop y Valhalla (los tiles ya están construidos: basta `docker compose -f valhalla\docker-compose.yml up -d`).

## Por qué existe esta tarea

Al medir las tres mejores soluciones con el motor de la Tarea 02 y los datos de ejemplo (35 ubicaciones, semillas 1 y 2, mismo resultado en ambas) salió esto:

| | Aptitud | Tiempo | Costo | Distancia | Diferencia con la 1 |
|---|---|---|---|---|---|
| Solución 1 | 0.5383 | 468.84 min | $6,649.91 | 57.28 km | — |
| Solución 2 | 0.5383 | 468.84 min | $6,649.91 | 57.28 km | **Ninguna**: mismas rutas, cambia V4 por V1 (dos compactos idénticos) |
| Solución 3 | 0.5383 | 468.88 min | $6,653.33 | 57.30 km | Comparte 34 de 37 tramos: solo reordena unas paradas |

Es decir, la interfaz mostraría **una sola solución repetida tres veces**. El grafo 2.4 lo corrige con dos reglas:

- **BC-R19 (revisada):** cambiar un camión por otro de iguales características no genera otra solución.
- **BC-R21 (nueva):** las tres mejores deben repartir los puntos de forma distinta entre sí.

Además se agregan: la hora de llegada a cada punto en el resultado (contrato v1.1), gráficas de comparación, descarga de gráficas y la animación de los camiones al terminar.

## Alcance (cerrado)

Solo estas cinco cosas, en este orden:

1. **A** Medir cómo se parecen las tres mejores **antes** de cambiar nada.
2. **B** Regla de las tres mejores (BC-R19 revisada y BC-R21) y medición **después**.
3. **C** Hora de llegada por punto (`llegadas`) en el resultado.
4. **D** Interfaz: títulos y valores al pasar el cursor en la gráfica de aptitud, gráficas de barras de comparación, descarga de gráficas como imagen y animación de los camiones.
5. **E** Reporte.

No agregues nada más: sin cancelar ejecución, sin base de datos, sin exportar a CSV o PDF, sin animación mientras corre el algoritmo, sin gráfica contra la referencia, sin cambios en Figma.

## Lectura obligatoria
1. `CLAUDE.md` y `ai/README.md`.
2. `ai/contrato.md` **v1.1**: los cambios están en §4 (`llegadas`, «hasta 3 soluciones con reparto distinto», aptitud con 4 decimales).
3. `SIRUGA_grafo_conocimiento.json` **2.4**: reglas BC-R19 y BC-R21, `genetic_algorithm.best_archive` y `canonical_form`, `data_contract.outputs` (`top_three_individuals`, `per_vehicle_route`, `comparison_charts`, `chart_download`, `route_animation`) y `metadata.changelog_v2_4`.
4. `ai/handoff/historial/reporte-02.md` (sobre todo Dudas 6 y 13), `PRODUCT.md`, `DESIGN.md`.
5. El código que vas a tocar: `backend/siruga/genetico/algoritmo.py` (archivo y poda), `genetico/parametros.py`, `motor.py` (`_solucion`), `contrato.py`, `frontend/js/graficas.js`, `vistas/resultados.js`, `vistas/comparar.js`, `mapa.js`.

## Reglas específicas
- **No edites el grafo ni `ai/contrato.md`**: ya están actualizados (2.4 y v1.1). Sí actualizas `backend/siruga/contrato.py` y los ejemplos de `datos/` para que cuadren. Si algo no cuadra o falta, decide lo más simple y anótalo en «Dudas».
- Sin dependencias nuevas. Chart.js, Leaflet y los íconos ya están en `frontend/vendor/`; la descarga usa el propio `<canvas>`.
- Nada de valores fijos: lo que no venga del escenario va en una constante con nombre y comentario (`genetico/parametros.py` para el motor, `frontend/config.js` para la interfaz).
- Mantén el motor determinista con semilla.
- Mensajes para el usuario en español.
- Un commit por parte (A, B, C, D) y `pytest` verde en cada uno. Nunca `git push`.

---

## Parte A — Medición «antes»

**No cambies el motor hasta terminar esta parte.**

1. Crea `backend/siruga/diversidad.py` con funciones **solo de medición** (puras, sin tocar el algoritmo):
   - `clave_camion(vehiculo)`: tupla `(capacity_kg, fuel_empty_l_km, fuel_increase_l_km_per_kg, fixed_dispatch_cost_mxn, crew_cost_per_hour_mxn)`. Dos camiones con la misma clave son **equivalentes**.
   - `rutas_identicas(a, b)`: mismas secuencias de puntos hechas por camiones equivalentes, sin importar el orden de los bloques ni los ids.
   - `mismo_reparto(a, b)`: los grupos de puntos (cada ruta como conjunto, sin orden) coinciden.
   - `puntos_movidos(a, b)`: cuántos puntos habría que cambiar de ruta para convertir un reparto en el otro. Aproxímalo emparejando cada ruta de `a` con la ruta de `b` con la que más puntos comparte (sin repetir); los puntos fuera de esas coincidencias son los movidos. Documenta la aproximación.
   - `tramos_compartidos(a, b)`: cuántos tramos consecutivos (incluidos los del depósito) tienen en común, y el total de `a`.
2. Crea `scripts/medir_parecido.py` con opciones `--escenario`, `--matrices` (archivo) o `--valhalla` (URL, para pedir las matrices como lo hace la API), y `--semillas` (por defecto 1 a 5). Para cada semilla ejecuta `motor.ejecutar` y escribe una tabla en Markdown con:
   - por solución: aptitud, tiempo, costo, distancia, camiones enviados;
   - por cada par de soluciones: rutas idénticas (sí/no), mismo reparto (sí/no), puntos movidos, tramos compartidos (n/N), diferencia porcentual en tiempo, costo y distancia, y **cuántas de las tres variables difieren más de 1 %**.
3. Córrelo con dos escenarios: `datos/ejemplo_escenario.json` con `datos/ejemplo_matrices.json` (matrices **sintéticas**) y `datos/demo_suchiapa.json` con Valhalla real encendido. Compara tu resultado del ejemplo con la tabla de arriba (debe coincidir; si no, dilo).
4. Guarda la salida en `ai/handoff/historial/medicion-03-antes.md` y haz el commit `feat(diversidad): medición del parecido entre las tres mejores`.

**Pruebas:** cada función de medición con casos hechos a mano (dos soluciones iguales salvo el id de un camión equivalente; una con paradas reordenadas; una con un punto movido; una con repartos totalmente distintos).

## Parte B — Regla de las tres mejores (BC-R19 revisada y BC-R21) — **REQUIERE REVISIÓN HUMANA** (elección de umbrales)

1. **Forma canónica con camiones equivalentes.** La forma canónica usa `clave_camion` en lugar del `vehicle_id`. Esto afecta la poda (menos clones en la población) y el archivo. El individuo conserva su `vehicle_id` real para el resultado. Verifica que el tiempo de ejecución no empeore de forma notable y repórtalo.
2. **Archivo de candidatas.** El archivo guarda las `TAMANO_ARCHIVO_CANDIDATAS` mejores soluciones factibles con forma canónica distinta (valor inicial 30; ajústalo si la medición lo pide y justifícalo). Una solución penalizada nunca entra.
3. **Selección final** (función `elegir_mejores` en el motor): la primera es la de mayor aptitud; recorre la lista ordenada por aptitud y toma la primera cuyo reparto difiere del de cada una ya elegida, hasta tener 3 o agotar la lista. **No hay umbral de calidad.** Puede haber 1, 2 o 3 soluciones; `estado` sigue siendo `con_solucion`.
4. **Mínimo de puntos movidos.** Constante `MIN_PUNTOS_MOVIDOS`, **valor inicial 1** (basta con «otro reparto»). Una candidata se acepta solo si `puntos_movidos` frente a cada ya elegida es ≥ ese valor.
5. **Medición «después».** Repite la medición de la Parte A con los mismos escenarios y semillas. Guarda `ai/handoff/historial/medicion-03-despues.md`. Luego corre una tabla de calibración con `MIN_PUNTOS_MOVIDOS` = 1, 2, 3 y 5: cuántas soluciones salen, la aptitud de la 2.ª y la 3.ª frente a la 1.ª, puntos movidos y en cuántas de las tres variables (tiempo, costo, distancia) difieren más de 1 %. **No cambies el valor final tú**: déjalo en 1, entrega la tabla y escribe una recomendación con su razón. La decisión es del usuario.
6. **Pruebas:**
   - dos camiones equivalentes intercambiados cuentan como la misma solución;
   - reordenar paradas no genera otra solución; mover un punto a otra ruta sí (con mínimo 1);
   - con un mínimo mayor se rechazan las que mueven menos puntos;
   - si no hay suficientes distintas, el resultado trae menos de 3 y valida contra `contrato.py`;
   - la primera siempre es la de mayor aptitud y el orden es descendente;
   - una penalizada nunca aparece; misma semilla ⇒ mismo resultado.
   - Ajusta las pruebas anteriores que suponían 3 soluciones.
7. Commit: `feat(motor): tres mejores soluciones con reparto distinto`.

## Parte C — Hora de llegada por punto (contrato v1.1)

1. `ejecutar` agrega `llegadas` a cada camión de `soluciones` y de `mejor_no_valida`: la hora de llegada a cada punto en `"HH:MM"`, misma longitud y orden que `puntos`, **antes del servicio**, redondeada al minuto más cercano. Usa los tiempos que `recorrer` ya calcula y el mismo formato de hora que `salida` y `regreso` (con el mismo manejo de horas después de las 24:00).
2. Actualiza `contrato.py` (`CamionRuta.llegadas`, con validación de que su longitud sea la de `puntos`), `motor_demo.py` y `datos/ejemplo_resultado*.json`, para que todo valide.
3. Comprueba que la aptitud sale con 4 decimales en `soluciones`, `evolucion` y `progreso` (el contrato v1.1 lo fija).
4. **Pruebas:** `llegadas` de una ruta hecha a mano con tráfico; coherencia (primera llegada ≥ salida, última llegada ≤ regreso, orden creciente); validación contra `contrato.py`.
5. Commit: `feat(contrato): hora de llegada por punto en el resultado`.

## Parte D — Interfaz

Mismo estilo que la Tarea 01 (`DESIGN.md`, `frontend/css/`). Sin librerías nuevas.

**D1 · Gráfica de aptitud** (`graficas.js`; la misma en vivo y en Resultados)
- Títulos de ejes: «Generación» (horizontal) y «Aptitud (más alto es mejor)» (vertical).
- Al pasar el cursor: un cuadro con la generación y los valores de **mejor**, **promedio** y **peor** (3 decimales). Debe funcionar con el cursor en cualquier lugar de la gráfica, no solo sobre el punto exacto.
- La gráfica en vivo sigue sin animarse (decisión de la Tarea 01).

**D2 · Gráficas de comparación** (vista «Comparar»)
- Tres gráficas de barras, una por variable: tiempo total (min), costo total (MXN) y distancia total (km). Una barra por solución, con los mismos nombres y colores que las pestañas, el valor sobre la barra, título de eje con la unidad y el cuadro al pasar el cursor.
- Funcionan con 2 o 3 soluciones. La tabla actual se queda como alternativa en texto; cada gráfica lleva una descripción accesible (`aria-label`) con sus valores.

**D3 · Descargar gráficas**
- Cada gráfica (aptitud y las tres de comparación) tiene un botón «Descargar» (ícono de descarga, con nombre accesible) que guarda un **PNG**: fondo sólido, título de la gráfica y buena resolución. Nombres: `siruga-evolucion-aptitud.png`, `siruga-comparacion-tiempo.png`, `siruga-comparacion-costo.png`, `siruga-comparacion-distancia.png`.
- Se genera con el propio `<canvas>` (sin librerías). En la vista en vivo el botón no aparece hasta que termina.

**D4 · Animación de los camiones al terminar**
- Cuando el algoritmo termina y se abre «Resultados», los camiones de la **solución mostrada** salen del depósito y recorren sus rutas sobre las líneas ya dibujadas. Al cambiar de pestaña de solución se reproduce la de esa solución. Un botón «Repetir recorrido» la vuelve a lanzar. Al recargar la página no se reproduce sola (las rutas se ven fijas como hoy).
- Cada camión usa el ícono del camión del diseño en el color de su ruta. Todos avanzan con **el mismo reloj de la jornada**, visible en pantalla (HH:MM, desde la primera salida hasta el último regreso), así se ve quién sale antes y quién regresa más tarde.
- La posición sale de los datos: `salida`, `llegadas`, `regreso`, el tiempo de servicio de cada punto (se calcula con `cost_parameters` y la demanda del escenario, sin valores fijos) y la geometría. Entre dos paradas el camión avanza por la geometría en proporción a la distancia; en cada punto se detiene su tiempo de servicio. Para ubicar cada parada en la geometría, usa el vértice más cercano, avanzando siempre hacia adelante (documenta la aproximación). Antes de su salida el camión no se ve; al regresar queda en el depósito.
- La duración de toda la animación es una constante con nombre (`DURACION_ANIMACION_S` en `config.js`, valor inicial 20 s). Respeta `prefers-reduced-motion`: sin animación, con las rutas fijas.
- Debe limpiarse bien al cambiar de vista o de solución (sin cuadros de animación colgados).
- Pon la lógica de posición en un módulo aparte (`frontend/js/animacion.js`) con una función pura que dados una ruta y una hora devuelva la posición, para poder probarla. Si hay Node disponible, prueba esa función; si no, compruébala en el navegador y dilo.

**D5 · Comprobación**
- Modo demo y modo real con Valhalla: recorrido completo (escenario → resultados), las tres gráficas de comparación, las descargas (abre un PNG), la animación y el reloj.
- Casos con 1 y con 2 soluciones (la vista debe mostrar bien las pestañas y ocultar «Comparar» con una sola).
- Tamaños 1440×900 y 1280×720; capturas en `ai/handoff/capturas/` (no se versionan).
- Commit: `feat(interfaz): gráficas de comparación, descarga y animación de camiones`.

## Paso final · Reporte
- `pytest` completo (con y sin Valhalla); si arrancas la API o Valhalla para probar, **apágalos antes de terminar**.
- Escribe `ai/handoff/reporte.md`: resumen de 10 líneas al inicio; tablas por parte; la comparación **antes/después** y la tabla de calibración de `MIN_PUNTOS_MOVIDOS` con tu recomendación; decisiones con IDs del grafo; dudas; skills usados y los que no existían. Cópialo a `ai/handoff/historial/reporte-03.md`, cambia **Estado** de este archivo a «hecha» y haz el commit `docs(handoff): reporte tarea 03`.
- Marca «REQUIERE REVISIÓN HUMANA»: la elección de los umbrales de la Parte B, el cambio de contrato (`llegadas`, Parte C) y el uso de Docker/Valhalla.
