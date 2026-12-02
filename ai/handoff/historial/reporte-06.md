# Reporte · Tarea 06 · Gráfica de aptitud

## Resumen
1. El eje acercado ahora se calcula con Mejor y Promedio cuando la Peor queda muy lejos (`UMBRAL_PEOR`). **REQUIERE REVISIÓN HUMANA**.
2. `rangoEjeY` devuelve `{min, max, peorFuera}`; en vivo el rango solo se amplía, nunca se encoge.
3. Con `peorFuera` el lienzo dibuja «Peor ↓ 0.43–0.48» abajo a la derecha (sale en el PNG; se corre a la izquierda de la marca de la generación actual en vivo).
4. El título del PNG añade «· Peor fuera de escala» y el `aria-label` avisa; el pie no cambia.
5. Separación Mejor–Promedio en la gen. 300: Resultados 3.8 → 24.9 px; en vivo 5.7 → 34 px.
6. «Ver desde 0» y `ejemplo_resultado.json` se ven como antes (tres líneas, sin marca).
7. Ningún dato cambia: `git diff --stat -- backend datos` vacío; pruebas de Node congeladas lo confirman.
8. Node: 44 pruebas en verde. pytest: 152 en verde.
9. **Desvío:** `UMBRAL_PEOR = 0.3`, no 0.5 (ver Dudas). **REQUIERE REVISIÓN HUMANA**.
10. Figma MCP no respondió (Dev Mode apagado): no se leyó el diseño; no se modificó.

## Por parte
| Parte | Hecho |
|---|---|
| A | `frontend/js/ejes.js`: dos variantes, `UMBRAL_PEOR`, `peorFuera`, `ampliarRango` sin encoger. Pruebas en `ejes.test.mjs`. **REQUIERE REVISIÓN HUMANA** |
| B | `graficas.js`: plugin `marcaPeorFuera`, título del PNG, `aria-label` |
| C | `frontend/pruebas/evolucion_real.json` (demo, matrices `e7b44b6c`, semilla 42, 200 × 600); mediciones abajo |
| D | `frontend/pruebas/datos.test.mjs`; PNG con y sin `peorFuera` revisados |

## Evolución real (semilla 42)
| Gen. | Mejor | Promedio | Peor |
|---|---|---|---|
| 1 | 0.5061 | 0.3532 | 0.2558 |
| 10 | 0.5203 | 0.5161 | 0.4746 |
| 15 | 0.5206 | 0.5170 | 0.4651 |
| 100 | 0.5208 | 0.5178 | 0.4393 |
| 300 | 0.5208 | 0.5175 | 0.4289 |
| 600 | 0.5208 | 0.5174 | 0.4298 |

## Mediciones (gen. 300, 600 gen., acercado)
| Vista | Antes | Después | Meta |
|---|---|---|---|
| Resultados 440 × 203 | 3.8 px (eje 0.41–0.54) | 24.9 px (0.51–0.53) | ≥ 20 ✔ |
| En vivo 560 × 268 | 5.7 px (0.42–0.54) | 34 px (0.51–0.53) | ≥ 25 ✔ |

Medido sobre el lienzo de una página temporal fuera del repo con `graficas.js` y el JSON real, no en la app completa (tamaños de lienzo fijados a 440 × 203 y 560 × 268). Con 50 y 300 generaciones también se acerca (eje 0.50–0.53 y 0.51–0.53). No se probaron 1280 × 720 y 1440 × 900 en la app completa.

## Diferencias con Figma
No se pudo leer Figma. Con el ejemplo (que es lo que dibuja Figma) la separación en 440 × 203 es ≈ 12 px en gen. 300; no se comparó con las capas `5:938`–`5:940`. Para el chat de diseño: Figma no tiene la marca «Peor ↓ …» ni el eje acercado de una corrida real (rango 0.51–0.53).

## Dudas
- **Umbral:** con `datos/ejemplo_resultado.json`, el mínimo de la Peor tras las primeras 50 gen. es 0.042 y el del Promedio 0.374, así que (b)/(a) ≈ 0.36, no 0.74 como decía la tarea. Con 0.5 el ejemplo también se acercaba y perdía la Peor (contra la Parte C.5). Con 0.3: demo ≈ 0.17, ejemplo ≈ 0.36. Margen estrecho; decidir si se quiere otro valor.
- Mi corrida demo da Peor ≈ 0.43 (no ≈ 0.01 como midió diseño), pero igual se acerca: el problema era Mejor y Promedio a 0.003.
- «Peor ↓ …» se calcula sin el primer 10 % de generaciones (total en vivo).
- Se hizo `git merge origin/main` antes de empezar (había un commit).
- Capturas `ai/handoff/capturas/t06-*.png` (no versionadas) salen de los lienzos de la página temporal, no de la app completa.

## Skills
`/ponytail` (full). `/ui-ux-pro-max`, `/impeccable`, `/animate`, `/improve-animations`, `/figma-design-to-code`, `/figma-code-connect`: no usadas; el cambio es de cálculo y un texto en el lienzo, sin diseño nuevo, y Figma no respondió. No se tocó Figma ni Code Connect.
