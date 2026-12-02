# Tarea 04 · Flujo de la interfaz: inicio vacío, camiones con tipo, paneles ajustables y velocidad de animación

**Estado:** hecha (ronda 1 terminada el 2026-11-30; ver la sección «Ronda 1» de `ai/handoff/reporte.md`)
**Escrita:** 2026-11-29 · sesión de diseño
**Rama:** `development`. Copia principal, sin worktree (si tu sesión empieza en un worktree y no puedes escribir en la copia principal, dilo al inicio del reporte).
**Grafo:** 2.4 (sin cambios) · **Contrato:** `ai/contrato.md` v1.2 (la ronda 1 solo agrega `modo` a `GET /api/salud`, ya escrito por el chat de diseño; ver R10)
**Skills:** `/ponytail` (nivel full). De las skills de CLAUDE.md (regla 8) usa las que existan en la sesión; las que no existan, hazlas a mano y dilo en el reporte. Estos elementos **no están en Figma**: no modifiques el archivo de Figma; reutiliza los tokens y componentes de `DESIGN.md` y `frontend/css/`, y lista en el reporte cada diferencia con el diseño para que el chat de diseño actualice Figma. Code Connect no se intenta (el plan no permite publicar).
**Dispositivo:** todo se puede hacer con `SIRUGA_MODO=demo` y Node/pytest. La comprobación en modo real necesita Windows con Docker Desktop y Valhalla (`docker compose -f valhalla\docker-compose.yml up -d`); si no puedes, dilo en el reporte.

## Correcciones · Ronda 1 (2026-11-30)

El usuario probó la Tarea 04 en la interfaz. Esta ronda se hace **antes de dar la tarea por aprobada**. Haz solo estas correcciones; no cambies nada más. Las capturas están en `ai/handoff/capturas/correcciones-1-*.png` (no se versionan). Lo que diga esta ronda reemplaza lo que diga el resto del archivo (en particular, los máximos de la Parte C, punto 2, y la regla de «no tocar el contrato»: R10 es la excepción). La ronda se amplió el 2026-11-30 con R6 a R11 y con los puntos 4 y 5 de R1 (capturas `correcciones-2-*.png`).

### R1 · Desbordes (lo principal)

Defectos vistos por el usuario:

1. `correcciones-1-dialogo-punto.png`: en «Editar punto», el botón «Eliminar» sobresale por la izquierda de la ventana (los tres botones no caben en 276 px).
2. `correcciones-1-resultados-pestanas.png`: con el panel de Resultados angosto, la pestaña «Solución 3» queda cortada («aptitud 0.52» en lugar de «0.528»), aparece una barra de desplazamiento **horizontal** en el panel y la tarjeta de cada camión se corta (`$4,371`).
3. `correcciones-1-resultados-desplazado.png`: al mover esa barra, el título y las pestañas quedan cortados por la izquierda y el pie fijo («Comparar las 3 soluciones») no cubre el ancho del panel.

4. `correcciones-2-trafico-pie.png` y `correcciones-2-algoritmo-pie.png`: **el pie fijo deja ver el texto de abajo** (se alcanza a leer «Costos / Precio del diésel» y la ayuda de la penalización detrás de los botones). El pie debe tapar por completo lo que pasa por debajo. Se repite en Resultados (`correcciones-3-resultados-900.png`: se ve «V11 …» detrás de «Comparar las 3 soluciones»).
5. `correcciones-2-flota-capacidad.png`: el texto «N camiones · … kg de capacidad» y la línea de capacidad del camión se salen del panel cuando el número es muy largo. Aunque R6 evita esos números, el texto debe poder bajar de renglón sin cortarse.

Pistas (no obligatorias): `.panel__contenido` usa `overflow-y: auto`, y eso activa también el desplazamiento horizontal; las opciones del `segmentado` y varias tarjetas usan `white-space: nowrap` sin `min-width: 0`; `colocarVentana` supone un ancho fijo de 276 px.

Debe cumplirse:

- Ningún panel tiene desplazamiento horizontal, con ancho de panel de 320, 420 y 560 px y en 1280×720 y 1440×900.
- Ningún botón, texto o valor sobresale o queda cortado de su tarjeta, ventana o panel. Si no cabe, baja de renglón o se reacomoda; **no se recorta ni se abrevia un valor** («aptitud 0.528» y «$4,371» completos).
- Revisa todas las vistas: Escenario, Flota, Jornada, Algoritmo, Ejecución en vivo, Resultados, Comparar, los diálogos «Nuevo punto» y «Editar punto» y las pantallas de error.
- Método: un recorrido con script en el navegador que, por vista y ancho, compare `scrollWidth` y `clientWidth` de cada panel y verifique que la caja de cada elemento (botón, texto, valor) cabe en su contenedor. Entrega en el reporte la tabla vista × ancho con ok o problema. Arregla todo lo que salga, aunque no esté en las capturas.

