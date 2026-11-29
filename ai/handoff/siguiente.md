# Tarea 01 · Sistema: contrato, Valhalla, API e interfaz

**Estado:** lista
**Escrita:** 2026-11-29 · sesión de diseño
**Rama:** `development` (créala desde `main` si no existe). Copia principal, sin worktree.
**Grafo:** 2.3 · **Contrato:** `ai/contrato.md` v1
**Skills:** `/ponytail` (nivel **full**, todo el trabajo), y en la Parte D, obligatorias: `/ui-ux-pro-max`, `/impeccable`, `/animate`, `/improve-animations`, `/figma-design-to-code` y `/figma-code-connect`. Detalle en «Skills y modo de trabajo».
**Dispositivo:** Windows con Docker Desktop (WSL2) y PowerShell.

Eres el desarrollador de la mitad «sistema» de SIRUGA: contrato de datos en código, Valhalla propio,
API con FastAPI e interfaz web. **El algoritmo no es parte de esta tarea**: lo hará la Tarea 02 (otra
persona, más adelante). Tú trabajas contra un motor de mentira (modo demo) que devuelve datos de
ejemplo; cuando llegue el real, se cambia sin tocar la interfaz.

## Lectura obligatoria
1. `CLAUDE.md` y `ai/README.md` (reglas y método).
2. `ai/contrato.md` — la forma exacta de los datos. **Es tu especificación.**
3. `SIRUGA_grafo_conocimiento.json`, solo estas secciones: `architecture` (incluido
   `interface.visual_direction` y `interface.views_designed`), `data_contract`,
   `reference_values.zone`, `technical_debts_and_validation` (TD-20, TD-21, TD-22), `scope`.
4. **El diseño en Figma es la fuente de verdad visual. Léelo directamente con el MCP de Figma**,
   no te guíes por imágenes: https://www.figma.com/design/wKo4YY7ojVWUc3SnUS6O9q/SIRUGA?node-id=0-1
   (archivo `wKo4YY7ojVWUc3SnUS6O9q`, página «SIRUGA · Vistas»). Antes de llamar a
   `get_design_context`, carga la skill `/figma-design-to-code`. Frames (id de nodo): 01 Escenario
   `25:26`, 02 Flota y jornada `26:98`, 03 Algoritmo `28:237`, 04 Ejecución en vivo `29:320`,
   05 Resultados `5:450`, 06 Comparar `30:362`, 07 Escenario imposible `31:397`,
   08 Sin solución válida `32:507` y Componentes base `22:33`. Para cada vista: `get_design_context`
   (estructura, medidas, textos), `get_variable_defs` (tokens: colores, radios, espacios) y
   `get_screenshot` para comparar al final. Los textos, medidas y tokens salen de Figma, no de memoria.
   Los PNG de `docs/diseno/` son **solo respaldo**: úsalos únicamente si el MCP de Figma no
   responde, y dilo en el reporte.

## Cómo trabajar esta tarea
Cinco partes **en orden**, un commit por parte (más los que hagan falta), `pytest` verde en cada
commit. No edites el grafo ni `contrato.md`: si algo no cuadra, anótalo en «Dudas» del reporte.
Alcance **cerrado**: no agregues funciones que no estén aquí ni en el grafo (sin cancelar ejecución,
sin guardar resultados, sin base de datos, sin autenticación, sin versión móvil).

**Si algo se atora:** si Docker/Valhalla no arranca en esta máquina, no te detengas: haz las partes
A, C (modo demo), D y E en lo posible, deja la Parte B con lo que sí pudiste (archivos,
script, cliente con pruebas simuladas) y repórtalo con el mensaje exacto del error.

---

## Estructura del repositorio
Ya existen `backend/siruga/` (con `genetico/` vacío), `backend/tests/`, `datos/`, `frontend/`,
`pytest.ini` y `requirements.txt`. Al terminar debe verse así (lo marcado «Tarea 02» no lo creas):

