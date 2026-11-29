# Tarea 02 · Algoritmo: validación, simulación con tráfico, evaluación y genético

**Estado:** pendiente (se copia a `ai/handoff/siguiente.md` cuando la Tarea 01 esté validada)
**Escrita:** 2026-11-29 · sesión de diseño
**Rama:** `development`. Copia principal, sin worktree.
**Grafo:** 2.3 · **Contrato:** `ai/contrato.md` v1
**Skills:** `/ponytail` (nivel full). Sin skills de diseño.

Eres el desarrollador del **motor de optimización** de SIRUGA: valida el escenario, simula los
recorridos con tráfico, evalúa soluciones y ejecuta el algoritmo genético. Python puro y sin red.
La interfaz, la API y Valhalla ya existen (Tarea 01, en modo demo); tu trabajo es el motor real y
conectarlo.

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
  cierre es válido (`<=`), y la comprobación se hace con la salida más temprana permitida.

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
   `F_pen = F + λ·V` (λ configurable, 10 por defecto) donde `V` mide la violación. Las referencias
   `T_ref`, `C_ref`, `D_ref` salen **una vez por ejecución** de una solución determinista del
   **vecino más cercano** (puede ser infeasible; el grafo explica por qué no es circular).
4. **Rendimiento:** una evaluación se repite ~100,000 veces por ejecución (200 individuos × 500
   generaciones, más hijos). Mide y, si hace falta, usa memoización por `(camión, ruta)`. Meta:
   una ejecución completa con 35 puntos en **menos de ~2 minutos** en un portátil normal; reporta
   el tiempo real.

**Pruebas (obligatorias, con valores calculados a mano en el propio archivo de pruebas):**
la misma ruta tarda más en hora pico y mide lo mismo; salir más tarde nunca llega antes; un tramo
que cruza franjas; costo de un caso pequeño (1 camión, 2 puntos) calculado a mano; el decodificador
contra probar las salidas una por una; una ruta larga donde salir a las 9:00 incumpliría el cierre
y el decodificador elige otra salida; carga por tramo; `null` en matriz levanta error de
conectividad.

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
- Parámetros (`population_size`, `generations`, probabilidades, `tournament_size`, λ) y pesos salen
  del escenario; nada fijo.

**La fachada** (`motor.py`, `contrato.md` §7):

```python
def validar(escenario: dict) -> list[dict]: ...
def ejecutar(escenario: dict, matrices: dict, al_progresar=None, semilla=None) -> dict: ...
```

`ejecutar` devuelve el `Resultado` de `contrato.md` §4 **sin geometrías**:
- Al empezar, hace la comprobación **exacta** de `punto_fuera_de_jornada` con las matrices (ida y
  vuelta, con tráfico, con la salida más temprana). Si falla, **no ejecuta**: lanza una excepción
  propia `EscenarioImposible` que lleva la lista de problemas.
- Por cada generación llama `al_progresar({...})` con el `data` de `contrato.md` §5 (`generacion`,
  `total_generaciones`, `aptitud_mejor/promedio/peor` y, si los tienes baratos, tiempo, costo,
  distancia y camiones del mejor).
- Al final: `estado: "con_solucion"` con hasta 3 soluciones factibles de rutas diferentes
  ordenadas por aptitud, o `estado: "sin_solucion_valida"` con `mejor_no_valida` y sus
  `violaciones`. Los dos finales son distintos y la interfaz los trata distinto.
- `referencias`, `evolucion` (1…G) y `no_enviados` completos. `regreso` se redondea **hacia
  arriba** al minuto; la factibilidad se juzga con el valor exacto.

**Pruebas de aceptación:** implementa como pruebas automáticas **todas** las de
`technical_debts_and_validation.acceptance_tests` que correspondan al algoritmo (no las de
interfaz, Valhalla, SSE ni guardar/cargar), más:
- mismo `semilla` ⇒ mismo resultado; distinta semilla ⇒ puede diferir;
- un escenario chico con óptimo conocido (p. ej. 4–5 puntos, 2 camiones, resuelto a mano o por
  fuerza bruta en la propia prueba) donde el algoritmo lo encuentra;
- favorecer un objetivo con su peso mejora ese objetivo;
- escenario sin solución factible ⇒ `sin_solucion_valida` con la violación correcta;
- `ejecutar` con las matrices de `datos/ejemplo_matrices.json` y el escenario
  `datos/ejemplo_escenario.json` (ya existen: los dejó la Tarea 01; además usa matrices chicas hechas a mano) termina y devuelve un resultado que **valida contra `contrato.py`** (ya existe).

---

---

## Parte D — Conectar el motor y calibrar la demostración

1. **Enganche:** con `SIRUGA_MODO=real`, la API (Tarea 01) importa `siruga.motor`. Comprueba que el
   flujo completo funciona de punta a punta con **Valhalla encendido**: escenario → validar →
   matrices → `ejecutar` con progreso por SSE → geometrías → resultado. Corrige solo lo necesario
   en `api/`; si hay una diferencia entre lo que devuelve el motor y `contrato.md`, el contrato
   manda y el motor se ajusta (si el contrato estorba, a «Dudas»).
2. **Escenario de demostración (TD-22):** calibra `datos/demo_suchiapa.json` con el algoritmo real
   para que **el cierre de las 14:00 apriete de verdad** y la hora de salida importe (un camión
   grande casi lleno de 12,000 kg con ~30 puntos pasa de ~210 min de servicio; ver
   `reference_values.zone.demo_scenario_guidance`). Ajusta cantidad de puntos (30–40) y demandas;
   deja constancia de los números finales en el reporte.
3. **Aceptación:** corre todas las pruebas de aceptación del grafo y marca en una tabla del
   reporte cuáles pasan, cuáles quedan para validación visual y cuáles no se pudieron.
4. **Tiempo real:** una ejecución completa (200 × 500, 35 puntos) y su duración, medida en esta
   máquina.

## Paso final · Comprobaciones y reporte
- `pytest` completo; arranca la API en modo real, ejecuta el escenario de demostración y **apaga
  los servidores** antes de terminar.
- Escribe `ai/handoff/reporte.md` (resumen de 10 líneas al inicio, tablas de lo hecho por parte,
  decisiones con IDs del grafo, dudas y contradicciones del grafo, skills usados), cópialo a
  `ai/handoff/historial/reporte-02.md`, cambia **Estado** de este archivo a «hecha» y haz el commit
  `docs(handoff): reporte tarea 02`. Escribe «REQUIERE REVISIÓN HUMANA» junto a todo lo que toque el
  cálculo de **costos**, las reglas de **factibilidad** o el **decodificador de salida**.
