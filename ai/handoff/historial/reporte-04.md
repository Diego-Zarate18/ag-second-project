# Reporte · Tarea 04 · Flujo de la interfaz: inicio vacío, camiones con tipo, paneles ajustables y velocidad de animación

**Estado:** hecha (las 5 partes, en la copia principal, rama `development`; comprobado en modo demo y en modo real con Valhalla)

## Resumen

1. **A · Inicio vacío.** Sin sesión, la interfaz abre sin depósito, puntos ni camiones, en el modo «Depósito». `escenarioVacio` copia del ejemplo todo lo demás (jornada, tráfico, costos, pesos y algoritmo).
2. **A · Pasos.** Cada paso lleva palomita (hecho y sin problemas) o candado (falta un paso anterior). Si se rompe un paso, se pierde la palomita y se bloquean los siguientes, sin borrar datos.
3. **A · «Cargar ejemplo».** Solo aparece con el escenario vacío. `/api/ejemplo` depende del modo: en `real`, la demo con calles reales (40 puntos); en `demo`, el ejemplo de siempre. **REQUIERE REVISIÓN HUMANA.**
4. **A · Guardar y salir.** «Guardar» se apaga con el escenario vacío. Al cerrar la pestaña con cambios sin guardar aparece el aviso del navegador.
5. **B · Tipo obligatorio.** Ya no existe «Sin tipo». Las bandas salen del punto medio entre valores típicos: compacto hasta 6,500 kg, mediano de 6,501 a 10,000 y grande desde 10,001. Si el tipo y la capacidad no coinciden, aparecen un aviso y el botón «Cambiar a …», y «Siguiente» se bloquea.
6. **B · Al cargar.** Un archivo o el ejemplo corrige los tipos faltantes, raros o incoherentes, y la notificación dice cuántos cambió. **REQUIERE REVISIÓN HUMANA.**
7. **C · Algoritmo.** Población de 3 a 1,000 y generaciones de 1 a 2,000, con el rango como ayuda. Torneo y penalización se ven como fijos: candado, «Lo fija el algoritmo» y su explicación. Con población 2 el torneo de 3 no se puede hacer, así que el mínimo es 3 (C4). **REQUIERE REVISIÓN HUMANA.**
8. **D · Paneles.** Cada panel mide lo que su contenido, se puede ocultar (queda una pestaña), se ensancha de 320 a 560 px y recuerda su estado en la sesión. El botón de avance va fijo abajo y la atribución de Esri queda libre. Ya no hay 452 px fijos.
9. **E · Velocidad.** Lenta 80 s, Normal 40 s y Rápida 20 s. Cambiarla reinicia el recorrido y el reloj sigue igual. Medido: 11, 22 y 45 minutos de reloj por cada 2 s, y Rápida termina a las 13:58 en 20 s.
10. **Pruebas:** `pytest` da 143 con Valhalla (`-m valhalla`: 4) y 139 + 4 saltadas sin él. Node: 4 archivos y 17 pruebas. La API y Valhalla quedaron apagados. Sin push.

## Commits (rama `development`, sin push)

| Commit | Parte |
|---|---|
| `0b90444` | feat(interfaz): inicio vacío, carga de ejemplo y pasos con candado |
| `f90d5f0` | feat(interfaz): camiones siempre con tipo y capacidad coherente |
| `e6bf838` | feat(interfaz): límites claros y valores fijos visibles en el algoritmo |
| `292df41` | feat(interfaz): paneles que se ocultan, se ajustan y no tapan el mapa |
| `68aa469` | feat(interfaz): velocidad de la animación de los camiones |
| `f29cc9d` | fix(interfaz): pie opaco y la sesión no corrige camiones incoherentes (salió de la comprobación final) |
| (este) | docs(handoff): reporte tarea 04 |

`pytest` y las pruebas de Node quedaron en verde en cada commit.

## Parte A · Inicio vacío, ejemplo y pasos — **REQUIERE REVISIÓN HUMANA** (carga de archivos, A5)

