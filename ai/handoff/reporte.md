# Reporte · Tarea 05 · Cierre: gráfica legible, demo calibrada, casos límite, limpieza y experimento de sensibilidad

**Estado:** hecha (copia principal, rama `development`; comprobado en modo demo y en modo real con Valhalla en Docker). Sin push.

## Resumen

1. **A · Gráfica.** Más alta (230 px en Resultados, 260 px en vivo). Mejor 3 px negra encima, Promedio 2.25 px gris oscuro, Peor 1.5 px gris punteada. Leyenda con trazos iguales a las líneas.
2. **A · Eje.** En Resultados el eje vertical va acercado por defecto (`rangoEjeY`, con prueba de Node). El botón «Ver desde 0» lo cambia a 0–0.6 y se recuerda en la sesión. Con el eje acercado se ve la nota «Eje acercado», también en el PNG. En vivo sigue de 0 a 0.6.
3. **B · Demo.** Con 40 puntos el cierre **no apretaba** en 2 de 5 semillas: la ruta más larga regresaba a las 13:57 saliendo a las 09:00. Con **46 puntos** (mismos 19,600 kg) aprieta en las 5. **REQUIERE REVISIÓN HUMANA.**
4. **C · `datos/README.md`.** Ahora dice contrato v1.2, las cifras reales de la demo, qué devuelve `/api/ejemplo` en cada modo y los dos scripts nuevos.
5. **D · Casos límite.** Corregí 2 fallos claros. Un punto en otra ciudad daba un error técnico en inglés y ahora dice «P01 no tiene camino por calle…». Un `point_id` repetido se optimizaba sin aviso mezclando dos puntos, y ahora se rechaza. **REQUIERE REVISIÓN HUMANA.**
6. **D · Decisiones abiertas.** Un punto a 5 o 35 km se acerca en silencio a la calle más cercana y se optimiza. El aviso de flota insuficiente da las dos cifras, pero no dice «faltan X kg». Las dos van en «Dudas».
7. **E · Caché.** Los archivos de `frontend/` llevan `Cache-Control: no-cache` y responden 304 con `If-None-Match`. La API no cambió.
8. **F · Limpieza.** `.claude/` e `.impeccable/` quedaron ignorados. Quité los 2 borradores viejos de `proximas/`: ya estaban completos en `historial/`.
9. **G · Sensibilidad.** Cuadrícula 3 × 3 con Valhalla, 5 semillas, 200 × 500. λ = 1, 10 o 100 dan **exactamente** el mismo resultado: casi no compiten soluciones inválidas. Torneo 5 sale un poco mejor que el 3 (0.5229 contra 0.5220), con una diferencia menor que una desviación estándar. **El 3 es razonable, pero no el mejor. REQUIERE REVISIÓN HUMANA.**
10. **Pruebas:** `pytest` 149 en verde con Valhalla; Node 7 archivos y 30 pruebas en verde. API y Valhalla quedaron apagados.

## Commits (rama `development`, sin push)

| Commit | Parte |
|---|---|
| `03c0afe` | fix(interfaz): gráfica de aptitud más legible, eje acercado y botón «Ver desde 0» |
| `09549ff` | fix(datos): calibrar la demostración para que el cierre de las 14:00 aprieta |
| `79f46a0` | docs(datos): actualizar README a contrato v1.2 y a la demostración real |
| `d9f25de` | fix(api): un punto fuera del mapa se señala por su id y sin error técnico |
| `94fbd3c` | fix(api): rechazar escenarios con ids de punto o camión repetidos |
| `b1f8a35` | test(api): punto aislado e ids repetidos |
| `ced5e85` | fix(api): los archivos estáticos se revalidan en cada carga |
| `995d60f` | chore(repo): ignorar .claude e .impeccable y quitar duplicados de tareas |
| `7823396` | docs(handoff): experimento de sensibilidad del torneo y la penalización |
| (este) | docs(handoff): reporte tarea 05 |

## Tabla por parte

| Parte | Hecho | Archivos | Comprobación |
|---|---|---|---|
| A · Gráfica | Alto 230/260 px; grosores 3 / 2.25 / 1.5 px, Peor punteada `[2, 3]`, Mejor encima (`order`); quitado `anchos(n)`; leyenda de trazos (HTML y PNG con `pointStyle: "line"`); eje acercado (`frontend/js/ejes.js`); «Ver desde 0» con `aria-pressed`, nota «Eje acercado», sesión (`estado.ejeDesdeCero`); PNG con la nota en el título y sin los puntos del cursor | `graficas.js`, `ejes.js`, `vistas/resultados.js`, `estado.js`, `app.js`, `css/vistas.css`, `pruebas/ejes.test.mjs` | Navegador 1280×720 en modo demo (capturas abajo) |
| B · Demo | `scripts/medir_cierre.py`; demo de 40 → 46 puntos | `scripts/generar_demo.py`, `datos/demo_suchiapa.json`, `test_generar_demo.py`, `.gitignore` (`scripts/salida/`) | Valhalla real, 5 semillas |
| C · README | v1.2, cifras, `/api/ejemplo`, scripts nuevos | `datos/README.md` | — |
| D · Casos límite | 2 arreglos + 4 pruebas | `valhalla.py`, `api/ejecuciones.py`, `contrato.py`, `js/archivo.js`, `test_valhalla.py`, `test_api.py`, `pruebas/archivo.test.mjs` | API y UI en modo real |
| E · Caché | Subclase `Estaticos` de `StaticFiles` | `api/app.py`, `test_api.py` | `pytest` y `curl -I` (cache-control: no-cache, etag) |
| F · Limpieza | `.gitignore`; `git rm` de 2 borradores (comprobado con `diff` y `grep -vxFf`: solo cambiaban «Estado» y la versión del contrato) | `.gitignore`, `ai/handoff/proximas/` | `git status` |
| G · Sensibilidad | `scripts/sensibilidad.py` (`--semillas`, `--salida`, `--valhalla` / `--matrices`); sustituye `algoritmo.TAMANO_TORNEO` y `evaluacion.LAMBDA_PENALIZACION` solo en memoria | `scripts/sensibilidad.py`, `ai/handoff/historial/sensibilidad-05.md` | Valhalla real |

