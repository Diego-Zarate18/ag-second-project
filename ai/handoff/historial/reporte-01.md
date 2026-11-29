# Reporte · Tarea 01 · Sistema

**Estado:** hecha (Parte B probada en el equipo del usuario; faltan por medir la asimetría de sentidos y el punto lejos de calle)

## Resumen

1. **A · Contrato.** `contrato.py` tiene los modelos Pydantic v2 del contrato. Hay 6 archivos de ejemplo en `datos/`, que reproducen las cifras de las capturas.
2. **B · Valhalla.** Hay `docker-compose.yml`, `preparar.ps1`, README y el cliente `valhalla.py`. **El usuario ejecutó `preparar.ps1` en Windows y funcionó**: el recorte pesa 2.3 MB, los tiles tardaron 18.8 min y la matriz de 35×35 tardó 1.04 s. Las 2 pruebas de integración pasaron.
3. **C · API.** FastAPI tiene modo demo, ejecuciones en memoria, SSE con reenvío y `Last-Event-ID`, y el enganche `SIRUGA_MODO=real` listo para la Tarea 02.
4. **D · Interfaz.** Las 8 vistas están hechas en HTML, CSS y JS sin framework ni CDN: Leaflet, Chart.js, Geist y los íconos Lucide están dentro del repositorio.
5. **D · Flujo.** El recorrido completo en el navegador (1440×900 y 1280×720) funciona, igual que los 3 errores y la reanudación al recargar, durante la ejecución y en Resultados.
6. **E · Demostración.** `scripts/generar_demo.py` es determinista y ya generó `datos/demo_suchiapa.json` con el Valhalla real: 34 puntos, 22,910 kg.
7. **Pruebas.** `pytest`: 53 pasan y 2 se saltan solas cuando Valhalla está apagado. Con Valhalla encendido, `pytest -m valhalla` pasó las 2 (en el equipo del usuario). Hay 1 aviso de Starlette sobre `httpx`, que no es nuestro.
8. **Servidor.** Se probó de punta a punta en el equipo (salud, interfaz, 505 eventos SSE, resultado con 3 soluciones) y **quedó apagado**.
9. **Skills.** `/ponytail` no se usó, por indicación expresa del usuario. `/ui-ux-pro-max`, `/impeccable`, `/animate` e `/improve-animations` **no existen** en esta sesión; sus pasos se hicieron a mano. Code Connect falló por el plan de Figma.
10. **Revisión humana.** Lo marcado «REQUIERE REVISIÓN HUMANA»: carga de archivos, contrato, Docker y puertos, configuración de Valhalla, costos, factibilidad y decodificador de geometría. Sin push.

## Cómo levantarlo (3 líneas)

- **Sin Docker (demo):**

  ```powershell
  cd backend; ..\.venv\Scripts\Activate.ps1; $env:SIRUGA_MODO="demo"; uvicorn siruga.api.app:app --reload
  ```

  Luego abre http://localhost:8000.
- **Con Docker (Valhalla):**
  1. Ejecuta una vez `valhalla\preparar.ps1`.
  2. Corre `docker compose -f valhalla\docker-compose.yml up -d`.
  3. Comprueba que http://localhost:8002/status responda.
- **Real:** `$env:SIRUGA_MODO="real"` solo funcionará cuando exista `siruga/motor.py` (Tarea 02). Hasta entonces responde 503 con un mensaje claro.

## Commits (rama `development`, sin push)

| Commit | Parte |
|---|---|
| `6b6a391` | feat(contrato): modelos Pydantic del contrato y datos de ejemplo |
| `f83dd5b` | feat(valhalla): docker-compose, script de preparación y cliente con pruebas |
| `a40e047` | feat(api): API FastAPI con modo demo, ejecuciones en memoria y SSE |
| `270517f` | feat(interfaz): ocho vistas en HTML, CSS y JS sin framework, con PRODUCT.md y DESIGN.md |
| `1a003a9` | feat(demo): script para generar el escenario de demostración sobre calles reales |
| (este) | docs(handoff): reporte tarea 01 |

## Parte A · Contrato en código y datos de ejemplo — **REQUIERE REVISIÓN HUMANA** (contrato de datos)