| Pieza | Implementación |
|---|---|
| `frontend/js/pasos.js` | Funciones puras: `escenarioVacio(ejemplo)`, `esVacio`, `problemasPaso(paso, escenario)`, `conPalomita` y `pasoHabilitado`. |
| Arranque (`app.js`) | Sin sesión, empieza con el escenario vacío. Con sesión, restaura el escenario, `pasosHechos`, los paneles y la velocidad. Si el paso guardado ya no está habilitado, vuelve a Escenario. |
| Mapa en Escenario | «Depósito» sin depósito lo coloca y cambia solo a «Agregar punto». Con depósito, el clic no hace nada y la indicación dice «Ya hay un depósito · usa «Mover» para cambiarlo». «Mover» no crea nada. El panel muestra «Depósito: colocado / sin colocar». |
| Pasos | `estado.pasosHechos` se guarda en la sesión. Palomita = hecho y sin problemas locales. Candado = algún paso anterior sin palomita (Resultados, solo con resultado). Algoritmo se palomea al iniciar la ejecución. El candado tiene ícono, `title` y texto para lectores de pantalla. |
| «Siguiente» | Deshabilitado mientras haya problemas; el motivo va debajo con `aria-describedby` («Falta colocar el depósito · Agrega al menos un punto»). |
| `/api/ejemplo` | `EJEMPLOS = {"demo": ejemplo_escenario.json, "real": demo_suchiapa.json}`. La respuesta tiene la misma forma. Hay dos pruebas nuevas en `test_api.py`, una por modo. |
| Cargar archivo o ejemplo | `reemplazarEscenario`: reinicia los pasos hechos y el resultado, vuelve a Escenario y guarda la sesión. |
| Guardar y salir | `estado.cambiosSinGuardar` se activa con `cambiarEscenario` y se apaga al guardar, cargar o iniciar. `beforeunload` solo avisa si hay cambios y el escenario no está vacío. |

**Pruebas de Node** (`pasos.test.mjs`, 5):

- `escenarioVacio` no trae depósito, puntos ni camiones, y conserva el resto (es una copia);
- `problemasPaso` en cada caso;
- romper y reparar un paso;
- orden de las pestañas habilitadas;
- límites del algoritmo (Parte C).

## Parte B · Tipo obligatorio — **REQUIERE REVISIÓN HUMANA** (carga de archivos B6 y bloqueo local B5)

**Bandas resultantes** (regla: **punto medio entre los valores típicos** de `CONFIG.tiposCamion`; la frontera pertenece al tipo menor):

| Tipo | Capacidad típica | Banda |
|---|---|---|
| Compacto | 5,000 kg | hasta 6,500 kg |
| Mediano | 8,000 kg | de 6,501 a 10,000 kg |
| Grande | 12,000 kg | desde 10,001 kg |

`frontend/js/tipos.js` tiene `bandasTipo`, `tipoPorCapacidad`, `coincideTipo` y `normalizarTipos`. No agregué constantes: si cambian los valores típicos de `config.js`, las bandas cambian con ellos (hay una prueba de eso).

| Pieza | Implementación |
|---|---|
| Selector | Solo compacto, mediano y grande. Elegir uno rellena todos sus valores típicos, como antes. Quité el texto «Sin tipo» de `nombreTipo`. |
| Aviso | Debajo de Capacidad: «Con 6,501 kg el camión sería Mediano.» y el botón «Cambiar a Mediano», que cambia **solo la etiqueta**. En la lista, el camión incoherente lleva un ícono de aviso con el texto «no coincide con su tipo» para lectores de pantalla. |
| Agregar | No hay tipo por defecto. Con la lista vacía aparece «Elige el tipo del primer camión» con 3 botones (`segmentado`) que muestran su capacidad típica. Con camiones, «Agregar» abre la misma elección, con «Cancelar». «Duplicar» sigue igual. |
| «Siguiente: Algoritmo» | Deshabilitado, con el motivo debajo, si no hay camiones, si alguno es incoherente («V7 no coincide con su tipo») o si la jornada tiene un problema (formato de hora, última salida antes de la primera, intervalo no entero o ≤ 0). La factibilidad se sigue revisando en Algoritmo. |
| Carga | Archivo y ejemplo: `normalizarTipos` y una notificación del tipo «… · 4 camiones cambiaron de tipo según su capacidad». Al restaurar la sesión solo se completan los tipos que faltan (Dudas 6). |

**Pruebas de Node** (`tipos.test.mjs`, 5):

- 3,000, 6,500, 6,501, 10,000, 10,001 y 12,000 kg;
- las bandas siguen a `config.js`;
- normalización de un camión sin tipo, con tipo raro, incoherente y sin el campo;
- `problemasPaso("flota")`;
- la sesión solo completa los tipos que faltan.

## Parte C · Algoritmo — **REQUIERE REVISIÓN HUMANA** (límites elegidos por diseño)

