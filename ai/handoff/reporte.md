# Reporte · Tarea 10 · Cobertura del mapa y puntos identificables

**Estado:** hecha · 2026-12-02 · rama `development` (sin push)

## Resumen
1. El recorte de Valhalla ahora cubre la zona del escenario del usuario más 3 km, unida con la caja anterior: `-93.46,16.27,-92.86,16.77`. La caja vive en un solo archivo, `valhalla/caja.txt`, que leen `preparar.ps1` y la API. **REQUIERE REVISIÓN HUMANA**
2. Reconstrucción: los tiles tardaron 31.7 min y todo el proceso 34.5 min (más de los 30 min previstos). El recorte pasó de 2.4 a 6.3 MB y los tiles pesan 9.2 MB.
3. Los totales del escenario del usuario subieron (de 711 a 1,815 km en la solución 1) porque antes Valhalla movía los puntos de fuera del recorte a la calle más cercana dentro de él, hasta 17 km. Ahora cada punto queda en su calle real.
4. Depósito del usuario: antes las rutas salían de una calle a 7,442 m; ahora salen de una a 1,966 m, la misma que da `localizar`. Sigue lejos de una calle (ver Dudas).
5. La API bloquea el depósito y los puntos que estén fuera de la caja. Usa `punto_sin_conexion` con `detalle.fuera_del_mapa`. La interfaz los marca con un anillo y desactiva «Ejecutar». **REQUIERE REVISIÓN HUMANA**
6. La interfaz distingue dos casos: «fuera de Suchiapa (aviso)», que deja ejecutar, y «fuera del mapa de Valhalla (no se puede calcular)», que bloquea.
7. Cada parada a más de `DISTANCIA_ACCESO_MIN_M` (10 m) de su calle tiene un tramo punteado con el tooltip «Acceso sin calle: X m». El camión lo cruza dentro de su tiempo de servicio. Paradas con tramo: 41 antes y 40 después.
8. Al pasar el cursor o el foco por una tarjeta de camión o por su etiqueta V#, ese camión se resalta y los demás bajan a 20 % (150 ms; sin transición si se pide movimiento reducido).
9. Cada punto muestra su ID desde el zoom 12 y lleva el color de su camión. En la animación pasa de «pendiente» (solo contorno) a «atendido» (relleno), con un pulso de 200 ms. El tooltip incluye la hora de llegada.
10. `pytest`: 172 pasan. Node: 67 pasan en 12 archivos. La demo no cambió. Motor, `datos/` y contrato sin cambios. Servidor y Valhalla apagados.

## Tabla por parte

| Parte | Qué se hizo | Resultado |
|---|---|---|
| A · Caja de Valhalla | Nuevo `valhalla/caja.txt`. `preparar.ps1 -Caja` lo usa por defecto y lo reescribe al recortar. `README` con la caja nueva y la sección «Repetir o cambiar la caja». Tiles reconstruidos. | Commit `1c8cc15`. Antes y después en la tabla de abajo. **REQUIERE REVISIÓN HUMANA** |
| B · Bloqueo fuera de la caja | `valhalla.py`: `CAJA` (leída de `caja.txt`) y `fuera_del_mapa(escenario)`, donde el borde cuenta como dentro. `ejecuciones.py`: `problemas_previos` (reglas del motor + caja; solo en modo real). La usan `/api/validar` y `/api/ejecuciones`. Interfaz: anillo `.marcador--fuera-mapa`, dos bloques de aviso en Escenario y «Fuera del mapa de Valhalla» en la vista de errores. | Commit `0afccdf`. Pruebas: centro, esquinas, sur, este, depósito, lectura de la caja, API real que bloquea, demo que no revisa. Captura `t10-fuera-bloqueado.png`. **REQUIERE REVISIÓN HUMANA** |
| C · Acceso a cada parada | `animacion.js`: `accesosDeParadas` (usa el mismo vértice donde se detiene el camión) y `posicionConAcceso` con paradas: calle → marcador → calle en las fracciones de `ACCESO_PARADA_ANIMACION` (0.2) del servicio. `mapa.js` dibuja un tramo por parada. Leyenda «Acceso sin calle». | Commit `58f955a`. 41 paradas con tramo antes de A (máx. P22 17,332 m) y 40 después (máx. P27 3,090 m). Pruebas en `pruebas/paradas.test.mjs`. |
| D · Resalte por camión | Clases `capa-camion camion-i` en rutas, tramos, etiquetas y puntos. `resaltarCamion(i)` con `.mapa--resaltando`. Tarjetas con `tabindex="0"`; etiqueta V# con teclado; anillos de foco. | Commit `58f955a`. Captura `t10-resalte.png`. Con 9+ camiones no se agregan colores: lo identifican la etiqueta V#, el resalte y el tooltip. |
| E · ID y color en cada punto | `ZOOM_ETIQUETAS = 12`; ID en Geist Mono de 11 px con halo claro. Los puntos usan el relleno y el borde del estilo de su camión. Estados `pendiente` → `atendido` con el pulso `::after` (200 ms, `--curva-salida`); «Repetir recorrido» los reinicia. Tooltip «V# · parada k de n · llega HH:MM». Los puntos sin camión dicen «sin atender». Función pura `paradasAtendidas`. | Commit `3badec6`. Capturas `t10-solucion-1/2/3.png` y `t10-recorrido-mitad.png`. Escenario usa el mismo marcador; Comparar no tiene marcadores. |
| F · Comprobación | Modo real con el escenario del usuario (3 soluciones), demo, pruebas y limpieza. | 6 capturas en `ai/handoff/capturas/` (carpeta sin versionar). Diff vacío en `backend/siruga/genetico`, `datos/`, `ai/contrato.md` y el grafo. |

