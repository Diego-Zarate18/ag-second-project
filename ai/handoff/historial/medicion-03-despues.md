# Medición 03 · después (BC-R19 revisada y BC-R21, `MIN_PUNTOS_MOVIDOS` = 1)

Generado con `scripts/medir_parecido.py --calibrar 1 2 3 5` (2026-11-29), mismos escenarios y semillas que `medicion-03-antes.md`. El archivo guarda la mejor solución de cada reparto (30 candidatas). La calibración usa las mismas candidatas de cada ejecución: solo cambia la selección final. Los segundos incluyen ruido del equipo (ver reporte).

## `datos/ejemplo_escenario.json` · matrices: `datos/ejemplo_matrices.json`

35 ubicaciones · población 200 × 500 generaciones · semillas 1, 2, 3, 4, 5

### Semilla 1 · 3 soluciones de 30 candidatas · 11.0 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5391 | 468.75 | 6,586.33 | 57.35 | 3 |
| 2 | 0.5389 | 468.69 | 6,603.60 | 57.33 | 3 |
| 3 | 0.5377 | 469.65 | 6,644.12 | 57.73 | 3 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | no | no | 1 | 34/37 | 0.01 % | 0.26 % | 0.03 % | 0 |
| 1–3 | no | no | 9 | 28/37 | 0.19 % | 0.88 % | 0.66 % | 0 |
| 2–3 | no | no | 10 | 26/37 | 0.20 % | 0.61 % | 0.70 % | 0 |

Calibración de `MIN_PUNTOS_MOVIDOS`:

| Mínimo | Soluciones | Aptitud 2.ª − 1.ª | Aptitud 3.ª − 1.ª | Puntos movidos | Variables > 1 % |
|---|---|---|---|---|---|
| 1 | 3 | -0.0002 | -0.0014 | 1–2: 1, 1–3: 9, 2–3: 10 | 1–2: 0, 1–3: 0, 2–3: 0 |
| 2 | 3 | -0.0014 | -0.0017 | 1–2: 9, 1–3: 10, 2–3: 3 | 1–2: 0, 1–3: 1, 2–3: 0 |
| 3 | 3 | -0.0014 | -0.0017 | 1–2: 9, 1–3: 10, 2–3: 3 | 1–2: 0, 1–3: 1, 2–3: 0 |
| 5 | 2 | -0.0014 | — | 1–2: 9 | 1–2: 0 |

### Semilla 2 · 3 soluciones de 30 candidatas · 12.7 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5376 | 470.42 | 6,611.96 | 58.05 | 3 |
| 2 | 0.5374 | 470.45 | 6,622.92 | 58.06 | 3 |
| 3 | 0.5372 | 470.79 | 6,622.50 | 58.14 | 3 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | no | no | 5 | 26/37 | 0.01 % | 0.17 % | 0.02 % | 0 |
| 1–3 | no | no | 3 | 26/37 | 0.08 % | 0.16 % | 0.16 % | 0 |
| 2–3 | no | no | 2 | 31/37 | 0.07 % | 0.01 % | 0.14 % | 0 |

Calibración de `MIN_PUNTOS_MOVIDOS`:

| Mínimo | Soluciones | Aptitud 2.ª − 1.ª | Aptitud 3.ª − 1.ª | Puntos movidos | Variables > 1 % |
|---|---|---|---|---|---|
| 1 | 3 | -0.0002 | -0.0004 | 1–2: 5, 1–3: 3, 2–3: 2 | 1–2: 0, 1–3: 0, 2–3: 0 |
| 2 | 3 | -0.0002 | -0.0004 | 1–2: 5, 1–3: 3, 2–3: 2 | 1–2: 0, 1–3: 0, 2–3: 0 |
| 3 | 3 | -0.0002 | -0.0004 | 1–2: 5, 1–3: 4, 2–3: 3 | 1–2: 0, 1–3: 0, 2–3: 0 |
| 5 | 3 | -0.0002 | -0.0009 | 1–2: 5, 1–3: 8, 2–3: 10 | 1–2: 0, 1–3: 1, 2–3: 0 |

### Semilla 3 · 3 soluciones de 30 candidatas · 11.4 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5383 | 469.44 | 6,608.98 | 57.64 | 3 |
| 2 | 0.5377 | 469.90 | 6,628.07 | 57.83 | 3 |
| 3 | 0.5373 | 470.27 | 6,636.16 | 57.99 | 3 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | no | no | 2 | 17/37 | 0.10 % | 0.29 % | 0.33 % | 0 |
| 1–3 | no | no | 1 | 32/37 | 0.18 % | 0.41 % | 0.61 % | 0 |
| 2–3 | no | no | 2 | 20/37 | 0.08 % | 0.12 % | 0.28 % | 0 |