### R2 · Valores con el mismo formato

- «Editar punto» muestra la basura sin separador de miles («1110») mientras la lista dice «1,110 kg». Usa el mismo formato que Flota (`mostrar`) y comprueba que al escribir se acepte con o sin coma.
- Revisa que todo kg, MXN, km, minuto y aptitud use los formateadores de `util.js`, con los mismos decimales en todas las vistas (aptitud: 3 decimales en pantalla). Anota en el reporte lo que corrijas.

### R3 · Pausa en la animación

- Botón «Pausar» / «Reanudar» en la leyenda de Resultados, junto a «Repetir recorrido» (ícono de pausa o de reproducir; el nombre accesible cambia con el estado).
- En pausa, los camiones y el reloj se congelan en ese instante y el mapa se puede mover y acercar con libertad. «Reanudar» continúa desde ahí, sin saltos y con el tiempo restante.
- «Repetir recorrido» y cambiar la velocidad reinician desde el principio y reproducen (sin pausa). Cambiar de solución o de vista deja la pausa limpia.
- Con `prefers-reduced-motion` no aparece, como el resto de la animación. Sin barra de tiempo ni más controles.
- El cálculo del reloj con pausa (tiempo pausado acumulado) va en una función pura de `animacion.js` con prueba en Node.

### R4 · Límites del algoritmo

- Bajan los máximos en `CONFIG.limitesAlgoritmo`: población **500** y generaciones **1,000**. El mínimo de población sigue en 3.
- Justificación (en el comentario y en el reporte): con la medición de la Parte C, 1,000 × 2,000 = 2,000,000 de evaluaciones tardó 253 s (unos 126 s por millón), (en el ejemplo de 35 ubicaciones) y la meta orientativa de la Tarea 02 era unos 2 minutos. En una corrida real del usuario (modo real, demo de 40 puntos con 10 camiones) 200 × 900 = 180,000 evaluaciones tardaron 42 s (unos 233 s por millón): el tiempo crece con el tamaño del escenario. Con 500 × 1,000 = 500,000 se esperan entre 1 y 2 minutos. **Mide el tiempo real con el máximo nuevo en la demo de 40 puntos con 10 camiones** y repórtalo; si pasa de 2 minutos, baja el máximo que haga falta y reporta el valor final con su justificación.
- No agregues ningún botón para acelerar el algoritmo: corre tan rápido como la computadora y su tiempo depende de población × generaciones.

### R5 · Parámetro fuera de rango

- Hoy, un valor inválido (por ejemplo 5000 generaciones) marca el campo, pero el escenario conserva el último valor válido y «Ejecutar» sigue activo: corre con un valor que el usuario no ve.
- Debe pasar esto: mientras algún campo de parámetros tenga error, **los dos botones «Ejecutar»** (barra superior y panel «Antes de ejecutar») quedan deshabilitados y el panel dice «Corrige los campos marcados» (el mismo texto que ya usa Flota). Lo que se ve y lo que se ejecuta nunca difieren sin aviso.
- Revisa lo mismo en los demás campos editables (Jornada, Costos, Flota, Escenario) y anota en el reporte cómo queda cada uno.
- Prueba en Node de la función pura que decide el bloqueo.

### R6 · Números exagerados al escribir (capacidades, costos, factores)

Captura `correcciones-2-flota-capacidad.png`: la capacidad de un camión quedó en «12,000000000000000 kg» y la de la flota en «1,200,000,000,000,000,000,… kg». Causa: `leerNumero` quita **todas** las comas, así que «12,000000000000000» se lee como 12 000 000 000 000 000, y los campos solo piden «mayor que 0», sin máximo.

1. **`leerNumero`**: la coma solo cuenta como separador de miles si separa grupos de 3 dígitos («12,000» y «1,200,000» sí; «12,000000000000000» y «1,5» no). Sin notación científica ni «Infinity». Lo que no cumpla es «Escribe un número válido». Prueba en Node.
2. **Límites para todos los campos numéricos**, en `config.js` (`LIMITES_VALORES`), con el rango como ayuda bajo cada campo (como en el algoritmo) y un mensaje claro («La capacidad debe estar entre 1,000 y 30,000 kg»). Valores iniciales (en las unidades que ve el usuario):

