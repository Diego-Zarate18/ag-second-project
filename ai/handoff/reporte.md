# Reporte · Tarea 12 · Medir por qué con más puntos las soluciones se parecen más

**Estado:** hecha · 2026-12-03 · rama `development` (sin push)

## Resumen
1. Solo se midió: el motor, el contrato, el grafo y `datos/` quedan intactos (diff vacío). Script nuevo: `scripts/medir_tamano.py`; cifras y análisis en `docs/diversidad-de-soluciones.md` §5.
2. Escenarios: el mayor del usuario tiene **49 puntos** (no 69). Con él y semilla fija se armaron 20, 30, 42 y 49 (muestras de esos puntos) y 55 y 69 (más puntos nuevos sobre calles). Se corrieron 10 semillas por tamaño, 200 × 600, matrices reales de Valhalla: 60 corridas, más 20 del 42 original para H4. Se repitieron las 80 y dieron lo mismo.
3. Hecho principal: **con 55 y 69 puntos salen 1.3 y 1.0 soluciones** (con 20 a 42 salen 3.0; con 49, 2.6). Las candidatas que mueven el mínimo del 20 % bajan de 48.7 % (20 puntos) a 0.0 % (69), y la mediana de puntos movidos se queda en 3.4 mientras n se triplica.
4. **H1 confirmada**, con matiz: lo que mejor lo explica no es n sino `n × (camiones − 1)` (ρ = −0.84 frente a −0.75 de n). Con archivo de 1000, con 69 puntos las soluciones suben de 1.0 a 2.3 y la Solución 1 no cambia.
5. **H2 descartada:** con más puntos la población converge **más tarde** (gen. 76 con 42 puntos, 161 con 69), y al final todas colapsan igual (1 a 3 repartos).
6. **H3 en parte:** con 69 puntos, mínimo 14 (el 20 %) → 1.0; mínimo 8 → 2.0; mínimo 5 → 3.0. Pero 5 de 69 es el 7 %, menos que el 12 % que el usuario ya rechazó.
7. **H4 confirmada:** los mismos 42 puntos dan 3.0 soluciones con las matrices viejas y 1.6 con las nuevas. La zona pesa tanto como el tamaño. Límite: 55 y 69 incluyen puntos generados.
8. Hallazgos nuevos: la forma canónica no ve el colapso (200 formas frente a 1–3 repartos) y las candidatas usan casi los mismos camiones que la mejor.
9. **Recomendación (REQUIERE REVISIÓN HUMANA): archivo de 1000** (una constante). 69 puntos: 1.0 → 2.3 soluciones; 42 de matrices nuevas: 1.6 → 3.0; sin cambio en la Solución 1 ni en el tiempo medible. Nichos (3.2 veces más lento, pérdida 2.27 %) y bajar el mínimo quedan como alternativas con sus cifras.
10. `pytest` 172 en verde con Valhalla encendido y 74 pruebas de Node en verde. Valhalla ya estaba encendido al empezar; **lo apagué**. Commits: `docs: soluciones con más puntos` y este reporte.

