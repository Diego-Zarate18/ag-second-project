## Sensibilidad: tamaño de torneo × λ · `datos/demo_suchiapa.json` · matrices: Valhalla (http://localhost:8002, guardadas en `scripts/salida/matrices_demo_suchiapa_e7b44b6c.json`)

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