| Campo | Mínimo | Máximo | Valor típico del ejemplo |
|---|---|---|---|
| Basura de un punto | 1 kg | 30,000 kg | cientos a pocos miles de kg |
| Capacidad del camión | 1,000 kg | 30,000 kg | 5,000 a 12,000 kg |
| Costo fijo por salida | 0 MXN | 20,000 MXN | 900 a 1,600 MXN |
| Tripulación | 0 MXN/h | 2,000 MXN/h | 225 a 300 MXN/h |
| Consumo en vacío | 0.05 L/km | 2 L/km | 0.30 a 0.45 L/km |
| Consumo extra por tonelada | 0 L/km | 0.5 L/km | 0.03 L/km |
| Intervalo de salidas | 1 min | 120 min | 15 min |
| Factor de tráfico (R7) | 1.00 | 3.00 | 1.00 a 1.55 |
| Precio del diésel | 1 MXN/L | 100 MXN/L | 26 MXN/L |
| Servicio fijo por punto | 0 min | 120 min | 3 min |
| Servicio por kg | 0 min/kg | 0.1 min/kg | 0.01 min/kg |
| Población | 3 | 500 | 200 |
| Generaciones | 1 | 1,000 | 500 |

   Comentario obligatorio junto a la constante: «supuestos de sentido común para atrapar errores de captura (un cero de más); no son datos oficiales ni salen del grafo». Se cambian en un solo lugar.
3. Un valor fuera de rango no se guarda y bloquea «Siguiente» y «Ejecutar», igual que R5. Un archivo cargado con valores fuera de rango se muestra en la revisión previa y bloquea, como ya pasa con los parámetros del algoritmo.
4. Al salir de un campo con valor válido, se reescribe con el formato estándar (separador de miles, sin decimales de más). Así «1110» pasa a «1,110», igual que en la lista (R2).

### R7 · Explicar el factor de tráfico y validarlo

Capturas `correcciones-2-trafico-100.png` y `correcciones-2-trafico-10000.png`: se aceptó un factor de 100.20 y de 10000.20.

1. **Explicación visible** (no solo al elegir una barra), bajo «Tráfico por franja», en lugar del texto «Franjas fijas · … · mínimo 1.00»: «El factor dice cuánto más tarda un trayecto en esa franja que sin tráfico. 1.00 = sin tráfico (tiempo normal). 1.55 = 55 % más lento: un trayecto de 10 min tarda 15.5 min. Se multiplica por el tiempo base de cada tramo, el que calcula Valhalla sin tráfico.» Y la ayuda del editor de franja: «De 1.00 a 3.00».
2. **Validación**: de 1.00 (mínimo del contrato) a 3.00 (límite de diseño de R6). Fuera de ese rango, mensaje «El factor debe estar entre 1.00 y 3.00.» y bloqueo como R5.
3. El valor sobre cada barra nunca debe salirse de la barra ni del panel.

### R8 · Gráfica de aptitud: llegar a la última generación

Captura `correcciones-2-grafica-aptitud.png`. A veces, al pasar el cursor por el extremo derecho, el cuadro dice «Generación 499» y no llega a la 500.

- Con el cursor en cualquier punto del ancho de la gráfica, **incluidas las orillas**, se debe seleccionar la generación más cercana, y la primera y la última siempre se alcanzan (500 con 500 generaciones).
- Reprodúcelo (gráfica en vivo y en Resultados, motor real y demo), encuentra la causa (área de la gráfica, `offset`, modo de interacción o un desfase en `evolucion`) y descríbela en el reporte. Revisa también las barras de comparación.

### R9 · «Puse 900 generaciones y solo contó hasta 500»

Diagnóstico del chat de diseño, comprobado en el código: la captura de Resultados tiene exactamente los números del **resultado fijo del modo demostración** (aptitudes 0.535, 0.531 y 0.528, costo $9,365, 85.2 km, V3 de 06:30 a 13:41) y 500 generaciones. `SIRUGA_MODO=demo` (el modo por defecto) devuelve siempre `datos/ejemplo_resultado.json` e ignora el escenario y los parámetros. No es un fallo al guardar el valor. Lo que hay que hacer:

1. Comprobar con el **motor real** que el valor se respeta: prueba de pytest con `motor.ejecutar` (ejemplo y matrices de ejemplo) con un número de generaciones distinto de 500 (por ejemplo 37): `evolucion` debe tener 37 entradas y el último `progreso` debe decir `total_generaciones = 37`. Si hay Valhalla, haz además una corrida completa por la API con 900 generaciones y reporta que `evolucion` tiene 900 entradas y el tiempo que tardó.
2. Anota en el reporte que en modo demo el resultado no cambia con los parámetros, para que no vuelva a parecer un fallo.

