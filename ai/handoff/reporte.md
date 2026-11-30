# Reporte · Tarea 03 · Tres mejores soluciones distintas, hora de llegada, gráficas y animación de camiones

**Estado:** hecha (las 5 partes, en la copia principal, rama `development`, con Valhalla real encendido en este equipo)

## Resumen

1. **A · Medición «antes».** Coincide con la tabla de la tarea. En los 10 casos (2 escenarios × 5 semillas) las 3 mejores tenían **el mismo reparto**: 0 puntos movidos. En 8 de esos 10, la 1.ª y la 2.ª eran idénticas (solo cambiaban un camión por otro equivalente).
2. **B · Forma canónica.** Ahora usa la clave del camión (capacidad, consumos y costos), no su id (BC-R19 revisada). El resultado conserva el camión real.
3. **B · Archivo.** Guarda **la mejor solución de cada reparto**, 30 candidatas. Solo por forma canónica no bastaba: con 300 candidatas la demo seguía dando 1 sola solución (Dudas 1; **aprobado por el usuario**).
4. **B · `elegir_mejores`.** Implementa BC-R21. La medición «después» se hizo con `MIN_PUNTOS_MOVIDOS = 1`: **3 soluciones con reparto distinto en 10 de 10 casos**.
5. **B · Decisión.** `MIN_PUNTOS_MOVIDOS = 3` (decidido por el usuario, elegido por margen): da 3 soluciones en 10/10, quita los casi duplicados de 1 punto y pierde como máximo 0.005 de aptitud.
6. **C · `llegadas`.** Cada camión trae la hora de llegada a cada punto (contrato v1.1), con validación de longitud en `contrato.py`. La aptitud ya salía con 4 decimales y ahora hay una prueba que lo asegura.
7. **D · Gráficas.** La de aptitud tiene títulos de ejes y un cuadro con mejor, promedio y peor al pasar el cursor en cualquier lugar. «Comparar» tiene 3 gráficas de barras (tiempo, costo y distancia) con el valor sobre cada barra y `aria-label`. Cada gráfica se descarga como PNG con fondo sólido y título, a 3×.
8. **D · Animación.** Al terminar, los camiones recorren sus rutas con un mismo reloj (HH:MM) durante 20 s. Hay botón «Repetir recorrido». No se reproduce al recargar, respeta `prefers-reduced-motion` y no deja cuadros colgados (comprobado).
9. **Pruebas.** `pytest`: 139 pasadas con Valhalla (`-m valhalla`: 4) y 135 + 4 saltadas sin él. Node: 5 pruebas de `animacion.js`. Al cerrar quedaron apagados la API y Valhalla.
10. **Revisión humana:** los umbrales de la Parte B ya están decididos (archivo por reparto aprobado y `MIN_PUNTOS_MOVIDOS = 3`). Quedan el cambio de contrato (`llegadas`) y el uso de Docker/Valhalla. Ojo: la demo ya no cumple RA-22 con las semillas 1 y 2 (Dudas 2). Sin push.

## Commits (rama `development`, sin push)

| Commit | Parte |
|---|---|
| `0e3b34a` | feat(diversidad): medición del parecido entre las tres mejores |
| `c795535` | feat(motor): tres mejores soluciones con reparto distinto |
| `4fc3b77` | feat(contrato): hora de llegada por punto en el resultado |
| `1cfdb96` | feat(interfaz): gráficas de comparación, descarga y animación de camiones |
| (este) | docs(handoff): reporte tarea 03 |

`pytest` quedó verde en cada commit.

## Parte A · Medición «antes»

| Pieza | Qué hace |
|---|---|
| `siruga/diversidad.py` | Funciones puras sobre soluciones con la forma del contrato §4: `clave_camion`, `rutas_identicas`, `mismo_reparto`, `puntos_movidos` y `tramos_compartidos`. |
| `puntos_movidos` | **Aproximación voraz.** Empareja primero los pares de rutas que más puntos comparten, sin repetir rutas. Los puntos fuera de esos pares son los movidos. Da 0 si y solo si el reparto es el mismo. Puede contar de más frente al emparejamiento óptimo (algoritmo húngaro). |
| `scripts/medir_parecido.py` | Opciones `--escenario`, `--matrices` o `--valhalla` (pide las matrices con `ClienteValhalla`, como la API), `--semillas` (de 1 a 5 por defecto) y `--calibrar` (Parte B). Escribe tablas en Markdown. |
| `test_diversidad.py` (7) | Casos hechos a mano: un camión equivalente con otro id, paradas reordenadas, un punto movido, repartos totalmente distintos y una ruta de más. |

