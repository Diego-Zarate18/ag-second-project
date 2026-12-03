# Tarea 11 · Comparar las soluciones y calles visibles en el mapa

**Estado:** lista
**Escrita:** 2026-12-03 · sesión de diseño
**Rama:** `development`. Copia principal, sin worktree. Si `origin/main` tiene commits que `development` no tiene, haz `git merge origin/main` antes de empezar. Sin push.
**Grafo:** 2.5 (**no lo edites**) · **Contrato:** `ai/contrato.md` v1.2 (**no lo edites**; si una parte lo necesita, anótalo en «Dudas»)
**Skills:** `/ponytail` (nivel full). Interfaz: las de CLAUDE.md (regla 8) que existan en la sesión; las que no existan, hazlas a mano y dilo.
**Dispositivo:** necesita Valhalla encendido (Windows con Docker Desktop). **No reconstruyas tiles.**

**No cambia el algoritmo, el contrato ni los resultados.** Dos partes independientes: A arregla una inconsistencia y B agrega una ayuda visual para colocar puntos.

## Lectura obligatoria
`CLAUDE.md`, `ai/prompt-universal.md`, `ai/README.md`, `SIRUGA_grafo_conocimiento.json` (BC-R21, BC-R15, zona), `ai/contrato.md`, `docs/diversidad-de-soluciones.md`, `valhalla/README.md`, `valhalla/contorno.ps1`, `ai/handoff/historial/reporte-10.md` y Figma `5:450` (Resultados) y `26:98` (Escenario) con `/figma-design-to-code`. Lee Figma directamente, no solo imágenes.

## Parte A · Falta el botón «Comparar las N soluciones»
**Lo que observó el usuario:** con su escenario ya no aparece el botón de abajo del panel de Resultados, el que abría la vista con las gráficas de las 3 mejores soluciones (costo, tiempo, camiones…). Su captura muestra el panel hasta «No enviados: V6 · V13 · V17 · V19» y nada debajo.

**Lo que ya revisó el chat de diseño (comprobado en el código):** `resultados.js` muestra el botón **solo si `soluciones.length > 1`**, y el `git diff` de la Tarea 10 no tocó ni esa condición ni `.panel__pie`. Es decir, no se perdió el botón: lo más probable es que esta corrida **terminó con 1 sola solución**. El reporte 10 dice que con la semilla 1 «solo quedó 1 solución factible después de A; sin semilla salieron 3». **Es una inferencia; no se reprodujo.**

1. **Reproduce con el escenario del usuario** (`datos/siruga-escenario-2026-12-03.json`), modo real, en el navegador, **sin semilla**, 5 corridas, y también con las semillas 1 a 5 por la API: cuántas soluciones devuelve cada una (`resultado.soluciones.length`), y si la interfaz muestra o no el botón. Confirma o descarta la inferencia.
2. **Si es solo 1 solución,** averigua por qué, sin cambiar el algoritmo: cuántas soluciones factibles distintas llegan a existir por corrida y cuántas descarta el filtro de diversidad (`min_puntos_movidos`, BC-R21). Hipótesis a comprobar: con 82 h y 11 de 12 camiones muchas combinaciones dejan de ser factibles y el archivo de candidatas se queda con 1. Reporta los números en una tabla corta, como en `docs/diversidad-de-soluciones.md` (agrega la sección 4 «Con la zona ampliada»). **Si la causa pide cambiar el algoritmo o el umbral, no lo cambies: propón la opción y déjala en «Dudas».**
3. **Arregla la interfaz** (esto sí): el botón se ve **siempre** que haya resultado, para que el usuario no crea que se perdió. Con 2 o 3 soluciones, funciona como hoy. Con 1, está desactivado (`disabled`, con `aria-disabled`) y debajo dice, con la clase de texto auxiliar que ya exista: «Solo se encontró 1 solución. Ejecuta de nuevo para obtener más.» Sin color nuevo. Prueba de Node de la función pura que decide el estado del botón (0, 1, 2, 3 soluciones).
4. Comprueba también el caso inverso: con 3 soluciones el botón sigue abriendo la vista Comparar y vuelve sin perder la selección.

## Parte B · Calles de Suchiapa en el mapa
**Pedido por el usuario:** *«que en Suchiapa pudieran pintarse o resaltarse las calles, para no estar adivinando y colocando puntos al azar… esto mismo aplicaría para los puntos.»* Hoy solo hay un aviso de «a X m de la calle» **después** de ejecutar.

**Idea (el chat de diseño no la ha medido; mide antes de decidir):** extraer las calles **por las que Valhalla puede ir en auto** del mismo `valhalla/fuente/mexico-latest.osm.pbf` y mostrarlas como capa, y calcular en el navegador, sin pedir nada a Valhalla, a cuántos metros queda de la calle más cercana un punto al colocarlo o moverlo.