## Parte A · Gráfica de aptitud

- **Contraste contra blanco** (WCAG): Mejor `#0f0f0f` **19.17:1**, Promedio `#4d4d4d` (`--secundario`) **8.45:1**, Peor `#808080` (`--tenue`) **3.95:1**. Las tres superan 3:1. Son los tokens de `DESIGN.md` / `tokens.css`.
- **Eje acercado:** `rangoEjeY(evolucion)` ignora el primer 10 % para la peor, deja un margen del 5 % del rango y redondea a 0.01 hacia afuera. El rango mínimo es 0.02 y el mínimo nunca baja de 0. Las marcas usan 2 decimales (máximo 5 marcas).
- **Medidas a 1280×720:** la gráfica de Resultados ocupa de y = 346 a 700 px y no choca con el zoom, la atribución de Esri ni el panel. Lo comprobé con el panel izquierdo de 320 y de 560 px. La de en vivo termina a unos 10 px del borde inferior. Caben 230 y 260 px.
- **Cabecera:** con el botón nuevo, el título se partía en 3 líneas. Ahora la cabecera pasa a dos filas: título arriba; leyenda, «Ver desde 0» y descarga abajo.
- **R8:** con el cursor en el borde derecho, el cuadro muestra «Generación 500» y sus tres valores. No toqué el eje x ni `lttb` (`PUNTOS_MAX_GRAFICA`).
- **50 / 500 / 900 / 2,000 generaciones:** con datos simulados, en las 8 combinaciones (Resultados y vivo) los grosores quedan fijos en 3 / 2.25 / 1.5. El eje queda acercado en Resultados (por ejemplo 0.18–0.57) y en 0–0.6 en vivo. El cursor sobre la última generación solo lo comprobé a mano con 500 (el motor de demostración). **No probé a mano** 2,000 con el cursor: la interfaz limita las generaciones a 1,000.
- **`prefers-reduced-motion`:** la gráfica ya tenía `animation: false`. El panel usa la animación de entrada existente, que `componentes.css` apaga con `prefers-reduced-motion`. No agregué movimiento.
- **PNG descargado:** 1321 × 894 px. El título dice «Evolución de aptitud · Eje acercado» y la leyenda usa trazos.
- Capturas (no versionadas) en `ai/handoff/capturas/`: `t05-grafica-resultados-acercada.jpg`, `t05-grafica-resultados-desde0-gen500.png`, `t05-grafica-vivo.jpg`, `t05-grafica-png-descargado.jpg`.

## Parte B · Calibración de la demo — **REQUIERE REVISIÓN HUMANA** (factibilidad; hecha con Docker/Valhalla)

Criterio: (a) alguna ruta de la mejor solución regresaría después de las 14:00 si saliera a las 09:00 (final de la ventana, `inst.salidas[-1]`, con `simulacion.regreso`); (b) la mejor solución no tiene todas sus salidas a las 09:00. Población 200 × 500, semillas 1 a 5, matrices reales.

**Antes (40 puntos, 19,600 kg): no cumple**

| Semilla | Aptitud | Salidas | Regreso a las 09:00 de la ruta más larga | (a) | (b) |
|---|---|---|---|---|---|
| 1 | 0.5195 | 09:00, 09:00 | 13:57 | no | no |
| 2 | 0.5195 | 09:00, 09:00 | 13:57 | no | no |
| 3 | 0.5186 | 09:00, 08:30 | 14:13 | sí | sí |
| 4 | 0.5186 | 09:00, 08:45 | 14:13 | sí | sí |
| 5 | 0.5186 | 09:00, 08:45 | 14:13 | sí | sí |

**Intento 1 (único): `PUNTOS = 46`, sin cambiar `DEMANDA_TOTAL_KG = 19_600` ni el rango 200–900 kg. Cumple.**

| Semilla | Aptitud | Salidas | Regreso a las 09:00 de la ruta más larga | (a) | (b) |
|---|---|---|---|---|---|
| 1 | 0.5232 | 08:45, 09:00 | 14:12 | sí | sí |
| 2 | 0.5218 | 08:30, 09:00 | 14:27 | sí | sí |
| 3 | 0.5232 | 09:00, 08:30 | 14:12 | sí | sí |
| 4 | 0.5209 | 09:00, 08:30 | 14:23 | sí | sí |
| 5 | 0.5209 | 08:30, 09:00 | 14:23 | sí | sí |

