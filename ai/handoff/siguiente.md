# Tarea 02 · Algoritmo: validación, simulación con tráfico, evaluación y genético

**Estado:** pendiente
**Escrita:** 2026-11-29 · sesión de diseño · revisada contra el grafo 2.3 el mismo día
**Rama:** `development`. Copia principal, sin worktree.
**Grafo:** 2.3 · **Contrato:** `ai/contrato.md` v1
**Skills:** `/ponytail` (nivel full). Sin skills de diseño.
**Dispositivo:** las Partes A–C son Python puro y corren en cualquier equipo. La Parte D necesita Windows con Docker Desktop (WSL2) y PowerShell, para Valhalla.

Eres el desarrollador del **motor de optimización** de SIRUGA: valida el escenario, simula los
recorridos con tráfico, evalúa soluciones y ejecuta el algoritmo genético. Python puro y sin red.
La interfaz, la API y Valhalla ya existen (Tarea 01, en modo demo); tu trabajo es el motor real y
conectarlo. Lee también `ai/handoff/historial/reporte-01.md` (sobre todo «Dudas»): ahí está lo que la
Tarea 01 dejó abierto.

## Qué es SIRUGA, en breve
Decide **qué camiones de recolección de basura se envían, a qué hora sale cada uno y qué ruta sigue**,
minimizando tiempo total, costo total y distancia total, con tráfico por franja horaria. Es un
problema de rutas con capacidad y tiempos dependientes del tráfico (TD-CVRP): un depósito (que
también es el sitio de descarga), flota heterogénea, demandas indivisibles, **un solo viaje por
camión**, y una jornada que cierra (14:00 por defecto).

## Lectura obligatoria
1. `CLAUDE.md` y `ai/README.md` (reglas y método).
2. `ai/contrato.md` — **la forma exacta de tus entradas y salidas.** Entrada: `Escenario` (§1) y
   `Matrices` (§2). Salida: `Resultado` (§4). Interfaz: §7. Los modelos están en
   `backend/siruga/contrato.py` y los ejemplos en `datos/`.
3. `SIRUGA_grafo_conocimiento.json` — **léelo completo y con calma; es la especificación del
   algoritmo.** Secciones clave: `formal_model`, `knowledge_base` (BC-H01…H14, BC-R01…R20),
   `genetic_algorithm`, `reference_values` (incluido `departure_check`) y
   `technical_debts_and_validation` (pruebas de aceptación). `backend/tests/test_entorno.py` muestra
   cómo se lee el grafo desde las pruebas.

## Reglas específicas de esta tarea
- Escribes en `backend/siruga/` (el motor y sus módulos) y en `backend/tests/`. De la Tarea 01 solo
  tocas lo mínimo para enganchar el motor (Parte D).
- **No edites el grafo ni `contrato.md`.** Si algo del grafo es ambiguo, contradictorio o imposible
  de implementar tal cual, **no lo resuelvas en silencio**: toma la decisión más simple, déjala en
  «Dudas» del reporte con el ID del hecho o la regla, y sigue (si bloquea del todo, párate ahí y
  repórtalo).
- Nada de valores fijos en el código: 6:00, 9:00, 14:00, 15 min, 200, 500, 0.85, 0.20, λ = 10,
  torneo de 3… todo sale del escenario o de una constante con nombre y comentario.
  - **Salen del escenario** (`contrato.md` §1): `workday`, `traffic_profile`, `cost_parameters`,
    `objective_weights`, `vehicles` y, en `genetic_algorithm`, `population_size`, `generations`,
    `crossover_probability` y `mutation_probability`.
  - **El contrato no los trae**, así que van como constantes con nombre en un solo módulo
    (`genetico/parametros.py`), con el valor de `genetic_algorithm.default_parameters` del grafo:
    `tournament_size` (3), `initial_heuristic_share` (0.2) y `penalty_lambda` (10). Anótalo en
    «Dudas» (el contrato no puede cambiarse desde aquí).
  - Las cifras de `datos/ejemplo_resultado.json` son de **ilustración** (Dudas 1 de la Tarea 01:
    sus aptitudes no se derivan de sus referencias). No intentes reproducirlas.
- Sin dependencias nuevas salvo que hagan falta de verdad (`numpy` solo con una medición que lo
  justifique, en el reporte).
- **Determinista con semilla**: un `random.Random(semilla)` propio, nunca el generador global.
  Mismo escenario + mismas matrices + misma semilla ⇒ mismo resultado.
