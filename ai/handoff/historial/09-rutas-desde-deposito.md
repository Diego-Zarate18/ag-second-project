# Tarea 09 · Las rutas salen y regresan al marcador del depósito

**Estado:** lista
**Escrita:** 2026-12-02 · sesión de diseño
**Rama:** `development`. Copia principal, sin worktree. Si `origin/main` tiene commits que `development` no tiene, haz `git merge origin/main` antes de empezar. Sin push.
**Grafo:** 2.5 (**no lo edites**; ver TD-23) · **Contrato:** `ai/contrato.md` v1.2 (**no lo edites**)
**Skills:** `/ponytail` (nivel full). Interfaz: las de CLAUDE.md (regla 8) que existan en la sesión, en especial `/animate` para el tramo de acceso; las que no existan, hazlas a mano y dilo.
**Dispositivo:** necesita Valhalla para comprobar (Windows con Docker Desktop: `docker compose -f valhalla/docker-compose.yml up -d`).

Es **una sola tarea con un único propósito**: que en el mapa las rutas de las tres soluciones se vean salir del depósito y regresar a él. **No cambia el algoritmo ni los resultados.**

## El problema (observado por el usuario y revisado en el código)
En `datos/siruga-escenario-2026-12-03.json` el depósito está en (16.450667, −93.284912), fuera de la calle. Valhalla acerca cada ubicación a la calle más cercana, así que la geometría de `/route` (`valhalla.geometria`) **empieza y termina en ese punto de la calle**, no en el marcador. En el mapa todas las rutas convergen a unos metros del icono del depósito y parece que no salen de él (capturas del usuario; el camión animado también arranca ahí). La matriz de Valhalla también mide desde ese punto de la calle, así que el tramo sin calle no entra en distancia ni tiempo (TD-23 del grafo).

## Lectura obligatoria
1. `CLAUDE.md`, `ai/README.md`.
2. `frontend/js/mapa.js` (`dibujarEscenario`, `dibujarRutas`, `animarTrazo`), `frontend/js/animacion.js` (recorrido de los camiones), `backend/siruga/valhalla.py` (`localizar`, `geometria`), `backend/siruga/api/ejecuciones.py` (`agregar_geometrias`, validación).
3. Figma, diseño 05 Resultados (`5:450`): cómo se ve la ruta junto al depósito.

## Reglas
1. **Ningún dato del resultado cambia**: ni `geometria` del contrato, ni distancias, ni tiempos, ni aptitudes. `git diff --stat -- backend/siruga/motor.py backend/siruga/genetico backend/siruga/evaluacion.py backend/siruga/simulacion.py datos ai/contrato.md` vacío.
2. Lo que se dibuja sin calle se distingue de lo que sí es calle: nunca se pinta como si fuera ruta evaluada.

---

## Parte A · Tramo de acceso en el mapa
1. Al dibujar una solución, si el primer punto de la geometría de las rutas está a más de `DISTANCIA_ACCESO_MIN_M` (constante en `config.js`, 10 m) del depósito, dibuja **un solo tramo de acceso** del marcador del depósito a ese punto (es el mismo para todas las rutas; si alguna empieza o termina en otro punto, dibuja también el suyo). Recta, punteada, delgada (2 px, `#4d4d4d`, `dashArray` corto), debajo de las rutas y del marcador, sin borde de 10 px. Así se ve que todas salen del depósito sin fingir una calle.
2. Igual al regreso (último punto de la geometría → depósito); normalmente es el mismo tramo.
3. Leyenda del mapa: solo si hay tramo de acceso, agrega «Acceso al depósito» con la muestra punteada (sigue el estilo de las otras entradas). Tooltip del tramo: «Acceso sin calle: X m (no entra en distancia ni tiempo)», con X = distancia en línea recta, redondeada a metros.
4. **Animación:** el camión arranca en el marcador del depósito, recorre el tramo de acceso y sigue la ruta; al regresar, entra por el tramo hasta el marcador. Sin cambiar la hora: el tramo de acceso dura 0 min en el reloj del recorrido (se recorre en una fracción fija y corta de la animación, decide lo más simple con `/animate` y dilo).
5. Con «Comparar» y al cambiar de solución, el tramo se redibuja igual. Respeta `prefers-reduced-motion` como el resto.