| Qué | Archivo | Notas |
|---|---|---|
| Modelos Pydantic v2 | `backend/siruga/contrato.py` | `extra="forbid"` en el escenario; `formato_version == 1`; 13 códigos de problema; eventos validados según su tipo; `Resultado` con 3 soluciones como máximo. Solo valida forma: los pesos que no suman 1 se aceptan aquí. |
| Escenario | `datos/ejemplo_escenario.json` | 34 puntos y 22,910 kg (P17 con 420 kg). Flota V1–V5 de 38,000 kg. Valores por defecto del contrato. |
| Matrices | `datos/ejemplo_matrices.json` | 35×35 sintética: Haversine × 1.3, a 30 km/h, con asimetría pequeña. La nota «es de mentira» va en `datos/README.md`, no en un campo (ver Dudas). |
| Resultado | `datos/ejemplo_resultado.json` | Tres soluciones (ver la tabla siguiente) y 500 generaciones, con geometría en línea recta. |
| Sin solución | `datos/ejemplo_resultado_sin_solucion.json` | V3 06:00→14:22, retraso de 22 min. |
| Problemas | `datos/ejemplo_problemas.json` | P12 con 13,500 kg y flota de 38,000 kg contra 41,500 kg. |
| Eventos | `datos/ejemplo_eventos.jsonl` | 505 eventos: 4 de fase, 500 de progreso y 1 de terminado. |
| Pruebas | `backend/tests/test_contrato.py` | Cada ejemplo valida, un campo extra se rechaza y la ida y vuelta por JSON no pierde nada. |

Soluciones de `ejemplo_resultado.json`:

| Solución | Camiones | Tiempo | Costo | Distancia |
|---|---|---|---|---|
| S1 | 3 (V3/V2/V1) | 1001 min | $9,365 | 85.2 km |
| S2 | — | 1009 min | $9,298 | 86.0 km |
| S3 | 4 | 997 min | $9,512 | 84.6 km |

## Parte B · Valhalla — **REQUIERE REVISIÓN HUMANA** (Docker, puertos y configuración de Valhalla)

| Qué | Archivo | Estado |
|---|---|---|
| Compose | `valhalla/docker-compose.yml` | Imagen oficial `ghcr.io/valhalla/valhalla-scripted:latest`, contenedor `siruga-valhalla`, puerto **8002**. Probado por el usuario: levantó y respondió. |
| Preparación | `valhalla/preparar.ps1` | Recorta el `.pbf` de México con `osmium extract` (vía Docker) a la caja `-93.29,16.44,-92.99,16.74`. Sube `max_matrix_location_pairs` a 10000 y `max_locations` a 100 en `custom_files/valhalla.json`. Lo ejecutó el usuario en Windows y terminó con «Listo» (recorte, tiles, límites y prueba rápida). |
| Guía | `valhalla/README.md` | Pasos de principio a fin para Windows con WSL2. |
| Cliente | `backend/siruga/valhalla.py` | Ver detalle abajo. |
| Pruebas | `backend/tests/test_valhalla.py` | Unitarias con `httpx.MockTransport` (pasan). Las de integración (`@pytest.mark.valhalla`) se saltan solas. |
| `.gitignore` | — | Agregué `valhalla/fuente/` (extracto completo) además de `custom_files/` y `*.osm.pbf`. |

Detalle del cliente (`valhalla.py`):

- `estado`, `localizar`, `matrices` y `geometria`.
- Opciones de costeo: `auto` con `shortest: true`.
- `matrices` pide km y convierte el tiempo a minutos; deja `null` donde no hay camino.
- `geometria` decodifica polyline6 y une los tramos.
- Si Valhalla falla, lanza `ServicioNoDisponible`.

**Medido en el equipo del usuario (Windows, Docker Desktop):**

| Qué | Resultado |
|---|---|
| Recorte de Suchiapa (`suchiapa.osm.pbf`) | 2.3 MB, a partir de `mexico-latest.osm.pbf` (620 MB) |
| Construcción de tiles (primer arranque) | **18.8 min** |
| Matriz de 35×35 (`pytest -m valhalla -s`) | **1.04 s** |
| Prueba rápida de `preparar.ps1` | Depósito → P01: 1.105 km |
| Pruebas de integración | 2 pasaron |

