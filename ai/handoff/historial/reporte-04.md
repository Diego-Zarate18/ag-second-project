# Reporte · Tarea 04 · Flujo de la interfaz: inicio vacío, camiones con tipo, paneles ajustables y velocidad de animación

**Estado:** hecha, con la ronda 1 de correcciones (R1 a R11) al final de este archivo (copia principal, rama `development`; comprobado en modo demo y en modo real con Valhalla)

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

---

# Ronda 1 · Correcciones (2026-11-30)

**Estado:** hecha (R1 a R11 en la copia principal, rama `development`, sin push). Comprobado en modo demo y en modo real con Valhalla.

## Resumen de la ronda

1. **R1 · Desbordes.** Ningún panel tiene desplazamiento horizontal y nada se sale ni se corta en 12 vistas × 3 anchos × 2 pantallas. Los textos y botones bajan de renglón. El pie fijo es opaco y llega al borde.
2. **R2 · Formatos.** «Editar punto» muestra «1,110». La aptitud lleva 3 decimales en todas partes; kg y generaciones llevan separador de miles.
3. **R3 · Pausa.** Hay un botón Pausar/Reanudar junto a «Repetir recorrido». El reloj con pausa es la función pura `fraccionRecorrido`, con prueba en Node.
4. **R4 · Límites del algoritmo.** Población de 3 a 500 y generaciones de 1 a 1,000. En modo real, 500 × 1,000 en la demo de 40 puntos y 10 camiones tardó **57 s**, así que se queda. **REQUIERE REVISIÓN HUMANA.**
5. **R5 · Bloqueo.** Con un campo marcado, los dos «Ejecutar» se apagan y el panel dice «Corrige los campos marcados».
6. **R6 · Números.** `leerNumero` solo acepta la coma de miles en grupos de 3. Los 13 campos numéricos tienen rango en `LIMITES_VALORES`, con ayuda y mensaje. **REQUIERE REVISIÓN HUMANA.**
7. **R7 · Tráfico.** La explicación del factor está a la vista y el rango va de 1.00 a 3.00. Un 100.20 se rechaza con «El factor debe estar entre 1.00 y 3.00.».
8. **R8 y R11 · Gráfica.** La última generación quedaba justo en el borde del área y no se alcanzaba; ya se alcanza. Como máximo se dibujan 150 generaciones (`lttb`), sin cambiar el tamaño.
9. **R9 y R10 · Modo.** El motor real respeta las generaciones: 37 en pytest y 900 por la API. `/api/salud` dice el modo, y en modo demo aparecen el distintivo y los avisos. **REQUIERE REVISIÓN HUMANA** (contrato).
10. **Pruebas:** `pytest`: 145 pasan, con Valhalla encendido. Node: 5 archivos y 23 pruebas. La API, Valhalla y los servidores auxiliares quedaron apagados. Sin push.

## Commits de la ronda

| Commit | Grupo |
|---|---|
| `bfe1499` | fix(interfaz): sin desbordes en paneles y ventanas, y números con el mismo formato (R1, R2) |
| `ffbe25d` | feat(interfaz): pausar y reanudar el recorrido de los camiones (R3) |
| `08f2712` | feat(interfaz): rangos para todos los campos numéricos y Ejecutar bloqueado con campos marcados (R4 a R7) |
| `9d5fc0a` | fix(interfaz): la gráfica de aptitud alcanza la última generación y se lee con muchas generaciones (R8, R11) |
| `73301a3` | feat(api): modo del servidor en /api/salud y aviso de modo demostración (R9, R10) |
| (este) | docs(handoff): reporte de la ronda 1 de la tarea 04 |

## R1 · Desbordes

**Método.** `frontend/pruebas/recorrido_desbordes.js` es un módulo que se corre en el navegador con un resultado cargado: `const { recorrer } = await import("/pruebas/recorrido_desbordes.js"); await recorrer()`. Para cada ancho de panel (320, 420 y 560) recorre las vistas y abre las ventanas y los diálogos. Revisa tres cosas:

1. `scrollWidth` frente a `clientWidth` de cada panel, ventana, diálogo, gráfica, leyenda y barra.
2. Que la caja de cada elemento quepa en la de su contenedor (o en la de la raíz si tiene margen negativo) y que el valor de cada `input` no quede cortado.
3. Que el pie fijo llegue al borde del panel y sea opaco, con el contenido arriba y al final del desplazamiento.

La pantalla se fijó con la emulación del panel del navegador.

**Resultado final** (`ok` = sin problemas):

| Vista | 1280×720 · 320 | 420 | 560 | 1440×900 · 320 | 420 | 560 |
|---|---|---|---|---|---|---|
| Escenario | ok | ok | ok | ok | ok | ok |
| Nuevo punto | ok | ok | ok | ok | ok | ok |
| Editar punto | ok | ok | ok | ok | ok | ok |
| Flota y jornada | ok | ok | ok | ok | ok | ok |
| Flota (editor de franja abierto) | ok | ok | ok | ok | ok | ok |
| Algoritmo | ok | ok | ok | ok | ok | ok |
| Ejecución en vivo | ok | ok | ok | ok | ok | ok |
| Resultados | ok | ok | ok | ok | ok | ok |
| Comparar | ok | ok | ok | ok | ok | ok |
| Error: escenario imposible | ok | ok | ok | ok | ok | ok |
| Error: sin solución válida | ok | ok | ok | ok | ok | ok |
| Error: servicio no disponible | ok | ok | ok | ok | ok | ok |

**Lo que salió en el primer recorrido y se arregló** (no todo estaba en las capturas):

| Problema | Arreglo |
|---|---|
| `.panel__contenido` con `overflow-y: auto` permitía desplazamiento horizontal | `overflow-x: hidden`, además de arreglar el contenido que se salía (el recorrido sigue midiendo `scrollWidth`) |
| Pestañas de solución cortadas («aptitud 0.52») | Si no caben en una fila, pasan completas a la siguiente (`flex-wrap`); cada texto queda entero |
| Tarjeta del camión en Resultados (`$4,371`, horas) | La fila y los datos bajan de renglón; cada valor queda entero |
| Opciones del `segmentado` con `nowrap` y sin `min-width: 0` | `min-width: 0` y el texto baja de renglón |
| Valores grandes en los datos (`16 h 41 min`) | Sin `nowrap` en `.dato__valor` |
| Ventana del punto: «Eliminar» se salía por la izquierda | Las acciones bajan de renglón y `colocarVentana` usa el ancho real (`offsetWidth`) en lugar de 276 px |
| Navegación del pie («Restablecer valores», «Siguiente: Algoritmo») y «Duplicar camión» | `flex-wrap`; el último botón se queda a la derecha |
| Lista de camiones con el panel angosto (los chips se enciman) | Nombre y capacidad en un bloque que baja de renglón |
| Barras de tráfico con el panel de 320 px (el valor se salía) | Rejilla `auto-fit` con mínimo de 34 px: las 8 en una fila si caben y, si no, en dos filas; valor y rango en 11 px |
| Selector «Tipo» cortado («Compact») | Si un campo de la fila queda con menos de 130 px, pasan uno por renglón |
| El pie fijo dejaba ver el texto de abajo | Fondo blanco opaco (antes era blanco al 97 %) |
| Números exagerados en «N camiones · … kg» y en «… kg · editando» | `overflow-wrap: anywhere`; además, R6 ya no permite escribirlos |

## R2 · Formatos revisados

