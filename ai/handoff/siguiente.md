# Tarea 08 · Tres soluciones distintas: archivo de 300 y mínimo proporcional (opción A medida)

**Estado:** lista
**Escrita:** 2026-12-02 · sesión de diseño
**Rama:** `development`. Copia principal, sin worktree. Si `origin/main` tiene commits que `development` no tiene, haz `git merge origin/main` antes de empezar. Sin push.
**Grafo:** 2.4 (**no lo edites**; el chat de diseño lo actualiza después) · **Contrato:** `ai/contrato.md` v1.2 (**no lo edites**; el formato del resultado no cambia)
**Skills:** `/ponytail` (nivel full). Sin skills de diseño.
**Dispositivo:** necesita Valhalla para la Parte C (Windows con Docker Desktop: `docker compose -f valhalla/docker-compose.yml up -d`, comprobar con `curl http://localhost:8002/status`). Si no arranca, usa las matrices guardadas en `scripts/salida/` y dilo; no inventes resultados.

Es **una sola tarea**: aplicar la **opción A** que eligió el usuario a partir de la Tarea 07 y comprobar que da lo que la medición prometió. Haz solo lo que pide; sin ampliar el alcance.

## Lectura obligatoria
1. `CLAUDE.md`, `ai/README.md`.
2. **`docs/diversidad-de-soluciones.md`** completo (sección 1: por qué se parecían; sección 2: la medición y las opciones).
3. `ai/handoff/historial/reporte-07.md` y `medicion-07.md` (filas de archivo 300 con mínimo 8).
4. `backend/siruga/genetico/parametros.py`, `backend/siruga/motor.py` (`elegir_mejores` y su llamada), `backend/siruga/genetico/algoritmo.py` (`Archivo`), `backend/tests/test_genetico.py`, `scripts/medir_parecido.py` y `scripts/medir_diversidad.py`.

## Qué decidió el usuario
- **Archivo de candidatas: 30 → 300** (`TAMANO_ARCHIVO_CANDIDATAS`).
- **Mínimo de puntos movidos proporcional: 20 % de los puntos de recolección, redondeado al entero más cercano, nunca menos de 3** (el valor actual). Con el escenario medido (42 puntos) da **8**, el valor medido en la Tarea 07. Con la demo (46) da 9 y con el ejemplo (34) da 7.
- Sin umbral de calidad: si con el mínimo no hay tres candidatas, salen las que haya (como hoy, BC-R21).

## Reglas
1. **La búsqueda no cambia.** No toques la cruza, las mutaciones, el torneo, la poda, la siembra ni la evaluación. Solo cambian el tamaño del archivo y cómo se elige el mínimo. Por eso **la Solución 1 debe ser idéntica** a la de antes con la misma semilla; si no lo es, detente y repórtalo.
2. Sin valores sueltos: constantes con nombre y comentario en `parametros.py` (por ejemplo `PROPORCION_MIN_PUNTOS_MOVIDOS = 0.2` y `MIN_PUNTOS_MOVIDOS_PISO = 3`), con la referencia a `docs/diversidad-de-soluciones.md` y a la Tarea 07.
3. La función que calcula el mínimo es pura y está en un solo lugar; `motor.py` la llama con el número de puntos del escenario.
4. El formato del resultado (contrato §4) no cambia.

---

## Parte A · El cambio
1. `parametros.py`: `TAMANO_ARCHIVO_CANDIDATAS = 300`; reemplaza `MIN_PUNTOS_MOVIDOS = 3` por la proporción, el piso y una función `min_puntos_movidos(n_puntos)` = `max(piso, round(proporción × n_puntos))`. Ojo con el redondeo de Python (`round` usa redondeo bancario en .5): si un caso cae justo en .5, decide lo más simple, documéntalo y pruébalo.
2. `motor.py`: usa `min_puntos_movidos(...)` con el número de puntos del escenario.
3. Actualiza todo lo que usaba `MIN_PUNTOS_MOVIDOS` (`backend/tests/test_genetico.py`, `scripts/medir_parecido.py`, `scripts/medir_diversidad.py`, docstrings). Los scripts deben seguir pudiendo probar otros valores en memoria.
4. Pruebas nuevas: la función con 5, 10, 15, 34, 42, 46 y 100 puntos (piso de 3 en los chicos; 7, 8 y 9 en los medianos), y que las soluciones elegidas por `elegir_mejores` respetan el mínimo calculado.