- **Valores finales para `demo_scenario_guidance`:** 46 puntos; 19,600 kg en total; 200 a 900 kg por punto (real: 200 a 720); flota de 5 camiones con 38,000 kg (V1 5,000, V2 8,000, V3 12,000, V4 5,000, V5 8,000). La mejor solución usa 2 camiones (V3 + V2 = 20,000 kg). Semilla 20261129; radio 2.2 km; separación mínima 0.12 km.
- **Determinista:** con 40 puntos, el generador produjo el mismo archivo que el versionado (solo cambiaba el fin de línea de Windows, que git normaliza a LF). Los 46 puntos siguen sobre calles: el generador usa `/locate`, igual que antes.
- **Se actualizó:** `test_generar_demo.py` (40 → 46), el comentario de `generar_demo.py` y `datos/README.md`. `test_api.py` y las pruebas de Node leen el archivo y no cuentan puntos, así que no cambiaron. `GET /api/ejemplo` en modo real devuelve la demo nueva y valida: lo cubre `test_ejemplo_del_modo_real_es_la_demo_con_calles` y lo comprobé en la UI con «Cargar ejemplo» (46 puntos, 19,600 kg).
- `medir_cierre.py` guarda las matrices en `scripts/salida/` (ignorada) con una huella de las ubicaciones en el nombre, para no usar matrices de un escenario viejo.

## Parte D · Casos límite — **REQUIERE REVISIÓN HUMANA** (Docker/Valhalla, factibilidad, carga de archivos)

Escenario base: `GET /api/ejemplo` en modo real (la demo de 46 puntos) con población 40 × 30 generaciones para que cada caso tarde poco.

| # | Qué hice | Qué esperaba | Qué pasó (mensaje exacto) | Captura |
|---|---|---|---|---|
| 1a | P01 a ~5 km, en el campo (16.66, −93.14) | Que Valhalla lo acerque o que falle con un mensaje que nombre el punto | Valhalla lo acerca a la calle más cercana (16.660555, −93.139013); validar `ok` y `con_solucion`. **Sin aviso al usuario** (ver Dudas 1) | — |
| 1b | P01 a ~35 km (16.80, −93.40) | Igual | Lo acerca a (16.760944, −93.30693), a unos 13 km del punto pedido; `con_solucion`. **Sin aviso** (Dudas 1) | — |
| 1c | P01 en la Ciudad de México (19.43, −99.13) | Mensaje que nombre el punto | **Antes:** error `servicio_no_disponible` con «Valhalla respondió 400 en /sources_to_targets: Path distance exceeds the max distance limit: 400000 meters» (técnico, en inglés y sin el punto). **Arreglado:** «P01 no tiene camino por calle hacia o desde otras ubicaciones. Muévelo a una calle.», solo P01, con el botón «Editar P01» | `t05-d1-punto-en-otra-ciudad.jpg` |
| 2a | 1 camión (V1, 5,000 kg) | Aviso antes de ejecutar con lo que falta | `flota_insuficiente`: «Hay 19,600 kg de basura y entre todos los camiones cargan 5,000 kg.» Avisa antes de ejecutar; da las dos cifras, pero no la diferencia (Dudas 2) | — |
| 2b | 2 camiones (V1 + V2, 13,000 kg) | Igual | «Hay 19,600 kg de basura y entre todos los camiones cargan 13,000 kg.» | — |
| 3a | Cierre a las 10:00 | Sin solución | Pasa la validación y termina `con_solucion`: con 5 camiones las rutas caben antes de las 10:00 | — |
| 3b | Cierre a las 08:00 con ventana 06:00–09:00 | `sin_solucion_valida` | Pasa la validación y termina `sin_solucion_valida`: «V3 regresa a las 08:04; el cierre es a las 08:00.», «V5 regresa a las 08:47…». La UI muestra el diálogo de la captura 08 con la mejor solución parcial y los minutos de retraso | `t05-d3-sin-solucion.jpg` |
| 3c | Servicio 0.1 min/kg | `sin_solucion_valida` | `sin_solucion_valida`: «V2 regresa a las 14:12; el cierre es a las 14:00.», «V5 regresa a las 14:13…» | — |
| 4a | Archivo sin `workday` | Mensaje claro | UI: «Falta el campo «workday».» La sesión no cambia. (API directa: 422 de Pydantic en inglés, ver Dudas 3) | — |
| 4b | `waste_demand_kg: "mucho"` | Mensaje claro | UI: «collection_points[1].waste_demand_kg» debe ser un número.» | — |
| 4c | Punto en la Ciudad de México | Mensaje claro | El archivo se carga (las coordenadas son válidas). Al ejecutar sale el mensaje de 1c | `t05-d1-punto-en-otra-ciudad.jpg` |
| 4d | `point_id` repetido | Mensaje claro | **Antes:** la UI lo cargaba y el motor optimizaba en silencio, con dos puntos usando las mismas filas de la matriz (resultado incorrecto). **Arreglado:** UI: «El id de punto «P01» está repetido. Cada uno debe ser único.»; API: 422 «Hay ids de punto repetidos: P01. Cada uno debe ser único.» Lo mismo para `vehicle_id` | — |
| 4e | Demanda 0 y −5 | Mensaje claro | Se carga y la validación marca «P01 debe tener una cantidad de basura mayor que 0 kg.» y lo mismo para P02 | — |
| 4f | Archivo que no es JSON | Mensaje claro | «El archivo no es un JSON válido.» La sesión no cambia | — |

Ningún caso dio error 500, cuelgue ni pantalla en blanco. Los archivos rechazados no cambian el escenario que ya estaba cargado.

