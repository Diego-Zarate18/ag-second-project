# Reporte · Tarea 02 · Algoritmo: validación, simulación con tráfico, evaluación y genético

**Estado:** hecha (las 4 partes, con Valhalla real encendido en este equipo)

## Resumen

1. **A · Validación.** `motor.validar` devuelve todos los problemas de los 12 códigos que no necesitan matrices. `punto_fuera_de_jornada` usa una cota inferior: solo el servicio, con un viaje de 0 minutos.
2. **B · Simulación.** El tráfico avanza franja por franja: un tramo que cruza el cambio de franja se parte y se cumple FIFO. La carga por tramo sigue BC-R18 y el costo, BC-R08. Un `null` en la matriz es un error, nunca un cero.
3. **B · Decodificador.** Prueba las 13 salidas y elige la más corta que regresa a tiempo; en empate, la más temprana. Si ninguna llega, usa la más temprana y marca el retraso. Hay memoria por ruta.
4. **C · Genético.** Bloques por camión, 20 % de la población inicial con el vecino más cercano, torneo de 3, cruza por rutas y M1–M4. La reparación va primero por capacidad y luego por jornada, con un límite de 2 × puntos. Penalización, poda (μ+λ) con forma canónica y archivo de las 3 mejores factibles.
5. **C · `ejecutar`.** Hace la comprobación exacta de jornada (si falla, lanza `EscenarioImposible`). Devuelve `con_solucion` o `sin_solucion_valida` con sus violaciones. Es determinista con la semilla.
6. **D · API.** Con `SIRUGA_MODO=real` usa el motor. `EscenarioImposible` sale como el error SSE `escenario_imposible` con sus problemas. Probado de punta a punta con Valhalla real.
7. **D · Demo (TD-22).** Tiene 40 puntos y 19,600 kg (de 200 a 900 kg). V3 sale con 12,000/12,000 kg y 26 puntos a las **08:45** y regresa a las 13:59; saliendo a las 9:00 regresaría a las 14:13. **Se cumple RA-22.**
8. **Tiempo real.** Una ejecución de 200 × 500 tarda **7.1 s** con el ejemplo (35 ubicaciones) y **9.1 s** con la demo (41). La API completa, con matriz y geometrías, tardó **13.0 s**. No hizo falta `numpy`.
9. **Pruebas.** Con Valhalla encendido, `pytest` da 120 pasadas y `pytest -m valhalla` 4 pasadas. Con Valhalla apagado, 116 pasan y 4 se saltan. Al cerrar quedaron apagados el servidor y Valhalla.
10. **Revisión humana.** Lo marcado «REQUIERE REVISIÓN HUMANA»: costos, factibilidad, decodificador de salida y uso de Docker/Valhalla. **Trabajé en un worktree, no en la copia principal** (ver Dudas 1). Sin push.

## Commits (rama `claude/handoff-reporte-9f4f35`, encima de `development`, sin push)

| Commit | Parte |
|---|---|
| `1b0e0c1` | feat(motor): validación previa del escenario sin matrices |
| `6de351d` | feat(motor): simulación con tráfico, decodificador de salida y evaluación |
| `d175e03` | feat(motor): algoritmo genético y fachada ejecutar |
| `34e8797` | feat(api): conecta el motor real, escenario imposible por SSE y demo calibrada |
| (este) | docs(handoff): reporte tarea 02 |

`pytest` quedó verde en cada commit. Para llevarlo a `development`, desde la copia principal:

```powershell
git merge --ff-only claude/handoff-reporte-9f4f35
```

## Estructura (ajustada a la sugerida)