## Parte B · Tabla por tamaño (10 corridas cada uno, mínimo del motor = 20 %)
| Puntos | Camiones S1 | Espacio (puntos × cam.) | Soluciones (media; 0/1/2/3) | Con 12 % | Con 30 % | Candidatas | Mediana movidos | Mín./máx. | Vecinas ≤ 3 | Mueven ≥ mínimo | Gen. ≤ 2 repartos | Gen. 1 reparto | Tiempo (s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 20 | 2.0 | 40 | 3.0 (0/0/0/10) | 3.0 | 3.0 | 300 | 3.4 | 1/11 | 51 % | 48.7 % | nunca | nunca | 23 |
| 30 | 3.0 | 90 | 3.0 (0/0/0/10) | 3.0 | 2.9 | 300 | 4.6 | 1/18 | 39 % | 38.9 % | 78 (6/10) | 234 (2/10) | 37 |
| 42 | 4.0 | 168 | 3.0 (0/0/0/10) | 3.0 | 1.8 | 300 | 6.0 | 1/24 | 34 % | 29.2 % | 76 (10/10) | 114 (7/10) | 29 |
| 49 (el del usuario) | 4.0 | 196 | 2.6 (0/1/2/7) | 3.0 | 1.8 | 300 | 6.4 | 1/19 | 31 % | 23.8 % | 76 (9/10) | 112 (8/10) | 54 |
| 55 | 5.0 | 275 | 1.3 (0/7/3/0) | 2.8 | 1.0 | 300 | 3.4 | 1/14 | 56 % | 0.2 % | 109 (10/10) | 117 (8/10) | 39 |
| 69 | 6.0 | 414 | 1.0 (0/10/0/0) | 2.0 | 1.0 | 300 | 3.4 | 1/10 | 56 % | 0.0 % | 161 (8/10) | 208 (2/10) | 54 |

Histograma, diversidad por generación, distancias entre las elegidas, camiones y mínimos fijos (5, 8, 14): en el documento, §5.2. Tiempos con 8 procesos a la vez: orden de magnitud, no al segundo.

## Veredicto (REQUIERE REVISIÓN HUMANA)
| Hipótesis | Veredicto | Dato |
|---|---|---|
| H1 · Archivo saturado de vecinas | Confirmada (con matiz) | ≥ mínimo: 48.7 % → 0.0 %; mediana 3.4 con n de 20 a 69; archivo de 1000: 0.0 % → 3.7 % y 1.0 → 2.3 soluciones |
| H2 · Convergencia más temprana con más puntos | Descartada | ≤ 2 repartos en gen. 76 (42) y 161 (69); colapso final igual |
| H3 · El 20 % exige demasiado a n grande | Confirmada en parte | 69 puntos: mín. 5 → 3.0, 8 → 2.0, 14 → 1.0; pero 5 es el 7 % |
| H4 · Zona, no tamaño | Confirmada | 42 puntos: 3.0 (viejas) frente a 1.6 (nuevas) |
| N1 · `n × (camiones − 1)` explica mejor que n | Nueva, correlación | ρ = −0.84 |
| N2 · La forma canónica no ve el colapso | Nueva | 200 formas / 1–3 repartos |
| N3 · Sin alternativas con otro número de camiones | Nueva | 2.2–6.0 camiones por candidata frente a 2–6 de la mejor |

## Opciones (ninguna aplicada; REQUIERE REVISIÓN HUMANA)
| Opción | Soluciones | Pérdida % (media; máx.) | Entre pares | Dónde no se sabe |
|---|---|---|---|---|
| A. Mínimo más bajo (5, o ½ ruta típica) | 69: 3.0 (5) / 2.8 (½ ruta) | 0.13; 0.57 | 5.4; 5 | Si se ven distintas en el mapa |
| **B. Archivo de 1000 (recomendada)** | 69: 2.3 · 55: 2.9 · 42 nuevas: 3.0 | 0.93; 1.61 (69) | 16.3; 14 (69) | Más de 69 puntos; memoria |
| C. Archivo con nichos (< 5 movidos) | 42 nuevas: 3.0 | 2.27; 5.62 | 10.0; 8 | 55 y 69 (no terminó una corrida en 30 min); 3.2 veces más lento |
| Sin medir: penalizar repartos repetidos, torneo menor, islas | — | — | — | Todo su efecto |

## Dudas
- **No hay escenario de 69 puntos.** El mayor es el de 49 (`datos/siruga-escenario-2026-12-03 (1).json`, sin versionar; no lo toqué ni lo agregué al commit). Como los tamaños 55 y 69 los generé yo, no pude separar «más puntos» de «puntos generados». Los puntos nuevos están sobre calles, dentro de la caja y de la zona de los del usuario (± 0.03°), con kilos tomados al azar de los existentes. La flota (13) y la jornada no se escalaron: todos alcanzaron. Si el usuario tiene el de 69, convendría repetir ese tamaño con él.
- Ese escenario trae población 300 × 800, cruza 0.9 y mutación 0.4; usé 200 × 600, 0.85 y 0.20 como pide la tarea.
- «Gen. 0» es la población inicial (la que entra a la generación 1).
- `pytest` con Valhalla **apagado**: 5 pruebas de `test_api.py` fallan y 4 de `test_valhalla.py` se saltan porque piden Valhalla (con Valhalla encendido, 172 en verde). No toqué código del backend.
- Las opciones B y C se probaron solo en memoria (escritas en el script); no están en el motor. Con nichos solo se midió el 42 con matrices nuevas (10 corridas).
- Los commits no llevan coautores, como pide `CLAUDE.md`.

## Skills
`/ponytail` en nivel full. No hay interfaz, así que `/ui-ux-pro-max`, `/impeccable`, `/animate`, `/improve-animations`, `/figma-design-to-code` y `/figma-code-connect` no aplican.