Salida completa: `ai/handoff/historial/medicion-03-antes.md`. El ejemplo con la semilla 1 y la 2 da exactamente la tabla de la tarea (0.5383; 468.84 min; $6,649.91; 57.28 km; 34/37 tramos).

## Parte B · Tres mejores con reparto distinto — umbrales decididos por el usuario

| Pieza | Implementación | Grafo |
|---|---|---|
| Forma canónica | `Individuo.canon` = (clave del camión, secuencia) ordenadas. `Instancia.claves` sale de `clave_camion`. Afecta la poda y el archivo. | BC-R19 revisada, `canonical_form` |
| Archivo | `TAMANO_ARCHIVO_CANDIDATAS = 30` factibles, **una por reparto** (la mejor de cada uno). Una penalizada nunca entra. | `best_archive` (ver Dudas 1) |
| Selección | `motor.elegir_mejores(candidatas, minimo)`: la 1.ª es la de mayor aptitud. Luego baja por la lista y toma cada una que mueva ≥ `minimo` puntos frente a todas las ya elegidas, hasta 3. Sin umbral de calidad. | BC-R21 |
| Mínimo | `MIN_PUNTOS_MOVIDOS = 3` en `genetico/parametros.py` (se midió con 1; el usuario fijó 3). | BC-R21 |

**Antes / después** (`MIN_PUNTOS_MOVIDOS` = 1; detalle en `medicion-03-antes.md` y `medicion-03-despues.md`):

| | Ejemplo antes | Ejemplo después | Demo (Valhalla) antes | Demo después |
|---|---|---|---|---|
| Casos con 3 soluciones | 5/5 | 5/5 | 5/5 | 5/5 |
| Pares con el mismo reparto | 15/15 | **0/15** | 15/15 | **0/15** |
| Pares idénticos (camión equivalente) | 4/15 | 0/15 | 4/15 | 0/15 |
| Puntos movidos (mín.–máx.) | 0–0 | 1–10 | 0–0 | 1–24 |
| Tramos compartidos (mín.) | 25/37 | 13/37 | 36/42 | 12/42 |
| Pares con alguna variable > 1 % | 0/15 | 1/15 | 0/15 | 6/15 |
| Mejor aptitud (semillas 1–5) | 0.5383, 0.5383, 0.5401, 0.5385, 0.5385 | 0.5391, 0.5376, 0.5383, 0.5372, 0.5385 | 0.5174, 0.5186 ×4 | 0.5195, 0.5195, 0.5186 ×3 |

La mejor aptitud cambia un poco porque la poda nueva elimina más clones y la búsqueda sigue otro camino. Queda igual o mejor en 7 de 10 casos y baja como máximo 0.0018 (ejemplo, semilla 3).

**Tiempo** (media de 5 semillas, mismo equipo y misma sesión, versión base contra la nueva):

| | Base | Nueva |
|---|---|---|
| Ejemplo (35 ubicaciones) | 8.0 s | 9.7 s |
| Demo (41 ubicaciones) | 8.9 s | 10.8 s |
| Perfil (`cProfile`, demo, semilla 3) | 23.2 s | 24.7 s (+6 %); el archivo pasa de 0.7 s a 1.3 s |

El reloj de este equipo tuvo mucho ruido: la misma versión varió de 6.4 s a 12.6 s. El perfil muestra un costo extra pequeño. Sigue muy por debajo de la meta de 2 minutos.

**Calibración de `MIN_PUNTOS_MOVIDOS`** (las mismas 10 ejecuciones; solo cambia la selección final):

| Mínimo | Casos con 3 soluciones | Pares con solo 1 punto movido | Mayor pérdida de aptitud (3.ª − 1.ª) | Pares con alguna variable > 1 % |
|---|---|---|---|---|
| 1 | 10/10 | 9/30 | −0.0022 | 7/30 |
| 2 | 10/10 | 0/30 | −0.0035 | 16/30 |
| **3** | **10/10** | **0/30** (mínimo 3) | **−0.0050** (< 1 %) | **17/30** |
| 4 (solo ejemplo) | 5/5 | 0/15 | −0.0032 | 10/15 |
| 5 | 8/10 (ejemplo, semillas 1 y 5: 2) | 0/30 | −0.0050 | — |

La fila de 4 se midió después, solo con el ejemplo (Valhalla ya estaba apagado). Con la misma semilla, las filas de 3 y 5 salieron idénticas a la primera calibración.