```text
backend/siruga/
  motor.py           validar, ejecutar, EscenarioImposible, comprobación exacta de jornada y salida §4
  validacion.py      Parte A
  tiempo.py          horas HH:MM y avance por franjas (Perfil.avanzar)
  simulacion.py      Instancia (escenario + matrices por índice), recorrido, carga, litros y costo
  decodificador.py   hora de salida (BC-R17)
  evaluacion.py      totales, F, F_pen, aptitud, regla de factibilidad, vecino más cercano y referencias
  genetico/parametros.py  constantes con nombre (torneo, 20 %, λ, límite de reparación, archivo)
  genetico/operadores.py  cruza, M1–M4, reinserción y reparación
  genetico/algoritmo.py   inicialización, torneo, archivo, poda, métricas y ciclo
backend/tests/  apoyo.py, test_validacion.py, test_simulacion.py, test_genetico.py (+ test_api, test_valhalla)
```

Junté `individuo`, `inicializacion`, `cruza`, `mutacion`, `reparacion`, `poda` y `archivo` en dos módulos (`operadores.py` y `algoritmo.py`). Comparten la regla de reinserción y separados quedaban archivos de 10 líneas. `tiempo.py` es aparte porque lo usa también la validación.

## Parte A · Validación previa — **REQUIERE REVISIÓN HUMANA** (factibilidad)

| Código | Regla implementada |
|---|---|
| `sin_deposito` / `sin_puntos` / `sin_vehiculos` | Falta el depósito, la lista está vacía o no hay camiones. |
| `coordenadas_invalidas` | La latitud no está en [−90, 90], la longitud no está en [−180, 180], el valor no es numérico, o la coordenada se repite (con otro punto o con el depósito). |
| `demanda_invalida` | ≤ 0, no numérica, booleana, NaN o infinito. |
| `capacidad_invalida` | Capacidad ≤ 0, o consumo o costos negativos o no numéricos. Va uno por campo. |
| `jornada_invalida` | Formato distinto de HH:MM, fin de ventana < inicio, cierre ≤ inicio o paso que no sea un entero > 0 (Dudas 4). |
| `perfil_trafico_invalido` | En el orden dado: la primera franja empieza a las 00:00, cada una empieza donde terminó la anterior y la última acaba a las 24:00. Factor ≥ 1. |
| `pesos_invalidos` | Algún peso negativo o una suma distinta de 1 (± 1e-6). |
| `punto_excede_capacidad` / `flota_insuficiente` | BC-R10, con los mismos textos que `ejemplo_problemas.json` (la prueba compara el archivo completo). |
| `punto_fuera_de_jornada` | Cota inferior: inicio de la ventana + servicio > cierre. Regresar exactamente al cierre es válido. |

Las comprobaciones que dependen de otras se saltan si esas fallan. Por ejemplo, sin capacidades válidas no se revisa `punto_excede_capacidad`.

**Pruebas** (`test_validacion.py`, 16):

- `ejemplo_escenario` y `demo_suchiapa` no dan ningún problema.
- Cada código sale con un caso mínimo.
- Varios problemas salen todos a la vez.
- Con cierre 07:00 y 5,700 kg (60 min de servicio) se acepta; un segundo más se rechaza.

## Parte B · Simulación, decodificador y evaluación — **REQUIERE REVISIÓN HUMANA** (costos y decodificador de salida)