| Pieza | Implementación |
|---|---|
| Límites | `CONFIG.limitesAlgoritmo = { poblacionMax: 1000, generacionesMax: 2000 }`, con el comentario «límites de la interfaz para evitar ejecuciones absurdas; no vienen del grafo». El mínimo de la población es `CONFIG.algoritmoFijo.tamanoTorneo` (3). Las probabilidades siguen de 0 a 1. |
| Mensajes | «La población debe estar entre 3 y 1,000.» y «Las generaciones deben estar entre 1 y 2,000.». El rango se ve como ayuda del campo («De 3 a 1,000»). |
| Archivo con valores fuera de límite | `problemasPaso("algoritmo")` lo muestra en «Antes de ejecutar» y deshabilita los dos botones de «Ejecutar». El campo aparece marcado. |
| Torneo y penalización | Solo lectura con candado, fondo de campo fijo, `cursor: default`, sin caret y la nota visible «Lo fija el algoritmo». Cada uno tiene su ayuda, tomada de `genetic_algorithm.operators.selection`, `penalty` y `feasibility_rule`, con el texto de la tarea. Los lectores de pantalla los leen (`aria-describedby` a la nota y a la ayuda). |

**C4 · Comprobación con el motor** (`ejemplo_escenario` y `ejemplo_matrices`, semilla 1, sin tocar el motor):

| Población × generaciones | Resultado |
|---|---|
| 2 × 1 | `con_solucion`, 2 soluciones, mejor 0.3773. **El torneo se reduce a 2 (toda la población)** y el 20 % heurístico redondea a 0 individuos. |
| 2 × 5 | `con_solucion`, 3 soluciones, mejor 0.3773 |
| 3 × 1 | `con_solucion`, 3 soluciones, mejor 0.5150 (ya entra 1 individuo heurístico) |

Con población 2 el motor no falla, pero el torneo de 3 no se puede hacer. Por eso el mínimo de la interfaz pasó a 3 (Dudas 3). `test_poblacion_menor_que_el_torneo[2|3]` lo documenta con un espía del torneo.

**Tiempo del extremo** (motor solo, ejemplo de 35 ubicaciones, este equipo): **1,000 × 2,000 = 253 s** (mejor 0.5393). Como referencia, 200 × 500 tarda unos 8–10 s. Ver Dudas 4.

## Parte D · Paneles que no tapan el mapa

| Pieza | Implementación |
|---|---|
| Estructura | Cada panel tiene ahora un botón de ocultar, un contenido con scroll (`#contenido-izq` y `#contenido-der`, donde pintan las vistas) y un borde de arrastre. Las vistas no cambiaron su forma de trabajar: `ctx.izq` y `ctx.der` apuntan al contenido. El panel derecho se oculta con `:has(> .panel__contenido[hidden])`. |
| Altura | Ya no hay altura fija (era la franja vacía). Lo máximo es `100vh − 92 − 29 px`, para que la atribución de Esri quede libre. Medido a 1440×900 en Resultados con la gráfica abierta: el panel termina en y = 871 y la atribución empieza en 885. |
| Pie fijo | `.panel__pie` con `position: sticky`, fondo blanco al 97 % y borde superior. Lo tienen Escenario («Siguiente»), Jornada («Escenario» y «Siguiente: Algoritmo»), Algoritmo (navegación y «Ejecutar») y Resultados («Comparar»). |
| Ocultar | Un botón con chevron en la esquina del encabezado (`aria-expanded` y `aria-controls`). Oculto, el panel tiene `inert` (no recibe foco) y queda una pestaña en la orilla para volver a mostrarlo. El foco pasa de uno al otro. Usa la transición del diseño (`--dur-panel`, `--curva-salida`) y respeta `prefers-reduced-motion` con la regla global. Se recuerda en la sesión y al cambiar de vista. |
| Ancho | `role="separator"`, enfocable. Las flechas mueven ±16 px y el doble clic vuelve a 420. Va de `PANEL_ANCHO_MIN` (320) a `PANEL_ANCHO_MAX` (560), con `PANEL_ANCHO_INICIAL` (420), todo en `config.js`. Se recuerda en la sesión. |
| Sin 452 px | `paneles.js` publica `--ancho-panel-izq/der` y `--borde-izq/der`. Los usan la indicación y la leyenda (`left`), el zoom (`right`), `mapa.encuadrar` (`paddingTopLeft`, con `mapa.margenPanel`) y `colocarVentana`. La gráfica de Resultados no dependía de ese ancho (va abajo a la derecha) y no se cruza ni con 560 px a 1280. **El mapa no se mueve** al ocultar o ensanchar. |

**Pruebas de Node** (`paneles.test.mjs`, 2): límites del ancho y lo que ocupa cada lado. Si el panel mide 420 da 452, el valor fijo de antes.