- Mensajes para el usuario en español.

## Estructura sugerida (puedes ajustarla, justificando)
```text
backend/siruga/
  motor.py            fachada: validar(...) y ejecutar(...)  (contrato §7)
  validacion.py  tiempo.py  simulacion.py  decodificador.py  evaluacion.py
  genetico/  individuo.py  inicializacion.py  cruce.py  mutacion.py  reparacion.py
             poda.py  archivo.py  algoritmo.py
backend/tests/        una prueba por cada comportamiento descrito abajo
```

---

## Parte A — Validación previa (F1)

`motor.validar(escenario: dict) -> list[dict]` devuelve los **problemas** de `contrato.md` §3 que
se pueden detectar **sin matrices**: `sin_deposito`, `sin_puntos`, `sin_vehiculos`,
`coordenadas_invalidas`, `demanda_invalida`, `capacidad_invalida`, `jornada_invalida`,
`perfil_trafico_invalido`, `pesos_invalidos`, `punto_excede_capacidad` (BC-R10),
`flota_insuficiente` y `punto_fuera_de_jornada` (BC-R11).

- Devuelve **todos** los problemas que encuentre, no solo el primero, cada uno con `mensaje` en
  español y `detalle` como en el contrato.
- `punto_fuera_de_jornada` necesita tiempos: aquí solo puede comprobarse con una **cota inferior**
  (p. ej., tiempo de servicio + el tiempo mínimo posible). La comprobación exacta con matrices la
  hace `ejecutar` al empezar (ver Parte C). Documenta qué cota usas.
- Reglas exactas de `feasibility_prechecks` en el grafo: regresar **exactamente** a la hora de
  cierre es válido (`<=`), y la comprobación se hace con la salida más temprana permitida (por
  FIFO basta probar esa). Las franjas deben cubrir 00:00–24:00 sin huecos ni traslapes (eso es
  `perfil_trafico_invalido`).
- `punto_excede_capacidad` y `flota_insuficiente` son las dos condiciones de BC-R10: un punto contra el
  camión más grande, y la demanda total contra la suma de capacidades.
- Qué significa «incoherente» en `jornada_invalida` (p. ej., cierre antes o igual que el inicio de
  la ventana, fin de ventana antes que el inicio) lo decides tú; déjalo en «Dudas».

**Pruebas:** un escenario válido da lista vacía; cada código se provoca con un caso mínimo; varios
problemas a la vez salen todos; el límite exacto del cierre se acepta y un segundo más se rechaza.

## Parte B — Simulación con tráfico y evaluación (F2)

Es el corazón del sistema: de aquí depende todo lo demás. Impleméntalo **exactamente como lo
define el grafo** (`formal_model`, BC-R04…R09, BC-R17, BC-R18, `departure_decoder`,
`normalization`).

1. **Recorrido de una ruta** (`simulacion.py`): dado un camión, su lista de puntos, una hora de
   salida, las matrices y el perfil de tráfico, calcula la llegada a cada punto, el servicio
   (`service_time_fixed_min + service_time_min_per_kg × kg`), la hora de regreso, la distancia, el
   combustible y el costo. Reglas que **no se pueden fallar**:
   - El tráfico multiplica el tiempo base por el factor de la franja **en la que se recorre** el
     tramo; si un tramo cruza el límite entre franjas, se parte (la porción en cada franja usa su
     factor). La distancia **no** cambia con el tráfico.
   - **Salir más tarde nunca produce una llegada más temprana** en el mismo tramo.
   - El combustible depende de la **carga con la que sale de cada ubicación** (BC-R18,
     `carga_tramo`): del depósito sale vacío; al salir de un punto lleva la basura recogida hasta
     ese punto **inclusive**; el tramo de regreso al depósito lleva toda la carga de la ruta.
     Combustible del tramo a→b = `d_ab × (fuel_empty_l_km + fuel_increase_l_km_per_kg × carga)`.
   - Costo de un camión enviado = costo fijo + combustible × precio + tripulación × horas
     (de salida a regreso). Un camión no enviado cuesta 0.
   - Las matrices son **dirigidas**; `null` es error, nunca cero.
2. **Decodificador de hora de salida** (`decodificador.py`, BC-R17): para una ruta, prueba **todas**
   las salidas permitidas (`departure_window_start` a `departure_window_end` cada `step_minutes`),
   descarta las que regresan después del cierre, elige la de **menor duración**, y en empate la
   **más temprana**. Si ninguna sirve, usa la más temprana y marca el retraso. (Es exacto porque
   los camiones no interactúan entre sí.)
