# Tarea 05 · Cierre: gráfica legible, demo calibrada, casos límite, limpieza y experimento de sensibilidad

**Estado:** hecha; ronda 2 de correcciones pendiente (2026-11-30)
**Escrita:** 2026-11-30 · sesión de diseño
**Rama:** `development`. Copia principal, sin worktree (si tu sesión empieza en un worktree y no puedes escribir en la copia principal, dilo al inicio del reporte).
**Grafo:** 2.4 (sin cambios; **no lo edites**) · **Contrato:** `ai/contrato.md` v1.2 (sin cambios; **no lo edites**)
**Skills:** `/ponytail` (nivel full). Para la Parte A (interfaz) usa las de CLAUDE.md (regla 8) que existan en la sesión; las que no existan, hazlas a mano y dilo en el reporte. Figma es la fuente visual, pero la gráfica de aptitud **cambia a propósito** (Parte A): no modifiques el archivo de Figma y lista cada diferencia con el diseño para que el chat de diseño lo actualice. Code Connect no se intenta (el plan no permite publicar).
**Dispositivo:** las Partes A, C, E, F y H se hacen con Node/pytest y `SIRUGA_MODO=demo`. Las Partes B, D y G necesitan Valhalla (Windows con Docker Desktop: `docker compose -f valhalla/docker-compose.yml up -d`, comprobar con `curl http://localhost:8002/status`). Si no puedes encenderlo, haz lo que sí se pueda, dilo en el reporte y no inventes resultados.

Es **una sola tarea**: hazla en el orden A → H. Haz solo lo que pide; sin ampliar el alcance. Si algo no cuadra, decide lo más simple y anótalo en «Dudas» del reporte.

## Correcciones · Ronda 2 (2026-11-30)

El usuario comparó la gráfica con Figma. Haz solo esto. Lo que diga esta ronda reemplaza lo anterior sobre grosores, colores y trazos (Parte A2 y R1.4). Capturas en `ai/handoff/capturas/t05-ronda2-*.png` (no se versionan): `resultados-tarjeta` (la gráfica actual), `escalon` (flecha roja: el quiebre de la Mejor al inicio) y `figma-vivo` (el diseño).

### R2.1 · Trazos iguales a Figma

Medido por el chat de diseño en Figma (nodos `5:938`–`5:940` y `29:997`–`29:999`):

| Serie | Figma | Código hoy | Debe quedar |
|---|---|---|---|
| Mejor | **2.5 px**, `#0f0f0f`, unión **redondeada** | 3 px, unión en ángulo (por defecto de Chart.js) | 2.5 px, `#0f0f0f`, `borderJoinStyle: "round"`, `borderCapStyle: "round"` |
| Promedio | **1.5 px**, `#6b6b6b` | 2.25 px, `#4d4d4d` | 1.5 px, `#6b6b6b` (contraste 5.3:1 sobre blanco; si existe un token igual, úsalo) |
| Peor | 1.5 px punteada, `#808080` `[3, 2]` (vivo) y `#9a9a9a` `[4, 4]` (Resultados) | 1.5 px `#808080` `[2, 3]` | 1.5 px `#808080` `[3, 2]` en las dos (`#9a9a9a` no llega a 3:1; anótalo en las diferencias con Figma) |

La leyenda (HTML y PNG) usa los mismos grosores y trazos. Esto reemplaza el «conservar grosor» anterior: el usuario pidió que coincida con Figma.

### R2.2 · El quiebre de la Mejor (flecha roja)

Hipótesis del chat de diseño, **compruébala antes de cambiar**: la Mejor sube a saltos en las primeras generaciones (entra la solución heurística y el elitismo la conserva). Con unión en ángulo (`miter`), cada salto casi vertical seguido de un tramo horizontal dibuja una punta que sobresale del trazo. La unión redondeada de R2.1 debería quitarla. Anota en el reporte los primeros 15 valores de `mejor` de una corrida real.

### R2.3 · Curvas sin esquinas, pero sin inventar datos

Figma dibuja curvas suaves. Hoy hay `tension: 0` (R11) para no inventar ondulaciones. Cambia a `cubicInterpolationMode: "monotone"` en las tres series: la curva pasa **exactamente** por cada generación dibujada y, entre dos puntos, nunca sube ni baja más allá de ellos (no inventa máximos ni mínimos). Comprueba que el cuadro del cursor muestra el dato real de `evolucion` en cada generación. Si con `lttb` la combinación da algún artefacto, descríbelo y deja `tension: 0`.