## Parte B · Avisar cuando el depósito está lejos de la calle
1. En la validación de la API (modo real), usa `valhalla.localizar` para el depósito. Si la calle más cercana queda a más de `DISTANCIA_AVISO_DEPOSITO_M` (constante con nombre, 100 m), agrega un **aviso** (no un problema que bloquee): «El depósito está a X m de la calle más cercana; las rutas salen desde esa calle. Muévelo a una calle si quieres más precisión.» Si el contrato no tiene dónde poner avisos, **no lo cambies**: muéstralo en la interfaz con lo que ya exista para avisos y dilo en «Dudas».
2. Reporta en el reporte cuántos metros hay en el escenario del usuario.

## Parte C · Comprobación
1. Con `SIRUGA_MODO=real` y el escenario del usuario: capturas de las Soluciones 1, 2 y 3 cerca del depósito (zoom suficiente) y del recorrido animado al salir, en `ai/handoff/capturas/t09-*.png`.
2. Con un depósito sobre la calle (la demo) **no** debe aparecer el tramo ni el aviso.
3. Pruebas de Node para la función pura que decide si hay tramo (distancia y umbral) y de `pytest` para el aviso del depósito (con Valhalla simulado, como en `test_valhalla.py`).
4. `pytest` y todos los `*.test.mjs` en verde; servidores y Valhalla apagados.

## Parte D · Contorno de Suchiapa y aviso fuera del territorio
Es la **última parte**; hazla después de A, B y C. Solo es visual y de aviso: **no bloquea ejecutar** y no cambia resultados ni contrato.
1. **Contorno.** Extrae el límite municipal de Suchiapa (relación administrativa de OSM) de `valhalla/fuente/mexico-latest.osm.pbf` con `osmium` en Docker, como hace `valhalla/preparar.ps1`. Simplifícalo y guárdalo en `frontend/datos/suchiapa.geojson` (pocos KB, versionado; el archivo `.pbf` sigue sin versionarse). Deja el comando usado en `valhalla/` o en el reporte para repetirlo. Comprueba que la forma es la de Suchiapa (captura sobre el mapa) y dilo en el reporte: **no está verificado** que coincida con el límite oficial del INEGI.
2. **Dibujo.** Contorno fino del municipio y una **máscara gris suave fuera de él**, debajo de rutas y puntos, sin interacción (no debe tapar clics ni tooltips). Entrada «Suchiapa» en la leyenda. Atribución «© OpenStreetMap» en la línea de créditos del mapa. Colores desde los tokens de Figma/CSS existentes, sin inventar otros; si falta uno, dilo en «Dudas». `prefers-reduced-motion`: sin animación.
3. **Aviso.** Función pura en el navegador (punto dentro de polígono, sin pedir nada a Valhalla) al colocar o mover un punto o el depósito, y al cargar un escenario. Si cae fuera: marca el punto y muestra «P07 está fuera de Suchiapa» con lo que ya exista para avisos. **No bloquea**: el límite real de Valhalla es la caja del recorte (municipio + ~4 km), así que un punto fuera del municipio puede funcionar. No toques los errores 154/170/171 que ya maneja el backend.
4. **Pruebas.** Node para la función punto-en-polígono (dentro, fuera, borde, polígono con huecos o varias partes) y para el mensaje. Captura `ai/handoff/capturas/t09-suchiapa.png` con el contorno y otra con un punto en Tuxtla marcado. El escenario del usuario (42 puntos) debe verse sin avisos.

## Paso final · Reporte
- Commits sin coautores y sin `push`: `fix(interfaz): las rutas salen del depósito con un tramo de acceso`, `feat(api): aviso de depósito lejos de la calle`, `feat(interfaz): contorno de Suchiapa y aviso fuera del territorio` y `docs(handoff): reporte tarea 09`.
- `ai/handoff/reporte.md` (resumen de 10 líneas, tabla por parte A–D, metros del escenario del usuario, diferencias con Figma, dudas, skills), copia a `historial/reporte-09.md`, **Estado** «hecha». «REQUIERE REVISIÓN HUMANA» junto al aviso de la API y a los umbrales.