No pude ejecutarlo yo: la VM de la sesión no tiene Docker («bash: docker: command not found»), así que el usuario corrió los comandos y me pegó la salida.

**Todavía sin medir:**

- si hay asimetría real de sentidos en las matrices,
- qué hace Valhalla con un punto lejos de toda calle.

- **Extracto:** el usuario descargó `mexico-latest.osm.pbf` (~650 MB) y quedó en `valhalla/fuente/`, que no se versiona.
- **Margen:** la caja de INEGI (16°29'–16°42' N, 93°02'–93°15' O) más unos 4 km por lado, para que las rutas que salen del municipio tengan calles.
- **Punto lejos de calle:** el cliente lo trata así. Si `/sources_to_targets` responde con el error 171 (ubicación sin calle), llama a `/locate` y deja `null` solo en los puntos que no se ubicaron. La API los convierte en el problema `punto_sin_conexion`. **Sigue sin verificarse con el Valhalla real.**

## Parte C · API (FastAPI)

| Qué | Archivo | Notas |
|---|---|---|
| App | `backend/siruga/api/app.py` | Ver la tabla de endpoints. Sirve `frontend/` en `/`. |
| Tubería | `api/ejecuciones.py` | `validando → calculando_matriz → optimizando → obteniendo_geometrias → terminado`, en un hilo por ejecución. Pide la geometría de las 3 soluciones **y** de `mejor_no_valida`. |
| SSE | `api/eventos.py` | `StreamingResponse` sin dependencias nuevas. Cada evento lleva `id:`. Una conexión nueva reenvía desde el principio o desde `Last-Event-ID`. Envía latido. |
| Motor de mentira | `backend/siruga/motor_demo.py` | Ver «Reglas del modo demo». |
| Pruebas | `backend/tests/test_api.py` | Flujo completo, orden de eventos, 409 y 200, reconexión, 422, salud, modo real con motor falso y la interfaz servida en `/`. |

Endpoints de `app.py`:

| Endpoint | Respuestas |
|---|---|
| `GET /api/salud` | Estado de la API y de Valhalla |
| `GET /api/ejemplo` | Escenario de ejemplo |
| `POST /api/validar` | Problemas encontrados |
| `POST /api/ejecuciones` | 202, o 422 con problemas |
| `GET …/eventos` | SSE |
| `GET …/resultado` | 409 mientras corre o tras un error; 200 al terminar; 404 si no existe |

**Reglas del modo demo** (`SIRUGA_MODO=demo`, que es el valor por defecto):

| Regla o variable | Efecto |
|---|---|
| `punto_excede_capacidad` | Un punto pesa más que el camión más grande. |
| `flota_insuficiente` | La demanda total supera la capacidad total. |
| `return_deadline` ≤ `09:00` | La ejecución termina con `ejemplo_resultado_sin_solucion.json`. |
| Progreso | Los 500 eventos salen de `ejemplo_eventos.jsonl`; las matrices y geometrías son líneas rectas. |
| `SIRUGA_DEMO_RETARDO_MS` | Pausa entre generaciones. |
| `SIRUGA_DEMO_SIMULAR_CAIDA=1` | Simula Valhalla apagado (evento `servicio_no_disponible`). Lo usé para la captura 09. |

## Parte D · Interfaz — **REQUIERE REVISIÓN HUMANA** (carga de archivos del usuario: `js/archivo.js`)