| Dónde | Antes | Ahora |
|---|---|---|
| «Editar punto» (basura) | `1110` | `1,110` con `fmtValor`, el mismo formato que la lista; se acepta con o sin coma |
| Barra superior en Flota (capacidad) | `toLocaleString` + « kg» | `fmtKg` |
| Barra superior en Resultados (generaciones) | sin separador | `fmtNumero` |
| Tooltip de los puntos del mapa y `title` del marcador | kg sin formato común | `fmtKg` |
| Aptitud (pestañas, gráfica, pie de la gráfica, en vivo, Comparar) | `toFixed(3)` en cada vista | `fmtAptitud` (3 decimales) en `util.js` |
| «gen. N / total» y «Generación N» | sin separador | `fmtNumero` |
| Campos editables (Flota, Jornada, Costos, Algoritmo) | `mostrar()` local de `flota.js` | `fmtValor(clave)` de `valores.js` (diésel y factor, 2 decimales fijos como antes) |

Los km (1 decimal), los MXN (`$` y entero) y los minutos (`fmtDuracion`) ya usaban los formateadores de `util.js` en todas las vistas.

## R3 · Pausa

- **Botón.** Va en la leyenda, entre el reloj y «Repetir recorrido». Muestra el ícono de pausa o el de reproducir (agregué `i-pause` de Lucide al sprite). Su nombre accesible y su `title` cambian entre «Pausar recorrido» y «Reanudar recorrido». Queda deshabilitado si no hay un recorrido en curso.
- **Pausa y reanudación.** En pausa, `mapa.js` deja de pedir cuadros: los camiones y el reloj se congelan y el mapa se puede mover y acercar. «Reanudar» suma el tiempo pausado y sigue. Medido: tras 1.5 s en pausa, el reloj seguía en 06:46; 1 s después de reanudar marcaba 06:57.
- **Reinicios.** «Repetir recorrido», cambiar la velocidad o cambiar de solución reinician el recorrido sin pausa. Salir de la vista limpia la pausa. Con `prefers-reduced-motion` el botón no aparece, porque va en el mismo bloque de la leyenda.
- **Prueba.** `fraccionRecorrido(reloj, ahora, duracionMs)`, con `pausar` y `reanudar`, tiene prueba en Node: el reloj se congela, no salta y termina con el tiempo restante.

## R4 · Límites del algoritmo — **REQUIERE REVISIÓN HUMANA**

| Medición (modo real, Valhalla local, esta computadora) | Tiempo |
|---|---|
| 500 × 1,000 = 500,000 evaluaciones · demo de 40 puntos con **10 camiones** (los 5 de la demo, duplicados) | matrices 1.1 s + algoritmo 56.3 s = **57.3 s** |
| 200 × 900 por la API (R9), mismo escenario | 19.7 s (el usuario midió 42 s; quizá otra computadora o la interfaz abierta) |

57 s es menos de 2 minutos, así que los máximos quedan en **población 500 y generaciones 1,000**. El mínimo de población sigue en 3. La justificación está en el comentario de `CONFIG.limitesAlgoritmo`. No se agregó ningún botón para acelerar.

## R5 · Campos con error y «Ejecutar»

`bloqueoEjecutar(escenario, validacion, camposMarcados)` es una función pura en `pasos.js`, con prueba en Node, que decide el estado de los dos botones «Ejecutar». Hay bloqueo cuando:

- hay un campo marcado;
- un valor guardado está fuera de rango en cualquier paso;
- la revisión del servidor está pendiente o no pasa.

Los motivos se listan en «Antes de ejecutar» y en el `title` del botón de la barra.

Comprobado: con 5000 generaciones, los dos botones se apagan con «Corrige los campos marcados» y el escenario conserva 500. Al escribir 1000, se habilitan y se guarda 1000.

| Pantalla | Cómo queda |
|---|---|
| Algoritmo (población, generaciones, cruce, mutación) | Marca el campo, no guarda y bloquea los dos «Ejecutar» con el motivo |
| Flota (5 campos del camión) | Marca el campo, no guarda y bloquea «Siguiente: Algoritmo» con «Corrige los campos marcados» |
| Jornada (horas e intervalo) | Igual que Flota |
| Tráfico (factor de la franja) | Igual que Flota |
| Costos (diésel, servicio fijo y por kg) | Igual que Flota |
| Escenario (basura del punto) | La ventana no guarda ni se cierra hasta que el valor es válido |
| Archivo cargado con valores fuera de rango | Los campos salen marcados al pintar; el problema aparece como motivo de «Siguiente» de su paso y en «Antes de ejecutar», y bloquea |