### R2.4 · La textura gris sobre la Mejor («pequeña desigualdad»)

En `t05-ronda2-resultados-tarjeta.png` se ve una franja gris irregular pegada a la Mejor en la parte de arriba: es el Promedio (casi igual a la Mejor cuando la población convergió) que asoma alrededor del halo blanco. Con los grosores de R2.1:
- Prueba dejar solo el halo de la Mejor (1 px por lado) y quitar el del Promedio. Si la textura sigue, quita los dos halos.
- Criterio: a 100 % y 200 % de zoom no se ve gris dentro ni encima del trazo negro de la Mejor. Captura antes y después.

### R2.5 · Comprobar los datos, no solo el dibujo

En una corrida real (200 × 300 y 200 × 900) y en `datos/ejemplo_resultado.json`, comprueba en **cada** generación de `evolucion`: `peor ≤ promedio ≤ mejor`, y que `mejor` nunca baja (elitismo). Agrega una prueba de `pytest` con `motor.ejecutar` (ejemplo y matrices de ejemplo, pocas generaciones) que lo verifique. Si alguna regla no se cumple, **no la escondas en la gráfica**: repórtala en «Dudas» con la generación y los valores (por ejemplo, si `promedio` incluye soluciones inválidas y `mejor` solo válidas, dilo tal cual). El chat de diseño ya comprobó que `ejemplo_resultado.json` cumple las dos reglas.

### R2.6 · Comprobación

Vivo y Resultados, acercado y desde 0, con 50, 300 y 900 generaciones, y el PNG descargado. El tamaño de la tarjeta de R0 no cambia. Mide otra vez la separación de R1.6 con los grosores nuevos. Capturas `t05-ronda2-despues-*.png`.

Commits: `fix(interfaz): trazos de la gráfica de aptitud iguales a Figma` y, si hace falta, `test(motor): la evolución cumple peor ≤ promedio ≤ mejor`. Agrega una sección «Ronda 2» al reporte (sin reescribir lo anterior), cópialo a `historial/reporte-05.md` y deja **Estado** en «hecha». `pytest` y Node en verde, sin push, sin coautores, API y Valhalla apagados al final.

---

## Correcciones · Ronda 1 (2026-11-30)

El usuario probó la gráfica de la Parte A. Esta ronda se hace **antes de dar la tarea por aprobada**. Haz solo esto; no cambies nada más. Lo que diga esta ronda reemplaza lo que dice la Parte A (en particular, **A1: el alto de 230/260 px**, A6: «en vivo el eje va de 0 a 0.6», y el lugar del botón «Ver desde 0» de A5).

### R0 · La tarjeta vuelve al tamaño de Figma (lo primero)

La Parte A agrandó la tarjeta de la gráfica (en Resultados llegó a ~354 px de alto) y se salió del diseño. **La tarjeta debe medir lo que mide en Figma** (archivo `wKo4YY7ojVWUc3SnUS6O9q`, léelo con el MCP de Figma; las medidas de abajo son las de la tarjeta **completa**, con título, gráfica y pie):

| Tarjeta | Nodo Figma | Tamaño total | Franjas internas (Figma) |
|---|---|---|---|
| Resultados | `5:913` «Evolución de aptitud» (en `05 · Resultados`, x 980, y 677) | **440 × 203 px** | relleno 19 px a los lados y 17 arriba; cabecera de 18 px; área de curvas de 116 px; marcas del eje x de 13 px; el resto, pie y relleno |
| En vivo | `29:964` «Evolución de aptitud · en vivo» (en `04 · Ejecución en vivo`, x 860, y 622) | **560 × 268 px** | relleno 21 px; cabecera de 20 px; gráfica de 170 px (incluye las marcas del eje x); pie de 16 px |