## Antes y después (escenario del usuario, semilla 1)

| | Antes (tiles viejos) | Después (tiles nuevos) |
|---|---|---|
| Soluciones factibles | 3 | 1 (sin semilla, en el navegador: 3) |
| Solución 1: tiempo | 2,506.94 min | 4,938.8 min |
| Solución 1: costo | $26,060.68 | $58,782.46 |
| Solución 1: distancia | 710.97 km | 1,814.73 km |
| Camiones usados | 6 de 12 | 11 de 12 |
| Depósito → calle (`localizar`) | 1,966 m | 1,966 m |
| Depósito → inicio de la ruta (geometría) | 7,442 m | 1,966 m |
| Paradas con tramo de acceso (>10 m) | 41 | 40 |
| Matriz / motor | 1.9 s / 51.9 s | 6.3 s / 104 s |

Soluciones 2 y 3 antes: 2,498.49 min, $26,131.75, 716.36 km y 2,530.24 min, $26,423.81, 711.05 km. En el navegador, sin semilla, la solución 1 dio 82 h 11 min, $59,293, 1,816.0 km y 11 de 12 camiones.

**Reconstrucción:** tiles en 31.7 min, total 34.5 min. Fue lenta por la escritura en el disco montado de Windows. Recorte de 2.4 MB → 6.3 MB; `valhalla_tiles` 9.2 MB + `.tar` 9.2 MB; `custom_files` de 137 MB → 152 MB. `max_matrix_location_pairs` sigue en 10000.

**Demo:** las matrices de la demo con los tiles nuevos son idénticas a las guardadas (`scripts/salida/matrices_demo_suchiapa_e7b44b6c.json`: 0 de 2,209 celdas distintas), así que sus resultados no cambian. En modo demo no se dibujan tramos de acceso.

## Umbrales y regla de bloqueo · **REQUIERE REVISIÓN HUMANA**
- Caja: `-93.46,16.27,-92.86,16.77` (oeste, sur, este, norte), en `valhalla/caja.txt`.
- Bloqueo: una ubicación cuyo valor sea menor que el límite sur u oeste, o mayor que el límite norte o este, no se calcula. El borde cuenta como dentro. Solo se aplica en modo real.
- `DISTANCIA_ACCESO_MIN_M = 10` (de la Tarea 09), `ACCESO_PARADA_ANIMACION = 0.2`, `ZOOM_ETIQUETAS = 12`.

## Diferencias con Figma (nodo 5:450)
- Figma no muestra IDs junto a los puntos; aquí se agregan porque la tarea lo pide.
- Figma no tiene estados «pendiente» ni «atendido», ni un resalte por camión.
- Los tramos de acceso por parada usan el estilo punteado del acceso al depósito (Tarea 09).
- El tooltip sigue la forma de Figma («V3 · llega 10:52») y agrega «parada k de n».
- `/figma-code-connect`: «No published components found»; no hay nada que conectar.

## Dudas
- El problema del depósito fuera de la caja usa `punto_sin_conexion` con `point_id: null`, porque los códigos del contrato son cerrados.
- El cruce del acceso de una parada ocurre dentro de su tiempo de servicio y no detiene el reloj (a diferencia del depósito). Así no se agregan minutos.
- Con la semilla 1 solo quedó 1 solución factible después de A; sin semilla salieron 3.
- Hay puntos a 2–3 km de la calle más cercana de OSM (P27 a 3,090 m). El depósito sigue a 1,966 m de una calle: conviene moverlo o revisar OSM en esa zona.
- `ZOOM_ETIQUETAS` quedó en 12 (no 13): en 13 el escenario del usuario no cabe en pantalla y no se verían los IDs. En las zonas densas algunos IDs se tocan con etiquetas V#.
- Revisión `/impeccable`:
  - El anillo naranja «fuera de Suchiapa» está en 32 de los 42 puntos del usuario y compite con el color del camión.
  - En los estilos claros (ruta blanca), «pendiente» y «atendido» se distinguen sobre todo por el borde.
  - El anillo «fuera del mapa» se distingue poco a tamaño normal; el mensaje del panel es el que avisa.
  - Solo son hallazgos; no se cambió el diseño.
- La API en modo demo no revisa la caja. En modo demo, el aviso «fuera de Suchiapa» menciona Valhalla.
- No se encontraron puntos sin atender en soluciones factibles; el tooltip «sin atender» solo se probó por construcción.
- Los commits 2 a 4 se armaron con versiones intermedias de los archivos que comparten (`mapa.js`, `vistas.css`, `config.js`, `animacion.js`). El árbol del commit 3 pasó las pruebas de Node por sí solo; el del commit 2 no se probó aparte.

## Skills
- `/ponytail` (full): todo el trabajo.
- `/figma-design-to-code`: lectura del nodo 5:450.
- `/animate`: pulso de 200 ms y resalte de 150 ms.
- `/ui-ux-pro-max`: el color no es la única señal, contraste y foco.
- `/improve-animations`: sin hallazgos.
- `/impeccable`: revisión breve (ver Dudas).
- `/figma-code-connect`: sin componentes publicados.
