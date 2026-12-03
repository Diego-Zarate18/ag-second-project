# Reporte · Tarea 07 · Medir por qué las tres mejores soluciones se parecen

**Estado:** hecha. Rama `development` (se fusionó `origin/main` antes de empezar), sin push. Nada del motor, la API ni la interfaz cambió.

**Escenario usado:** `datos/siruga-escenario-2026-12-03.json` (el que el usuario guardó: 42 puntos, 25,910 kg, 12 camiones, 200 × 600, cruza 0.85, mutación 0.20). **No existía `escenario_usuario_42.json`**; usé este por ser evidentemente el mismo caso (la semilla 1 da 0.5201, igual que la corrida del usuario). Está sin versionar y no lo edité ni lo agregué a un commit. Matrices reales de Valhalla (válido en `motor.validar`).

## Resumen
1. **H1 confirmada:** 81 de 145 candidatas del archivo mueven 1 solo punto frente a la mejor; solo 3 mueven 10 o más.
2. **H2 confirmada con matices:** archivo 300 con mínimo 8 o 10 da siempre 3 soluciones, 8 o más puntos entre pares, sin cambiar la Solución 1. Con archivo 30 o 100 no alcanza.
3. Costo de esas opciones: pérdida de aptitud media 0.42–0.64 %, máxima 1.31–1.41 %. **REQUIERE REVISIÓN HUMANA.**
4. **H3 descartada:** las 5 semillas llegan al mismo plan (0 a 4 puntos de diferencia, 6 camiones, mismo tiempo y distancia).
5. **H4 en parte:** la población baja a 1–2 repartos hacia la generación 50. Sin siembra heurística pasa igual (solo unas generaciones después), así que no es la causa. Poda y torneo: no concluyente (no se probaron, como pedía la tarea).
6. Nuevo `--archivo N` en `medir_parecido.py` y nuevo `scripts/medir_diversidad.py` (todo en memoria, con restauración).
7. Tiempo por corrida 30–57 s, sin relación con el tamaño del archivo. Total de corridas: 10.7 min (A–C) + 6.0 min (D), con 5 semillas.
8. Sección 2 de `docs/diversidad-de-soluciones.md` llena, con «Opciones con los datos» sin elegir ninguna. Medición completa en `ai/handoff/historial/medicion-07.md`.
9. `pytest`: 148 pasadas, 4 saltadas (Valhalla apagado); todos los `*.test.mjs` en verde. `git diff --stat -- backend datos/demo_suchiapa.json datos/ejemplo_*` vacío.
10. Valhalla apagado (`docker compose down`); no quedan servidores.

## Por parte
| Parte | Resultado |
|---|---|
| A | Archivo 30: 30 repartos distintos en las 5 semillas; mediana de movidos 1 o 3; máx. 6–11. Las 3 elegidas mueven 3–11 entre sí (casi siempre 4), pérdida ≤ 0.13 %. |
| B | Cuadrícula 3 × 5 × 5 semillas. Cumplen (3 soluciones siempre, pérdida ≤ 2 %, ≥ 8 movidos): **300 + 8** y **300 + 10**. La Solución 1 igual en las 75 filas. |
| C | Mismo plan en las 5 semillas; cambia solo el costo (25,227–26,933 MXN) y la aptitud (0.5178–0.5222). |
| D | Repartos distintos (media): 199 → 85 → 2 → 1 con 20 % de siembra; 200 → 134 → 5 → 1 con 0 %. Solución 1 con 0 %: 0.5188 media (con 20 %: 0.5197). |

## Opciones medidas (sin elegir) — REQUIERE REVISIÓN HUMANA
| Opción | Soluciones | Pérdida media; máx. | Movidos (media) | ¿Cambia S1? | Tiempo |
|---|---|---|---|---|---|
| A. Archivo 300, mínimo 8 | 3 en 5/5 | 0.42 %; 1.31 % | 10.1 | No | sin diferencia |
| B. Archivo 300, mínimo 10 | 3 en 5/5 | 0.64 %; 1.41 % | 11.8 | No | sin diferencia |
| C. Mínimo 5, archivo 30 | 3 en 5/5 | 0.11 %; 0.17 % | 6.9 | No | ninguno |

## Dudas
1. Escenario: usé `siruga-escenario-2026-12-03.json` en vez de `escenario_usuario_42.json` (no existe). Si se quiere el nombre pedido, es copiarlo; los resultados no cambian.
2. Tiempo y distancia totales son idénticos en las 5 semillas (2,506.94 min; 710.97 km) y solo varía el costo: el plan está muy fijado. Si se quieren alternativas reales, los datos sugieren probar (en otra tarea) poda por reparto o torneo menor, no más siembra.
3. Los comandos de Git avisaban CRLF/LF en `medir_parecido.py`; lo dejé en LF como estaba.
4. Los commits no llevan coautor (CLAUDE.md lo prohíbe).

## Commits (sin push)
`feat(scripts): medir el archivo y la diversidad de las soluciones` · `docs(diversidad): medición de por qué las soluciones se parecen` · `docs(handoff): reporte tarea 07`.