| Pieza | Qué hace | Hecho/regla |
|---|---|---|
| `Perfil.avanzar(τ, t0)` | Consume el tiempo base franja por franja. Lo que cabe de la franja es (fin − τ)/f; lo que sobra pasa a la siguiente. Después de 24:00 sigue con el día siguiente. | BC-R06, TD-15, FIFO |
| `regreso` / `recorrer` | Llegada a cada punto, servicio `3 + 0.01·kg`, regreso, km, carga, litros y costo. | BC-H12, `formal_model.objective_components` |
| `distancia_y_carga` | km y Σ d·carga: sale vacío; al salir de un punto lleva todo lo recogido hasta ahí; el regreso lleva toda la carga. | BC-R18 |
| `litros_y_costo` | litros = c0·km + k·Σ d·carga; costo = fijo + litros·precio + tarifa·(regreso − salida)/60. | BC-R07, BC-R08 |
| `Instancia` | Reordena las matrices según `ubicaciones` (no asume orden). Si hay `null`, lanza `ErrorConectividad`. | BC-R09, BC-H04 |
| `decodificar` | Ver el resumen (punto 3). | BC-R17, `departure_decoder` |
| `evaluar` | T, C, D; F = Σ w·x/x_ref; V = Σ exceso/C + Σ retraso/60; F_pen = F + λ·V; A = 1/(1+F), o 1/(1+F_pen) si es inválida. | `objective`, `penalty`, Dudas 2 |
| `clave` | (0, F) si es factible; (1, F_pen) si no. Menor es mejor. | BC-R15 |
| `fijar_referencias` | Vecino más cercano determinista: camiones de mayor a menor capacidad (en empate, el orden del escenario), con el sobrante en la ruta con más espacio. Se calcula una vez por ejecución. | `normalization`, TD-16 |
| Memoria | `datos_ruta` guarda por ruta (km, km·carga, carga, salida, regreso, retraso). Nada de eso depende del camión, así que sirve para todos. | Rendimiento |

**Pruebas** (`test_simulacion.py`, 20), con valores calculados a mano dentro del archivo:

- **`departure_check`:**
  - 3 h saliendo a las 09:00 regresa a las 12:36; saliendo a las 06:00, a las 10:00 (4.01 h).
  - 4 h saliendo a las 09:00 regresa a las 13:56.
- **Tramos:**
  - un tramo que cruza el cambio de franja (06:50 → 07:17.52);
  - otro que pasa la medianoche;
  - hora pico: ×1.55 con la misma distancia;
  - FIFO en 2,000 casos al azar.
- **Costo, a mano:** $1,285.65 con 3.15 L. La carga por tramo da Σ d·carga = 15,000.
- **Matrices:**
  - una matriz asimétrica da tiempos y distancias distintos de ida y de vuelta;
  - `null` en distancia o en tiempo es error;
  - matrices en otro orden se reordenan.
- **Decodificador:**
  - contra probar las 13 salidas una por una (30 rutas);
  - ruta larga: a las 9:00 regresaría a las 14:10 y elige 08:45, que regresa a las 13:56;
  - en empate elige la más temprana;
  - si ninguna llega, usa 06:00 con retraso;
  - regresar exactamente al cierre es válido.
- **Evaluación:**
  - F, F_pen y A a mano;
  - una válida gana aunque tenga peor F;
  - las referencias del vecino más cercano en una recta.

## Parte C · Genético y `ejecutar` — **REQUIERE REVISIÓN HUMANA** (factibilidad y reparación)

| Pieza | Implementación | Grafo |
|---|---|---|
| Codificación | `dict[camión, lista de puntos]`. La hora de salida no es un gen. | `individual_encoding` |
| Inicialización | 20 % (`round(N·0.2)`) con el vecino más cercano, con los camiones revueltos y el primer punto al azar. El 80 % al azar: puntos revueltos; se llena el camión actual y, si el punto no cabe, se abre otro camión al azar; si ya no quedan, se usa la regla de reinserción. | `initialization` |
| Selección | Torneo de `TAMANO_TORNEO` = 3 con la regla de factibilidad. | `selection` |
| Cruza | Copia de A más una ruta de B al azar. Se quitan sus puntos del hijo; si el camión ya tenía ruta, se reemplaza y los puntos que sobran quedan pendientes. Se quitan las rutas vacías y se reinserta cada pendiente con menor aumento en una ruta con espacio; si no cabe, va al camión libre más grande; si no queda ninguno, a la ruta con más espacio. Se generan dos hijos cambiando el papel de los padres. | `crossover_steps` |
| Mutación | Con `mutation_probability` por hijo. Se elige al azar, con igual probabilidad, entre los tipos que aplican: M1 intercambio, M2 inversión, M3 reubicación (a otra ruta, en la posición de menor aumento) y M4 retirar o enviar. | `mutation_types`, `mutation_type_selection` |
| Reparación | Paso 1: saca el punto que menos distancia ahorra del camión excedido y lo reinserta en otra ruta. Paso 2: mueve el último punto de cada camión que regresa tarde a una ruta con espacio o a un camión libre; si no hay a dónde, se queda y se penaliza. El límite es 2 × puntos movimientos. | `repair` |
| Métricas | Sobre padres + hijos, después de la mutación y antes de la poda (la prueba lo comprueba con un espía en `podar`). | `generation_metrics` |
| Archivo | Las 3 mejores **factibles** con forma canónica distinta. Una penalizada nunca entra. | `best_archive`, BC-R19 |
| Poda | Junta padres e hijos, quita repetidas por forma canónica, se queda con las N mejores y completa con nuevas al azar. | `pruning`, BC-R13 |
| `ejecutar` | Hace `validar` y luego la comprobación exacta BC-R11 (ida y vuelta a las 06:00 con tráfico y servicio). Si falla, lanza `EscenarioImposible(problemas)`. Llama `al_progresar` en cada generación con los 9 campos de §5. | §4, §5, §7, BC-R20 |