**Decisión: 3** (decidido por el usuario). Se eligió **por margen**. Con 5 ya se pierden soluciones (2 en lugar de 3 en el ejemplo, semillas 1 y 5), y 4 queda justo al lado de ese límite. 3 se queda un paso más lejos y aun así resuelve el problema. Con 1, casi un tercio de los pares difiere en un solo punto y en la interfaz se ven casi iguales. Con 3, ningún par mueve menos de 3 puntos, más de la mitad difiere más de 1 % en tiempo, costo o distancia, y la aptitud pierde menos de 1 %. El valor ya está en `genetico/parametros.py`.

**Pruebas nuevas** (`test_genetico.py`):

- dos camiones equivalentes intercambiados tienen el mismo canon y el archivo guarda solo uno;
- el archivo guarda la mejor de cada reparto;
- reordenar no cuenta y mover un punto sí;
- con un mínimo mayor se rechazan las que mueven menos;
- con un solo camión sale 1 solución y valida contra el contrato;
- la 1.ª es la de mayor aptitud del archivo, ninguna candidata tiene retraso y el orden es descendente.

Ajusté la prueba que suponía 3 soluciones: ahora pide de 1 a 3, con reparto distinto. La prueba de semilla de la demo con Valhalla pasó de la semilla 1 a la 3 (Dudas 2).

## Parte C · Hora de llegada por punto — **REQUIERE REVISIÓN HUMANA** (contrato)

| Pieza | Cambio |
|---|---|
| `motor._solucion` | `llegadas` sale de `recorrer` (la llegada antes del servicio), con `floor(t + 0.5)` (minuto más cercano) y `hhmm` (mismo tope de «24:00» que `salida` y `regreso`). Va en `soluciones` y en `mejor_no_valida`. |
| `contrato.py` | `CamionRuta.llegadas: list[HH:MM]`, obligatorio, con un validador de que mide lo mismo que `puntos`. |
| `datos/ejemplo_resultado*.json` | Agregué `llegadas` sin tocar `salida` ni `regreso` (cifras inventadas; ver Dudas 4 y `datos/README.md`). |
| `motor_demo.py` | No necesitó cambios: reproduce esos archivos, que ya traen `llegadas`. |

**Pruebas:**

- ruta hecha a mano con tráfico: salida fija 06:45; un tramo cruza el cambio de franja (×1.15 → ×1.55) y da `["07:11", "07:46"]`;
- coherencia: la salida ≤ la primera llegada, las llegadas en orden y la última ≤ el regreso;
- `llegadas` de otra longitud o con mal formato se rechaza;
- en los ejemplos, cada llegada es ≥ la anterior más su servicio, y la última más su servicio ≤ el regreso (±1 min);
- la aptitud lleva 4 decimales en `soluciones`, `evolucion` y `progreso`.

## Parte D · Interfaz

| Pieza | Implementación |
|---|---|
| D1 · Aptitud (`graficas.js`) | Ejes «Generación» y «Aptitud (más alto es mejor)» (en dos líneas para que quepa). Cuadro con `interaction: index, intersect: false`: funciona en cualquier punto, con 3 decimales. Sigue sin animarse; el lienzo creció a 156 px (196 en vivo) para los títulos. |
| D2 · Comparar (`comparar.js`) | Tres barras (tiempo en min, costo en MXN y distancia en km), con nombres «Solución N». Llevan el valor encima, el título del eje con la unidad y el cuadro al pasar el cursor. Empiezan en 0. La de la solución que se ve en el mapa va en lima, como su pestaña elegida; las demás, en gris. `aria-label` con los valores. La tabla se queda debajo. Funciona con 2 o 3 soluciones. |
| D3 · Descarga | `descargarPng`: vuelve a dibujar la gráfica a `ESCALA_DESCARGA_PNG` = 3, sobre fondo blanco, con el título y, en la de aptitud, la leyenda. Luego la restaura. Botón de ícono con `aria-label`. No aparece en vivo. Nombres: `siruga-evolucion-aptitud.png` (1321×672) y `siruga-comparacion-{tiempo,costo,distancia}.png` (857×708). |
| D4 · Posición (`animacion.js`) | Funciones puras `prepararRuta`, `posicion`, `verticesDeParadas` y `servicioMin`. Arman tramos {t0, t1, d0, d1}: entre paradas avanza en proporción a la distancia y en cada parada se queda su servicio (de `cost_parameters` y la demanda). Antes de salir devuelve `null`; al regresar, el depósito. |
| D4 · Paradas en la geometría | El vértice más cercano, buscando siempre hacia adelante y reservando un vértice para cada parada que falta. En empate gana el primero. |
| D4 · Animación (`mapa.js`) | `recorrerCamiones` usa `requestAnimationFrame` con un reloj lineal de la primera salida al último regreso, en `DURACION_ANIMACION_S` = 20 (`config.js`). El ícono del camión va en el color de su ruta. `detenerRecorrido` se llama al limpiar las rutas: al cambiar de solución o de vista. |
| D4 · Resultados | Reloj HH:MM y «Repetir recorrido» en la leyenda del mapa. Se reproduce solo justo al terminar (`estado.recorridoPendiente`, que no se guarda en la sesión), al cambiar de pestaña y con el botón. Con `prefers-reduced-motion` no hay botón, ni reloj, ni camiones. |