### R10 · Indicador del modo (contrato v1.2)

- El contrato v1.2 (ya escrito por el chat de diseño) agrega `"modo": "demo" | "real"` a `GET /api/salud`. Actualiza `Salud` en `backend/siruga/contrato.py`, la respuesta en `api/app.py` (`app.state.modo`) y `test_api.py` (una prueba por modo). Es la **excepción** a la regla de no tocar el backend; no cambies nada más del contrato.
- Interfaz: la interfaz lee `/api/salud` al arrancar. Si el modo es `demo`, muestra en la barra superior un distintivo «Modo demostración» (con ícono de información y `title`), en el paso Algoritmo el aviso «En modo demostración los parámetros no cambian el resultado», y en Resultados el aviso «Resultado de ejemplo: no cambia con tus datos. Para optimizar de verdad, inicia el servidor en modo real.» En modo real no se muestra nada de esto. Usa los tokens de aviso existentes.
- El modo se sigue eligiendo con `SIRUGA_MODO` al iniciar el servidor; no hay selector en la interfaz.

### R11 · Gráfica de aptitud con muchas generaciones

Capturas `correcciones-3-grafica-900.png` y `correcciones-3-resultados-900.png`: con 900 generaciones las curvas se amontonan y se ve una banda gruesa (promedio y peor se enciman).

- **El tamaño de la gráfica no cambia con el número de generaciones** (440 × 156 px en Resultados y 560 × 196 en vivo, como hoy). Si hace falta, puede crecer **un poco** (máximo 10 % de alto), pero no más.
- Para que se lea bien, dibuja **como máximo `PUNTOS_MAX_GRAFICA` generaciones** (constante en `config.js`; valor inicial 150), repartidas por igual y **siempre con la primera y la última**. Cada punto dibujado es una generación real, no un promedio inventado. Chart.js ya trae el plugin `decimation` (algoritmo `lttb`) y esta gráfica ya cumple lo que pide (`parsing: false`, eje x lineal); úsalo en lugar de escribir el tuyo. Los datos completos se conservan (descarga y pruebas).
- Líneas más finas cuando hay muchos puntos (que el grosor no crezca con las generaciones) y sin ondulaciones falsas entre puntos.
- Debe funcionar igual en la gráfica en vivo (se agrega una generación por evento) y en Resultados. El cuadro al pasar el cursor sigue mostrando la generación y sus tres valores, y debe seguir alcanzando la última (R8).
- Comprueba con 50, 500, 900 y 2,000 generaciones (2,000 con el motor de demostración o datos simulados) que se ve igual de limpia. Adjunta capturas en el reporte.

### Cierre de la ronda

- Commits por grupo: R1 y R2; R3; R4, R5, R6 y R7 (validaciones); R8 y R11 (gráfica); R9 y R10. Con `pytest` y las pruebas de Node en verde. Nunca `git push`.
- Agrega a `ai/handoff/reporte.md` una sección «Ronda 1» (no reescribas lo anterior), con la tabla de R1, el tiempo medido de R4, lo que revisaste en R2 y R5, los límites finales de R6, la causa de R8 y el resultado de R9. Cópialo a `ai/handoff/historial/reporte-04.md` y deja **Estado** en «hecha».
- Marca «REQUIERE REVISIÓN HUMANA»: los límites de R4 y R6, la lectura de números de R6 (carga de archivos) y el cambio de contrato de R10.
- Si Valhalla o la API quedan encendidos al probar, apágalos antes de terminar.

---

## Por qué existe esta tarea

El usuario validó la Tarea 03 y pidió esto:

1. **Inicio vacío.** Hoy la interfaz abre con un escenario precargado. El profesor debe poder empezar de cero: sin depósito, sin puntos y sin camiones.
2. **Camiones siempre con tipo.** Hoy existe «Sin tipo», y se vio un camión «Mediano» de 3,000 kg, que es incoherente.
3. **Los paneles estorban.** Hay una franja vacía en el panel izquierdo que tapa el mapa, el botón de «Siguiente» queda fuera de la vista (cortado abajo en Escenario y en Jornada) y la atribución del mapa (Esri) queda cubierta.
4. **La animación es muy rápida.** Quiere elegir la velocidad (solo de la animación, nunca de los datos).

El reloj de la animación **no se toca**: está bien (arranca en la primera salida de la solución mostrada).

## Alcance (cerrado)

1. **A** Inicio vacío, «Cargar ejemplo» y pasos con candado y palomita.
2. **B** Flota: tipo obligatorio con capacidad coherente.
3. **C** Algoritmo: límites claros en los parámetros.
4. **D** Paneles: ocultar, ajustar ancho, altura según contenido, botón de avance siempre visible.
5. **E** Velocidad de la animación.
6. **F** Comprobación y reporte.

