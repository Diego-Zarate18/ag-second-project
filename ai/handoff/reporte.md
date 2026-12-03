# Reporte · Tarea 11 · Comparar las soluciones y calles visibles en el mapa

**Actualización 2026-12-03 (REVERTIDA el mismo día: las tres soluciones se parecían demasiado; el mínimo vuelve al 20 %, el grafo ya es correcto):** el usuario eligió bajar el mínimo de puntos movidos a 5 con 42 puntos. Se cambió `PROPORCION_MIN_PUNTOS_MOVIDOS` de 0.20 a 0.12 en `backend/siruga/genetico/parametros.py` (42 → 5; 34 → 4; 46 → 6) y su prueba. Con las semillas 1 a 5 del escenario del usuario ahora salen 2, 3, 3, 3 y 3 soluciones (antes 1, 3, 1, 2, 1); pérdida de aptitud máxima 0.26 %. Detalle en `docs/diversidad-de-soluciones.md` §4.1. El grafo (BC-R21) sigue diciendo 20 %: no se editó, **REQUIERE REVISIÓN HUMANA** para actualizarlo. Las frases de abajo sobre «el algoritmo no se tocó» describen el estado antes de esta decisión.

**Estado:** hecha · 2026-12-03 · rama `development` (sin push)

## Resumen
1. Se hizo `git merge origin/main` antes de empezar (un commit de fusión, sin conflictos).
2. **Parte A:** se reprodujo. Con el escenario del usuario y matrices nuevas de Valhalla, 10 corridas dieron 1 solución (4 veces), 2 (5 veces) y 3 (1 vez). El botón no se perdió: la interfaz lo ocultaba con menos de 2 soluciones. **REQUIERE REVISIÓN HUMANA** (causa de la solución única).
3. Causa: el archivo guarda 300 repartos factibles, pero todos están cerca de la mejor (máximo 6 a 10 puntos movidos, mediana 2 a 4) y el filtro de BC-R21 (mínimo 8) los descarta. Las matrices de antes de ampliar la zona sí daban 3 soluciones; por eso la Tarea 08 no lo vio.
4. No se cambió el algoritmo ni el umbral; las opciones quedaron en la sección 4 de `docs/diversidad-de-soluciones.md` y en «Dudas».
5. Arreglo de interfaz: «Comparar las soluciones» se ve siempre que haya resultado; con 1 solución está desactivado (`disabled` y `aria-disabled`) y dice «Solo se encontró 1 solución. Ejecuta de nuevo para obtener más.». Con 2 o 3 sigue como antes.
6. **Parte B:** `valhalla/calles.ps1` y `scripts/calles_suchiapa.py` generan `frontend/datos/calles_suchiapa.geojson`: 3,011 líneas, 12,226 vértices, **254 KB** (tope 1.5 MB). **REQUIERE REVISIÓN HUMANA** (lista de calles incluida: `motorway…service` y `_link`, sin `access`/`motor_vehicle`/`vehicle` = `no` o `private`).
7. Las calles se dibujan en canvas, desde el zoom 14, debajo de rutas y puntos y encima de la máscara, sin interacción. Hay un conmutador «Calles» en Escenario y en Resultados (activado).
8. `frontend/js/calles.js` calcula la distancia a la calle sin servidor (cuadrícula de 150 m). Al colocar, el cursor dice «a N m de la calle»; al arrastrar, el marcador también; la ventana del punto lo repite. Más de 100 m: anillo de aviso y línea en el panel. No bloquea. **REQUIERE REVISIÓN HUMANA** (umbral de 100 m).
9. Límite importante: el archivo cubre solo Suchiapa + 2 km. **La mitad del escenario del usuario (21 de 43 sitios, con el depósito) queda fuera**, y allí no se estima ni se avisa.
10. Pruebas: `pytest` 172 en verde, 74 pruebas de Node en verde. Servidores y Valhalla apagados. `git diff` vacío en `backend/siruga/genetico`, `datos/` y contrato.