1. **Extracción.** `valhalla/calles.ps1` (como `contorno.ps1`): `osmium tags-filter` con `w/highway=motorway,trunk,primary,secondary,tertiary,unclassified,residential,living_street,service` y sus `_link`, recortado a la caja del **municipio de Suchiapa + 2 km** (no toda la caja de Valhalla, que incluye Tuxtla y pesaría mucho), y `osmium export` a GeoJSON. Un script de `scripts/` (biblioteca estándar, como `contorno_suchiapa.py`) simplifica con Douglas-Peucker de ~5 m y reduce decimales a 5. Salida: `frontend/datos/calles_suchiapa.geojson`.
2. **Tamaño.** **Mide** líneas, vértices y KB. Tope de 1.5 MB. Si lo pasa, sube la tolerancia o quita `service`; dilo. Si aun así no cabe, propón la alternativa en «Dudas» (por ejemplo, partir en teselas por zoom) y no la hagas.
3. **Dibujo.** Capa de líneas finas (1.5 px) con un color de token existente, **debajo de rutas y puntos y encima de la máscara**, sin interacción, con renderizador canvas si pesa menos. Aparece a partir de `ZOOM_CALLES` (en `config.js`, empieza en 14) y no tapa clics ni tooltips. Un conmutador «Calles» en la leyenda (activado por defecto) con la misma muestra de las demás entradas; solo se muestra en la vista Escenario y al colocar puntos, y se puede ocultar en Resultados si estorba a las rutas (decide y justifica). Atribución «© OpenStreetMap» ya existe.
4. **Distancia a la calle, sin servidor.** Función pura en un archivo nuevo (por ejemplo `calles.js`): distancia en metros de un punto al segmento más cercano de la red (proyección plana local, suficiente a esta escala); índice espacial simple (cuadrícula) para no recorrer todos los segmentos cada vez.
5. **Al colocar y mover puntos o el depósito:** el cursor muestra en vivo «a 35 m de la calle» (tooltip del marcador temporal). Si pasa de `DISTANCIA_AVISO_PUNTO_M` (constante, 100 m como la del depósito), el marcador del punto lleva el anillo de aviso ya existente y el panel Escenario lista «P07 está a 180 m de la calle». **Aviso, no bloquea.** Al cargar un escenario también se revisan todos los puntos y el depósito.
6. **Ajustar a la calle (opcional, es decisión del usuario):** un botón «Ajustar a la calle» que mueve el punto al punto de la red más cercano **solo si el usuario lo pulsa**. No ajustes automáticamente: cambiaría las coordenadas que el usuario eligió. Si no cabe en la tarea sin crecerla, déjalo en «Dudas».
7. **Pruebas de Node:** distancia a segmento (sobre el segmento, extremo, lejos, red vacía), el índice contra una búsqueda exhaustiva en 200 puntos al azar, el mensaje y el umbral.
8. **No es la misma red que Valhalla.** Valhalla decide con su propia lista de calles y sentido; el aviso es una **estimación**. Compárala: para los 42 puntos del escenario del usuario y la demo, tabla con la distancia que calcula esta función y la que da `localizar` (la API), y la diferencia máxima. Reporta cuántos puntos quedarían en distinto lado del umbral de 100 m.

## Parte C · Comprobación
1. Capturas en `ai/handoff/capturas/t11-*.png`: botón desactivado con 1 solución y activo con 2 o 3; Escenario con calles y un punto colocándose con su distancia; un punto lejos de la calle con el aviso; Resultados con las calles encendidas y apagadas. Las capturas de calles con zoom suficiente para verlas.
2. La demo sigue igual (mismos resultados y sus soluciones) y sin avisos nuevos si sus puntos están sobre las calles.
3. `pytest` y todos los `*.test.mjs` en verde; servidores y Valhalla apagados; `git diff` vacío en `backend/siruga/genetico`, `datos/` y contrato.

## Paso final · Reporte
- Commits sin coautores y sin `push`: `fix(interfaz): el botón de comparar se ve siempre y explica cuando hay una sola solución`, `docs: soluciones con la zona ampliada`, `feat(interfaz): calles de Suchiapa y distancia a la calle al colocar puntos`, `docs(handoff): reporte tarea 11`.
- `ai/handoff/reporte.md` (resumen de 10 líneas, tabla por parte, la tabla de soluciones por corrida de la Parte A, tamaño del GeoJSON y la comparación con `localizar`, diferencias con Figma, dudas, skills), copia a `historial/reporte-11.md`, **Estado** «hecha». «REQUIERE REVISIÓN HUMANA» junto a la causa de la solución única, el umbral de 100 m y la lista de calles incluida.