```text
PRODUCT.md  DESIGN.md  CLAUDE.md  README.md  requirements.txt  pytest.ini
backend/
  siruga/
    contrato.py          modelos Pydantic (Parte A)
    valhalla.py          cliente de Valhalla (Parte B)
    motor_demo.py        motor de mentira para el modo demo (Parte C)
    motor.py             Tarea 02 (validar y ejecutar reales); no lo crees
    api/  app.py  ejecuciones.py  eventos.py
    genetico/            Tarea 02; déjalo vacío
  tests/                 test_contrato.py, test_valhalla.py, test_api.py, test_entorno.py
datos/                   ejemplo_*.json, problemas, eventos.jsonl, demo_suchiapa.json
scripts/                 generar_demo.py
valhalla/                docker-compose.yml, preparar.ps1, README.md (los datos pesados no se versionan)
frontend/                árbol de la Parte D
docs/diseno/  ai/
```
Puedes ajustar nombres **dentro de `api/`** y de `tests/` si hace falta. **No muevas ni renombres**
`contrato.py`, `valhalla.py`, `motor.py`, `genetico/` ni la carpeta `datos/`: la Tarea 02 depende de
esas rutas. Cualquier otro cambio de estructura, justificado en el reporte.

---

## Skills y modo de trabajo
Esta tarea corre **sin supervisión** hasta que termines; nadie contestará preguntas. Decide lo más
razonable, anótalo en «Dudas» del reporte y sigue (solo te detienes ante lo que dice «Si algo se atora»).

| Skill | Dónde | Para qué |
|---|---|---|
| `/ponytail` (nivel **full**) | Todas las partes | Cambio mínimo que resuelve la tarea; sin sobreingeniería ni abstracciones de más. No recorta lo que esta tarea pide: contrato, pruebas, accesibilidad y movimiento siguen completos. |
| `/ui-ux-pro-max` | Parte D | Reglas de UX y accesibilidad, tipografía, gráficas (Chart.js) y guías de HTML plano. Úsala con `--stack html-tailwind` solo como referencia: aquí no hay Tailwind ni framework. |
| `/impeccable` | Parte D | Crear `PRODUCT.md` y `DESIGN.md`, y revisión final de calidad (`critique` y `polish` sobre las 8 vistas). La dirección visual **ya está aprobada**: no la reemplaces. |
| `/animate` | Parte D | Construir cada animación decidiendo primero si debe existir (frecuencia, propósito), con curvas y duraciones de la skill. |
| `/improve-animations` | Parte D, al final | Auditoría de todo el movimiento; aplica solo hallazgos de severidad alta. Una pasada. |
| `/figma-design-to-code` | Parte D, al leer cada vista | Obligatoria antes de `get_design_context`: cómo adaptar el diseño de Figma a HTML/CSS plano, reutilizando tokens y componentes. |
| `/figma-code-connect` | Parte D, al final | Mapear los componentes base del Figma a sus equivalentes en `frontend/` (archivos `*.figma.js`). Si el plan de Figma no lo permite o falla, déjalo documentado en «Dudas» y sigue. |

Antes de usar cada skill, cárgala con la herramienta de skills. En el reporte, tabla de
**skills usadas**: cuál, en qué parte y qué cambió gracias a ella (o «no se pudo» y por qué).

---

## Parte A — Contrato en código y datos de ejemplo

**Objetivo:** que el contrato exista como código y como archivos de ejemplo, para que los dos lados
construyan contra lo mismo (la interfaz ahora, el algoritmo en la Tarea 02).

1. `backend/siruga/contrato.py` — modelos Pydantic v2 de `ai/contrato.md`: `Escenario` (con sus
   partes), `Matrices`, `Problema`, `Resultado` (soluciones, camiones, evolución, mejor no válida,
   violaciones) y los eventos SSE. Solo validan **forma y tipos** (las reglas de negocio las
   valida el algoritmo con `motor.validar`). `Escenario` rechaza campos desconocidos
   (`extra="forbid"`) y exige `formato_version == 1`, como pide el grafo para el archivo de
   escenario.