| Vista o pieza | Archivo | Comportamiento comprobado en el navegador |
|---|---|---|
| 01 Escenario | `js/vistas/escenario.js` | Modos depósito, agregar y mover. La ventana «Nuevo punto» acepta solo kg > 0 y permite eliminar y cerrar con Esc. Se puede arrastrar. La lista y los totales cambian al instante. |
| 02 Flota y jornada | `js/vistas/flota.js` | Agregar, editar, duplicar y eliminar camiones. «Tipo» rellena valores típicos. El consumo se muestra por tonelada y se guarda por kg (÷1000). Los horarios de salida se calculan. Al tocar una barra se edita su factor (mínimo 1.00). |
| 03 Algoritmo | `js/vistas/algoritmo.js` | Los pesos suman 1 y se reparten en proporción (`range`, accesible con teclado). La revisión sale de `POST /api/validar` con espera de 300 ms. Cada problema es un enlace a donde se corrige. «Ejecutar» queda deshabilitado si hay problemas. |
| 04 Ejecución | `js/vistas/ejecucion.js` | Fases, porcentaje y tiempo restante estimado. La gráfica se actualiza con `update('none')`. No dibuja rutas. El avance se anuncia cada 25 %. **Se reanuda al recargar** (id en `sessionStorage`). |
| 05 Resultados | `js/vistas/resultados.js` | El selector de 3 soluciones cambia rutas, tarjetas y totales. Hay 5 estilos de ruta con etiqueta «V#». La gráfica es fija. Al recargar se vuelve a pedir el resultado. |
| 06 Comparar | `js/vistas/comparar.js` | Modal. Resalta el mejor valor solo si es único, incluido «Último regreso». «Ver en el mapa» cambia de solución. |
| 07 y 08 Errores, y servicio caído | `js/vistas/errores.js` | Foco atrapado, Esc, `alertdialog` y botones de acción («Editar P17», «Ir a Flota»). Sin solución dibuja `mejor_no_valida`. El servicio caído reutiliza el diálogo de 08. |
| Barra superior | `js/app.js` | Pasos, estado, Guardar y Cargar, y el botón principal (deshabilitado, «Ejecutando…» o «Ejecutar de nuevo»). Tras cargar un archivo vuelve a Escenario. |
| Guardar y cargar | `js/archivo.js` | Valida versión, campos y tipos, y rechaza campos extra. Un archivo inválido muestra un aviso y no cambia nada. |
| Tokens y componentes | `css/tokens.css`, `css/componentes.css`, `css/vistas.css` | Variables y estilos de texto de Figma (Componentes base 22:33). |
| Documentos | `PRODUCT.md`, `DESIGN.md` | Escritos a partir de lo ya decidido; no rediseñan nada. |

Capturas en `ai/handoff/capturas/` (no se versionan):

- **A 1440×900:** `t01-01-escenario.png` … `t01-06-comparar.png`, `t01-07-escenario-imposible.png` (P17 con 13,500 kg), `t01-08-sin-solucion.png` (cierre 09:00) y `t01-09-servicio-no-disponible.png`.
- **A 1280×720:** las mismas, con sufijo `-1280`.

**Tiles del mapa:** CARTO Positron (`light_all`), claro, con atribución visible y configurable en `config.js`. Lo elegí porque deja destacar las rutas lima y negras sin filtros CSS. En las capturas el mapa base sale vacío: el proxy de la sesión bloquea `cartocdn.com`. En el equipo del usuario debe cargar.

### Diferencias con el diseño (y por qué)

| Vista | Diferencia | Motivo |
|---|---|---|
| 01 y todas | Sin mapa base en las capturas | Proxy de la sesión, no del código. |
| 03 | «Tamaño de torneo» y «Penalización λ» son de solo lectura | No forman parte del escenario del contrato §1; los fija el algoritmo (`config.js → algoritmoFijo`). |
| 03 | El texto «Suele tardar entre 1 y 2 minutos» cambió por «Se prueban N soluciones (población × generaciones)» | No hay forma honesta de saber la duración antes del algoritmo real. |
| 04 | La pastilla dice «Las rutas aparecen en el mapa al terminar» y no hay rutas en vivo | La tarea lo prohíbe: los eventos de progreso no traen rutas. |
| 05 | El tooltip de parada dice «V3 · parada k de n» en lugar de «llega 10:52» | El contrato no tiene hora de llegada por parada. |
| 05 | Rutas en línea recta en modo demo | Modo demo sin Valhalla. Con `real` usan la geometría por calle. |
| 05 | Rutas 4 y 5 propuestas: blanca con borde tinta (punteada fina) y grafito con borde lima | El diseño solo define 3; la tarea pide 2 más dentro de la paleta. |
| 06 | Fila «Último regreso» añadida; los botones dicen «En el mapa» y «Ver en el mapa» | La tarea pide resaltar el último regreso. |
| 08 | Con un cierre a las 09:00, el texto dice «faltan 22 minutos» y «regresa 14:22» | Son cifras fijas del ejemplo del modo demo y no cuadran con un cierre a las 09:00. Con el motor real saldrán de la violación. |
| 1280×720 | Los paneles se desplazan (Algoritmo, Ejecución, Flota) y se oculta el texto de estado de la barra (< 1380 px) | El diseño está hecho a 1440×900; así no se corta nada. |