**D5 · Comprobación en el navegador** (panel del navegador de la app; capturas en `ai/handoff/capturas/03-*.jpg`, no se versionan):

- **Modo demo, 1440×900 y 1280×720:**
  - recorrido completo de Algoritmo a Resultados;
  - reloj de la solución 1 de 06:30 a 13:58 y de la solución 2 de 06:15 a 13:52 (coinciden con salida y regreso);
  - a las 07:31 solo había salido V3, como debe ser.
- **Recargar:** las rutas se ven fijas y sin camiones.
- **Limpieza:**
  - al salir a Algoritmo a mitad del recorrido: 0 marcadores y 0 cuadros pedidos después;
  - volver a Resultados con los pasos no la reproduce.
- **Casos de 1 y 2 soluciones:**
  - con 2, pestañas y «Comparar las 2 soluciones» con barras de 2;
  - con 1, sin pestañas ni «Comparar», y la animación funciona.
- **`prefers-reduced-motion`** (simulado con `matchMedia`): sin botón ni camiones, con las rutas fijas.
- **Modo real con Valhalla** (escenario de ejemplo):
  - 26 s de punta a punta;
  - los camiones avanzan sobre la geometría de calles (490–800 vértices por ruta);
  - «Comparar» y las 4 descargas funcionan. Abrí los PNG en la página: fondo sólido, título y leyenda.
- **Arreglos hechos al revisar:**
  - el título del eje vertical se cortaba;
  - las gráficas de barras desbordaban el diálogo;
  - las etiquetas de tiempo se enciman con «h min»: ahora van en minutos, como el eje;
  - la tabla de comparar desbordaba 15 px a 720 px de alto: ahora mide 100 %.
- **Node:** `node --test frontend/pruebas/animacion.test.mjs` da 5 pasadas: antes de salir, avance proporcional, servicio, vértice hacia adelante, horas que se enciman y servicio por kg.

## Decisiones con IDs del grafo

- **BC-R19 revisada / `canonical_form`:** el canon usa la clave del camión; el reparto ignora camiones y orden.
- **BC-R21 / `best_archive` / `top_three_individuals`:** selección descendente sin umbral de calidad, de 1 a 3 soluciones, con `estado` = `con_solucion`.
- **`per_vehicle_route`:** `llegadas` por punto (contrato v1.1).
- **`comparison_charts`, `chart_download`, `route_animation`:** D2, D3 y D4; sin animación mientras corre el algoritmo.
- **`changelog_v2_4`:** la aptitud va con 4 decimales y la interfaz muestra 3.

## Dudas y decisiones tomadas sin preguntar