3. **Evaluación** (`evaluacion.py`): `T_total` (min), `C_total` (MXN), `D_total` (km) de la flota;
   `F = w_t·T/T_ref + w_c·C/C_ref + w_d·D/D_ref`; aptitud `A = 1/(1+F)`; con penalización
   `F_pen = F + λ·V`, donde `V = Σ(exceso_kg_i / C_i) + Σ(retraso_min_i) / 60` (λ = `penalty_lambda`).
   - Regla de factibilidad (BC-R15): una solución válida siempre gana a una inválida; entre válidas
     gana la de menor `F`; entre inválidas, la de menor `F_pen`.
   - El grafo define `A` para soluciones factibles. Para las inválidas usa `A = 1/(1+F_pen)`, de
     modo que `peor` en `evolucion` pueda mostrar las penalizadas (`penalty_note`). Es una decisión
     tuya a documentar en «Dudas». Las referencias
   `T_ref`, `C_ref`, `D_ref` salen **una vez por ejecución** de una solución determinista del
   **vecino más cercano** (puede ser infeasible; el grafo explica por qué no es circular).
4. **Rendimiento:** una evaluación se repite ~100,000 veces por ejecución (200 individuos × 500
   generaciones, más hijos). Mide y, si hace falta, usa memoización por `(camión, ruta)`. Meta
   orientativa (no viene del grafo): una ejecución completa con 35 puntos en **menos de ~2 minutos** en
   un portátil normal; reporta el tiempo real, sea cual sea.

**Pruebas (obligatorias, con valores calculados a mano en el propio archivo de pruebas).** Para el
avance por franjas puedes usar `reference_values.departure_check` del grafo: 3 h de manejo en flujo
libre salen a las 9:00 y regresan a las 12:36 (3.6 h); a las 6:00 regresan a las 10:00 (4.01 h);
4 h salen a las 9:00 y regresan a las 13:56. Pruebas:
la misma ruta tarda más en hora pico y mide lo mismo; salir más tarde nunca llega antes; un tramo
que cruza franjas; costo de un caso pequeño (1 camión, 2 puntos) calculado a mano; el decodificador
contra probar las salidas una por una; una ruta larga donde salir a las 9:00 incumpliría el cierre
y el decodificador elige otra salida; carga por tramo; una matriz asimétrica da tiempos distintos de ida y de vuelta; `null` en matriz
levanta error de conectividad (BC-R09), nunca se trata como cero.

## Parte C — Algoritmo genético y fachada `ejecutar` (F3)

Impleméntalo **tal como lo define `genetic_algorithm`** en el grafo: codificación por bloques
`V2:[P03,P01] | V5:[P02,P05,P04]` (la hora de salida **no** es un gen: la calcula el
decodificador), inicialización (con la proporción heurística de `default_parameters`), selección
por torneo, **cruce por rutas** con sus casos borde (`crossover_steps`), las **cuatro mutaciones**
(M1 intercambio, M2 inversión, M3 reubicación, M4 enviar/retirar camión) con
`mutation_type_selection`, **reparación** (primero capacidad, luego jornada moviendo el último
punto), **penalización**, **poda (μ+λ)** con eliminación de duplicados por **forma canónica**
(BC-R19), **elitismo** y **archivo de mejores** (top 3 con rutas diferentes, solo factibles).

Detalles que se pierden fácil:
- Mejor, peor y promedio de aptitud de cada generación se miden **después de la mutación y antes
  de la poda**, sobre padres + hijos (`generation_metrics`).
- Después de **cada** operador, todo punto aparece exactamente una vez y ningún camión está en dos
  rutas. La reparación **siempre termina** (límite de movimientos).
- Una solución penalizada **nunca** entra al archivo de mejores.
- Parámetros: `population_size`, `generations`, probabilidades y pesos salen del escenario;
  `tournament_size`, `initial_heuristic_share` y λ son constantes con nombre (ver «Reglas»).
- La cruza se aplica con `crossover_probability`; si no hay cruza, los hijos son copias de los padres.
  La mutación se aplica a cada hijo con `mutation_probability`, y el tipo (M1–M4) se elige con la
  misma probabilidad; si el tipo no aplica, se elige otro (`mutation_type_selection`).