**No entra:** cambios al motor, al grafo o al contrato; recalibrar la demo (RA-22) ni actualizar `datos/README.md` (Tarea 05); pruebas de casos límite con Valhalla real (Tarea 05); editar la jornada, el tráfico o los costos (quedan como están); hacer editables el tamaño de torneo y la penalización (el grafo los fija y no son parte del escenario: seguirán de solo lectura); versión para pantallas pequeñas (mínimo 1280×720); guardar en disco o base de datos; cambios en Figma; dependencias nuevas.

## Lectura obligatoria
1. `CLAUDE.md` y `ai/README.md`.
2. `ai/contrato.md` v1.1: §1 (el escenario; `vehicle_type` es opcional y **sigue siéndolo**) y §3 (códigos `sin_deposito`, `sin_puntos`, `sin_vehiculos`).
3. `DESIGN.md`, `PRODUCT.md` y `ai/handoff/historial/reporte-03.md` (sección de pendientes).
4. El código que vas a tocar: `frontend/js/estado.js`, `app.js`, `archivo.js`, `mapa.js`, `util.js`, `vistas/escenario.js`, `vistas/flota.js`, `vistas/algoritmo.js`, `vistas/resultados.js`, `frontend/config.js`, `frontend/css/vistas.css`, `backend/siruga/api/app.py`.

## Reglas específicas
- **No edites el grafo ni `ai/contrato.md`.** El único cambio de backend permitido es el de A5 (`/api/ejemplo`). Si algo no cuadra, decide lo más simple y anótalo en «Dudas».
- Sin dependencias nuevas.
- Nada de valores fijos en el código: lo que no venga del escenario va en `frontend/config.js` con un comentario que diga de dónde sale.
- La obligatoriedad del tipo de camión es **solo de la interfaz**: `contrato.py` y el contrato no cambian.
- Accesibilidad: todo se maneja con teclado, con nombre accesible y foco visible; respeta `prefers-reduced-motion`.
- Mensajes para el usuario en español claro y simple.
- Lo que sea lógica pura va en módulos aparte con función pura y prueba en Node (como `animacion.js` y `frontend/pruebas/animacion.test.mjs`).
- Un commit por parte (A a E), con `pytest` y las pruebas de Node en verde. Nunca `git push`.

---

## Parte A — Inicio vacío, ejemplo y pasos con candado — **REQUIERE REVISIÓN HUMANA** (carga de archivos)

1. **Escenario vacío.** Crea `frontend/js/pasos.js` con la función pura `escenarioVacio(ejemplo)`: devuelve un escenario con `depot: null`, `collection_points: []` y `vehicles: []`, y **copia todo lo demás** (zona, jornada, tráfico, costos, pesos, parámetros del algoritmo, `formato_version`) del ejemplo que entrega el servidor. Así no hay valores fijos en el código.
2. **Arranque.** Si no hay sesión guardada, la interfaz abre con el escenario vacío, en el paso Escenario, con el modo del mapa en «Depósito» y el mapa en `CONFIG.mapa.centro` y `zoom`. Si hay sesión (recarga en la misma pestaña) se restaura como hoy, incluidos los pasos hechos. Revisa que el mapa, la barra superior y el panel funcionen con depósito nulo y sin puntos.
3. **Reglas del mapa en el paso Escenario.**
   - «Depósito»: si no hay depósito, el clic lo coloca y el modo pasa solo a «Agregar punto». Si ya hay uno, el clic no hace nada y la indicación dice «Ya hay un depósito · usa «Mover» para cambiarlo».
   - «Agregar punto»: se puede usar en cualquier momento, antes o después del depósito. El punto nuevo sigue pidiendo su basura en kg (sin valor por defecto).
   - «Mover»: nunca crea nada.
   - El panel muestra una línea «Depósito: colocado / sin colocar».
4. **Pasos con candado y palomita.** Estado nuevo `estado.pasosHechos` (se guarda en la sesión).
   - Un paso muestra palomita cuando está en `pasosHechos` **y** no tiene problemas locales. Se marca como hecho al pulsar su botón «Siguiente».
   - Problemas locales del paso Escenario: sin depósito, o sin puntos. Los del paso Flota están en la Parte B. La función `problemasPaso(paso, escenario)` va en `pasos.js`.
   - Una pestaña de la barra solo se puede abrir si todos los pasos anteriores tienen palomita (Escenario siempre se puede). Resultados sigue como hoy (solo con resultado). Mientras corre el algoritmo todo sigue bloqueado como hoy.
   - Si el usuario regresa y rompe un paso (por ejemplo borra todos los puntos), pierde la palomita y se vuelven a bloquear los pasos siguientes, sin borrar datos.
   - El paso Algoritmo conserva su comportamiento actual (palomita al iniciar la ejecución).
   - El botón «Siguiente: Flota y jornada» queda **deshabilitado** mientras haya problemas y muestra debajo el motivo («Falta colocar el depósito», «Agrega al menos un punto»), enlazado con `aria-describedby`.
   - Al cargar un archivo o el ejemplo se reinician los pasos hechos y se vuelve a Escenario.