1. **La tarjeta exterior mide exactamente eso** (440 × 203 y 560 × 268), con el mismo relleno, cabecera, pie y esquinas del diseño. Quita el alto de 230/260 px de A1: el lienzo ocupa lo que sobre. Anclada abajo a la derecha como en Figma (a 20 px del borde derecho; abajo, a 20 px en Resultados y a 10 px en vivo).
2. **Los grosores se quedan como están** (Mejor 3 px, Promedio 2.25 px, Peor 1.5 px punteada). No los cambies.
3. **El botón «Ver desde 0» no puede agrandar la cabecera.** En Resultados (440 px) no cabe junto a título, leyenda y descarga: ponlo **en el pie**, a la derecha, como botón de texto chico de 12 px («Ver desde 0» / «Ver acercado» según el estado), y deja la nota «Eje acercado» a su izquierda («500 generaciones · Eje acercado»). En vivo (560 px) sí cabe en la cabecera, entre el título y la leyenda. Si no cabe sin romper el tamaño, decide lo más simple y dilo en «Dudas».
4. **Dar espacio al área de las curvas dentro de esa tarjeta.** Los títulos de los ejes se comen el alto. Quita primero el título del eje x («Generación»: el pie ya dice «500 generaciones» o «gen. 548»), y deja el título del eje y en **una línea** («Aptitud»); lo de «más alto es mejor» pasa a `aria-label` y `title` de la gráfica. Pon solo **3 marcas** en el eje y (como Figma). Meta medible: el área de las curvas (entre los ejes) debe medir **al menos 100 px de alto en Resultados y 140 px en vivo**; repórtalo.
5. Comprueba 1280×720 y 1440×900 con el panel derecho en 320 y 560 px: la tarjeta no tapa el zoom, la leyenda del mapa, la atribución de Esri ni los paneles.

### R1 · Que las líneas respiren

Captura `ai/handoff/capturas/t05-ronda1-grafica-vivo.png` (si no está, el usuario la adjuntó en el chat): en la gráfica **en vivo** el eje va de 0 a 0.6 y las tres líneas quedan pegadas en el 10 % de arriba: Mejor y Promedio casi encimadas (~0.55) y Peor en ~0.48. La causa es la escala, no el grosor. Además, donde Mejor y Promedio van casi iguales, la de 3 px tapa a la de 2.25 px.

1. **Eje acercado también en vivo.** Usa `rangoEjeY` (o una variante) para que el eje siga a los datos que van llegando. Para que **no brinque** mientras llegan eventos: durante la corrida el rango solo **se amplía** (el mínimo solo baja y el máximo solo sube; nunca se encoge), y las primeras generaciones (el 10 % de `total`) no cuentan para el mínimo, como en Resultados. Cada generación que llega no puede mover las marcas del eje salvo que un valor se salga del rango actual. Si la corrida es corta y aún no pasa el 10 %, usa el rango de los datos vistos.
2. **Mismo botón y misma nota que en Resultados** (en el lugar que dice R0.3). La gráfica en vivo tiene «Ver desde 0» y la nota «Eje acercado» (mismo componente, mismo estado `estado.ejeDesdeCero`, así que si el usuario eligió «desde 0» en Resultados, el vivo respeta lo mismo). Por defecto, acercado. «Desde 0» en vivo va de 0 a 0.6 y crece si hace falta, como antes.
3. **Más margen en el eje acercado:** sube el margen de `rangoEjeY` del 5 % al **12 %** del rango (arriba y abajo; como la gráfica ahora es más baja, la separación sale sobre todo de la escala y de este margen), para que Mejor no pegue con el borde de arriba ni Peor con el de abajo. Actualiza `ejes.test.mjs`.
4. **Un borde blanco entre líneas.** Dibuja Mejor y Promedio con un contorno blanco de ~1 px por lado (por ejemplo, una serie auxiliar «halo» blanca, 2 px más ancha, justo debajo de cada una, sin entrada en la leyenda, sin cuadro al pasar el cursor y sin entrar en el PNG como leyenda). Así, donde dos líneas van muy cerca se ve el hueco y la de abajo no desaparece. Peor (punteada) no lleva halo. No cambies los grosores de A.
5. **Aire dentro del lienzo, sin agrandar la tarjeta (R0):** `layout.padding` de 8 px arriba y 6 px a la derecha (el punto de la generación actual no se corta), y comprueba que la leyenda, el título y las marcas del eje no se pisan.
6. **Lo que no se puede arreglar con dibujo.** Si Mejor y Promedio valen casi lo mismo (población convergida), seguirán juntas; es la verdad de los datos. Mide en el reporte, con 900 generaciones en modo real, la separación en píxeles entre Mejor y Promedio y entre Promedio y Peor al final de la corrida, antes y después de esta ronda.
7. **Comprobación:** vivo y Resultados, acercado y desde 0, con 50, 500 y 900 generaciones; que el eje no brinque en vivo (cuenta cuántas veces cambia el rango en una corrida de 500 y repórtalo); PNG descargado; `prefers-reduced-motion`. Capturas `t05-ronda1-*.png` (no se versionan).