Límite conocido: si se deja un campo de Flota marcado y se cambia de pestaña, al volver el campo muestra el último valor válido, que es el que está guardado. Lo que se ve vuelve a coincidir con lo que se ejecuta.

## R6 · Números y límites finales — **REQUIERE REVISIÓN HUMANA** (lectura de números y carga de archivos)

- **`leerNumero`.** Acepta `12,000`, `1,200,000`, `1110`, `0.38` y `.5`. Rechaza `12,000000000000000`, `1,5`, `1e5`, `Infinity`, `NaN`, `0x10` y `5.` con «Escribe un número válido.». Tiene prueba en Node.
- **`LIMITES_VALORES`.** Está en `frontend/config.js`, con el comentario obligatorio. Los valores son los de la tarea, sin cambios:

| Campo | Mínimo | Máximo | Ayuda bajo el campo |
|---|---|---|---|
| Basura de un punto | 1 | 30,000 kg | De 1 a 30,000 kg |
| Capacidad del camión | 1,000 | 30,000 kg | De 1,000 a 30,000 kg |
| Costo fijo por salida | 0 | 20,000 MXN | De 0 a 20,000 MXN |
| Tripulación | 0 | 2,000 MXN/h | De 0 a 2,000 MXN/h |
| Consumo en vacío | 0.05 | 2 L/km | De 0.05 a 2 L/km |
| Consumo extra por tonelada | 0 | 0.5 L/km | De 0 a 0.5 L/km |
| Intervalo de salidas | 1 | 120 min (entero) | De 1 a 120 min |
| Factor de tráfico | 1.00 | 3.00 | De 1.00 a 3.00 |
| Precio del diésel | 1.00 | 100.00 MXN/L | De 1.00 a 100.00 MXN/L |
| Servicio fijo por punto | 0 | 120 min | De 0 a 120 min |
| Servicio por kg | 0 | 0.1 min/kg | De 0 a 0.1 min/kg |
| Población | 3 | 500 (entero) | De 3 a 500 |
| Generaciones | 1 | 1,000 (entero) | De 1 a 1,000 |

  Población y generaciones toman sus números de `CONFIG.limitesAlgoritmo` y del tamaño de torneo, así que se cambian en un solo lugar. Los dos ejemplos del servidor (`ejemplo_escenario.json` y `demo_suchiapa.json`) están dentro de todos los rangos; una prueba en Node lo revisa.
- **Formato al salir del campo.** Un solo oyente de `focusout` en `app.js` atiende a todo campo con `data-limite`: «1110» pasa a «1,110», «1000» a «1,000» y «1.5» a «1.50» en el factor. Un valor con error no se toca.
- **Mensajes.** Siguen la forma «<Campo> debe estar entre <mín> y <máx> <unidad>.». En la lista de motivos llevan delante el punto, camión o franja: «V1: La capacidad debe estar entre 1,000 y 30,000 kg».

## R7 · Factor de tráfico

- **Explicación.** El texto bajo «Tráfico por franja» es el pedido, palabra por palabra. La ayuda del editor dice «De 1.00 a 3.00».
- **Validación.** 100.20 y 10000.20 se rechazan con «El factor debe estar entre 1.00 y 3.00.» y bloquean «Siguiente». La barra conserva el último valor válido. Un archivo con un factor fuera de rango aparece como motivo («Tráfico 07:00–09:00: El factor…»).
- **Valor sobre la barra.** Con el factor máximo (3.00), la barra mide 67 px. El valor queda dentro de su columna en todos los anchos, y con el panel angosto las franjas pasan a dos filas (R1).

## R8 · Por qué no llegaba a la última generación