2. En `datos/`, archivos de ejemplo que **pasan esos modelos**:
   - `ejemplo_escenario.json` — 34 puntos inventados alrededor del centro de Suchiapa
     (semilla fija; no importa que no caigan sobre calles), 5 camiones (V1 compacto 5,000 kg,
     V2 mediano 8,000, V3 grande 12,000, V4 compacto 5,000, V5 mediano 8,000 = 38,000 kg),
     demanda total **22,910 kg**, y el resto con los valores por defecto de `contrato.md`.
   - `ejemplo_matrices.json` — 35×35 sintética (distancia de Haversine × 1.3, 30 km/h de flujo
     libre; asimetría pequeña). Es de mentira; dilo en el campo `"nota"` o en el reporte.
   - `ejemplo_resultado.json` — resultado con 3 soluciones que reproduce **las cifras de las
     capturas** `05-resultados.png` y `06-comparar-soluciones.png` (S1: 3 camiones V3/V2/V1,
     16 h 41 min = 1001 min, $9,365, 85.2 km; S2: 1009 min, $9,298, 86.0 km; S3: 997 min, $9,512,
     84.6 km, 4 camiones), `evolucion` de 500 generaciones con curvas verosímiles y una
     `geometria` simple (líneas rectas) por camión.
   - `ejemplo_resultado_sin_solucion.json` — `sin_solucion_valida` con `mejor_no_valida` y la
     violación «V3 regresa a las 14:22» de `08-error-sin-solucion-valida.png`.
   - `ejemplo_problemas.json` — los dos problemas de `07-error-escenario-imposible.png`
     (P12 con 13,500 kg y flota de 38,000 kg contra 41,500 kg).
   - `ejemplo_eventos.jsonl` — una ejecución completa de eventos SSE (una línea por evento).
3. `backend/tests/test_contrato.py`: cada ejemplo valida; un campo extra se rechaza; pesos que no
   suman 1 **no** se rechazan aquí (eso es del algoritmo); ida y vuelta JSON sin pérdida.

**Termina cuando:** `pytest` pasa y haces el commit de la parte.

## Parte B — Infraestructura: Valhalla con Suchiapa (F4)

**Objetivo:** un Valhalla propio, en Docker, que responda matrices y rutas de Suchiapa en segundos,
y un cliente Python para usarlo. Resuelve TD-21.

1. `valhalla/`: `docker-compose.yml`, un script `preparar.ps1` (el equipo usa **Windows con Docker
   Desktop + WSL2 y PowerShell**) y `valhalla/README.md` con los pasos de principio a fin.
   - Extracto de OpenStreetMap de Suchiapa con margen. Caja aproximada para empezar:
     lat 16.50–16.75, lon −93.25 a −93.00; ajústala mirando el mapa. Elige la vía más simple que
     funcione desde Windows (por ejemplo Geofabrik `mexico-latest.osm.pbf` + `osmium extract`, o un
     extracto recortado) y documéntala. **No** subas al repositorio el `.pbf` ni los tiles
     (agrégalos a `.gitignore`).
   - Imagen: la de gis-ops/docker-valhalla u otra oficial; **verifica su documentación actual**
     antes de fiarte de lo que recuerdes.
   - Sube los límites de matriz y de distancia de la configuración para que 50×50 funcione sin
     problema (necesitamos 35×35 y puede crecer).
2. `backend/siruga/valhalla.py` — cliente con `httpx`:
   - `matrices(deposito, puntos) -> dict` en el formato de `contrato.md` §2: `sources_to_targets`
     con `costing: "auto"`, `costing_options.auto.shortest: true`, distancia en km, tiempo en
     minutos. Los pares sin camino quedan en `null`.
   - `geometria(ubicaciones_en_orden) -> list[[lat, lng]]` con `/route` y **las mismas opciones**
     (`shortest: true`); decodifica el polyline6.
   - `estado() -> bool` (`/status`).
   - Valhalla caído o con error → excepción propia `ServicioNoDisponible`.
3. Pruebas: unitarias con `httpx.MockTransport` (siempre corren) e integración marcadas con
   `@pytest.mark.valhalla` que se **saltan solas** si Valhalla no responde (registra la marca en
   `pytest.ini`).
4. En el reporte: tamaño del extracto, cuánto tardó construir los tiles, cuánto tarda una matriz
   de 35×35, si viste asimetría real de sentidos, qué pasa con un punto lejos de toda calle
   (¿cae a la calle más cercana o da `null`?), y qué margen elegiste.

## Parte C — API del backend (F5)