Calibración de `MIN_PUNTOS_MOVIDOS`:

| Mínimo | Soluciones | Aptitud 2.ª − 1.ª | Aptitud 3.ª − 1.ª | Puntos movidos | Variables > 1 % |
|---|---|---|---|---|---|
| 1 | 3 | -0.0006 | -0.0010 | 1–2: 2, 1–3: 1, 2–3: 2 | 1–2: 0, 1–3: 0, 2–3: 0 |
| 2 | 3 | -0.0006 | -0.0010 | 1–2: 2, 1–3: 3, 2–3: 3 | 1–2: 0, 1–3: 0, 2–3: 0 |
| 3 | 3 | -0.0010 | -0.0022 | 1–2: 3, 1–3: 9, 2–3: 10 | 1–2: 0, 1–3: 2, 2–3: 0 |
| 5 | 3 | -0.0022 | -0.0031 | 1–2: 9, 1–3: 11, 2–3: 15 | 1–2: 2, 1–3: 1, 2–3: 1 |

### Semilla 4 · 3 soluciones de 30 candidatas · 13.8 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5372 | 471.19 | 6,595.54 | 58.37 | 3 |
| 2 | 0.5371 | 469.58 | 6,667.93 | 57.92 | 3 |
| 3 | 0.5369 | 471.46 | 6,605.50 | 58.48 | 3 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | no | no | 8 | 23/37 | 0.34 % | 1.10 % | 0.77 % | 1 |
| 1–3 | no | no | 1 | 35/37 | 0.06 % | 0.15 % | 0.19 % | 0 |
| 2–3 | no | no | 9 | 23/37 | 0.40 % | 0.94 % | 0.97 % | 0 |

Calibración de `MIN_PUNTOS_MOVIDOS`:

| Mínimo | Soluciones | Aptitud 2.ª − 1.ª | Aptitud 3.ª − 1.ª | Puntos movidos | Variables > 1 % |
|---|---|---|---|---|---|
| 1 | 3 | -0.0001 | -0.0003 | 1–2: 8, 1–3: 1, 2–3: 9 | 1–2: 1, 1–3: 0, 2–3: 0 |
| 2 | 3 | -0.0001 | -0.0004 | 1–2: 8, 1–3: 2, 2–3: 8 | 1–2: 1, 1–3: 0, 2–3: 2 |
| 3 | 3 | -0.0001 | -0.0010 | 1–2: 8, 1–3: 11, 2–3: 15 | 1–2: 1, 1–3: 0, 2–3: 1 |
| 5 | 3 | -0.0001 | -0.0010 | 1–2: 8, 1–3: 11, 2–3: 15 | 1–2: 1, 1–3: 0, 2–3: 1 |

### Semilla 5 · 3 soluciones de 30 candidatas · 11.7 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5385 | 468.84 | 6,624.15 | 57.39 | 3 |
| 2 | 0.5381 | 469.05 | 6,642.67 | 57.48 | 3 |
| 3 | 0.5380 | 469.24 | 6,645.20 | 57.56 | 3 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | no | no | 1 | 17/37 | 0.04 % | 0.28 % | 0.16 % | 0 |
| 1–3 | no | no | 1 | 32/37 | 0.09 % | 0.32 % | 0.30 % | 0 |
| 2–3 | no | no | 2 | 13/37 | 0.04 % | 0.04 % | 0.14 % | 0 |

Calibración de `MIN_PUNTOS_MOVIDOS`:

| Mínimo | Soluciones | Aptitud 2.ª − 1.ª | Aptitud 3.ª − 1.ª | Puntos movidos | Variables > 1 % |
|---|---|---|---|---|---|
| 1 | 3 | -0.0004 | -0.0005 | 1–2: 1, 1–3: 1, 2–3: 2 | 1–2: 0, 1–3: 0, 2–3: 0 |
| 2 | 3 | -0.0006 | -0.0007 | 1–2: 5, 1–3: 2, 2–3: 3 | 1–2: 1, 1–3: 0, 2–3: 1 |
| 3 | 3 | -0.0006 | -0.0009 | 1–2: 5, 1–3: 3, 2–3: 4 | 1–2: 1, 1–3: 0, 2–3: 1 |
| 5 | 2 | -0.0006 | — | 1–2: 5 | 1–2: 1 |


