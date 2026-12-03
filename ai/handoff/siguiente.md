# Tarea 07 · Medir por qué las tres mejores soluciones se parecen (sin cambiar el motor)

**Estado:** lista
**Escrita:** 2026-12-02 · sesión de diseño
**Rama:** `development`. Copia principal, sin worktree. Si `origin/main` tiene commits que `development` no tiene, haz `git merge origin/main` antes de empezar. Sin push.
**Grafo:** 2.4 (**no lo edites**) · **Contrato:** `ai/contrato.md` v1.2 (**no lo edites**)
**Skills:** `/ponytail` (nivel full). Sin skills de diseño (no hay interfaz).
**Dispositivo:** necesita Valhalla (Windows con Docker Desktop: `docker compose -f valhalla/docker-compose.yml up -d`, comprobar con `curl http://localhost:8002/status`). Si no arranca, usa matrices guardadas y dilo; no inventes resultados.

Es **una tarea de medición**: no cambia el motor, la API ni la interfaz. Solo se agregan opciones a un script de medición y se documenta lo medido. Las decisiones de ajuste se toman después, con estos números.

## Lectura obligatoria
1. `CLAUDE.md`, `ai/README.md`.
2. **`docs/diversidad-de-soluciones.md`**, sección 1 «Antes de medir» (las hipótesis H1 a H4 que esta tarea confirma o descarta).
3. `backend/siruga/motor.py` (`elegir_mejores`), `backend/siruga/genetico/algoritmo.py` (`Archivo`, `podar`, `torneo`, inicialización), `backend/siruga/genetico/parametros.py`, `backend/siruga/diversidad.py`.
4. `scripts/medir_parecido.py` (ya tiene `--calibrar`) y `scripts/sensibilidad.py` (cómo sustituye constantes solo en memoria).
5. `ai/handoff/historial/reporte-03.md` (la calibración anterior de `MIN_PUNTOS_MOVIDOS`).

## Escenario
- **Principal:** `datos/escenario_usuario_42.json` (el usuario lo guarda con «Guardar escenario»: 42 puntos, 25,910 kg, 12 camiones, población 200, 600 generaciones, cruza 0.85, mutación 0.20, pesos 0.33 / 0.33 / 0.34). Si no existe, usa `datos/demo_suchiapa.json` con esos mismos parámetros del algoritmo, y dilo **al inicio** del reporte.
- Valida el escenario con la API o con `contrato.py` antes de medir. Si no valida, repórtalo y usa la demo.
- Guarda las matrices en `scripts/salida/` (ya ignorado) para no pedirlas a Valhalla en cada corrida.

## Reglas que no se rompen
1. **No se cambia ningún valor del motor en el código** (`parametros.py`, `algoritmo.py`, `motor.py`, `evaluacion.py`). Las variantes se prueban **solo en memoria** desde el script, como hace `sensibilidad.py`, y se restauran al terminar (`try/finally`).
2. `git diff --stat -- backend datos/demo_suchiapa.json datos/ejemplo_*` debe quedar **vacío**. Solo se agregan `datos/escenario_usuario_42.json` (si el usuario lo dejó; no lo edites) y cambios en `scripts/`.
3. Mismas semillas en todas las variantes (1 a 5), para comparar lo mismo.
4. Si algo tarda demasiado (más de 45 minutos en total), baja a 3 semillas y dilo.

---

## Parte A · Qué hay en el archivo hoy (H1)
Con los valores actuales (archivo 30, mínimo 3), por semilla:
1. Cuántos repartos distintos tiene el archivo al final.
2. Para cada candidata: puntos movidos frente a la mejor, tramos compartidos (`tramos_compartidos`) y aptitud. Resume con mínimo, mediana y máximo de puntos movidos, y un histograma simple (cuántas mueven 1, 2, 3, 4, 5–9, 10 o más).
3. Las tres elegidas: aptitud, puntos movidos entre cada par y camiones enviados.

## Parte B · Elegir distinto sin cambiar la búsqueda (H2)
Solo cambia **qué se guarda y qué se elige**; la búsqueda es la misma, así que **la Solución 1 no debe cambiar** (compruébalo en cada fila).
1. Agrega a `medir_parecido.py` una opción `--archivo N` que sustituya `TAMANO_ARCHIVO_CANDIDATAS` en memoria (como `sensibilidad.py`).
2. Cuadrícula: archivo **30, 100, 300** × mínimo **3, 5, 8, 10, 13** (el 13 ≈ 30 % de 42 puntos). Por combinación y semilla: cuántas soluciones salen (1 a 3), aptitud de cada una, pérdida de aptitud de la 2 y la 3 frente a la 1 (en %), puntos movidos entre pares, tramos compartidos y tiempo de la corrida.
3. Tabla resumen por combinación (media de las semillas) y señala las que dan **siempre 3 soluciones** con **pérdida ≤ 2 %** y **≥ 8 puntos movidos** entre cada par.

## Parte C · ¿Hay varios valles? (H3)
1. Compara la Solución 1 de cada semilla con la de las demás: puntos movidos, tramos compartidos, aptitud y camiones enviados.
2. Conclusión en una línea: ¿las semillas llegan al mismo plan o a planes distintos de aptitud parecida?

## Parte D · Diversidad durante la búsqueda (H4, solo medir)
Sin cambiar el código del motor, en memoria y solo para medir:
1. Diversidad de la población a lo largo de la corrida (generaciones 1, 15, 50, 150, 300, 600): repartos distintos entre las 200 y puntos movidos promedio frente a la mejor. Usa `al_generar` si alcanza; si no, una envoltura en el script.
2. Repite con la siembra heurística en 0 % (`PROPORCION_HEURISTICA = 0`, en memoria) y compara la diversidad, la aptitud de la Solución 1 y las tres elegidas.
3. **No pruebes** cambiar la poda ni el torneo en esta tarea; si los datos sugieren hacerlo, dilo en «Dudas».

## Parte E · Documentar
1. Llena la sección **2 «Medición»** de `docs/diversidad-de-soluciones.md`: escenario usado, cómo se midió, las tablas resumidas (no todas las corridas; las completas van a `ai/handoff/historial/medicion-07.md`) y, para cada hipótesis H1 a H4, **confirmada, descartada o no concluyente**, con el dato que lo muestra.
2. Agrega al final de esa sección «Opciones con los datos»: 2 o 3 ajustes posibles con su efecto medido (cuántas soluciones salen, pérdida de aptitud, diferencia lograda, si cambia la Solución 1 y costo en tiempo). **No elijas ni apliques ninguno**: la decisión es del usuario.
3. **No toques la sección 1** (es la explicación de antes) **ni la 3** (se escribe después de los ajustes).
4. Lenguaje claro para la defensa: cada tabla con una frase que diga qué muestra.

## Paso final · Comprobaciones y reporte
- `pytest` y todos los `*.test.mjs` en verde, igual que antes; `git diff --stat` de la regla 2 vacío; Valhalla y servidores apagados al final.
- Commits sin coautores y sin `push`: `feat(scripts): medir el archivo y la diversidad de las soluciones`, `docs(diversidad): medición de por qué las soluciones se parecen` y `docs(handoff): reporte tarea 07`.
- Escribe `ai/handoff/reporte.md` (resumen de 10 líneas al inicio, tabla por parte, hipótesis con su veredicto, opciones medidas, dudas, tiempo total de las corridas), cópialo a `ai/handoff/historial/reporte-07.md` y cambia **Estado** de este archivo a «hecha». Escribe «REQUIERE REVISIÓN HUMANA» junto a las opciones de ajuste y junto a cualquier conclusión sobre la aptitud.