5. **«Cargar ejemplo».** Un botón en el panel Escenario, visible **solo mientras el escenario está vacío**, que carga el ejemplo del servidor. Para que sea el ejemplo correcto, `/api/ejemplo` pasa a depender del modo: `SIRUGA_MODO=real` sirve `datos/demo_suchiapa.json` (la demo con calles reales) y `demo` sigue sirviendo `datos/ejemplo_escenario.json` (el motor de mentira usa sus ids). Hoy sirve siempre `ejemplo_escenario.json`. La forma de la respuesta no cambia. Ajusta `backend/tests/test_api.py` y agrega una prueba por modo.
6. **Guardar y salir.** «Guardar» se deshabilita mientras el escenario esté vacío. Si hay datos con cambios sin guardar (desde el último «Guardar», «Cargar» o inicio; bandera en `estado.js`), cerrar la pestaña pide confirmación con `beforeunload`. Nota: recargar no pierde nada porque la sesión ya se guarda; el aviso es para cerrar la pestaña.
7. **Pruebas (Node):** `escenarioVacio` no trae depósito, puntos ni camiones y conserva el resto; `problemasPaso` en cada caso; candado y palomita (rompe y repara un paso); orden de las pestañas habilitadas.
8. Commit: `feat(interfaz): inicio vacío, carga de ejemplo y pasos con candado`.

## Parte B — Flota: tipo obligatorio y capacidad coherente — **REQUIERE REVISIÓN HUMANA** (carga de archivos, factibilidad)

1. **Fuera «Sin tipo».** Quita la opción, el texto de respaldo de `nombreTipo` y el `vehicle_type: tipo || null`. El selector solo ofrece los tipos de `CONFIG.tiposCamion` (compacto, mediano, grande).
2. **Bandas de capacidad.** Crea `frontend/js/tipos.js` con `bandasTipo(tiposCamion)` y `tipoPorCapacidad(kg)`. Las fronteras salen de `CONFIG.tiposCamion`: el **punto medio entre las capacidades típicas** de tipos consecutivos (con los valores actuales: compacto hasta 6,500 kg, mediano de 6,501 a 10,000, grande desde 10,001). La frontera pertenece al tipo menor. Sin constantes nuevas: si se cambian los valores típicos en `config.js`, las bandas los siguen. En el reporte pon las bandas resultantes y la regla («punto medio entre valores típicos»), porque el usuario tiene que poder defenderla.
3. **Aviso de incoherencia.** Si el tipo de un camión no coincide con `tipoPorCapacidad(capacidad)`, debajo del campo Capacidad aparece «Con 6,501 kg el camión sería Mediano.» y un botón «Cambiar a Mediano» que cambia **solo la etiqueta** (no toca la capacidad ni los demás valores). Elegir un tipo en el selector sigue rellenando todos los valores típicos, como hoy. En la lista de camiones, el camión incoherente lleva una marca visible y con texto accesible.
4. **Agregar con tipo.** No hay tipo por defecto. Con la lista vacía el panel muestra «Elige el tipo del primer camión» con tres botones (Compacto, Mediano, Grande). Con camiones, «Agregar» ofrece la misma elección. El camión nuevo copia los valores típicos del tipo elegido. «Duplicar» sigue igual. Usa los componentes existentes (`segmentado`, botones).
5. **Siguiente: Algoritmo.** Queda **deshabilitado** con el motivo debajo mientras haya problemas locales del paso Flota: no hay camiones, algún camión es incoherente (el motivo nombra el camión, p. ej. «V7 no coincide con su tipo»), o la jornada tiene un problema que la interfaz ya marca (hora con formato inválido, última salida antes de la primera, intervalo no entero o ≤ 0). Va en `problemasPaso("flota", escenario)`. Al pulsarlo con el paso válido se marca como hecho. Los problemas de factibilidad (flota insuficiente, punto que excede al camión, etc.) **siguen mostrándose en el paso Algoritmo**, como hoy.
6. **Cargar archivo.** Al cargar un archivo, a los camiones sin tipo, con un tipo desconocido o incoherente con su capacidad se les asigna el tipo de `tipoPorCapacidad`, sin cambiar la capacidad ni los demás valores. La notificación de «Escenario cargado» dice cuántos camiones cambiaron de tipo. Lo mismo para el ejemplo. Un archivo guardado siempre lleva `vehicle_type`.
7. **Pruebas (Node):** 6,500 → compacto; 6,501 → mediano; 10,000 → mediano; 10,001 → grande; 3,000 → compacto; 12,000 → grande; las bandas siguen a `config.js` si cambian los valores típicos; normalización de la carga (sin tipo, tipo raro, incoherente); `problemasPaso("flota", …)`.
8. Commit: `feat(interfaz): camiones siempre con tipo y capacidad coherente`.