- Casos de M4 y de la cruza: sigue `operators.mutation_types` y `operators.crossover_steps` al pie de
  la letra (retirar no aplica con un solo camión enviado; enviar no aplica sin camiones libres o si la
  ruta más larga tiene un solo punto).
- Reparación: **máximo 2 × el número de puntos** en movimientos por solución; si falla, se penaliza.
- Poda: se juntan padres e hijos, se quitan repetidas (misma forma canónica) y se conservan las
  mejores `population_size` por la regla de factibilidad; **si quedan menos, se completan con
  soluciones nuevas al azar**. Criterio de paro: número fijo de generaciones.

**La fachada** (`motor.py`, `contrato.md` §7):

```python
def validar(escenario: dict) -> list[dict]: ...
def ejecutar(escenario: dict, matrices: dict, al_progresar=None, semilla=None) -> dict: ...
```

`ejecutar` devuelve el `Resultado` de `contrato.md` §4 **sin geometrías**:
- Al empezar, hace la comprobación **exacta** de `punto_fuera_de_jornada` con las matrices (ida y
  vuelta, con tráfico, con la salida más temprana). Si falla, **no ejecuta**: lanza una excepción
  propia `EscenarioImposible` que lleva la lista de problemas (BC-R20: «escenario imposible», no
  «no se encontró solución válida»). La API de la Tarea 01 todavía no la conoce: se engancha en la
  Parte D.
- Por cada generación llama `al_progresar({...})` con el `data` de `contrato.md` §5 (`generacion`,
  `total_generaciones`, `aptitud_mejor/promedio/peor` y, si los tienes baratos, tiempo, costo,
  distancia y camiones del mejor).
- Al final: `estado: "con_solucion"` con hasta 3 soluciones factibles de rutas diferentes
  ordenadas por aptitud, o `estado: "sin_solucion_valida"` con `mejor_no_valida` (la mejor por la regla de factibilidad) y sus
  `violaciones`, de los tipos `regreso_tardio`, `capacidad_excedida`, `punto_sin_atender` y
  `punto_repetido` (`contrato.md` §4). Nunca afirmes que no existe solución (BC-R20). Los dos finales son distintos y la interfaz los trata distinto.
- `referencias`, `evolucion` (1…G) y `no_enviados` completos. Cifras a 2 decimales; `regreso` se redondea **hacia
  arriba** al minuto; la factibilidad se juzga con el valor exacto.

**Pruebas de aceptación.** `technical_debts_and_validation.acceptance_tests` tiene 25 pruebas. Esta es
la asignación; implementa como pruebas automáticas **todas las de las Partes A, B y C**:

| # | Prueba del grafo | Dónde |
|---|---|---|
| 1 | Rutas alternativas y menor distancia | Valhalla: no es de esta tarea |
| 2 | Sentidos únicos y asimetría `d(a,b) ≠ d(b,a)` | B (matriz asimétrica en el motor); medir en Valhalla real queda en D |
| 3 | Ubicaciones sin conexión | B (`null` → error de conectividad) |
| 4 | Ningún camión excede su capacidad | C |
| 5 | Cada punto exactamente una vez tras cada operador | C |
| 6 | Tres resultados factibles, rutas diferentes, ordenados por aptitud | C |
| 7 | Mejor, peor y promedio después de mutación y antes de poda | C |
| 8 | Valhalla indisponible | ya cubierta en la Tarea 01 |
| 9 | Misma ruta tarda más en hora pico y mide lo mismo | B |
| 10 | Salir más tarde nunca llega antes (FIFO) | B |
| 11 | Ninguna solución sale fuera de la ventana ni regresa tarde | C |
| 12 | Costo contra un caso pequeño a mano | B |
| 13 | Sin camiones enviados sin ruta ni al revés | C |
| 14 | Favorecer un objetivo con su peso lo mejora | C |
| 15 | Ruta larga: salir a las 9:00 incumple el cierre y el decodificador elige otra | B |
| 16 | Tras cada cruza, ningún camión en dos rutas | C |
| 17 | La reparación termina; una penalizada nunca entra al archivo | C |
| 18 | M4 nunca deja puntos sin asignar ni camiones sin ruta | C |
| 19 | Decodificador contra probar las 13 salidas una por una | B |
| 20 | Validación acepta regresar a las 14:00 exactas y rechaza el punto imposible | A |
| 21 | Perfil de tráfico cubre 00:00–24:00 sin huecos | A (la parte de la interfaz es de la Tarea 01) |
| 22 | Progreso por SSE generación por generación | D (en vivo) |
| 23 | Guardar y cargar devuelven el mismo escenario | Tarea 01 |
| 24 | La distancia dibujada coincide con la de la matriz | D, si es barato; si no, queda para validación visual |
| 25 | La interfaz distingue «escenario imposible» de «no se encontró solución válida» | validación visual |