## Parte B · Velocidad
Un archivo de 300 hace más costosa cada inserción (ordena la lista). La Tarea 07 no vio diferencia de tiempo con 5 semillas, pero mídelo de nuevo: tiempo por corrida con archivo 30 y 300 (mismas semillas). Si sube más de 10 %, dilo y propone la mejora más simple (por ejemplo, insertar con `bisect` en vez de ordenar todo); **no la apliques** sin que sea necesario para que la Parte C pase.

## Parte C · Comprobar con datos reales (el «después»)
1. Versiona el escenario del usuario: `git add datos/siruga-escenario-2026-12-03.json` (**no lo edites**; es la base de la medición). Agrégalo a la lista de `datos/README.md` en una línea: qué es y para qué se usa.
2. Con ese escenario, semillas 1 a 5, 200 × 600, Valhalla (o las matrices guardadas): por semilla, las tres soluciones con aptitud, pérdida de la 2 y la 3 frente a la 1 (%), puntos movidos entre cada par, tramos compartidos y camiones enviados. Compara con las filas «archivo 300, mínimo 8» de `medicion-07.md`: **deben coincidir**. Si alguna no coincide, explica por qué.
3. Comprueba que la Solución 1 es la misma que antes del cambio (aptitud y reparto) en las 5 semillas.
4. Repite solo el resumen con `datos/demo_suchiapa.json` (46 puntos, mínimo 9) y `datos/ejemplo_escenario.json` con sus matrices de ejemplo (34 puntos, mínimo 7). Para estos dos el mínimo proporcional **no se midió antes**: reporta cuántas soluciones salen y su pérdida, sin ajustar nada. Si en alguno salen menos de tres, dilo (es válido por BC-R21).
5. Una corrida en la app (`SIRUGA_MODO=real`) con el escenario del usuario: capturas de las Soluciones 1, 2 y 3 en Resultados y de «Comparar» en `ai/handoff/capturas/t08-*.png` (no se versionan). Comprueba a simple vista que las rutas se ven distintas.

## Parte D · Documentar el «después»
Llena la sección **3 «Ajustes y resultado»** de `docs/diversidad-de-soluciones.md` (no toques la 1 ni la 2):
1. Qué se cambió y por qué (opción A de la sección 2, decidida por el usuario el 2026-12-02), con los valores exactos y la regla del 20 %.
2. Tabla antes/después con el escenario del usuario (5 semillas): soluciones que salen, pérdida de aptitud media y máxima, puntos movidos entre pares y tramos compartidos. «Antes» sale de la sección 2; «después», de la Parte C.
3. Lo que **no** cambia: la Solución 1, la búsqueda y el tiempo de ejecución (con la medición de la Parte B).
4. Límites conocidos, dichos tal cual: el 20 % se midió con 42 puntos (los otros tamaños se reportan, no se calibraron); el escenario tiene un óptimo claro (H3), así que la 2 y la 3 son alternativas algo peores, no empates; la población converge hacia la generación 50 (H4) y eso no se cambió.
5. Una frase final para la defensa: por qué ahora las tres son distintas, con el número que lo demuestra.

## Paso final · Comprobaciones y reporte
- `pytest` (con Valhalla, si está) y todos los `*.test.mjs` en verde; `git diff --stat -- frontend` vacío; Valhalla y servidores apagados al final.
- Commits sin coautores y sin `push`: `feat(motor): archivo de 300 candidatas y mínimo de puntos movidos proporcional`, `chore(datos): versionar el escenario de la medición de diversidad`, `docs(diversidad): ajustes y resultado` y `docs(handoff): reporte tarea 08`.
- Escribe `ai/handoff/reporte.md` (resumen de 10 líneas al inicio, tabla por parte, antes y después, la comprobación de que la Solución 1 no cambió, dudas), cópialo a `ai/handoff/historial/reporte-08.md` y cambia **Estado** de este archivo a «hecha». Escribe «REQUIERE REVISIÓN HUMANA» junto al cambio de constantes, la regla del 20 % y cualquier diferencia con la medición de la Tarea 07.