## Por parte
| Parte | Qué se hizo | Estado |
|---|---|---|
| A1 | Reproducción con el escenario del usuario (ver tabla) | hecha |
| A2 | Causa y sección 4 de `docs/diversidad-de-soluciones.md` | hecha, sin tocar el motor |
| A3 | Botón siempre visible, desactivado con 1 solución; función pura `estadoComparar` con prueba (0, 1, 2, 3) | hecha |
| A4 | Con 3 soluciones abre Comparar y vuelve conservando la selección (probado en modo demo: elegida la 2, abrir y cerrar, sigue la 2) | hecha |
| B1 | Extracción con osmium en Docker y simplificación a ~5 m | hecha |
| B2 | Tamaño 254 KB | hecha |
| B3 | Capa de calles y conmutador | hecha |
| B4 | `calles.js` con índice de cuadrícula | hecha |
| B5 | Distancia en vivo, anillo y aviso en el panel. Al cargar un escenario también se revisan todos | hecha |
| B6 | «Ajustar a la calle» | **no hecha** (ver Dudas) |
| B7 | Pruebas de Node (`calles.test.mjs`, `comparar.test.mjs`) | hecha |
| B8 | Comparación con `localizar` (ver tabla) | hecha |
| C | Capturas, demo igual, pruebas, servidores apagados | hecha |

## Parte A · Soluciones por corrida
Escenario `datos/siruga-escenario-2026-12-03.json` (42 puntos, 12 camiones, 200 × 600, mínimo 8), matrices reales de la zona ampliada, archivo de 300. Hecho con `scripts/medir_zona.py`.

| Semilla | Candidatas | Movidos frente a la mejor (mediana; máx.) | Mueven ≥ 8 | **Soluciones** | Con mínimo 3 / 5 / 6 |
|---|---|---|---|---|---|
| 1 | 300 | 3; 6 | 0 | **1** | 3 / 2 / 2 |
| 2 | 300 | 4; 8 | 3 | **3** | 3 / 3 / 3 |
| 3 | 300 | 2; 7 | 0 | **1** | 3 / 3 / 2 |
| 4 | 300 | 3; 8 | 1 | **2** | 3 / 3 / 3 |
| 5 | 300 | 3; 7 | 0 | **1** | 3 / 3 / 3 |
| sin | 300 | 3; 7 | 0 | **1** | 3 / 3 / 3 |
| sin | 300 | 3; 10 | 17 | **2** | 3 / 3 / 3 |
| sin | 300 | 4; 9 | 2 | **2** | 3 / 3 / 3 |
| sin | 300 | 4; 9 | 11 | **2** | 3 / 3 / 3 |
| sin | 300 | 2; 8 | 2 | **2** | 3 / 3 / 3 |

Las matrices guardadas de antes de ampliar la zona quedaron en `scripts/salida/matrices_viejas_antes_de_ampliar.json` (no se versiona). Detalle y opciones en `docs/diversidad-de-soluciones.md`, sección 4.

## Parte B · Tamaño del GeoJSON
| Concepto | Valor |
|---|---|
| Vías de entrada (OSM) | 3,054 |
| Líneas / vértices finales | 3,011 / 12,226 (27,492 sin simplificar, 564 KB) |
| Archivo | **254 KB** (tope 1.5 MB) |
| Caja | −93.260, 16.477, −93.022, 16.713 (municipio + ~2 km) |
| Alternativa medida: toda la caja de Valhalla | 21,191 líneas, 75,562 vértices, **1,575 KB** a 5 m (pasa el tope); 1,318 KB a ~10 m |

## Parte B · Comparación con `localizar` (Valhalla)
Con `scripts/comparar_calles.py` sobre `/locate`. Solo se compara donde la función da una estimación (dentro de la caja y con la calle hallada más cerca que la orilla de la caja; fuera se devuelve «sin estimación»).

| Escenario | Sitios | Sin estimación | Comparados | Diferencia máxima | Media | En distinto lado de 100 m |
|---|---|---|---|---|---|---|
| Demo (`demo_suchiapa.json`) | 47 (con depósito) | 0 | 47 | 5 m (P22: 5 contra 0) | 1.3 m | **0** |
| Usuario (`siruga-escenario-2026-12-03.json`) | 43 (con depósito) | **25** | 18 | **954 m** (P10: 1,239 contra 285) | 149.9 m | **0** |

Las diferencias grandes (P10, P24, P32, P21) son calles que Valhalla usa y este archivo no tiene (por ejemplo `track`, caminos de terracería). En lo comparado la función siempre da lo mismo o más que Valhalla. Sin la regla de «la orilla de la caja», 7 sitios habrían quedado de lado distinto del umbral y habría mostrado distancias falsas de hasta 20 km.