## Parte E · Velocidad de la animación

- `config.js`: `VELOCIDADES_ANIMACION` (Lenta 80 s, Normal 40 s, Rápida 20 s, como valores de presentación) y `VELOCIDAD_ANIMACION_INICIAL = "normal"`. Quité `DURACION_ANIMACION_S`.
- `mapa.recorrerCamiones` recibe `duracionS`.
- En la leyenda va un `segmentado` con `role="radiogroup"` y flechas. Cambiar la velocidad reinicia el recorrido. Se recuerda en la sesión. Con `prefers-reduced-motion` no aparece (comprobado simulando `matchMedia`).
- Endurecí `recorrerCamiones`: un cuadro de un recorrido ya detenido no sigue pintando, aunque se cambie de velocidad muy rápido.

## Comprobación final

**Modo demo, 1280×720 y 1440×900:**

- Desde cero: depósito → 4 puntos → «Siguiente» (palomita) → Compacto → capacidad 6,501 (aviso, bloqueo con «V1 no coincide con su tipo») → «Cambiar a Mediano» → Algoritmo → Ejecutar → Resultados → velocidades.
- Casos:
  - borrar el único punto: se quita la palomita y se bloquean Flota y Algoritmo;
  - cargar un archivo con camiones sin tipo, con tipo «volteo», incoherente y sin el campo: «4 camiones cambiaron de tipo»;
  - «Cargar ejemplo»;
  - recargar a medias: vuelve a Algoritmo con sus palomitas, y un camión incoherente sigue incoherente;
  - aviso al cerrar: `beforeunload` cancela el cierre solo con cambios;
  - ocultar y mostrar, con flechas, arrastre y doble clic;
  - `prefers-reduced-motion`.

**Modo real con Valhalla (1440×900):** «Cargar ejemplo» trae la demo (40 puntos, 19,600 kg). El recorrido completo hasta Resultados tarda 14.7 s, con camiones y reloj.

Capturas en `ai/handoff/capturas/04-*.jpg` (no se versionan).

## Diferencias con Figma (para que el chat de diseño actualice el archivo)

1. **Barra de pasos:** candado (Lucide `lock`, nuevo en `iconos.svg`) en los pasos bloqueados, con `title` «Completa los pasos anteriores» o «Disponible al terminar una ejecución».
2. **Escenario:**
   - botón secundario ancho «Cargar ejemplo», solo con el escenario vacío;
   - línea «Depósito: colocado / sin colocar» bajo el modo del mapa;
   - motivo en color de aviso bajo «Siguiente» deshabilitado;
   - pie fijo.
3. **Flota:**
   - bloque «Elige el tipo del primer/nuevo camión» con 3 opciones (nombre y capacidad típica);
   - «Agregar» oculto con la lista vacía;
   - aviso de incoherencia bajo Capacidad con el botón chico «Cambiar a …»;
   - ícono de aviso en la fila del camión incoherente;
   - se quitó «Sin tipo».
4. **Jornada:** pie fijo con «Escenario» y «Siguiente: Algoritmo», más el motivo.
5. **Algoritmo:**
   - Torneo y Penalización pasan a una fila cada uno (ancho completo), con candado dentro del campo, la nota «Lo fija el algoritmo» y la explicación;
   - ayuda de rango bajo Población y Generaciones;
   - avisos de límites en «Antes de ejecutar»;
   - pies fijos.
6. **Paneles:**
   - botón chevron (Lucide `chevron-left`, nuevo) en la esquina superior derecha de cada panel;
   - pestaña de 36 × 44 px en la orilla cuando está oculto;
   - borde de arrastre invisible con una barrita al pasar el cursor;
   - altura según el contenido.
7. **Resultados:** selector «Lenta · Normal · Rápida» en la leyenda, después de «Repetir recorrido»; «Comparar» en el pie fijo.

## Dudas y decisiones tomadas sin preguntar