**Objetivo:** que la interfaz pueda trabajar **sin Docker y sin el algoritmo real**, y que cuando
lleguen se conecten sin tocar la interfaz.

1. `backend/siruga/api/app.py` (FastAPI). Se ejecuta con `uvicorn siruga.api.app:app --reload`
   desde `backend/`. Sirve `frontend/` como estático en `/` y expone los endpoints de
   `contrato.md` §6. Valida la **forma** con `contrato.py`.
2. Ejecuciones en memoria (diccionario con candado). Cada una corre en un hilo con esta
   tubería, emitiendo los eventos de `contrato.md` §5:
   `validando` (`motor.validar`) → `calculando_matriz` (`valhalla.matrices`; un `null` → problema
   `punto_sin_conexion` → evento `error` `escenario_imposible`) → `optimizando`
   (`motor.ejecutar`, con `al_progresar` que publica `progreso`) → `obteniendo_geometrias` (una
   llamada `valhalla.geometria` por camión de las 3 soluciones y de `mejor_no_valida`) →
   `terminado`. `ServicioNoDisponible` → evento `error` `servicio_no_disponible`.
3. SSE **sin dependencias nuevas** (`StreamingResponse`): cada evento lleva `id:`; una conexión
   nueva reenvía los eventos desde el principio (o desde `Last-Event-ID`), para que recargar la
   página no pierda el avance.
4. **Modo demo**: `SIRUGA_MODO=demo` usa un motor de mentira (`api/motor_demo.py`) que emite
   500 `progreso` (~20–40 ms cada uno, tomados de `evolucion` del ejemplo) y devuelve
   `datos/ejemplo_resultado.json`, sin Valhalla (geometrías en línea recta). Con
   `SIRUGA_MODO=real` importa `siruga.motor` (lo escribirá la Tarea 02) y usa Valhalla; deja ese
   enganche listo y probado con un `motor` falso en las pruebas. Mientras `siruga.motor` no exista,
   `real` falla con un mensaje claro, no con un traceback.
   Para poder **provocar los errores desde la interfaz**, el motor de mentira también implementa
   `validar` con tres reglas sencillas: `punto_excede_capacidad` (un punto pesa más que el camión
   más grande), `flota_insuficiente` (demanda total > capacidad total) y, como disparador de
   `sin_solucion_valida`, un `return_deadline` igual o anterior a 09:00 hace que la ejecución
   termine con `datos/ejemplo_resultado_sin_solucion.json`. Documenta estas reglas del modo demo
   en el reporte.
5. Pruebas con `TestClient`: flujo completo en modo demo (orden de eventos, `/resultado` con 409
   mientras corre y 200 al terminar), reconexión del SSE, `422` con problemas, `/api/salud`.
6. No agregues: autenticación, base de datos, cancelación, guardado de resultados.

## Parte D — Interfaz (F6): las 8 vistas

**Objetivo:** la interfaz completa, fiel a `docs/diseno/`, funcionando contra la API en modo demo.

### Preparación (antes de escribir interfaz)
- Carga `/ui-ux-pro-max`, `/impeccable`, `/animate` y `/improve-animations`. Con `/ui-ux-pro-max` consulta, antes de escribir, las guías de gráficas (`--domain chart`), de accesibilidad (`--domain ux`) y de HTML (`--stack html-tailwind`, solo como referencia). Con `/impeccable`, crea `PRODUCT.md` y `DESIGN.md` en la raíz **a partir de lo
  que ya está decidido** (grafo `visual_direction` y `docs/diseno/`); no rediseñes: la dirección
  «Cristal + camiones isométricos» está aprobada.
- Resumen de la dirección: minimalismo claro, mapa a pantalla completa con paneles de vidrio
  (blanco 62 %, desenfoque 28 px, borde blanco 90 %), lima `#C7FF2E` **solo como relleno con texto
  negro** (nunca texto lima sobre claro), texto secundario `#4D4D4D`, Geist para texto y Geist Mono
  para cifras, tarjetas de camión con radio 20 y camión isométrico a escala de capacidad, rutas de
  5 px con borde de 10 px, paradas de 12 px.