**Arreglos (cada uno con su prueba):**

1. `valhalla.py`: el error 154 de Valhalla (distancia mayor que el límite) se trata como el 171 (sin calle cercana). Se localizan los puntos con `/locate` y el que no se ubica queda en `null`. Prueba: `test_punto_sin_calle_cercana_queda_en_null[154]`.
2. `api/ejecuciones.py::problemas_de_conexion`: un punto sin camino con nadie es el problema, y los demás ya no se marcan por él. Antes, los 46 puntos salían como «sin conexión». Prueba: `test_modo_real_punto_aislado_solo_se_marca_el`.
3. `contrato.py::Escenario` y `js/archivo.js`: se rechazan los ids repetidos (el contrato §1 ya dice que son únicos). Pruebas: `test_escenario_con_id_repetido_se_rechaza` y `frontend/pruebas/archivo.test.mjs`.

## Parte E · Caché

`Estaticos(StaticFiles)` agrega `Cache-Control: no-cache` en `file_response`, también en el 304. Starlette ya manejaba `ETag` e `If-None-Match`. Prueba: `test_estaticos_se_revalidan_en_cada_carga` (200 con `no-cache` y luego 304). Las rutas `/api` no cambian.

## Parte G · Sensibilidad — **REQUIERE REVISIÓN HUMANA** (hecho con Docker/Valhalla)

Matrices reales de Valhalla (`datos/demo_suchiapa.json`, 46 puntos). 45 corridas de unos 16 s, 12 minutos en total; no hizo falta bajar a 3 semillas. Copia en `ai/handoff/historial/sensibilidad-05.md`.

Población 200 × 500 generaciones · semillas 1, 2, 3, 4, 5 (las mismas en cada combinación). Valores actuales del motor: torneo 3, λ = 10.

La aptitud es la de la **mejor solución válida** de cada corrida: solo se compara entre soluciones válidas, porque λ solo cambia la aptitud de las inválidas. Más alta es mejor.

| Torneo | λ | Aptitud media | Desv. estándar | Corridas con solución válida | Tiempo medio por corrida |
|---|---|---|---|---|---|
| 2 | 1 | 0.5223 | 0.0011 | 5 de 5 | 16.9 s |
| 2 | 10 | 0.5223 | 0.0011 | 5 de 5 | 19.0 s |
| 2 | 100 | 0.5223 | 0.0011 | 5 de 5 | 17.0 s |
| 3 | 1 | 0.5220 | 0.0012 | 5 de 5 | 16.5 s |
| 3 | 10 | 0.5220 | 0.0012 | 5 de 5 | 16.3 s |
| 3 | 100 | 0.5220 | 0.0012 | 5 de 5 | 15.7 s |
| 5 | 1 | 0.5229 | 0.0006 | 5 de 5 | 15.3 s |
| 5 | 10 | 0.5229 | 0.0006 | 5 de 5 | 14.8 s |
| 5 | 100 | 0.5229 | 0.0006 | 5 de 5 | 15.5 s |

**Qué muestran los datos (Tarea 05, Parte G):**

1. **λ no cambió nada en este escenario.** Con λ = 1, 10 o 100 salen exactamente las mismas soluciones en cada semilla. La selección usa la regla de factibilidad (toda válida gana a toda inválida), y λ solo ordena a las inválidas entre sí. Aquí casi no compiten inválidas: las 45 corridas terminaron con solución válida. Estos datos no apoyan λ = 10 frente a otro valor, pero tampoco lo contradicen.
2. **El tamaño de torneo mueve poco el resultado.** Las medias son 0.5223 (torneo 2), 0.5220 (torneo 3) y 0.5229 (torneo 5). La diferencia más grande, 0.0009, es menor que una desviación estándar del torneo 3 (0.0012).
3. **El torneo 3 no fue el mejor:** el 5 dio una media un poco más alta y más estable (desviación 0.0006). Con solo 5 semillas, la diferencia no basta para decir que 5 es mejor. Lo justo es decir que 3 es razonable, no que sea óptimo.
4. **El tiempo por corrida no depende de los parámetros:** queda entre 15 y 19 s. Las diferencias se deben a la carga de la máquina.
5. Para defender la elección: el torneo 3 es una convención (decisión del grafo) y estos datos no la contradicen. λ = 10 se defiende por su justificación en el grafo, no por este experimento: en este escenario λ no influye.

## Diferencias con Figma (para el chat de diseño; no modifiqué Figma)

1. **Alto del lienzo:** Resultados de 156 a **230 px**; en vivo de 196 a **260 px**. El ancho no cambia (440 / 560).
2. **Grosores y trazos:** Mejor 3 px `#0f0f0f`, encima; Promedio 2.25 px `#4d4d4d` (antes `#808080`); Peor 1.5 px `#808080` punteada `[2, 3]` (antes `[3, 3]`, 1 px).
3. **Leyenda:** muestras de 18 px de ancho con el grosor, color y trazo de su línea (Peor punteada).
4. **Botón «Ver desde 0»:** en la cabecera de Resultados, junto a la descarga. Es secundario chico (30 px de alto, 12 px de texto) y se pone lima con borde tinta cuando está activo (`aria-pressed`).
5. **Nota «Eje acercado»:** en el pie de Resultados, tras «N generaciones», con el formato «500 generaciones · Eje acercado». En el PNG, el título queda como «Evolución de aptitud · Eje acercado».
6. **Cabecera en dos filas:** el título arriba y la leyenda con los botones abajo (en 440 px no caben en una sola fila).
7. **Eje vertical en Resultados:** por defecto va acercado, con 2 decimales y hasta 5 marcas (antes 0, 0.3 y 0.6).