## `datos/demo_suchiapa.json` · matrices: Valhalla (http://localhost:8002)

41 ubicaciones · población 200 × 500 generaciones · semillas 1, 2, 3, 4, 5

### Semilla 1 · 3 soluciones de 30 candidatas · 14.5 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5195 | 518.96 | 5,999.06 | 54.01 | 2 |
| 2 | 0.5179 | 521.96 | 6,019.17 | 54.57 | 2 |
| 3 | 0.5173 | 521.51 | 6,043.00 | 54.80 | 2 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | no | no | 6 | 23/42 | 0.58 % | 0.34 % | 1.04 % | 1 |
| 1–3 | no | no | 5 | 18/42 | 0.49 % | 0.73 % | 1.46 % | 1 |
| 2–3 | no | no | 1 | 21/42 | 0.09 % | 0.40 % | 0.42 % | 0 |

Calibración de `MIN_PUNTOS_MOVIDOS`:

| Mínimo | Soluciones | Aptitud 2.ª − 1.ª | Aptitud 3.ª − 1.ª | Puntos movidos | Variables > 1 % |
|---|---|---|---|---|---|
| 1 | 3 | -0.0016 | -0.0022 | 1–2: 6, 1–3: 5, 2–3: 1 | 1–2: 1, 1–3: 1, 2–3: 0 |
| 2 | 3 | -0.0016 | -0.0022 | 1–2: 6, 1–3: 12, 2–3: 14 | 1–2: 1, 1–3: 1, 2–3: 0 |
| 3 | 3 | -0.0016 | -0.0022 | 1–2: 6, 1–3: 12, 2–3: 14 | 1–2: 1, 1–3: 1, 2–3: 0 |
| 5 | 3 | -0.0016 | -0.0022 | 1–2: 6, 1–3: 12, 2–3: 14 | 1–2: 1, 1–3: 1, 2–3: 0 |

### Semilla 2 · 3 soluciones de 30 candidatas · 13.6 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5195 | 518.86 | 5,998.53 | 54.01 | 2 |
| 2 | 0.5185 | 518.89 | 6,015.60 | 54.49 | 2 |
| 3 | 0.5180 | 521.78 | 6,078.14 | 53.93 | 2 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | no | no | 5 | 20/42 | 0.01 % | 0.28 % | 0.89 % | 0 |
| 1–3 | no | no | 13 | 18/42 | 0.56 % | 1.33 % | 0.15 % | 1 |
| 2–3 | no | no | 24 | 16/42 | 0.56 % | 1.04 % | 1.03 % | 2 |

Calibración de `MIN_PUNTOS_MOVIDOS`:

| Mínimo | Soluciones | Aptitud 2.ª − 1.ª | Aptitud 3.ª − 1.ª | Puntos movidos | Variables > 1 % |
|---|---|---|---|---|---|
| 1 | 3 | -0.0010 | -0.0015 | 1–2: 5, 1–3: 13, 2–3: 24 | 1–2: 0, 1–3: 1, 2–3: 2 |
| 2 | 3 | -0.0010 | -0.0015 | 1–2: 5, 1–3: 13, 2–3: 24 | 1–2: 0, 1–3: 1, 2–3: 2 |
| 3 | 3 | -0.0010 | -0.0015 | 1–2: 5, 1–3: 13, 2–3: 24 | 1–2: 0, 1–3: 1, 2–3: 2 |
| 5 | 3 | -0.0010 | -0.0015 | 1–2: 5, 1–3: 13, 2–3: 24 | 1–2: 0, 1–3: 1, 2–3: 2 |

### Semilla 3 · 3 soluciones de 30 candidatas · 15.1 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5186 | 518.91 | 6,014.37 | 54.49 | 2 |
| 2 | 0.5180 | 521.84 | 6,080.67 | 53.93 | 2 |
| 3 | 0.5178 | 521.39 | 6,022.76 | 54.69 | 2 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | no | no | 24 | 13/42 | 0.56 % | 1.10 % | 1.03 % | 2 |
| 1–3 | no | no | 1 | 39/42 | 0.48 % | 0.14 % | 0.37 % | 0 |
| 2–3 | no | no | 15 | 12/42 | 0.09 % | 0.95 % | 1.41 % | 1 |

Calibración de `MIN_PUNTOS_MOVIDOS`:

| Mínimo | Soluciones | Aptitud 2.ª − 1.ª | Aptitud 3.ª − 1.ª | Puntos movidos | Variables > 1 % |
|---|---|---|---|---|---|
| 1 | 3 | -0.0006 | -0.0008 | 1–2: 24, 1–3: 1, 2–3: 15 | 1–2: 2, 1–3: 0, 2–3: 1 |
| 2 | 3 | -0.0006 | -0.0010 | 1–2: 24, 1–3: 6, 2–3: 10 | 1–2: 2, 1–3: 1, 2–3: 2 |
| 3 | 3 | -0.0006 | -0.0010 | 1–2: 24, 1–3: 6, 2–3: 10 | 1–2: 2, 1–3: 1, 2–3: 2 |
| 5 | 3 | -0.0006 | -0.0010 | 1–2: 24, 1–3: 6, 2–3: 10 | 1–2: 2, 1–3: 1, 2–3: 2 |

### Semilla 4 · 3 soluciones de 30 candidatas · 17.6 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5186 | 518.92 | 6,014.76 | 54.49 | 2 |
| 2 | 0.5177 | 521.39 | 6,023.15 | 54.69 | 2 |
| 3 | 0.5173 | 521.28 | 6,046.26 | 54.81 | 2 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | no | no | 1 | 39/42 | 0.48 % | 0.14 % | 0.37 % | 0 |
| 1–3 | no | no | 9 | 16/42 | 0.45 % | 0.52 % | 0.59 % | 0 |
| 2–3 | no | no | 8 | 17/42 | 0.02 % | 0.38 % | 0.22 % | 0 |

Calibración de `MIN_PUNTOS_MOVIDOS`:

| Mínimo | Soluciones | Aptitud 2.ª − 1.ª | Aptitud 3.ª − 1.ª | Puntos movidos | Variables > 1 % |
|---|---|---|---|---|---|
| 1 | 3 | -0.0009 | -0.0013 | 1–2: 1, 1–3: 9, 2–3: 8 | 1–2: 0, 1–3: 0, 2–3: 0 |
| 2 | 3 | -0.0013 | -0.0035 | 1–2: 9, 1–3: 2, 2–3: 11 | 1–2: 0, 1–3: 1, 2–3: 1 |
| 3 | 3 | -0.0013 | -0.0050 | 1–2: 9, 1–3: 18, 2–3: 9 | 1–2: 0, 1–3: 3, 2–3: 2 |
| 5 | 3 | -0.0013 | -0.0050 | 1–2: 9, 1–3: 18, 2–3: 9 | 1–2: 0, 1–3: 3, 2–3: 2 |

### Semilla 5 · 3 soluciones de 30 candidatas · 10.8 s

| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |
|---|---|---|---|---|---|
| 1 | 0.5186 | 518.92 | 6,014.25 | 54.49 | 2 |
| 2 | 0.5178 | 521.39 | 6,022.65 | 54.69 | 2 |
| 3 | 0.5175 | 522.12 | 6,028.11 | 54.72 | 2 |

| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | Δ distancia | Variables > 1 % |
|---|---|---|---|---|---|---|---|---|
| 1–2 | no | no | 1 | 39/42 | 0.48 % | 0.14 % | 0.37 % | 0 |
| 1–3 | no | no | 8 | 15/42 | 0.62 % | 0.23 % | 0.42 % | 0 |
| 2–3 | no | no | 9 | 14/42 | 0.14 % | 0.09 % | 0.05 % | 0 |

Calibración de `MIN_PUNTOS_MOVIDOS`:

| Mínimo | Soluciones | Aptitud 2.ª − 1.ª | Aptitud 3.ª − 1.ª | Puntos movidos | Variables > 1 % |
|---|---|---|---|---|---|
| 1 | 3 | -0.0008 | -0.0011 | 1–2: 1, 1–3: 8, 2–3: 9 | 1–2: 0, 1–3: 0, 2–3: 0 |
| 2 | 3 | -0.0011 | -0.0024 | 1–2: 8, 1–3: 24, 2–3: 8 | 1–2: 0, 1–3: 2, 2–3: 1 |
| 3 | 3 | -0.0011 | -0.0024 | 1–2: 8, 1–3: 24, 2–3: 8 | 1–2: 0, 1–3: 2, 2–3: 1 |
| 5 | 3 | -0.0011 | -0.0024 | 1–2: 8, 1–3: 24, 2–3: 8 | 1–2: 0, 1–3: 2, 2–3: 1 |