**Pruebas** (`test_genetico.py`, 25, más 2 en `test_api.py`):

- Invariantes después de cada operador (150 pares × cruza, reparación y M1–M4).
- La cruza reemplaza la ruta del mismo camión.
- Casos de M4 (enviar con un solo camión; retirar sin libres; no aplica).
- Reparación de capacidad, de jornada y con su límite.
- Una penalizada no entra al archivo.
- El resultado valida contra `contrato.py`: 3 soluciones distintas y ordenadas, con capacidad, ventana y cierre, y enviados con ruta.
- Las métricas son las de antes de la poda.
- Progreso generación por generación.
- Misma semilla, mismo resultado; otra semilla puede diferir.
- Óptimo de 5 puntos y 2 camiones por fuerza bruta (720 combinaciones): el genético lo encuentra.
- Favorecer tiempo o distancia cambia la ruta; favorecer el costo baja el costo.
- `sin_solucion_valida` por cierre (`regreso_tardio`) y por capacidad (`capacidad_excedida`).
- Cierre exacto a las 14:00 aceptado y 14:01 imposible.
- Un escenario inválido no se optimiza.
- `null` detiene el cálculo.

## Parte D · Enganche, demostración y aceptación — **REQUIERE REVISIÓN HUMANA** (Docker/Valhalla)

**Enganche.** `api/ejecuciones.py` tiene una línea nueva:

```python
except getattr(motor, "EscenarioImposible", ()) as error
```

Emite `escenario_imposible` con `error.problemas`. El motor de demo no tiene esa clase y la tupla vacía no atrapa nada, así que no cambia nada en ese modo. `test_modo_real_sin_motor_da_mensaje_claro` ahora simula la falta de `motor.py` con `sys.modules[...] = None`, porque el archivo ya existe.

**Flujo real** (API en `:8001`, porque el 8000 estaba ocupado en este equipo, con Valhalla encendido y `demo_suchiapa.json`):

- `/api/salud` → `valhalla: ok`.
- `/api/validar` → `ok`.
- `POST /api/ejecuciones` → 202.
- SSE: 505 eventos (4 fases, 500 de progreso del 1 al 500 en orden y `terminado: con_solucion`) en 13.0 s.
- `/resultado` valida contra `Resultado`, con geometría por calle (484 y 593 vértices).
- Con cierre a las 06:20, la validación pasa la cota, pero el motor lanza `EscenarioImposible`. Llega el error SSE `escenario_imposible` con 27 problemas, por ejemplo: «P03 no alcanza: saliendo a las 06:00, ir, atenderlo y volver termina a las 06:56…».

**Valhalla.** No tuve que preparar tiles: ya existían en la copia principal (`valhalla/custom_files`, que no se versiona). Usé