## Dudas

1. **Punto lejos de las calles (decisión de diseño, no la tomé).** Hoy Valhalla acerca cualquier punto a la calle más cercana, aunque esté a varios km (caso 1b: unos 13 km), y nadie se entera. Las opciones son: (a) **rechazar** en la validación con matrices los puntos que queden a más de X m de su calle (nuevo umbral, mensaje «P01 está a 1.2 km de la calle más cercana»), o (b) **acercarlos y avisar**: mover el punto a la calle en la UI y mostrar cuánto se movió. La (a) necesitaría un código de problema nuevo o reusar `punto_sin_conexion`, y eso toca el contrato.
2. **«Faltan X kg» en flota insuficiente.** El mensaje da la demanda y la capacidad, pero no la diferencia (en 2b, 6,600 kg). No es un fallo claro, así que no lo cambié. Si se quiere, basta con agregar «; faltan 6,600 kg» al mensaje de `validacion.py`.
3. **422 en inglés en la API directa.** Si un JSON llega sin campos o con tipos malos directamente a `/api/validar`, Pydantic responde en inglés. La interfaz nunca lo muestra, porque `archivo.js` revisa la forma antes, en español. Lo dejo así: traducirlo sería ampliar el alcance.
4. **Ids repetidos como 422 y no como «problema» (§3).** El contrato no tiene un código para ids repetidos, así que lo rechaza el modelo (`Escenario`) y no la validación. Si se prefiere como problema de §3, hay que agregar el código al contrato.
5. **Orden de los commits:** E se hizo mientras corría la medición de B, pero los commits siguen el orden A → H.

## Skills

- `/ponytail` (full): sí, en toda la tarea.
- `/ui-ux-pro-max`, `/impeccable`, `/animate`, `/improve-animations`: existen en la sesión, pero **no las invoqué**. Apliqué a mano sus criterios para este cambio: contraste medido, distinción por forma y no solo por color, nombre accesible y `aria-pressed`, y nada de movimiento nuevo (`prefers-reduced-motion` ya cubierto).
- `/figma-design-to-code`: no se usó. El servidor MCP de Figma pedía autenticación en esta sesión y la gráfica cambia a propósito frente a Figma. Las diferencias están arriba.
- `/figma-code-connect`: no se intentó (la tarea lo excluye: el plan no permite publicar).

## Comprobación final (Parte H)

- `pytest`: **149 en verde** con Valhalla y **145 + 4 saltadas** sin él (las que necesitan Valhalla se saltan solas).
- Node: `animacion` 6, `archivo` 2, `ejes` 5, `paneles` 2, `pasos` 6, `tipos` 5, `valores` 4. En total, **30 en verde**.
- **Recorrido en modo demo:** cargar ejemplo → ejecutar → Resultados con la gráfica nueva → «Ver desde 0» → PNG (1321 × 894). Todo bien.
- **Recorrido en modo real**, con Valhalla, desde una sesión limpia: «Cargar ejemplo» (46 puntos) → ejecutar 200 × 500 → `con_solucion` (2 de 5 camiones). En Resultados, el eje queda acercado de 0.42 a 0.53, con la nota. «Ver desde 0» pone `aria-pressed="true"`, oculta la nota, cambia el eje a 0–0.6 y queda en la sesión. PNG de 1321 × 894. Captura: `t05-grafica-modo-real.jpg`.
- Al terminar apagué la API (puertos 8011 y 8012) y Valhalla (`docker compose … down`). No queda ningún contenedor ni servidor.

---

## Ronda 1 (2026-11-30) · La gráfica vuelve al tamaño de Figma y respira

**Estado:** hecha (copia principal, rama `development`). Sin push. Medido en modo demo y en modo real con Valhalla.

### Resumen

1. **R0 · Tamaño.** La tarjeta mide lo mismo que en Figma: **440 × 203** en Resultados (nodo `5:913`) y **560 × 268** en vivo (nodo `29:964`). Leí las medidas con el MCP de Figma. El lienzo ocupa lo que sobra (`flex: 1`); ya no tiene un alto fijo de 230/260 px.
2. **R0 · Posición.** A 1440×900 queda en x 980 (Resultados) y x 860 (vivo), igual que en Figma. A 20 px del borde derecho; abajo, a 20 px en Resultados y a 10 px en vivo.
3. **R0 · Botón.** «Ver desde 0» / «Ver acercado» es un botón de texto de 12 px. En Resultados va en el pie, a la derecha («500 generaciones · Eje acercado … mejor 0.521 | Ver desde 0»). En vivo va en la cabecera, entre el título y la leyenda. No agranda ni la cabecera (18 / 20 px) ni el pie (16 px).
4. **R0 · Ejes.** Quité el título «Generación». «Aptitud» queda en una línea; «más alto es mejor» pasa al `aria-label` y al `title` del lienzo. El eje y tiene **3 marcas** (abajo, en medio y arriba).
5. **R0 · Área de curvas:** **104 px** en Resultados (meta ≥ 100) y **145 px** en vivo (meta ≥ 140), medida con `chart.chartArea`.
6. **R1 · Eje en vivo.** En vivo también va acercado. El rango solo se amplía y no cambia si la generación nueva cabe en él. Al llegar al 10 % de `total` se recalcula **una vez** sin las primeras generaciones. Es la función pura `ampliarRango` en `ejes.js`, con 3 pruebas nuevas.
7. **R1 · Conteo.** En una corrida real de 500 generaciones, el rango cambió **3 veces**: en la generación 1, en la 51 (el cruce del 10 %) y en la 54. En la de 900 también fueron 3 (generaciones 1, 91 y 92).
8. **R1 · Margen y halo.** El margen de `rangoEjeY` sube del 5 % al **12 %**. Mejor y Promedio llevan un **halo blanco** 2 px más ancho debajo, sin leyenda, sin cuadro y sin entrar en el PNG. `layout.padding` es de 8 px arriba y 6 px a la derecha.
9. **Mismo estado:** `estado.ejeDesdeCero` vale para las dos gráficas (función `enlazarBotonEje`). Por defecto, acercado.
10. **Pruebas:** `pytest` **149 en verde** (con Valhalla); Node 7 archivos, **34 en verde** (`ejes` pasó de 5 a 9). Apagué la API.