Commits: `fix(interfaz): la tarjeta de la gráfica de aptitud vuelve al tamaño de Figma` (R0) y `fix(interfaz): gráfica de aptitud con eje acercado también en vivo, más margen y bordes entre líneas` (R1).

### Cierre de la ronda

- Con `pytest` y las pruebas de Node en verde. Nunca `git push`. Commits en español, sin mencionar IA ni coautores. Si arrancas la API o Valhalla, apágalos antes de terminar.
- Agrega a `ai/handoff/reporte.md` una sección «Ronda 1» (no reescribas lo anterior) con la medición de R1.6 y el conteo de R1.7, y la lista de **diferencias con Figma** de esta ronda (halo, margen, nota y botón también en vivo, y lo que cambie en los títulos de los ejes por R0.4). Cópialo a `ai/handoff/historial/reporte-05.md`. Deja **Estado** en «hecha».
- Si te falta algo (por ejemplo, las skills de interfaz de la regla 8), invócalas esta vez; si no existen, dilo.

---

## Por qué existe esta tarea

La Tarea 04 y su Ronda 1 dejaron la interfaz funcionando. Falta (1) que la gráfica de aptitud se pueda leer (el usuario no distingue la mejor, el promedio y la peor), (2) que la demostración de Suchiapa cumpla lo que dice el grafo (RA-22: el cierre de las 14:00 debe importar), (3) probar lo que pasa con datos raros, (4) limpiar el repositorio y (5) tener **datos** para defender por qué el torneo es 3 y la penalización λ = 10.

## Lectura obligatoria

`CLAUDE.md`, `ai/contrato.md`, `ai/handoff/historial/04-flujo-de-interfaz.md` (en especial R8 y R11 de la Ronda 1 y la Parte C), `ai/handoff/historial/reporte-04.md` (Dudas 3, 4 y 8), `DESIGN.md`, `frontend/js/graficas.js`, `frontend/js/config.js`, `datos/README.md`, `scripts/generar_demo.py`, `scripts/medir_parecido.py` (como ejemplo de script de medición) y, del grafo (solo lectura): `demo_scenario_guidance`, `RA-22`, `genetic_algorithm.operators.selection`, `penalty` y `feasibility_rule`.

---

## Parte A — Gráfica de aptitud legible (antes R12) — interfaz

**Problema** (captura `ai/handoff/capturas/` del usuario, 900 generaciones, mejor 0.549): las líneas «Mejor», «Promedio» y «Peor» son muy delgadas y casi no se distinguen. Parte de la causa no es el dibujo: al final de la corrida la población ya convergió y el promedio y la peor valen casi lo mismo. Se corrige con grosor, forma y **escala**, sin inventar datos.

**Esta parte reemplaza lo que decían R11 (tamaño fijo, líneas más finas con muchas generaciones) y el eje 0–0.6 en Resultados.** Se conserva de R8 (la última generación siempre se alcanza con el cursor) y de R11 (como máximo `PUNTOS_MAX_GRAFICA` generaciones dibujadas con `lttb`, siempre la primera y la última, datos completos intactos).