### Calidad: crítica, pulido y auditoría de movimiento (hechas a mano; ver Skills)

**Crítica y pulido** (una sola tanda):

- Controles:
  - el zoom del mapa se movía bajo el panel derecho; ahora se recorre;
  - «Agregar punto» se partía en dos líneas.
- Barra superior:
  - los pasos estaban desalineados; ahora van centrados en el espacio libre, como en Figma;
  - el estado de la barra ahora depende del paso, como en el diseño.
- Textos y cifras alineados con Figma en 02, 03, 04 y 05: títulos, etiquetas y el formato «8,000».
- El aviso para lectores de pantalla ahora sale cada 25 % y no en cada generación.

**Auditoría de movimiento:**

- Solo se anima `transform` y `opacity`. La única excepción es `stroke-dashoffset` para dibujar la ruta.
- No se anima escribir ni agregar o mover puntos, y la gráfica en vivo no se anima.
- `prefers-reduced-motion` reduce animaciones y transiciones a 1 ms.
- No hubo hallazgos de severidad alta que corregir.

**Errores corregidos en la verificación:**

- Al recargar, el corte del SSE se interpretaba como «ejecución perdida» y la borraba de la sesión. Ahora se ignora durante `beforeunload`/`pagehide`.
- Recargar en Resultados perdía el resultado. Ahora se guarda su id y se vuelve a pedir.

### Estructura añadida

`frontend/js/app.js` no estaba en el árbol de la tarea. Es el arranque: router de vistas, barra superior, validación con espera y restauración de la sesión. Sin él, esa lógica quedaría repartida en las vistas. `motor_demo.py` vive en `backend/siruga/`, como en el árbol, y no en `api/`, como decía el texto.

## Parte E · Escenario de demostración (provisional)

| Qué | Archivo | Estado |
|---|---|---|
| Script | `scripts/generar_demo.py` | Ver el detalle abajo. Si Valhalla no responde, sale con código 2 y un mensaje claro (comprobado). Con Valhalla real corrió sin errores. |
| Pruebas | `backend/tests/test_generar_demo.py` | Con un Valhalla falso: es determinista, 34 puntos, suma exacta, separación mínima y error si no hay calle. |
| `datos/demo_suchiapa.json` | — | **Generado** con Valhalla real. Depósito: 16.624398, −93.103096. 34 puntos, 22,910.0 kg, distancia máxima entre puntos (línea recta): 4.37 km. |

Detalle de `generar_demo.py`:

- Semilla 20261129.
- 34 candidatos al azar en un disco de 2.2 km alrededor del centro (16.6244, −93.1031).
- Cada punto y el depósito se ajustan a la calle con `/locate`.
- Separación mínima de 120 m entre puntos.
- Demandas de 300 a 3,500 kg que suman **exactamente 22,910 kg**.
- El resto de los datos sale de `ejemplo_escenario.json`.
- El resultado se valida con `contrato.py`.

## Dudas y decisiones tomadas sin preguntar

1. **Aptitudes del ejemplo.** Con pesos iguales, 0.535, 0.531 y 0.528 no salen de las referencias del contrato. Conservé las referencias de ejemplo del contrato (1012 / 9800 / 88.1) y las aptitudes de las capturas. **Duda de contrato (REQUIERE REVISIÓN HUMANA):** ¿cómo se normaliza la aptitud en `referencias`?
2. **Nota de las matrices.** La nota va en `datos/README.md` y no como campo `"nota"`: ese campo no está en el contrato §2 y no edité el contrato.
3. **Excepciones del motor.** Un error inesperado se emite como `error` de tipo `servicio_no_disponible`, porque el contrato no tiene otro tipo. Si el motor real lanza otras excepciones, la Tarea 02 podría necesitar un tipo `error_interno`.
4. **`/resultado` tras un error** responde 409, no 404. La ejecución existe, pero no tiene resultado.
5. **Costos y factibilidad — REQUIERE REVISIÓN HUMANA.**
   - El texto de 02 sobre cómo se calcula el costo es descriptivo.
   - La revisión de 03 lista frases de factibilidad («alcanza», «ningún punto supera…»); solo se muestran cuando `/api/validar` responde `ok`.
   - En modo demo, la validación real son solo las 2 reglas de arriba.