1. **Campos marcados que no se guardan.** Una hora mal escrita (o una capacidad 0) no se guarda en el escenario, así que `problemasPaso` no la ve. La vista Flota agrega entonces el motivo «Corrige los campos marcados» mientras haya un campo con error. `problemasPaso` revisa lo guardado (por ejemplo, un archivo con la última salida antes de la primera).
2. **`beforeunload` también salta al recargar.** El navegador no distingue entre cerrar y recargar. Chrome solo muestra el aviso si hubo un clic o una tecla en la página.
3. **Mínimo de población = 3 (REQUIERE REVISIÓN HUMANA).** Con 2 el motor funciona, pero el «torneo de 3» compara solo 2 y no entra ninguna solución heurística. Sale de `CONFIG.algoritmoFijo.tamanoTorneo`.
4. **El extremo tarda 253 s (REQUIERE REVISIÓN HUMANA).** 1,000 × 2,000 pasa de la meta orientativa de 2 minutos de la Tarea 02. No cambié los valores iniciales, como pide la tarea. Si se quiere quedar por debajo de 2 minutos, hay que bajar el producto población × generaciones a menos de ~900,000 (estimado por proporción, sin medir).
5. **Parámetros mal escritos en Algoritmo.** Como antes, el campo se marca y se ejecuta con el último valor válido. Lo nuevo: un valor fuera de límite que viene de un archivo sí bloquea «Ejecutar».
6. **Restaurar la sesión.** Solo completa los camiones sin tipo o con tipo desconocido (sesiones de antes de esta tarea). Un camión incoherente se queda así para que el usuario vea el aviso. La primera versión lo «arreglaba» al recargar; lo corregí en `f29cc9d`.
7. **Modo demo con escenario propio.** El resultado fijo de la demo usa los ids del ejemplo. Si un camión del resultado no existe en el escenario del usuario, su tarjeta queda sin tipo («V3 · 14 puntos»). Es solo de la demo.
8. **Caché del navegador.** Al probar, Chrome siguió usando un `config.js` viejo hasta forzar la recarga, porque `StaticFiles` no manda `Cache-Control`. Después de actualizar, un usuario podría necesitar Ctrl + F5. No lo toqué (fuera de alcance); queda para la limpieza de la Tarea 05.
9. **Constantes de maquetación en `paneles.js`.** El margen de 16 px, el paso de teclado de 16 px y la pestaña de 36 px son de presentación y siguen el diseño. Van con nombre y comentario en el módulo, no en el escenario.
10. **Flechas del borde.** La flecha mueve el borde hacia donde apunta: → ensancha el panel izquierdo y angosta el derecho.
11. **El panel derecho** ahora tiene nombre accesible («Panel derecho»); antes no tenía.
12. **Commit extra.** `f29cc9d` junta dos arreglos que salieron en la comprobación final (el fondo del pie dejaba ver el texto de abajo y lo de Dudas 6).
13. **Detector de `/impeccable`.** Encontró 2 avisos que ya existían antes de esta tarea: la fuente Geist (elegida en `DESIGN.md`) y el punto pulsante de «En vivo» (ligado a datos en vivo de verdad). No los toqué.

## Skills

| Skill | ¿Existía? | Uso en esta tarea |
|---|---|---|
| `/ponytail` (full) | Sí | Activo toda la sesión. Cuatro módulos puros con prueba (`pasos.js`, `tipos.js`, `paneles.js` y los límites dentro de `pasos.js`), sin dependencias, y las vistas sin cambiar de forma (`ctx.izq` y `ctx.der` apuntan al contenido). |
| `/ui-ux-pro-max` | Sí | Se cargó en esta sesión (Tarea 03) y apliqué sus reglas: motivo enlazado con `aria-describedby`, `radiogroup` con flechas, botones de solo ícono con nombre, `inert` en el panel oculto y foco visible. No lo volví a invocar. |
| `/animate` | Sí | Mismo criterio que en la Tarea 03 (cargado en esta sesión). Ocultar un panel es poco frecuente: transición de `transform` con los tokens del diseño y sin movimiento con `prefers-reduced-motion`. No lo volví a invocar. |
| `/impeccable` | Sí | Corrí su detector sobre los archivos tocados: solo los 2 avisos de Dudas 13. No hice la crítica completa (pide dos subagentes). |
| `/improve-animations` | Sí | No lo volví a correr: la única animación nueva es la transición del panel, ya revisada con el criterio de `/animate`. |
| `/figma-design-to-code` | Sí | No aplica: estos elementos no están en Figma. Las diferencias están arriba. |
| `/figma-code-connect` | Sí | No se intentó, como indica la tarea. |

## Pendiente para quien siga (Tarea 05 y revisión)

- Revisar los límites del algoritmo (Dudas 3 y 4) y las bandas de tipo.
- Lo previsto para la Tarea 05:
  - recalibrar la demo (RA-22) y actualizar `datos/README.md`;
  - casos límite con Valhalla real;
  - limpiar el repositorio (`.claude/`) y la caché de los archivos estáticos (Dudas 8);
  - experimento de sensibilidad de torneo y λ.
- Actualizar Figma con la lista de diferencias.