### R1.6 · Separación entre líneas al final de una corrida real de 900 generaciones

Modo real, población 200, 900 generaciones, demo de 46 puntos. La última generación es mejor 0.5232, promedio 0.5207 y peor 0.4603. Medí la diferencia en y de los últimos puntos dibujados, en px de pantalla.

| Gráfica | Eje | Área de curvas | Mejor ↔ Promedio | Promedio ↔ Peor |
|---|---|---|---|---|
| En vivo, **antes** de la ronda (lienzo 260 px, eje 0–0.6) | 0–0.6 | 208 px | **0.9 px** | **20.9 px** |
| En vivo, **después**, acercado (rango con el que terminó la corrida) | 0.43–0.54 | 145 px | **3.3 px** | **79.6 px** |
| En vivo, después, «desde 0» | 0–0.6 | 145 px | 0.6 px | 14.6 px |
| Resultados, después, acercado | 0.42–0.54 | 104 px | 2.2 px | 52.5 px |
| Resultados, después, «desde 0» | 0–0.6 | 104 px | 0.4 px | 10.5 px |

Con el eje acercado, Promedio y Peor se separan **unas 4 veces más** que antes, aunque el área de curvas es más baja. Mejor y Promedio siguen casi encimadas (3 px): la población convergió y valen casi lo mismo (0.0025 de diferencia). Es la verdad de los datos (R1.6). El halo blanco deja ver un hueco entre las dos. El «antes» lo medí con el código de `4906b57` y la misma evolución. El «después en vivo» lo calculé con el rango que registró la corrida (0.43–0.54) y el área medida (145 px). Al volver a montar la vista con todos los datos, el rango sale 0.42–0.54 y da 3.0 / 73.2 px.

### R1.7 · Comprobación

- **50 / 500 / 900 generaciones**, en vivo y en Resultados, acercado y desde 0: el eje acercado da 0.39–0.54 con 50 generaciones y 0.42–0.54 con 500 y con 900. Desde 0 siempre da 0–0.6, con marcas 0.0 / 0.3 / 0.6. El botón cambia su texto y la nota aparece y desaparece. El área de curvas no cambia (104 / 145 px).
- **Solapamientos.** A 1280×720 y 1440×900, con los paneles en 320 y en 560 px, la tarjeta no choca con los paneles, el zoom, la leyenda del mapa, la atribución de Esri, la barra ni la indicación. Lo comprobé con la intersección de rectángulos, en vivo y en Resultados.
- **PNG descargado:** 1326 × 591 px. El título dice «Evolución de aptitud · Eje acercado». La leyenda tiene solo Mejor, Promedio y Peor, con trazos y sin halos. Se ve el hueco blanco entre Mejor y Promedio.
- **`prefers-reduced-motion`:** no agregué movimiento. La gráfica sigue con `animation: false`. La entrada de la tarjeta usa `entrar-panel`, que `componentes.css` ya apaga. No lo emulé en el navegador: lo revisé en el código.
- **El eje no brinca:** ver el conteo del punto 7. Fuera de esos 3 cambios, las marcas no se mueven mientras llegan los eventos.
- Capturas (no versionadas) en `ai/handoff/capturas/`: `t05-ronda1-vivo-900-real.jpg`, `t05-ronda1-vivo-900-real-grafica.png`, `t05-ronda1-resultados-demo-500.png`, `t05-ronda1-resultados-1440-desde0-real.jpg`, `t05-ronda1-png-descargado.jpg`. Salen a la escala del panel del navegador (800 px de ancho).

### Commits de la ronda

| Commit | Qué |
|---|---|
| `304aedd` | fix(interfaz): la tarjeta de la gráfica de aptitud vuelve al tamaño de Figma |
| `565310d` | fix(interfaz): gráfica de aptitud con eje acercado también en vivo, más margen y bordes entre líneas |
| (este) | docs(handoff): reporte de la ronda 1 de la tarea 05 |

### Diferencias con Figma de esta ronda (para el chat de diseño)