## Diferencias con Figma
- Figma `26:98` es «02 · Flota y jornada» (no Escenario) y no tiene capa de calles ni conmutador; son elementos nuevos de esta tarea. No se encontró una pantalla de Escenario con leyenda: el conmutador «Calles» se puso en la barra de indicación de Escenario y en la leyenda de Resultados, con el estilo de las demás entradas. El anillo de aviso reutiliza el existente.
- No se leyó la pantalla Resultados `5:450` aparte: solo se cambió el pie del panel y la leyenda.

## Dudas / decisiones
1. **Causa de la solución única (REQUIERE REVISIÓN HUMANA).** Opciones en `docs/diversidad-de-soluciones.md` §4: bajar el mínimo al 12–14 % (5 o 6 con 42 puntos; con 5 salen 3 soluciones en 9 de 10 corridas), dejarlo como está, o diversificar la búsqueda (toca el algoritmo; no se hizo).
2. **Cobertura de calles.** La caja se tomó como lo pedía la tarea (municipio + 2 km), pero el escenario del usuario está sobre todo en Tuxtla y Chiapa de Corzo y 25 de 43 sitios quedan fuera o sin estimación. Cubrir toda la caja de Valhalla pesa 1,575 KB a 5 m (1,318 KB a ~10 m) y pasa el tope de 1.5 MB; no se hizo. Decide el usuario: subir el tope a ~1.6 MB, teselas por zona o dejarlo.
3. **«Ajustar a la calle» (B6):** no se hizo. Mover el punto al punto de la red más cercano ya tiene el cálculo (`distanciaACalle` devuelve la lat/lng), pero agregaría un botón y un cambio de coordenadas sin que lo pida el diseño; con la red incompleta (duda 2) ajustaría a veces a la calle equivocada.
4. **Lista de calles.** Valhalla también usa `track` y otros; este archivo no. Agregar `track` acercaría más la estimación a Valhalla (P10, P24) pero llenaría el mapa de caminos de terracería.
5. **Valor de 100 m:** `DISTANCIA_AVISO_PUNTO_M` (igual a la del depósito) en `frontend/config.js`.
6. **Conmutador en Resultados:** se dejó (activado por defecto): sirve para apagarlas si estorban a las rutas; las calles ya van debajo de ellas. Estado compartido entre vistas.
7. **Skills de la regla 8.** No se invocaron `/impeccable`, `/animate`, `/improve-animations` ni `/ui-ux-pro-max`: no hay animaciones nuevas ni rediseño. Sí se usó `/figma-design-to-code` (lectura de `26:98`) y se hizo a mano el criterio de diseño reutilizando tokens (`--tenue`, anillo `--aviso`). **`/figma-code-connect` no se aplicó**: el frontend es HTML/JS plano sin componentes mapeables.
8. El cursor con distancia solo aparece con el modo «Agregar punto» (o «Depósito» sin depósito) y sin ventana abierta. El arrastre con el ratón real no se probó en el navegador: se probó con eventos simulados (el tooltip «a 77 m de la calle» aparece), pero el fin del arrastre (`dragend`) no se pudo simular; el código es el mismo patrón que `moverPunto`.
9. Las capturas (`ai/handoff/capturas/t11-*.png`) están en `.gitignore`, no se versionan.

## Capturas
`ai/handoff/capturas/` (no versionadas): `t11-comparar-activo-3-soluciones`, `t11-comparar-desactivado-1-solucion`, `t11-escenario-calles-distancia-al-colocar`, `t11-escenario-punto-lejos-aviso`, `t11-resultados-calles-encendidas`, `t11-resultados-calles-apagadas`. El caso de 1 solución se capturó en modo demo recortando la lista a una solución (no es una corrida real).

## Skills y comprobaciones
- `/ponytail` (full). `/figma-design-to-code` usado; las demás de la regla 8 como se explica en la duda 7.
- `pytest`: 172 pasaron. `node --test frontend/pruebas/*.test.mjs`: 74 pasaron.
- `git diff` vacío en `backend/siruga/genetico`, `datos/` y `ai/contrato.md`. Servidor de pruebas, de la API y Valhalla (`docker compose down`) apagados.
- Archivos nuevos: `frontend/js/calles.js`, `frontend/datos/calles_suchiapa.geojson`, `valhalla/calles.ps1`, `scripts/calles_suchiapa.py`, `scripts/comparar_calles.py`, `scripts/medir_zona.py`, pruebas `calles.test.mjs` y `comparar.test.mjs`.
- No se pudo comprobar: el arrastre real con ratón (ver duda 8) y la animación de recorrido con calles encendidas en el escenario del usuario completo (su zona está sobre todo fuera de la caja de calles).