### Estructura (sin framework ni paso de compilación)
```text
frontend/
  index.html
  config.js                 proveedor de tiles, rutas de la API (todo configurable)
  css/tokens.css            colores, radios, espacios, vidrio (variables CSS)
  css/componentes.css       botón, campo, paso, opción segmentada, aviso, tarjeta, diálogo
  css/vistas.css
  js/estado.js              un solo estado del escenario + suscripciones
  js/api.js  js/archivo.js  js/mapa.js  js/graficas.js  js/util.js
  js/vistas/escenario.js flota.js algoritmo.js ejecucion.js resultados.js comparar.js errores.js
  vendor/                   Leaflet y Chart.js guardados en el repo (sin CDN)
  fonts/                    Geist y Geist Mono (woff2) en el repo
  img/                      camiones isométricos (SVG) y el logo
```
Módulos ES nativos. Si no puedes descargar fuentes o librerías, dilo en el reporte; no uses CDN en
silencio.

### Comportamiento por vista
Cada vista es una de las capturas. Lo que **no se ve** en la captura:

- **Escenario** (`01`): modos Depósito / Agregar punto / Mover. Clic en el mapa agrega un punto y
  abre la ventana de demanda (kg, solo > 0). Se puede arrastrar, editar y eliminar. El depósito es
  único. La lista de puntos y los totales se actualizan al instante. Escenario nuevo parte de
  `GET /api/ejemplo`.
- **Flota y jornada** (`02`): agregar, editar, **duplicar** (copia los datos del formulario) y
  eliminar camiones. Al elegir «Tipo» se rellenan valores típicos, que se pueden cambiar. «Consumo
  extra por tonelada» se muestra por tonelada pero **se guarda por kg** (÷ 1000). El texto «13
  horarios de salida posibles» se calcula con la ventana y el paso (no es fijo). Las 8 franjas de
  tráfico son fijas; al tocar una barra se edita solo su factor (mínimo 1.00).
- **Algoritmo** (`03`): valores por defecto desde la API. Los tres pesos suman siempre 1: al mover
  uno, los otros se reajustan proporcionalmente (usa `<input type="range">` con estilo, accesible por
  teclado). La lista «Antes de ejecutar» sale de `POST /api/validar` (con espera de ~300 ms al
  teclear); con problemas, «Ejecutar» queda deshabilitado y cada problema es un enlace a donde se
  corrige.
- **Ejecución en vivo** (`04`): conecta el SSE; fases, porcentaje y tiempo restante estimado (por
  lo transcurrido); la gráfica de aptitud añade un punto por evento **sin animar cada
  actualización** (`update('none')`); las cifras de «Mejor solución hasta ahora» salen de los
  campos opcionales de `progreso`. **No dibuja rutas** (aún no existen; ver contrato). Sin botón de
  cancelar. Si el navegador se recarga, retoma la ejecución (`id` en la URL o en `sessionStorage`).
- **Resultados** (`05`): selector de las 3 soluciones que cambia las rutas del mapa, las tarjetas
  de camión y los totales. Hasta 5 camiones en el mapa: usa los 3 estilos de la captura (lima,
  negro, gris discontinuo) y propón dos más **dentro de la paleta**; nunca dependas solo del color:
  cada ruta lleva su etiqueta «V#». «Guardar» baja el escenario como JSON; «Cargar» lo lee;
  «Ejecutar de nuevo» repite con el escenario actual.
- **Comparar** (`06`): ventana modal; resalta el mejor valor de cada fila (el menor en tiempo,
  costo, distancia, camiones y último regreso) y «En el mapa» selecciona esa solución.
- **Errores** (`07`, `08`): `escenario_imposible` (de `422` o de `error` SSE) muestra los
  problemas con su botón de acción (p. ej. «Editar P12» abre el punto; «Ir a Flota» cambia de
  paso). `sin_solucion_valida` muestra la violación y dibuja `mejor_no_valida` en el mapa.
  **Falta diseño para `servicio_no_disponible`** (Valhalla caído): reutiliza el diálogo de `08`
  (icono de error, título «No se pudo calcular las rutas», qué verificar, botón «Reintentar»).