**Causa.** El eje x iba de 0 a `total`, así que el punto de la última generación caía **exactamente en el borde derecho del área de la gráfica** (en Resultados, en x = 388.4 px, donde termina el área). El cuadro de Chart.js solo responde con el cursor dentro del área; fuera de ella conserva la última generación que mostró. Con 500 generaciones en 326 px, cada generación ocupa 0.65 px, así que la franja que elegía la 500 medía menos de medio píxel. Lo reproduje con eventos de ratón: en el último píxel y fuera del área decía «Generación 499». No había desfase en `evolucion`: tanto la demo como el motor real van de 1 a N.

**Arreglo.** El eje x llega a `total × 1.01`, así que la última generación queda unos píxeles dentro del área. Las marcas del eje se fijan con `afterBuildTicks` para que el margen no aparezca como marca. Medido en las orillas del área, en Resultados y en vivo, con 50, 500, 900 y 2,000 generaciones: siempre la generación 1 a la izquierda y la última a la derecha. **Barras de Comparar:** las orillas dan la primera y la tercera solución, sin problema.

## R9 · «Puse 900 generaciones y solo contó hasta 500»

- **Prueba nueva** en `test_genetico.py`: `motor.ejecutar` con 37 generaciones devuelve 37 entradas en `evolucion`, y el último `progreso` dice `total_generaciones = 37`.
- **Corrida completa por la API con Valhalla** (`crear_app("real")`, demo de 40 puntos y 10 camiones, población 200): `evolucion` trae **900 entradas**, la última es la 900, y tardó 19.7 s.
- **En modo demo el resultado no cambia con los parámetros.** Siempre devuelve `datos/ejemplo_resultado.json`: 500 generaciones y aptitudes 0.535, 0.531 y 0.528. Para eso es el aviso de R10.

## R10 · Indicador del modo — **REQUIERE REVISIÓN HUMANA** (contrato v1.2)

- **Backend.** `Salud.modo: Literal["demo", "real"]`, y `/api/salud` devuelve `app.state.modo`. `test_api.py` tiene una prueba por modo. Nada más del contrato cambió.
- **Interfaz.** Al arrancar, la interfaz pide `/api/salud` sin esperar la respuesta, porque esa ruta también pregunta a Valhalla y puede tardar hasta 2 s. Si el modo es `demo`, la clase `body.modo-demo` muestra:
  - el distintivo «Modo demostración» en la barra, con ícono de información y `title`;
  - el aviso de Algoritmo;
  - el aviso de Resultados.

  Todo usa los tokens de aviso (`--aviso`, `--aviso-fondo` y `.aviso--advertencia`).
- **Modo real.** Comprobado en el puerto 8012: `/api/salud` devuelve `modo: "real"` y no aparece nada.

## R11 · Gráfica con muchas generaciones

- **Diezmado.** `PUNTOS_MAX_GRAFICA = 150` está en `config.js`. Uso el plugin `decimation` de Chart.js (`lttb`, con `samples` y `threshold` en 150): cada punto dibujado es una generación real, y siempre están la primera y la última. El plugin reemplaza `data` por los puntos dibujados, así que `crearGraficaAptitud` guarda los datos completos aparte y se los vuelve a dar en cada dibujo. Así, en vivo se agrega una generación por evento sin perder ninguna.
- **Líneas.** Sin suavizado (`tension: 0`), para no inventar ondulaciones. Con más de 150 generaciones son más finas: 1.5, 1 y 1 px en lugar de 2, 1.5 y 1.
- **Tamaño sin cambios.** Lienzo de 400 × 156 px en Resultados (panel de 440) y de 518 × 196 en vivo (panel de 560).
- **Marcas del eje en vivo.** Cada 100 hasta 500 generaciones (como en el diseño), cada 200 hasta 1,000 y cada 500 con más. Con menos de 100, cada 10 o 20.
- **Capturas.** Están en `ai/handoff/capturas/` (no se versionan): `ronda1-r11-resultados-{50,500,900,2000}.png` y `ronda1-r11-vivo-{50,500,900,2000}.png`.
  - La de 500 en Resultados es la evolución real de la demo; las demás usan datos simulados con ruido.
  - Con 900 y 2,000 ya no se forma la banda gruesa.
  - El ruido que se ve en «peor» viene de los datos simulados, no del dibujo.