## Parte C — Algoritmo: límites claros — **REQUIERE REVISIÓN HUMANA** (límites elegidos por diseño)

1. Los valores predefinidos y el botón «Restablecer valores» se quedan como están (vienen de `/api/ejemplo`). Todo sigue editable, salvo tamaño de torneo y penalización (solo lectura, como hoy).
2. **Torneo y penalización deben verse como lo que son: solo lectura.** Hoy parecen campos editables (aparece el cursor de escritura y no deja escribir). Cambia su aspecto: sin cursor de escritura (`cursor: default`, sin caret), icono de candado, fondo de campo no editable y una nota **visible** (no solo para lectores de pantalla) que diga «Lo fija el algoritmo». Siguen siendo legibles por lectores de pantalla. Debajo de cada uno va una ayuda corta con su justificación, escrita solo con lo que dice el grafo (no agregues afirmaciones nuevas):
   - **Torneo de 3:** se comparan 3 soluciones al azar y gana la mejor según la regla de factibilidad (`genetic_algorithm.operators.selection`).
   - **Penalización λ = 10:** la calificación F de la solución de referencia vale cerca de 1 por la normalización, así que con λ = 10 una solución que rompe una regla queda por debajo de las válidas comparables (`penalty`, nodo de aptitud). Una válida siempre gana a una inválida (`feasibility_rule`) y las inválidas nunca entran al archivo de mejores, así que λ solo ordena entre inválidas.
3. Hoy población y generaciones solo tienen mínimo (2 y 1). Agrega máximos en `frontend/config.js` como constante con nombre, con el comentario «límites de la interfaz para evitar ejecuciones absurdas; no vienen del grafo»: población de 2 a 1,000 y generaciones de 1 a 2,000 (valores iniciales; mide cuánto tarda el extremo en modo real o demo y repórtalo). Mensajes claros, p. ej. «La población debe estar entre 2 y 1,000». Muestra el rango como ayuda del campo. Las probabilidades siguen de 0 a 1.
4. **Comprobación con el motor** (sin tocarlo): ejecuta `motor.ejecutar` con `datos/ejemplo_escenario.json` y `datos/ejemplo_matrices.json` con población 2 y 3 y 1 generación. Si con población menor que el tamaño de torneo (3) falla o se comporta raro, sube el mínimo de la interfaz a 3 (que salga de `CONFIG.algoritmoFijo.tamanoTorneo`) y anótalo en «Dudas». Deja una prueba de pytest que documente el resultado.
5. Commit: `feat(interfaz): límites claros y valores fijos visibles en el algoritmo`.

## Parte D — Paneles que no tapan el mapa

Mismo estilo de `DESIGN.md`. Estos elementos no están en Figma.

1. **Altura según contenido.** Quita la altura fija de `.panel--izq` (es la franja vacía). El panel nunca pasa del alto de la pantalla menos sus márgenes. Debe quedar libre la esquina inferior izquierda para que la **atribución de Esri se vea completa** en 1280×720 y 1440×900, también en Resultados con la gráfica abierta.
2. **Botón de avance siempre visible.** En cada vista, los botones principales («Siguiente…», «Ejecutar») van en un pie fijo del panel (por ejemplo `position: sticky`), para que nunca queden cortados abajo. Hoy se cortan en Escenario y en Jornada.
3. **Ocultar.** Cada panel lateral (izquierdo y derecho) tiene en su encabezado un botón con chevron («Ocultar panel» / «Mostrar panel», con `aria-expanded` y `aria-controls`). Oculto, queda una pestaña pequeña en el borde para volver a mostrarlo. Usa las animaciones del diseño y respeta `prefers-reduced-motion`. El estado se recuerda en la sesión y se mantiene al cambiar de vista. Un panel oculto no recibe foco.
4. **Ajustar ancho.** Un borde de arrastre en el lado interior de cada panel (`role="separator"`, `aria-orientation="vertical"`, enfocable, flechas ±16 px). El ancho va entre `PANEL_ANCHO_MIN` (320 px) y `PANEL_ANCHO_MAX` (560 px), constantes en `config.js`. El ancho inicial es el de hoy (420 px). Doble clic en el borde lo restaura. El ancho se recuerda en la sesión.
5. **Nada de 452 px fijos.** Todo lo que hoy supone ese ancho debe seguir el ancho real y si el panel está oculto: el encuadre de `mapa.encuadrar` (`paddingTopLeft: [452, 140]`), la posición del zoom (`body.con-panel-der .zoom { right: 452px }`), `colocarVentana` en `vistas/escenario.js` (`Math.max(452, x)`) y la posición de la gráfica en Resultados. Usa variables CSS (`--ancho-panel-izq`, `--ancho-panel-der`) que actualiza el JS. **El mapa no se mueve ni se reencuadra solo** al ocultar o cambiar el ancho; solo el siguiente encuadre usa los márgenes nuevos.
6. Commit: `feat(interfaz): paneles que se ocultan, se ajustan y no tapan el mapa`.

