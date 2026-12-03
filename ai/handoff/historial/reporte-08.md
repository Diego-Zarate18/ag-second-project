# Reporte · Tarea 08 · Tres soluciones distintas

**Estado:** hecha · 2026-12-02 · rama `development` (sin push)

## Resumen
1. Archivo de candidatas 30 → 300 y mínimo de puntos movidos proporcional: `min_puntos_movidos(n) = max(3, round(0.2 × n))`. **REQUIERE REVISIÓN HUMANA**
2. `motor.ejecutar` llama a `min_puntos_movidos` con el número de puntos del escenario; la búsqueda no se tocó.
3. Escenario del usuario (42 puntos, mínimo 8), semillas 1 a 5: siempre salen 3 soluciones.
4. Pérdida de la 2 y la 3: media 0.42 %, máx. 1.31 %. Puntos movidos entre pares: media 10.1, mín. 8 (antes 4.8 y 3).
5. Las 5 semillas coinciden **cifra por cifra** con la fila «archivo 300, mínimo 8» de `medicion-07.md`.
6. La Solución 1 es idéntica en las 5 semillas (aptitud, totales y reparto) con archivo 30 y con archivo 300.
7. Tiempo: 43.5 s (archivo 30) → 44.7 s (archivo 300), +2.8 %, por debajo del 10 %. No se aplicó ninguna mejora.
8. Demo (46 puntos, mínimo 9) y ejemplo (34 puntos, mínimo 7): 3 soluciones en las 5 semillas, pérdida máxima 1.49 % y 1.32 %.
9. En la app (modo real), las tres soluciones se ven distintas en el mapa; capturas en `ai/handoff/capturas/t08-*.jpg`.
10. `pytest`: 159 pasan con Valhalla; los 9 `*.test.mjs` pasan; `frontend` sin cambios; Valhalla y servidores apagados.

## Tabla por parte

| Parte | Qué se hizo | Resultado |
|---|---|---|
| A · Cambio | `parametros.py`: `TAMANO_ARCHIVO_CANDIDATAS = 300`, `PROPORCION_MIN_PUNTOS_MOVIDOS = 0.2`, `MIN_PUNTOS_MOVIDOS_PISO = 3` y `min_puntos_movidos`. `motor.py` la llama. Se quitó `MIN_PUNTOS_MOVIDOS` de las pruebas, los scripts y sus textos. Pruebas nuevas: la función con 5, 10, 15, 34, 42, 46 y 100 puntos (3, 3, 3, 7, 8, 9, 20); que las elegidas respetan el mínimo calculado; y que `ejecutar` pasa 7 con el ejemplo de 34 puntos. | Commit `ffee085`. **REQUIERE REVISIÓN HUMANA** (constantes y regla del 20 %) |
| B · Velocidad | Archivo 30 y 300 intercalados por semilla, mismas semillas | 43.5 s → 44.7 s (+2.8 %); por semilla, de −10 % a +19 % (ruido) |
| C · Datos reales | Escenario versionado con su línea en `datos/README.md` (commit `0ce5d1b`); medición con matrices de Valhalla | Ver la tabla «Después»; coincide con la Tarea 07 |
| D · Documento | Sección 3 de `docs/diversidad-de-soluciones.md` | Commit `1d0db94` |

## Antes y después (escenario del usuario, semillas 1 a 5, 200 × 600)

| | Soluciones | Pérdida (media; máx.) | Movidos entre pares (media; mín.) | Tramos compartidos (media) |
|---|---|---|---|---|
| Antes (archivo 30, mínimo 3) | 3 en las 5 | 0.08 %; 0.13 % | 4.8; 3 | 34/48 (71 %) |
| Después (archivo 300, mínimo 8) | 3 en las 5 | 0.42 %; 1.31 % | 10.1; 8 | 21/48 (44 %) |

Por semilla, el después:

| Semilla | Aptitudes | Pérdida % (2, 3) | Movidos (1–2/1–3/2–3) | Tramos compartidos | Camiones | ¿Igual a la Tarea 07? |
|---|---|---|---|---|---|---|
| 1 | 0.5201 / 0.5195 / 0.5183 | 0.12 / 0.35 | 8 / 9 / 10 | 26 / 22 / 23 de 48 | 6 / 6 / 6 | sí |
| 2 | 0.5201 / 0.5194 / 0.5166 | 0.13 / 0.67 | 11 / 8 / 13 | 18 / 26 / 26 | 6 / 6 / 6 | sí |
| 3 | 0.5181 / 0.5171 / 0.5168 | 0.19 / 0.25 | 10 / 11 / 17 | 30 / 18 / 26 | 6 / 6 / 6 | sí |
| 4 | 0.5178 / 0.5145 / 0.5110 | 0.64 / 1.31 | 8 / 12 / 8 | 12 / 11 / 15 | 6 / 6 / 6 | sí |
| 5 | 0.5222 / 0.5213 / 0.5203 | 0.17 / 0.36 | 8 / 9 / 9 | 22 / 13 / 30 | 6 / 6 / 6 | sí |

Otros escenarios (no se calibró nada):

| Escenario | Mínimo | Soluciones | Pérdida (media; máx.) | Movidos (media; mín.) | Tiempo por corrida |
|---|---|---|---|---|---|
| `demo_suchiapa.json` (46) | 9 | 3 en las 5 | 0.71 %; 1.49 % | 15.4; 9 | 15.6 s |
| `ejemplo_escenario.json` (34, matrices de ejemplo) | 7 | 3 en las 5 | 0.56 %; 1.32 % | 10.7; 7 | 11.3 s |

## La Solución 1 no cambió
En cada semilla, la Solución 1 con archivo 300 se comparó con la de archivo 30 (el «antes»): son iguales la aptitud, los totales y la lista de puntos por camión. Aptitudes: 0.5201, 0.5201, 0.5181, 0.5178 y 0.5222, las mismas de la Tarea 07.

## Corrida en la app
`SIRUGA_MODO=real` con el escenario del usuario; la semilla la elige la app. Aptitudes: 0.518, 0.517 y 0.517, con 6 camiones en las tres. A simple vista las rutas son distintas: la Solución 2 usa V18 y V16 en lugar de V10 y V6, y la 3 cambia el norte (V10) y el centro (V17). Capturas: `t08-solucion1.jpg`, `t08-solucion2.jpg`, `t08-solucion3.jpg` y `t08-comparar.jpg`.

## Dudas
- **Redondeo en .5:** 0.2 × n solo daría .5 con n = 5k + 2.5, que no es entero, así que nunca pasa. Se dejó `round` tal cual, con un comentario en la función. La prueba con 5 a 100 puntos lo cubre.
- **Capturas en .jpg y no .png:** la herramienta del navegador guarda JPG y en el entorno no hay Pillow para convertirlas. No instalé nada.
- **El escenario se cargó en la app** inyectando el archivo en el `<input type=file>` desde la consola del navegador. El navegador integrado no tiene subida de archivos; el flujo que sigue es el mismo que con «Cargar».
- **Matrices:** se usaron las guardadas de la Tarea 07 y se comprobó que son iguales a las que da Valhalla hoy.
- El script de la medición quedó fuera del repo (en una carpeta temporal) y usa `correr` y `pares` de `scripts/medir_diversidad.py`. La salida está en `scripts/salida/medicion-08.md` (no se versiona).
- No hubo ninguna diferencia con la medición de la Tarea 07. **REQUIERE REVISIÓN HUMANA** (de todos modos, porque cambia constantes del motor).