6. **Decodificador de geometría — REQUIERE REVISIÓN HUMANA.** El polyline6 de `valhalla.py` está probado con un ejemplo codificado a mano. Las pruebas de integración pasaron con Valhalla real, pero no se revisó a ojo una ruta decodificada sobre el mapa.
7. **Code Connect.** `get_code_connect_suggestions` funcionó (el componente Campo, 23:54, no estaba conectado). `send_code_connect_mappings` respondió «MCP publishing is not available on this plan. Use the Code Connect CLI to publish connections.» No creé archivos `*.figma.js`, porque sin publicarlos no sirven y añadirían una dependencia (CLI de Figma).
8. **Comparación final con el diseño.** Las vistas se construyeron leyendo Figma con el MCP (`get_design_context` y `get_variable_defs`). Para la pasada final de comparación usé los PNG de `docs/diseno/` (02, 03, 04, 05), no `get_screenshot`. Lo hice para ahorrar tiempo, no porque Figma fallara.
9. **Tiempo restante estimado.** Se calcula como tiempo transcurrido ÷ generaciones hechas × generaciones que faltan.
10. **El texto «Deja esta pestaña abierta»** de la vista 04 se mantuvo del diseño, aunque recargar ya no pierde el avance.

## Corrección posterior

- **Mapa base.** Con CARTO Positron el mapa dibujaba «API KEY REQUIRED» sobre todo el fondo (CARTO ahora exige llave). No lo vi antes porque el proxy de mi entorno bloqueaba los mosaicos. Lo cambié a Esri Light Gray Canvas en `frontend/config.js` (sin llave, mismo aspecto gris claro, con atribución). **Sin verificar a ojo**: mi entorno sigue sin llegar a Esri; el usuario debe confirmar que se ve bien.

## Skills usadas

| Skill | Parte | Qué cambió gracias a ella |
|---|---|---|
| `/ponytail` | — | **No se usó**, por indicación expresa del usuario («No uses ponytail»), que tiene prioridad sobre CLAUDE.md. |
| `/figma-design-to-code` | D | Lectura de cada frame con `get_design_context` y `get_variable_defs`. Tokens, textos y medidas salen de Figma. Los íconos y el camión se exportaron como SVG exactos con `exportAsync`. |
| `/figma-use` | D | Exportación de los recursos (logo, depósito, camión isométrico) desde el archivo de Figma. |
| `/figma-code-connect` | D | No se pudo: el plan de Figma no permite publicar mapeos por MCP (ver Dudas 7). |
| `/ui-ux-pro-max` | D | No se pudo: no existe en esta sesión (búsqueda de skills vacía). Apliqué sus puntos a mano: contraste, foco, etiquetas, `aria-live` y gráfica sin animar. |
| `/impeccable` | D | No se pudo: no existe. `PRODUCT.md` y `DESIGN.md` se escribieron a mano a partir del grafo; la crítica y el pulido se hicieron a mano (ver Calidad). |
| `/animate` | D | No se pudo: no existe. Curvas y duraciones según la tarea: ~200 ms con `cubic-bezier(0.16,1,0.3,1)` y 400 ms para la ruta. |
| `/improve-animations` | D | No se pudo: no existe. Auditoría a mano en una pasada (ver Calidad). |

## Pendiente para quien siga

- Medir la asimetría de sentidos (comparar `d[i][j]` con `d[j][i]` en una matriz real) y el comportamiento con un punto lejos de toda calle.
- Revisar sobre el mapa una ruta con geometría real decodificada.
- El aviso de deprecación de Starlette sobre `httpx` en `TestClient` no afecta las pruebas.
- Apagar Valhalla al terminar: `docker compose -f valhalla\docker-compose.yml down` (ya apagado al cierre de esta sesión).