```powershell
docker compose -f <copia principal>\valhalla\docker-compose.yml up -d
```

y luego `down`. No cambié ningún archivo de Docker.

**Medido con Valhalla real:**

- matriz de 41×41: 0.99 s;
- asimetría máxima |d(a,b) − d(b,a)| = 0.413 km.

**Escenario de demostración (TD-22).** Cambié `scripts/generar_demo.py` (solo las constantes y el docstring) y regeneré el archivo con Valhalla.

| | Antes | Ahora |
|---|---|---|
| Puntos | 34 | **40** |
| Demanda total | 22,910 kg | **19,600 kg** (98 % de V3 + V2) |
| Rango por punto | 300–3,500 kg | **200–900 kg** |
| Mejor solución | 3 camiones, todos salen 09:00 y regresan antes de 12:30 | **2 camiones:** V2 09:00→12:25 (14 puntos, 7,600 kg) y V3 **08:45→13:59** (26 puntos, 12,000 kg, 314 min) |
| ¿A las 9:00 incumple? (`demo_scenario_guidance.check`) | No | **Sí: V3 regresaría a las 14:13** |

Lo comprobé con las semillas 1, 2 y 3, y por la API sin semilla. Probé 4 combinaciones: con más camiones (24,000 kg o 22,000 kg) las rutas vuelven a ser cortas y el cierre deja de apretar (ver Dudas 14). El depósito, la semilla, el radio y la separación no cambiaron. `test_generar_demo.py` sigue pasando y ahora lee las constantes del script.

**Pruebas nuevas con Valhalla real** (`test_valhalla.py`, `-m valhalla`):

- la demo cumple RA-22 y la matriz real es asimétrica (> 50 m);
- la distancia de la geometría dibujada coincide con la de la matriz dentro del 3 % (aceptación 24).

### Las 25 pruebas de aceptación

| # | Prueba | Estado |
|---|---|---|
| 1 | Rutas alternativas y menor distancia | No es de esta tarea (Valhalla) |
| 2 | Sentidos únicos y asimetría | ✅ B (matriz a mano) y ✅ D (Valhalla real: 0.413 km) |
| 3 | Ubicaciones sin conexión | ✅ B (`ErrorConectividad`) y API (`punto_sin_conexion`, Tarea 01) |
| 4 | Ningún camión excede su capacidad | ✅ C |
| 5 | Cada punto exactamente una vez tras cada operador | ✅ C |
| 6 | Tres factibles, distintas y ordenadas | ✅ C |
| 7 | Métricas después de la mutación y antes de la poda | ✅ C |
| 8 | Valhalla indisponible | ✅ Tarea 01 (sigue pasando) |
| 9 | Hora pico tarda más y mide lo mismo | ✅ B |
| 10 | FIFO | ✅ B |
| 11 | Ni fuera de la ventana ni tarde | ✅ C |
| 12 | Costo a mano | ✅ B |
| 13 | Enviados con ruta y no enviados sin ruta | ✅ C |
| 14 | Favorecer un objetivo lo mejora | ✅ C (ver Dudas 12) |
| 15 | Ruta larga: 9:00 incumple y el decodificador elige otra | ✅ B (a mano) y ✅ D (demo real) |
| 16 | Tras la cruza, ningún camión en dos rutas | ✅ C |
| 17 | La reparación termina; una penalizada no entra al archivo | ✅ C |
| 18 | M4 no deja puntos ni camiones sin ruta | ✅ C |
| 19 | Decodificador contra las 13 salidas | ✅ B |
| 20 | Cierre exacto aceptado y punto imposible rechazado | ✅ A (cota) y ✅ C (exacto con matrices) |
| 21 | Perfil 00:00–24:00 sin huecos | ✅ A (lo de la interfaz es de la Tarea 01) |
| 22 | Progreso por SSE generación por generación | ✅ D en vivo (500 eventos en orden); que la gráfica se actualice queda para **validación visual** |
| 23 | Guardar y cargar | ✅ Tarea 01 |
| 24 | La distancia dibujada coincide con la matriz | ✅ D (Valhalla real, ± 3 %) |
| 25 | La interfaz distingue los dos finales | **Validación visual** (el motor ya produce los dos) |