1. **Tamaño.** El ancho no cambia (440 px en Resultados, 560 en vivo). El alto sube: `.grafica__lienzo` de 156 a **230 px** en Resultados y de 196 a **260 px** en vivo. Comprueba en 1280×720 y 1440×900, con el panel derecho en 320 y 560 px, que la gráfica no tapa botones, la leyenda, el zoom ni la atribución de Esri. Si 230 o 260 no caben en 1280×720, usa lo más alto que quepa y dilo.
2. **Grosor y forma.** Mejor: **3 px**, continua, tinta `#0f0f0f`, dibujada **encima** de las demás (usa `order` de Chart.js). Promedio: **2.25 px**, continua, gris oscuro (propuesta `#4d4d4d`). Peor: **1.5 px**, **punteada** (propuesta `[2, 3]`), gris `#808080`. Las tres se distinguen por forma además de por tono, y cada una tiene contraste mínimo de 3:1 contra el fondo blanco (verifícalo y anota la razón de cada una). Si `DESIGN.md` ya tiene tokens de gris equivalentes, úsalos. **El grosor ya no baja con muchas generaciones** (quita `anchos(n)`), porque con `lttb` se dibujan pocos puntos.
3. **Leyenda.** Cada muestra de la leyenda es un trazo corto con el mismo grosor, color y trazo (continuo o punteado) que su línea, no un cuadro de color.
4. **Eje vertical en Resultados.** Por defecto está **acercado**: mínimo = el valor más bajo de «Peor» **a partir del 10 % de las generaciones** (se ignoran las primeras, que son muy malas y aplastan la escala), menos un margen del 5 % del rango; máximo = el valor más alto de «Mejor» más el mismo margen; los dos redondeados a 0.01 y con un rango mínimo de 0.02 (para que una línea plana no se amplifique). Escribe esto como una función **pura** (por ejemplo `rangoEjeY(evolucion)` en un módulo nuevo `frontend/js/ejes.js`) con su prueba de Node (`frontend/pruebas/ejes.test.mjs`): evolución normal, plana, de 1 sola generación y de menos de 10 generaciones.
5. **Botón «Ver desde 0».** En la cabecera de la gráfica de Resultados, junto al botón de descarga: alterna entre el eje acercado y el eje de 0 a 0.6 (el máximo crece si hace falta, como hoy). `aria-pressed`, nombre accesible y texto visible. Cuando el eje está acercado se ve una nota corta, «Eje acercado», para que nadie crea que la escala empieza en 0. Se recuerda en la sesión (como el ancho de los paneles). La **descarga PNG** sale con lo que se ve en ese momento, incluida la nota.
6. **Gráfica en vivo:** el eje se queda de 0 a 0.6 (si los datos pasan de 0.6, crece como hoy). Con datos que llegan en vivo, un eje que se mueve confunde más de lo que ayuda.
7. **Comprobación.** Con 50, 500, 900 y 2,000 generaciones (2,000 con datos simulados o el motor de demostración): las tres líneas se distinguen, la última generación se alcanza con el cursor (R8) y el cuadro sigue mostrando la generación y sus tres valores. Capturas en `ai/handoff/capturas/` (`t05-grafica-*.png`, no se versionan): acercada y desde 0, en vivo y en Resultados, y el PNG descargado. Comprueba también `prefers-reduced-motion`.

Commit: `fix(interfaz): gráfica de aptitud más legible, eje acercado y botón «Ver desde 0»`.

## Parte B — Recalibrar la demo (RA-22) — **REQUIERE REVISIÓN HUMANA** (factibilidad) — necesita Valhalla

El grafo pide que el cierre de las 14:00 apriete: si las rutas son cortas, la hora de salida deja de importar. Hoy `datos/demo_suchiapa.json` (40 puntos, 19,600 kg) se calibró una sola vez; hay que **medirlo** y, si no cumple, ajustarlo.

1. Escribe `scripts/medir_cierre.py` (como `medir_parecido.py`; sin tocar el motor). Con el escenario de `datos/demo_suchiapa.json` y matrices reales de Valhalla, corre el motor con población 200 y 500 generaciones y las semillas 1 a 5. Para la **mejor solución** de cada semilla, calcula, ruta por ruta, el regreso si el camión saliera a las 09:00 (usa las funciones de `simulacion`, no copies lógica).
2. **Criterio de «el cierre aprieta»**, en las 5 semillas: (a) al menos una ruta de la mejor solución regresaría después de las 14:00 si saliera a las 09:00, y (b) la mejor solución **no** tiene todas sus salidas a las 09:00. Tabla en el reporte: semilla, aptitud, salidas elegidas, regreso a las 09:00 de la ruta más larga.
3. Si cumple, no cambies la demo y dilo. Si no cumple, ajusta **solo** las constantes de `scripts/generar_demo.py` (cantidad de puntos y rango o total de kg), vuelve a generar `datos/demo_suchiapa.json` y mide otra vez. Máximo 3 intentos; anota cada intento (constantes y resultado). Mantén el archivo determinista (misma semilla, mismos tiles → mismo archivo) y que los puntos sigan en calles de Suchiapa.
4. Si cambió el archivo, actualiza lo que dependa de él (`test_generar_demo.py`, `test_api.py`, pruebas de Node, cifras de `datos/README.md` y el comentario de `generar_demo.py`) y que `GET /api/ejemplo` en modo real siga devolviendo un escenario válido.
5. Anota en el reporte los valores finales (puntos, kg totales, rango por punto, capacidad de la flota) para que el chat de diseño actualice `demo_scenario_guidance` del grafo. **Tú no lo editas.**