1. **Halo:** Mejor y Promedio llevan un borde blanco de 1 px por lado (una línea blanca 2 px más ancha debajo de cada una). Peor no lleva halo.
2. **Margen del eje:** el eje acercado deja un 12 % del rango arriba y abajo. Figma no tiene eje acercado: sus marcas son 0.0 / 0.3 / 0.6 en Resultados y 0.0 / 0.2 / 0.4 / 0.6 en vivo.
3. **Marcas del eje y:** 3 en las dos gráficas (en vivo, Figma tiene 4). Acercado van con 2 decimales (por ejemplo 0.42 / 0.48 / 0.54); desde 0, con 1 (0.0 / 0.3 / 0.6).
4. **Botón y nota también en vivo:** «Ver desde 0» / «Ver acercado» (botón de texto de 12 px, subrayado) va en la cabecera en vivo y en el pie de Resultados. La nota «· Eje acercado» va en el pie de las dos.
5. **Títulos de los ejes:** no hay título en el eje x. El eje y dice «Aptitud» en una línea (Figma no tiene títulos de ejes).
6. **Pie en Resultados:** Figma pone «500 generaciones» como última marca del eje x y no tiene pie. Aquí hay un pie de 16 px: «500 generaciones · Eje acercado» a la izquierda y «mejor 0.521» y el botón «Ver desde 0» a la derecha. Las marcas del eje x son 0 / 250 / 500.
7. **Huecos en Resultados:** 4 px entre la cabecera, el lienzo y el pie (Figma: 12 px). Sin ese ajuste el área de curvas no llegaba a 100 px.
8. **Grosores:** los de la Parte A (3 / 2.25 / 1.5 px; Figma tiene líneas más finas).

### Dudas de la ronda

1. **Un solo «salto» al 10 %.** Antes del 10 % de `total`, el eje usa todo lo visto, incluidas las primeras generaciones, que son muy malas. Al cruzar el 10 % se recalcula una vez sin ellas, y el eje se encoge. Es la única vez que se encoge: si nunca se encogiera, las primeras generaciones fijarían el mínimo para siempre y el eje acercado no serviría. Cuenta como 1 de los 3 cambios.
2. **Sin `aria-pressed`.** Como el texto del botón cambia («Ver desde 0» ↔ «Ver acercado»), el texto ya dice el estado. Dejar `aria-pressed` haría que un lector de pantalla anunciara el estado dos veces. Por eso quité también el fondo lima de «presionado» en este botón. El área táctil es de unos 32 px de alto (WCAG 2.2 pide 24 px en web).
3. **El reparto de los dos commits no es limpio.** Los cambios de R0.3 y R0.4 en `graficas.js` (botón, títulos de ejes y 3 marcas) entraron en el commit de R1, porque comparten código con el eje en vivo y separarlos dejaba un commit que no funcionaba. El commit de R0 tiene solo el CSS.
4. **`.boton--chico`:** la Parte A había redefinido esta clase en `vistas.css`, y eso también cambió los botones chicos de Flota y Resultados. La dejé igual para no cambiar esos botones en esta ronda.
5. **Valhalla ya estaba encendido** cuando empecé (yo no lo arranqué), así que lo dejé como estaba. Si no lo necesitas: `docker compose -f valhalla/docker-compose.yml down`.

### Skills de la ronda

- `/ponytail` (full): en toda la ronda.
- `/figma-design-to-code`: sí, con el MCP de Figma (`get_design_context` de `5:913` y `29:964`), solo para leer medidas. No modifiqué el archivo de Figma.
- `/ui-ux-pro-max`: sí. Consulté el área táctil de un botón de texto (en web, 24 px).
- `/impeccable`: sí (`context` y la revisión de la tarjeta). Modo «Operate». Contraste, foco y subrayado están bien, y la nota «Eje acercado» cumple el principio de honestidad con los datos. Sin cambios extra.
- `/animate`: sí. La conclusión fue no animar el cambio de eje: es una gráfica de datos que se está leyendo.
- `/improve-animations`: sí. La entrada de la tarjeta (200 ms, curva de salida, solo `transform`/`opacity`, con `prefers-reduced-motion`) ya está bien. Sin hallazgos.
- `/figma-code-connect`: no se intentó (la tarea lo excluye).

---

## Ronda 2 (2026-11-30) · Trazos iguales a Figma

**Estado:** hecha (copia principal, rama `development`). Sin push. **REQUIERE REVISIÓN HUMANA** (corridas con Docker/Valhalla).

### Resumen

1. **R2.1 · Trazos.** Mejor 2.5 px `#0f0f0f`, unión y extremos redondeados. Promedio 1.5 px `#6b6b6b` (token `--ruta-gris`). Peor 1.5 px `#808080` `[3, 2]` en vivo y en Resultados. La leyenda (HTML y PNG) usa lo mismo.
2. **R2.2 · Quiebre.** La hipótesis se cumple: la Mejor sube a saltos (primeros valores abajo). Con unión redondeada y curva monótona ya no sobresalen puntas.
3. **R2.3 · Curvas.** `cubicInterpolationMode: "monotone"` en las tres. No vi artefactos con `lttb`, ni picos inventados.
4. **Fallo corregido.** Con más de 150 generaciones, el cuadro del cursor mezclaba generaciones: `lttb` elige puntos distintos en cada línea y el cuadro los juntaba por posición. Ahora los tres valores salen de `evolucion` en la generación del título. Comprobado en los 150 puntos de una corrida de 300: 0 diferencias.
5. **R2.4 · Textura gris.** Con solo el halo de la Mejor, el Promedio seguía saliendo cortado. **Quité los dos halos.** A 100 % y 200 % no se ve gris dentro ni encima del trazo negro.
6. **R2.5 · Datos.** Todas las corridas cumplen `peor ≤ promedio ≤ mejor` y `mejor` nunca baja. Prueba nueva en `test_genetico.py`.
7. **Pruebas:** `pytest` **150 en verde** (con Valhalla); Node 34 en verde. API y Valhalla apagados.