Además de las del grafo, escribe estas:
- mismo `semilla` ⇒ mismo resultado; distinta semilla ⇒ puede diferir;
- un escenario chico con óptimo conocido (p. ej. 4–5 puntos, 2 camiones, resuelto a mano o por
  fuerza bruta en la propia prueba) donde el algoritmo lo encuentra;
- escenario sin solución factible ⇒ `sin_solucion_valida` con la violación correcta;
- `ejecutar` con `datos/ejemplo_escenario.json` y `datos/ejemplo_matrices.json` (los dejó la Tarea 01;
  las matrices son **sintéticas**, Haversine × 1.3) termina y devuelve un resultado que **valida
  contra `contrato.py`**. Usa además matrices chicas hechas a mano.

---

## Parte D — Conectar el motor y calibrar la demostración

1. **Enganche:** con `SIRUGA_MODO=real`, la API (Tarea 01) importa `siruga.motor`. Comprueba que el
   flujo completo funciona de punta a punta con **Valhalla encendido**: escenario → validar →
   matrices → `ejecutar` con progreso por SSE → geometrías → resultado. Hoy `api/ejecuciones.py` convierte cualquier excepción de `ejecutar` en `servicio_no_disponible`:
   **haz que capture `EscenarioImposible` y emita el error `escenario_imposible` con sus `problemas`**
   (`contrato.md` §5). Sin Valhalla en esta máquina: `valhalla\preparar.ps1` (la primera vez los tiles
   tardan ~19 min) y `docker compose -f valhalla\docker-compose.yml up -d`. Corrige solo lo necesario
   en `api/`; si hay una diferencia entre lo que devuelve el motor y `contrato.md`, el contrato
   manda y el motor se ajusta (si el contrato estorba, a «Dudas»).
2. **Escenario de demostración (TD-22):** calibra `datos/demo_suchiapa.json` con el algoritmo real
   para que **el cierre de las 14:00 apriete de verdad** y la hora de salida importe (un camión
   grande casi lleno de 12,000 kg con ~30 puntos pasa de ~210 min de servicio; ver
   `reference_values.zone.demo_scenario_guidance`). Ajusta cantidad de puntos (30–40) y demandas;
   deja constancia de los números finales en el reporte. Hoy tiene 34 puntos y 22,910 kg con 5 camiones
   (38,000 kg). **Criterio de aceptación del grafo (`demo_scenario_guidance.check`):** al menos una
   ruta debe incumplir el cierre si sale a las 9:00 (RA-22). Cambia el script
   `scripts/generar_demo.py` y regenera, en lugar de editar el JSON a mano; si cambias coordenadas
   necesitas Valhalla encendido. Mantén pasando `backend/tests/test_generar_demo.py`.
3. **Aceptación:** con la tabla de la Parte C, marca en el reporte cuáles de las 25 pasan, cuáles
   quedan para validación visual y cuáles no se pudieron. Incluye `pytest -m valhalla`.
4. **Tiempo real:** una ejecución completa (200 × 500, 35 puntos) y su duración, medida en esta
   máquina.

## Paso final · Comprobaciones y reporte
- `pytest` completo; arranca la API en modo real, ejecuta el escenario de demostración y **apaga
  los servidores** antes de terminar.
- Escribe `ai/handoff/reporte.md` (resumen de 10 líneas al inicio, tablas de lo hecho por parte,
  decisiones con IDs del grafo, dudas y contradicciones del grafo, skills usados), cópialo a
  `ai/handoff/historial/reporte-02.md`, cambia **Estado** de este archivo a «hecha» y haz el commit
  `docs(handoff): reporte tarea 02`. Un commit por parte (A, B, C, D) y `pytest` verde en cada uno;
  nunca `git push`. Escribe «REQUIERE REVISIÓN HUMANA» junto a todo lo que toque el
  cálculo de **costos**, las reglas de **factibilidad** o el **decodificador de salida** (y, por
  CLAUDE.md, lo que toque Docker/Valhalla o el contrato).