Commit: `fix(datos): calibrar la demostración para que el cierre de las 14:00 aprieta` (o `docs` si no hubo cambios y solo se agrega el script).

## Parte C — `datos/README.md`

Actualízalo para que diga la verdad: contrato **v1.2**; `demo_suchiapa.json` con sus cifras reales (tras la Parte B); `/api/ejemplo` devuelve `demo_suchiapa.json` en modo real y `ejemplo_escenario.json` (34 puntos) en modo demo; `ejemplo_resultado.json` es el resultado fijo que devuelve el modo demo e ignora el escenario y los parámetros; `ejemplo_matrices.json` son matrices sintéticas. Agrega una línea por cada archivo nuevo de `scripts/` (`medir_cierre.py`, `sensibilidad.py`). Sin cambiar nada más del archivo.

Commit: `docs(datos): actualizar README a contrato v1.2 y a la demostración real`.

## Parte D — Casos límite con Valhalla real — **REQUIERE REVISIÓN HUMANA** (Docker/Valhalla, factibilidad, carga de archivos)

Objetivo: saber qué pasa con datos raros y que **siempre** haya un mensaje claro en español, nunca un error 500, un cuelgue ni una pantalla en blanco. Prueba cada caso por la API (`POST /api/validar` y `POST /api/optimizar`, modo real) y, para lo que se vea en pantalla, por la interfaz. Para cada caso anota: qué hiciste, qué esperabas, qué pasó (mensaje exacto) y si hay captura.

1. **Punto lejos de las calles** (por ejemplo, a 3–5 km de cualquier calle, o en el campo): ¿Valhalla lo acerca a una calle o falla? ¿Qué mensaje recibe el usuario? Debe decir qué punto es el problema.
2. **1 camión y 2 camiones** con la demanda de la demo (19,600 kg): capacidad insuficiente. Debe avisarse **antes** de ejecutar (validación) con la cifra de lo que falta.
3. **Escenario válido pero sin solución**: pasa la validación, pero no hay forma de cumplir (por ejemplo, cierre a las 08:00 con ventana de salida de 06:00 a 09:00, o servicio por kg muy alto). Debe terminar con `sin_solucion_valida` y la interfaz debe mostrar ese estado (captura 08 de Figma), con la mejor solución parcial y la razón (retraso en minutos).
4. **Archivo propio** («Cargar archivo»): un escenario escrito a mano con (a) campo faltante, (b) tipo de dato incorrecto, (c) coordenadas fuera de Suchiapa, (d) `point_id` repetido, (e) demanda 0 o negativa, (f) un archivo que no es JSON. Cada uno debe terminar en un mensaje comprensible, sin romper la sesión que ya había.
5. Arregla **solo** lo que sea un fallo claro (error 500, mensaje técnico en inglés, cuelgue) con el cambio más simple. Lo que sea una decisión de diseño (por ejemplo, rechazar vs. acercar un punto lejano), **no lo decidas**: descríbelo en «Dudas» con las dos opciones. Cada arreglo lleva una prueba de `pytest`; las que necesitan Valhalla se saltan solas si no está (como las que ya existen).
6. Si no puedes encender Valhalla, haz los casos 2, 3 (con matrices sintéticas de `datos/ejemplo_matrices.json`) y 4, que no lo necesitan, y marca los demás como «no probado».

Commits por tema (`fix(api): …`, `test(api): …`).

## Parte E — Caché de los archivos estáticos (Dudas 8)

`StaticFiles` no manda `Cache-Control`, y Chrome siguió usando un `config.js` viejo. Haz que las respuestas de los archivos de `frontend/` incluyan `Cache-Control: no-cache` (el navegador **revalida** con `ETag`/`Last-Modified` en cada carga: si no cambió, responde 304 sin descargar). Que no cambie nada de la API ni del contrato. Sin dependencias nuevas. Prueba en `test_api.py`: un `GET` a un archivo estático trae `cache-control: no-cache`, y un segundo `GET` con `If-None-Match` devuelve 304.

Commit: `fix(api): los archivos estáticos se revalidan en cada carga`.

## Parte F — Limpieza del repositorio

- Agrega `.claude/` y `.impeccable/` a `.gitignore` si no están. **No los borres.**
- Elimina de `ai/handoff/proximas/` los duplicados `03-diferencia-y-resultados.md` y `04-flujo-de-interfaz.md` (ya están en `ai/handoff/historial/`). Compruébalo con `diff` antes. Si no puedes borrar, muévelos a `_to_delete/` y dilo.
- Los `.git/stale-*` están dentro de `.git` y no se versionan: **no los toques** (en Windows el usuario puede borrarlos).
- No borres nada más. No muevas código.