- **Guardar / cargar** (barra superior, `archivo.js`): descarga el `Escenario` de `contrato.md` §1
  y al cargar lo valida (versión, campos, sin campos extra); un archivo inválido muestra un aviso
  claro y **no** cambia el estado. Tras cargar, vuelve al paso Escenario.

### Calidad (no negociable)
- Contraste ≥ 4.5:1; anillo de foco visible en todo control (lima 3 px + borde tinta); etiquetas
  visibles en todos los campos; `aria-live` para el avance; diálogos con foco atrapado, `Esc` y
  `role="alertdialog"`; botones de solo icono con `aria-label`; toques ≥ 44 px donde aplique.
- Ancho objetivo: **≥ 1280 px** (escritorio). No hacer versión móvil.
- Movimiento (con `/animate` y `/improve-animations`): entradas y salidas de panel y diálogo
  (~180–220 ms, `ease-out` fuerte), cambio de solución (la ruta se «dibuja» ~400 ms), barra de
  progreso con `transform`, pulso de «En vivo». **No animar**: escribir, agregar/mover puntos,
  actualización de la gráfica en vivo. Solo `transform` y `opacity`; respeta
  `prefers-reduced-motion`. Al terminar, pasa `/improve-animations` en modo auditoría y aplica los
  hallazgos de severidad alta.
- Tiles: proveedor claro y con atribución visible, configurable en `config.js` (CARTO Positron u
  OSM con filtro CSS). Anota en el reporte cuál elegiste y por qué.

### Cierre de la parte D
1. `/impeccable critique` y luego `polish` sobre las 8 vistas; aplica lo importante en una tanda.
2. `/improve-animations` (auditoría, una pasada); aplica severidad alta.
3. `/figma-code-connect`: mapea los componentes base (botón, campo, tarjeta de camión, aviso,
   diálogo, chip) del Figma a sus archivos en `frontend/`. Si no es posible, a «Dudas».

### Verificación
Con `SIRUGA_MODO=demo`, recorre el flujo completo en el navegador a 1440×900 y 1280×720:
escenario → flota → algoritmo → ejecución → resultados → comparar, y provoca los dos errores
(un punto de 13,500 kg y un cierre de jornada imposible) más Valhalla apagado. Compara cada vista
con su frame de Figma (`get_screenshot`) y corrige las diferencias en **una** tanda (no entres en un ciclo de retoques).
Adjunta capturas en `ai/handoff/capturas/` y lista en el reporte lo que difiere del diseño y por qué.

## Parte E — Escenario de demostración (provisional)

Con Valhalla andando (Parte B): `scripts/generar_demo.py`, determinista (semilla fija), que genera
34 puntos **sobre calles reales** de Suchiapa (usa `/locate` de Valhalla para ajustarlos) con
demandas de ~300 a ~3,500 kg y total cercano a 22,910 kg, y escribe `datos/demo_suchiapa.json`
(valida con `contrato.py`). Es **provisional**: la calibración final (que el cierre de las 14:00
apriete de verdad, TD-22) se hace en la Tarea 02 con el algoritmo real. Anota en el reporte el
depósito elegido y la distancia máxima entre puntos.

---

---
## Paso final · Comprobaciones y reporte
- `pytest` completo (las de `valhalla` se saltan solas si Docker está apagado).
- Arranca `SIRUGA_MODO=demo uvicorn siruga.api.app:app` desde `backend/`, recorre el flujo
  completo y **apaga el servidor** antes de terminar. Deja en el reporte, en 3 líneas, cómo
  levantarlo (con y sin Docker).
- Capturas en `ai/handoff/capturas/` (no se versionan): una por vista, a 1440×900, más las de los
  tres errores. Nómbralas `t01-01-escenario.png`, …
- Escribe `ai/handoff/reporte.md` (resumen de 10 líneas al inicio, tablas de lo hecho por parte,
  diferencias con el diseño o el contrato, dudas, skills usados), cópialo a
  `ai/handoff/historial/reporte-01.md`, cambia **Estado** de este archivo a «hecha» y haz el commit
  `docs(handoff): reporte tarea 01`. Escribe «REQUIERE REVISIÓN HUMANA» junto a todo lo que toque la
  **carga de archivos del usuario**, el **contrato de datos**, Docker/puertos o la
  **configuración de Valhalla**.
