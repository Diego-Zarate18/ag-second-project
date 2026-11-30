# Medición 03 · antes (motor de la Tarea 02, sin cambios)

Generado con `scripts/medir_parecido.py` (2026-11-29). «Idénticas»: mismas rutas con camiones equivalentes (BC-R19 revisada). «Puntos movidos»: aproximación voraz (ver `siruga/diversidad.py`). Las Δ son respecto a la primera del par. El ejemplo coincide con la tabla de la Tarea 03.

## `datos/ejemplo_escenario.json` · matrices: `datos/ejemplo_matrices.json`

35 ubicaciones · población 200 × 500 generaciones · semillas 1, 2, 3, 4, 5

### Semilla 1 · 3 soluciones · 6.8 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5383 | 468.84 | 6,649.91 | 57.28 | 3 |
| 2 | 0.5383 | 468.84 | 6,649.91 | 57.28 | 3 |
| 3 | 0.5383 | 468.88 | 6,653.33 | 57.30 | 3 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | sí | sí | 0 | 37/37 | 0.00 % | 0.00 % | 0.00 % | 0 |
| 1–3 | no | sí | 0 | 34/37 | 0.01 % | 0.05 % | 0.03 % | 0 |
| 2–3 | no | sí | 0 | 34/37 | 0.01 % | 0.05 % | 0.03 % | 0 |

### Semilla 2 · 3 soluciones · 7.4 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5383 | 468.84 | 6,649.91 | 57.28 | 3 |
| 2 | 0.5383 | 468.84 | 6,649.91 | 57.28 | 3 |
| 3 | 0.5383 | 468.88 | 6,653.33 | 57.30 | 3 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | sí | sí | 0 | 37/37 | 0.00 % | 0.00 % | 0.00 % | 0 |
| 1–3 | no | sí | 0 | 34/37 | 0.01 % | 0.05 % | 0.03 % | 0 |
| 2–3 | no | sí | 0 | 34/37 | 0.01 % | 0.05 % | 0.03 % | 0 |

### Semilla 3 · 3 soluciones · 7.6 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5401 | 468.17 | 6,543.76 | 57.11 | 3 |
| 2 | 0.5401 | 468.17 | 6,543.76 | 57.11 | 3 |
| 3 | 0.5400 | 468.21 | 6,548.17 | 57.13 | 3 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | sí | sí | 0 | 37/37 | 0.00 % | 0.00 % | 0.00 % | 0 |
| 1–3 | no | sí | 0 | 25/37 | 0.01 % | 0.07 % | 0.04 % | 0 |
| 2–3 | no | sí | 0 | 25/37 | 0.01 % | 0.07 % | 0.04 % | 0 |

### Semilla 4 · 3 soluciones · 6.8 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5385 | 468.84 | 6,624.15 | 57.39 | 3 |
| 2 | 0.5385 | 468.84 | 6,624.15 | 57.39 | 3 |
| 3 | 0.5385 | 468.89 | 6,627.56 | 57.41 | 3 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | sí | sí | 0 | 37/37 | 0.00 % | 0.00 % | 0.00 % | 0 |
| 1–3 | no | sí | 0 | 34/37 | 0.01 % | 0.05 % | 0.03 % | 0 |
| 2–3 | no | sí | 0 | 34/37 | 0.01 % | 0.05 % | 0.03 % | 0 |

### Semilla 5 · 3 soluciones · 6.6 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5385 | 468.84 | 6,624.15 | 57.39 | 3 |
| 2 | 0.5385 | 468.89 | 6,627.56 | 57.41 | 3 |
| 3 | 0.5385 | 468.90 | 6,627.79 | 57.42 | 3 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | no | sí | 0 | 34/37 | 0.01 % | 0.05 % | 0.03 % | 0 |
| 1–3 | no | sí | 0 | 34/37 | 0.01 % | 0.05 % | 0.05 % | 0 |
| 2–3 | no | sí | 0 | 34/37 | 0.00 % | 0.00 % | 0.02 % | 0 |


## `datos/demo_suchiapa.json` · matrices: Valhalla (http://localhost:8002)

41 ubicaciones · población 200 × 500 generaciones · semillas 1, 2, 3, 4, 5

### Semilla 1 · 3 soluciones · 8.7 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5174 | 520.74 | 6,039.74 | 54.81 | 2 |
| 2 | 0.5174 | 520.74 | 6,039.74 | 54.81 | 2 |
| 3 | 0.5174 | 520.72 | 6,039.98 | 54.81 | 2 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | sí | sí | 0 | 42/42 | 0.00 % | 0.00 % | 0.00 % | 0 |
| 1–3 | no | sí | 0 | 39/42 | 0.00 % | 0.00 % | 0.00 % | 0 |
| 2–3 | no | sí | 0 | 39/42 | 0.00 % | 0.00 % | 0.00 % | 0 |

### Semilla 2 · 3 soluciones · 7.9 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5186 | 518.81 | 6,014.73 | 54.49 | 2 |
| 2 | 0.5186 | 518.81 | 6,014.73 | 54.49 | 2 |
| 3 | 0.5186 | 518.81 | 6,015.02 | 54.49 | 2 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | sí | sí | 0 | 42/42 | 0.00 % | 0.00 % | 0.00 % | 0 |
| 1–3 | no | sí | 0 | 39/42 | 0.00 % | 0.00 % | 0.00 % | 0 |
| 2–3 | no | sí | 0 | 39/42 | 0.00 % | 0.00 % | 0.00 % | 0 |

### Semilla 3 · 3 soluciones · 8.6 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5186 | 518.92 | 6,014.25 | 54.49 | 2 |
| 2 | 0.5186 | 518.92 | 6,014.34 | 54.49 | 2 |
| 3 | 0.5186 | 518.92 | 6,014.63 | 54.49 | 2 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | no | sí | 0 | 39/42 | 0.00 % | 0.00 % | 0.00 % | 0 |
| 1–3 | no | sí | 0 | 36/42 | 0.00 % | 0.01 % | 0.00 % | 0 |
| 2–3 | no | sí | 0 | 39/42 | 0.00 % | 0.00 % | 0.00 % | 0 |

### Semilla 4 · 3 soluciones · 9.1 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5186 | 518.81 | 6,014.89 | 54.49 | 2 |
| 2 | 0.5186 | 518.81 | 6,014.89 | 54.49 | 2 |
| 3 | 0.5186 | 518.81 | 6,015.02 | 54.49 | 2 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | sí | sí | 0 | 42/42 | 0.00 % | 0.00 % | 0.00 % | 0 |
| 1–3 | no | sí | 0 | 39/42 | 0.00 % | 0.00 % | 0.00 % | 0 |
| 2–3 | no | sí | 0 | 39/42 | 0.00 % | 0.00 % | 0.00 % | 0 |

### Semilla 5 · 3 soluciones · 9.5 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5194 | 519.25 | 5,999.36 | 54.01 | 2 |
| 2 | 0.5194 | 519.25 | 5,999.36 | 54.01 | 2 |
| 3 | 0.5194 | 519.27 | 5,999.14 | 54.01 | 2 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | sí | sí | 0 | 42/42 | 0.00 % | 0.00 % | 0.00 % | 0 |
| 1–3 | no | sí | 0 | 39/42 | 0.00 % | 0.00 % | 0.00 % | 0 |
| 2–3 | no | sí | 0 | 39/42 | 0.00 % | 0.00 % | 0.00 % | 0 |