### R2.2 · Primeros 15 valores de `mejor` (real, demo de 46 puntos, 200 × 300)

| Semilla | Generaciones 1 a 15 |
|---|---|
| 1 | 0.5109, 0.5109, 0.5151, 0.5181, 0.5214, 0.523, 0.523, 0.523, 0.5231, 0.5231, 0.5231, 0.5231, 0.5231, 0.5231, 0.5231 |
| 2 | 0.5115, 0.5149, 0.5191, 0.5193, 0.5204, 0.5204, 0.5204, 0.5204, 0.5205, 0.5205, 0.5206, 0.5206, 0.5206, 0.5206, 0.5206 |
| 3 | 0.5049, 0.5077, 0.5141, 0.5141, 0.5173, 0.5184, 0.5189, 0.5204, 0.5204, 0.5212, 0.5212, 0.5219, 0.5229, 0.5231, 0.5231 |

### R2.5 · Datos comprobados (cada generación)

| Fuente | Orden roto | `mejor` baja |
|---|---|---|
| Real 200 × 300, semillas 1, 2, 3 | 0 | 0 |
| Real 200 × 900, semillas 1, 2, 3 | 0 | 0 |
| Real 100 × 150 con cierre de 14:00 a 09:00 (8 horarios, semilla 1) | 0 | 0 |
| `datos/ejemplo_resultado.json` (500) | 0 | 0 |

### R2.6 · Separación entre líneas al final (900 generaciones reales)

Distancia entre centros, en px. Con los grosores nuevos, el hueco visible entre Mejor y Promedio es la distancia menos 2 px.

| Gráfica | Eje | Área de curvas | Mejor ↔ Promedio | Promedio ↔ Peor |
|---|---|---|---|---|
| En vivo, acercado | 0.43–0.54 | 145 px | 2.4 | 77.5 |
| En vivo, desde 0 | 0–0.6 | 145 px | 0.4 | 14.2 |
| Resultados, acercado | 0.42–0.54 | 104 px | 2.4 | 55.6 |
| Resultados, desde 0 | 0–0.6 | 104 px | 0.5 | 11.1 |

Las dos tablas «en vivo» y «Resultados» son de corridas distintas (la interfaz no fija semilla). La tarjeta no cambió: 440 × 203 y 560 × 268.

### Cómo se comprobó

- Resultados con corridas reales de 50, 300 y 900 generaciones.
- En vivo: vi una corrida real de 900 mientras llegaba. Para medir 50, 300 y 900 acercado y desde 0, volví a pasar datos reales generación por generación a la gráfica en vivo.
- PNG de 1327 × 592 con la leyenda nueva. Lo leí del lienzo que genera el botón; no guardé el archivo descargado.
- No agregué movimiento; `prefers-reduced-motion` no cambia.
- Capturas (no versionadas): `t05-ronda2-antes-zoom.jpg`, `t05-ronda2-despues-zoom.jpg`, `t05-ronda2-despues-zoom-con-halo-mejor.jpg`, `t05-ronda2-despues-vivo-900.jpg`, `t05-ronda2-despues-png-900.jpg`. Las de zoom son el lienzo dibujado a escala 1 y 2.

### Commits

| Commit | Qué |
|---|---|
| `c1b2453` | fix(interfaz): trazos de la gráfica de aptitud iguales a Figma |
| `b1efe3e` | test(motor): la evolución cumple peor ≤ promedio ≤ mejor |
| (este) | docs(handoff): reporte de la ronda 2 de la tarea 05 |

### Diferencias con Figma

1. **Peor en Resultados:** `#808080` `[3, 2]`. Figma usa `#9a9a9a` `[4, 4]`, que no llega a 3:1 de contraste.
2. **Halos:** se quitaron; ya no hay diferencia en eso.
3. **Muestras de la leyenda:** miden 18 px de ancho; en Figma, 16 px (venía de antes, no lo cambié).
4. Siguen las de la Ronda 1 sobre eje acercado, marcas, botón, nota, pie y huecos.

### Dudas

1. **Las dos reglas no están garantizadas por el motor.** `mejor` es la mejor según la regla de factibilidad y `promedio` incluye las inválidas con su aptitud penalizada. En teoría, una inválida puede tener más aptitud que la mejor válida, y `mejor` podría bajar cuando aparece la primera válida. No pasó en ninguna corrida. La prueba solo cubre el escenario de ejemplo.
2. **Puntos del cursor.** Con más de 150 generaciones, el cuadro ya muestra los datos correctos, pero el puntito sobre Promedio y Peor puede quedar unas generaciones al lado. Solo se pueden consultar las generaciones dibujadas (como antes).

### Skills de la ronda

- `/ponytail` (full), `/figma-design-to-code` (leí `29:964`; no modifiqué Figma), `/ui-ux-pro-max` (guía de líneas múltiples: distinguir por trazo y no solo por tono), `/impeccable`, `/animate` y `/improve-animations`: sin cambios extra; no hay movimiento nuevo. Las invoqué después de cambiar el código, antes de los commits.
- `/figma-code-connect`: no se intentó (la tarea lo excluye).