1. **Archivo por reparto (aprobado por el usuario).** La tarea pide «las N mejores con forma canónica distinta». Medido así, con 30 candidatas el ejemplo dio 1 o 2 soluciones en 3 de 5 semillas y la demo dio 1 en 5 de 5. Con 100 y con 300, la demo siguió dando 1: los reordenamientos de un mismo reparto llenan el archivo. Por eso el archivo guarda la mejor de cada reparto (sigue siendo «forma canónica distinta»). Como `puntos_movidos` solo mira el reparto, la selección es la misma que con un archivo sin límite. Dejé el tamaño en 30.
2. **La demo y RA-22.** Con el motor nuevo, las semillas 1 y 2 encuentran una solución mejor (0.5195) en la que V3 sale a las 09:00 y regresa a las 13:57; ya no necesita salir antes. Con las semillas 3 a 5 la mejor sale a las 08:30 u 08:45. Cambié la semilla de `test_integracion_demo_el_cierre_aprieta…` de 1 a 3. Recomiendo recalibrar la demo en otra tarea (por ejemplo, un poco más de demanda en V3) para que el cierre apriete con cualquier semilla.
3. **`puntos_movidos` es aproximado** (voraz). Para repartos de 2 a 4 rutas casi siempre coincide con el óptimo, pero puede contar de más. Basta para un umbral chico.
4. **`llegadas` de los ejemplos.** Los resultados de ejemplo tienen cifras inventadas que no salen de las matrices. Los viajes se escalaron (×1.06 a ×4.4) para que cuadren con su `salida` y `regreso`. Son coherentes para la animación, no realistas.
5. **Llegadas después de medianoche.** Se muestran como «24:00», con el mismo `shortcut:` de `tiempo.py`.
6. **Colores de las barras.** «Mismos colores que las pestañas»: las pestañas no tienen un color por solución, solo lima la elegida. Usé lima para la solución que se ve en el mapa y gris claro (`soporte`) con borde tinta para las demás. El nombre «Solución N» va siempre en el eje, así que el color no es lo único que distingue.
7. **Tiempo en las barras.** Va en minutos («1,001 min»), igual que el eje. Con «16 h 41 min» las etiquetas se enciman en 240 px. La tabla sigue en horas y minutos.
8. **Cuándo se reproduce sola.** Solo justo al terminar una ejecución. Al volver a Resultados desde los pasos, o al recargar, no se reproduce; se puede lanzar con «Repetir recorrido» o al cambiar de pestaña.
9. **Accesibilidad del reloj.** Cambia muy seguido, así que tiene `aria-hidden`. Al iniciar se anuncia una vez: «Recorrido de la solución N: de HH:MM a HH:MM».
10. **Paradas sin coordenadas** (modo demo con un escenario editado: el resultado fijo usa los ids del ejemplo). Esa parada queda en el vértice anterior (`shortcut:` en `animacion.js`).
11. **Cuadro en la gráfica en vivo.** Antes tenía `events: []`. Ahora también muestra el cuadro (D1 pide «la misma en vivo y en Resultados»), sin animación.
12. **Prueba de Node.** Está en `frontend/pruebas/animacion.test.mjs`. En Windows, `node --test frontend/pruebas/` no la encuentra; hay que pasar el archivo.
13. **`.claude/launch.json`.** Lo creé para arrancar la API en modo demo (puerto 8011) y real (8012) desde el panel del navegador. No está versionado.
14. **Fuera de alcance, sin tocar:** `datos/README.md` todavía describe la demo vieja (34 puntos).

## Skills

| Skill | ¿Existía? | Uso |
|---|---|---|
| `/ponytail` (full) | Sí | Activo toda la sesión. Por eso hay un módulo nuevo en el motor (`diversidad.py`) y uno en la interfaz (`animacion.js`), sin dependencias, con la descarga hecha con el propio `<canvas>` y con pruebas para cada pieza con lógica. |
| `/animate` | Sí | Puerta: es un evento poco frecuente que explica quién sale antes y quién vuelve después. Usé `requestAnimationFrame` (posición dinámica sobre la geometría), reloj lineal (movimiento constante), solo el `transform` de los marcadores y nada de movimiento con `prefers-reduced-motion`. |
| `/ui-ux-pro-max` | Sí | Búsquedas `chart` e `icons`: barras con el valor escrito, no solo el color; tabla como alternativa en texto; botón de solo ícono con nombre accesible. |
| `/impeccable` | Sí | Cargué su contexto y corrí su detector sobre los 5 archivos tocados: 0 hallazgos. **Corrida reducida:** no hice la crítica completa (pide dos subagentes y un servidor dedicado; fuera del alcance cerrado). |
| `/improve-animations` | Sí | Auditoría rápida, solo de lectura, de `recorrerCamiones`. Sin hallazgos que pidan un plan. Detalle menor: los camiones arrancan mientras la línea termina de trazarse (400 ms). No escribí `plans/`. |
| `/figma-design-to-code` | Sí | No aplica: estos elementos no están en Figma y la tarea pide no tocarlo. Reutilicé los tokens de `DESIGN.md` y `frontend/css/`. |
| `/figma-code-connect` | Sí | No se intentó, como indica la tarea (el plan no permite publicar). |

A diferencia de la Tarea 01, esta vez sí existían todas las skills de interfaz.

## Pendiente para quien siga

- Recalibrar la demo para RA-22 con cualquier semilla (Dudas 2).
- Validación visual humana de la animación (ritmo de 20 s, tamaño de los camiones) y de los colores de las barras (Dudas 6).