### Tiempo real (este equipo, Windows, Python 3.12, sin `numpy`)

| Caso | Motor (200 × 500) | Punta a punta por la API |
|---|---|---|
| `ejemplo_escenario` + matrices sintéticas (35 ubicaciones) | **7.1 s** | — |
| `demo_suchiapa` + Valhalla real (41 ubicaciones) | **9.1 s** | **13.0 s** (validar, matriz, 500 generaciones, geometrías) |

La meta orientativa era de menos de 2 minutos. La memoria por ruta y reutilizar al padre cuando no hay cruza ni mutación bastaron.

## Dudas y decisiones tomadas sin preguntar

1. **Worktree en lugar de la copia principal.** La tarea y CLAUDE.md piden trabajar en `development`, en la copia principal. Esta sesión arrancó en un worktree y un hook no deja escribir fuera de él. Con el permiso del usuario, avancé la rama `claude/handoff-reporte-9f4f35` hasta `development` (avance rápido, sin trabajo propio) e hice ahí los commits. Falta un `merge --ff-only` en la copia principal. No toqué el borrado de `ai/handoff/proximas/02-algoritmo.md` que el usuario tiene preparado allí.
2. **Aptitud de las inválidas (`penalty_note`).** El grafo define A = 1/(1+F) solo para las factibles. A las inválidas les doy A = 1/(1+F_pen), como pide la tarea.
3. **Constantes fuera del contrato.** `tournament_size` = 3, `initial_heuristic_share` = 0.2 y `penalty_lambda` = 10 están en `genetico/parametros.py`, con el valor de `default_parameters`. También están ahí el límite de reparación (2 × puntos) y el tamaño del archivo (3). El contrato v1 no los trae, así que la interfaz los muestra de solo lectura (como en la Tarea 01).
4. **`jornada_invalida`.** Es incoherente: formato distinto de HH:MM, fin de ventana < inicio, cierre ≤ inicio o paso que no sea un entero > 0. Se aceptan:
   - un fin de ventana que no cae en un paso: las salidas son inicio, inicio + paso, … ≤ fin;
   - un cierre anterior al fin de la ventana: las salidas tardías simplemente no sirven.
5. **Cota de `punto_fuera_de_jornada` sin matrices.** Es solo el servicio, con un viaje de 0 minutos. Es la única cota segura sin conocer velocidades. La exacta la hace `ejecutar`.
6. **Redondeo de la aptitud (contrato §4: «cifras con 2 decimales»).** Redondeo la aptitud y las métricas de `evolucion` y `progreso` a **4 decimales**. Con 2, las tres mejores casi siempre empatan (0.5186 → 0.52) y la gráfica sale plana. La interfaz ya las muestra con 3 decimales. **Duda de contrato.**
7. **«Mejor» y «peor» por generación.** Son la aptitud del primer y del último individuo según la regla de factibilidad, no el máximo y el mínimo de A. Si no, una inválida con F_pen bajo podría salir como «mejor» por encima de una válida. El promedio es de todas las aptitudes.
8. **Tolerancia de punto flotante.** EPS = 1e-9 min al comparar el regreso con el cierre y al desempatar duraciones. Así 13:56, calculado como 835.9999999, no cambia el resultado. La factibilidad se juzga con el valor exacto, no con el redondeado.
9. **Horas después de medianoche.** El perfil se repite al día siguiente. Un `regreso` después de las 24:00 se muestra como «24:00», porque el contrato no admite más; el retraso exacto va en `retraso_min`. Está marcado como `shortcut:` en `tiempo.py`.
10. **Interpretaciones de operadores que el grafo no fija:**
    - En la cruza, las rutas vacías se quitan antes de reinsertar, para que esos camiones cuenten como libres.
    - M3 mueve el punto a una ruta al azar sin revisar la capacidad (el grafo no lo pide); la reparación lo corrige.
    - M4 «enviar» usa un camión libre al azar; la «ruta con más kilómetros» se mide con la matriz estática.
    - El paso 2 de la reparación marca como «atorado» al camión cuyo último punto no tiene a dónde ir.