Commit: `chore(repo): ignorar .claude e .impeccable y quitar duplicados de tareas`.

## Parte G — Experimento de sensibilidad para la defensa — **REQUIERE REVISIÓN HUMANA** (Docker/Valhalla si lo usas)

El profesor puede preguntar «¿por qué torneo de 3 y λ = 10?». El grafo registra el torneo 3 como decisión (convención) y λ = 10 con su justificación; este experimento da datos que la apoyan, **sin cambiar el motor ni sus valores**.

1. Escribe `scripts/sensibilidad.py`. Escenario: `datos/demo_suchiapa.json` con matrices reales de Valhalla (guárdalas en una carpeta ignorada por git, por ejemplo `scripts/salida/`, para no repetir la consulta). Si no hay Valhalla, usa `datos/ejemplo_escenario.json` con `datos/ejemplo_matrices.json` y **dilo en el título de la tabla**.
2. Cuadrícula completa 3 × 3: **tamaño de torneo** ∈ {2, 3, 5} × **λ** ∈ {1, 10, 100}. Población 200, 500 generaciones, semillas 1 a 5 (las mismas en todas las combinaciones). Las constantes se sustituyen **solo dentro del script** (sustituye el valor donde el motor lo lee, sin editar ningún archivo del motor; si no se puede sin tocar el motor, para y explícalo en «Dudas»).
3. Para cada combinación, en una tabla (`ai/handoff/historial/sensibilidad-05.md`, que sí se versiona): aptitud final de la mejor solución **válida** (media y desviación estándar de las 5 semillas), cuántas de las 5 corridas terminaron con una solución válida, y tiempo medio por corrida. La aptitud solo se compara entre soluciones válidas (la penalización solo afecta a las inválidas); dilo en la tabla.
4. Debajo de la tabla, **3 a 5 frases en español simple** con lo que muestran los datos (qué pasa con torneo 2 y 5, qué pasa con λ pequeño y grande, si 3 y 10 son razonables o no). **Si los datos contradicen la elección actual, dilo tal cual**; no la defiendas a la fuerza.
5. Estimación de tiempo: 9 combinaciones × 5 semillas × (200 × 500 evaluaciones) es del orden de 10 a 15 minutos. Si tarda mucho más, baja a 3 semillas y dilo.
6. El script no deja nada corriendo y acepta `--semillas` y `--salida`. No agregues dependencias.

Commit: `docs(handoff): experimento de sensibilidad del torneo y la penalización`.

## Parte H — Comprobación y reporte

- `pytest` completo y las pruebas de Node (una por archivo: `node --test frontend/pruebas/<archivo>.test.mjs`). Todo en verde.
- Recorrido rápido en modo demo y, si hay Docker, en modo real: cargar ejemplo → ejecutar → Resultados con la gráfica nueva → «Ver desde 0» → descargar PNG.
- Si arrancas la API o Valhalla, **apágalos antes de terminar** (`docker compose -f valhalla/docker-compose.yml down`).
- Escribe `ai/handoff/reporte.md` (reemplaza el anterior; el de la Tarea 04 ya está en `historial/reporte-04.md`): resumen de 10 líneas al inicio; tabla por parte (A a G); tabla de B (semilla, aptitud, salidas, regreso a las 09:00); tabla de la Parte D; la tabla de G; lista de **diferencias con Figma** (gráfica: alto, grosores, leyenda, botón «Ver desde 0», nota «Eje acercado»); dudas; skills usadas y las que no existían. Cópialo a `ai/handoff/historial/reporte-05.md`, cambia **Estado** a «hecha» y haz el commit `docs(handoff): reporte tarea 05`.
- Marca «REQUIERE REVISIÓN HUMANA»: calibración de la demo (B), casos límite (D) y todo lo que hayas hecho con Docker/Valhalla.
- Nunca `git push`. Commits en español, sin mencionar IA ni coautores.

## Para la Tarea 06 (no la hagas ahora)

Nada definido. Quedan fuera de esta tarea: la frase `best_archive` del grafo, el ajuste de `demo_scenario_guidance` según la Parte B y la actualización de Figma, que hace el chat de diseño.