- **Cuadro al pasar el cursor.** Sigue mostrando la generación y sus tres valores. Con el diezmado elige la generación dibujada más cercana (con 900 generaciones, una de cada 6), y siempre alcanza la primera y la última (R8).

## Diferencias con Figma (ronda 1)

1. Pestañas de solución: con el panel angosto pasan a dos filas.
2. Botón de pausa de solo ícono (`boton--chico`, 28 px) en la leyenda, antes de «Repetir recorrido».
3. Distintivo «Modo demostración» (píldora con los colores de aviso) en la barra, antes del estado.
4. Avisos de modo demo (`aviso--advertencia`) bajo el título de Algoritmo y de Resultados.
5. Ayuda con el rango bajo cada campo numérico (Flota, Jornada, Costos y ventana del punto).
6. Explicación larga del factor bajo «Tráfico por franja» y ayuda «De 1.00 a 3.00» en el editor.
7. Barras de tráfico: valor y rango en 11 px (antes 12); con el panel angosto, en dos filas.
8. Lista de camiones: la capacidad baja debajo del nombre cuando no cabe.
9. Campos de una fila: uno por renglón cuando quedan con menos de 130 px.
10. Ventana del punto: con «Eliminar», los botones ocupan dos renglones.
11. Pie fijo con fondo blanco opaco.
12. Gráfica de aptitud con líneas rectas entre puntos y más finas cuando hay muchas generaciones.

## Dudas (ronda 1)

1. **Mensajes con nombre.** En la lista de motivos, los errores de un archivo cargado llevan delante el punto, camión o franja («P03: La basura…»). En el campo mismo no, porque ya se sabe cuál es.
2. **Población y generaciones** están en `LIMITES_VALORES`, pero sus números salen de `CONFIG.limitesAlgoritmo` (R4) y del tamaño de torneo, para que no haya dos lugares que cambiar.
3. **«Escribe un número válido.»** también aparece con el campo vacío (antes decía «Escribe un número.»).
4. **Cruce y mutación** siguen de 0 a 1, fuera de `LIMITES_VALORES`, como pide la tarea.
5. **Pruebas con la ventana en segundo plano.** El navegador no daba cuadros de animación y frenaba los temporizadores. Para medir, el recorrido emula los cuadros y espera con `MessageChannel`. A veces quedó un diálogo a medio desvanecer después de cerrarlo: es un artefacto de la prueba y desaparece al recargar.
6. **Capturas.** Las de R11 se guardaron desde el propio `<canvas>` con un receptor local temporal (Python, puerto 8019, ya apagado), porque la herramienta de captura del navegador no escribe archivos. Las de R1 no quedaron como archivo; su evidencia es la tabla.
7. **Caché del navegador.** Igual que en la Dudas 8 de la Tarea 04: al probar hubo que forzar la recarga de los archivos estáticos.
8. **Valhalla** ya estaba encendido al empezar. Lo usé para R4 y R9 y lo apagué al terminar (`docker compose stop`).

## Skills (ronda 1)

| Skill | Uso |
|---|---|
| `/ponytail` (full) | Toda la ronda. Un módulo puro nuevo (`valores.js`), funciones puras con prueba (`fraccionRecorrido`, `bloqueoEjecutar`, `leerNumero`) y el plugin que ya trae Chart.js en lugar de uno propio. Se borraron `mostrar()` y un `fmtEditable` que quedó sin uso |
| `/ui-ux-pro-max`, `/impeccable`, `/animate`, `/improve-animations` | No los invoqué en esta ronda: son correcciones puntuales sobre componentes que ya existían. Apliqué sus criterios a mano: nombre accesible que cambia con el estado, nada de movimiento con `prefers-reduced-motion` y los tokens del diseño |
| `/figma-design-to-code`, `/figma-code-connect` | No aplican: estos elementos no están en Figma y Code Connect no se intenta. Las diferencias están en su sección |