11. **Poda en escenarios diminutos.** Si no hay suficientes soluciones distintas para completar la población, después de 2 × N intentos se aceptan repetidas, para que no se cicle.
12. **Prueba 14 (pesos).** En las matrices sintéticas el tiempo es casi proporcional a la distancia (30 km/h). Por eso «favorecer el tiempo» contra «favorecer la distancia» es ruido del genético. Lo probé con una matriz hecha a mano donde compiten, y el costo con el ejemplo, donde sí compite por el costo fijo.
13. **Las tres mejores se parecen mucho.** BC-R19 cuenta como distintas dos soluciones que solo cambian V1 por V4 (los dos compactos) o que reordenan un par de puntos. Por eso las 3 soluciones suelen tener aptitud 0.5186 y totales casi iguales. **Duda de diseño:** ¿«rutas diferentes» debería exigir más diferencia (por ejemplo, ignorar el id de los camiones del mismo tipo)?
14. **Demo con solo 2 camiones.** Para que el cierre apriete, el camión grande necesita unos 25 puntos chicos. Con más demanda (más camiones) las rutas se acortan y todos salen a las 9:00. Elegí 2 camiones casi llenos (12,000/12,000 y 7,600/8,000); la guía pedía «varios camiones y los grandes casi llenos». V3 regresa a las 13:59, con 1 minuto de margen.
15. **Lo que no valida nadie** (el contrato no tiene códigos para esto):
    - `point_id` o `vehicle_id` repetidos;
    - parámetros del genético fuera de rango (población < 1, probabilidades fuera de [0, 1]).

    Con esos datos, `ejecutar` falla y la API lo informa como `servicio_no_disponible` «Error interno» (Dudas 3 de la Tarea 01: falta un tipo `error_interno`).
16. **`ErrorConectividad`.** El motor lo lanza ante un `null`, pero en la API nunca llega: antes, `problemas_de_conexion` ya lo convierte en `punto_sin_conexion`.
17. **Referencias en 0.** Solo con una matriz toda en ceros; entonces se usa 1 para no dividir entre cero.
18. **Grafo, `departure_check`.** «06:00 → 10:00 (4.01 h)» es en realidad 10:00:29. El grafo trunca la hora y redondea las horas. La prueba usa el valor exacto. No es una contradicción.

## Skills usados

| Skill | Dónde | Qué cambió |
|---|---|---|
| `/ponytail` (full) | Todo | Estuvo activo desde el inicio de la sesión. Por eso hay 2 módulos de genético en lugar de 8, sin `numpy` y sin dependencias nuevas, con memoria simple en un `dict` y el padre reutilizado en lugar de abstracciones. Cada comportamiento tiene su prueba. |
| Skills de diseño | — | No se usaron: la tarea dice «Sin skills de diseño». |

## Pendiente para quien siga

- Fusionar la rama en `development` (ver Commits).
- Validación visual: la gráfica en vivo con el motor real (22) y los dos finales distintos en la interfaz (25). Para provocar `sin_solucion_valida` con el motor real hace falta un escenario que pase la validación pero no se pueda repartir, como el de `test_sin_solucion_valida_por_capacidad` (tres puntos de 3,000 kg y dos camiones de 5,000). No lo probé en la interfaz.
- Decidir las dudas de contrato 6 (decimales de la aptitud) y de diseño 13 (qué tan distintas deben ser las 3 mejores).