## Parte E — Velocidad de la animación

1. En `frontend/config.js` reemplaza `DURACION_ANIMACION_S` por `VELOCIDADES_ANIMACION`: **Lenta 80 s, Normal 40 s, Rápida 20 s** (duración en pantalla de toda la jornada) y `VELOCIDAD_ANIMACION_INICIAL = "normal"`. Comenta que son valores de presentación, no datos. Actualiza `mapa.recorrerCamiones`, `resultados.js` y las pruebas que usaran la constante.
2. En la leyenda de Resultados, junto a «Repetir recorrido», un selector «Lenta · Normal · Rápida» (componente `segmentado`, con teclado y `role="radiogroup"`). Cambiar la velocidad **reinicia el recorrido desde el principio** con la velocidad nueva. Se recuerda en la sesión. Solo cambia la duración: el reloj sigue yendo de la primera salida al último regreso y los datos no cambian. Con `prefers-reduced-motion` no aparece, como el resto de la animación.
3. Commit: `feat(interfaz): velocidad de la animación de los camiones`.

## Paso final · Comprobación y reporte
- **Recorrido completo desde cero** (modo demo; modo real si hay Docker): colocar depósito → puntos → Siguiente (palomita) → agregar camiones por tipo → capacidad incoherente (aviso, bloqueo, «Cambiar a…») → Siguiente → Algoritmo → Ejecutar → Resultados → velocidades.
- **Casos:** regresar y borrar todos los puntos (se quita la palomita y se bloquean los pasos siguientes); cargar un archivo con camiones sin tipo, con tipo raro e incoherente; «Cargar ejemplo» en ambos modos; recargar a medias; cerrar la pestaña con cambios (aviso); ocultar y ajustar ambos paneles en 1280×720 y 1440×900 (atribución de Esri visible, botones de avance visibles); `prefers-reduced-motion`.
- Capturas en `ai/handoff/capturas/` (no se versionan).
- `pytest` completo y pruebas de Node. Si arrancas la API o Valhalla, **apágalos antes de terminar**.
- Escribe `ai/handoff/reporte.md`: resumen de 10 líneas al inicio; tabla por parte; bandas de tipo resultantes; límites del algoritmo y resultado de la comprobación con población 2 y 3; lista de **diferencias con Figma**; dudas; skills usadas y las que no existían. Cópialo a `ai/handoff/historial/reporte-04.md`, cambia **Estado** a «hecha» y haz el commit `docs(handoff): reporte tarea 04`.
- Marca «REQUIERE REVISIÓN HUMANA»: carga de archivos (A5, B6), reglas locales de bloqueo frente a la factibilidad (B5), límites del algoritmo (C2) y Docker/Valhalla si lo usaste.

## Para la Tarea 05 (no la hagas ahora)
Recalibrar la demo para que el cierre de las 14:00 se note con cualquier ejecución (RA-22), actualizar `datos/README.md`, probar casos límite con Valhalla real (punto lejos de las calles, 1 o 2 camiones, escenario válido sin solución, archivo propio) y limpiar el repositorio (`.claude/`, archivos `stale-*`). Además, un **experimento de sensibilidad para la defensa**: con el escenario de la demo y las mismas semillas, correr el algoritmo con torneo 2, 3 y 5 y con λ = 1, 10 y 100, y entregar una tabla con la aptitud final y el tiempo de ejecución, sin cambiar los valores del motor (las constantes se sustituyen solo dentro del script). Sirve para apoyar con datos las decisiones del grafo.
