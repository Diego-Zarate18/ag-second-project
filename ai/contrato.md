# Contrato de datos de SIRUGA (v1.2)

Este archivo fija **la forma exacta de los datos** que se intercambian el algoritmo
(`backend/siruga/`), la API (FastAPI) y la interfaz (`frontend/`). Los tres se construyen en
paralelo contra este documento. Los nombres de campo salen del grafo de conocimiento
(`SIRUGA_grafo_conocimiento.json`, sección `data_contract`).

**Reglas**

- El grafo manda en el *significado* de cada dato; este archivo manda en la *forma* JSON.
- Si algo del contrato estorba o falta, **no lo cambies por tu cuenta**: anótalo en tu `reporte.md`
  y anótalo en «Dudas» del reporte. El contrato solo se corrige desde el chat de diseño.
- Campos en `snake_case` y en inglés (como en el grafo), salvo los textos para el usuario
  (`mensaje`, `detalle`), que van en español.
- Unidades: kg, km, minutos, MXN, litros. Horas del día como texto `"HH:MM"`.
- Los ejemplos viven en `datos/` y las pruebas de ambos lados los usan: **si un ejemplo no pasa la
  validación, el contrato está roto.**

---

## 1. Escenario (entrada)

Es también el formato del archivo que se guarda y carga en la interfaz
(más `"formato_version"`). No lleva resultados ni matrices.

```json
{
  "formato_version": 1,
  "zona": "Suchiapa, Chiapas, México",
  "depot": { "latitude": 16.6244, "longitude": -93.1031 },
  "collection_points": [
    { "point_id": "P01", "latitude": 16.6312, "longitude": -93.1048, "waste_demand_kg": 1250 }
  ],
  "vehicles": [
    { "vehicle_id": "V1", "vehicle_type": "compacto", "capacity_kg": 5000,
      "fuel_empty_l_km": 0.30, "fuel_increase_l_km_per_kg": 0.00003,
      "fixed_dispatch_cost_mxn": 900, "crew_cost_per_hour_mxn": 225 }
  ],
  "workday": { "departure_window_start": "06:00", "departure_window_end": "09:00",
               "return_deadline": "14:00", "step_minutes": 15 },
  "traffic_profile": [
    { "start": "00:00", "end": "06:00", "factor": 1.00 },
    { "start": "06:00", "end": "07:00", "factor": 1.15 },
    { "start": "07:00", "end": "09:00", "factor": 1.55 },
    { "start": "09:00", "end": "13:00", "factor": 1.20 },
    { "start": "13:00", "end": "15:00", "factor": 1.40 },
    { "start": "15:00", "end": "18:00", "factor": 1.20 },
    { "start": "18:00", "end": "20:00", "factor": 1.50 },
    { "start": "20:00", "end": "24:00", "factor": 1.05 }
  ],
  "cost_parameters": { "fuel_price_mxn_l": 26.0, "service_time_fixed_min": 3,
                       "service_time_min_per_kg": 0.01 },
  "objective_weights": { "w_time": 0.3333333333, "w_cost": 0.3333333333, "w_distance": 0.3333333334 },
  "genetic_algorithm": { "population_size": 200, "generations": 500,
                         "crossover_probability": 0.85, "mutation_probability": 0.20 }
}
```

Notas:

- `point_id` y `vehicle_id` son texto único (`P01…`, `V1…`). El depósito no lleva id: en las
  matrices es la ubicación `"DEPOT"`.
- `fuel_increase_l_km_per_kg` es **por kilogramo** (ej. 0.00003 L/km por kg). La interfaz puede
  mostrar «por tonelada» (0.03) pero **convierte al guardar**.
- `traffic_profile`: 8 franjas fijas, contiguas, de 00:00 a 24:00; solo se editan los `factor`
  (cada uno ≥ 1).
- `objective_weights`: no negativos, suman 1 (tolerancia 1e-6).
- Ningún valor de `workday` ni de `genetic_algorithm` puede estar fijo en el código.

## 2. Matrices (las produce Valhalla; entrada del algoritmo)

```json
{
  "ubicaciones": ["DEPOT", "P01", "P02"],
  "distancia_km":   [[0.0, 1.2, 2.5], [1.3, 0.0, 1.1], [2.4, 1.0, 0.0]],
  "tiempo_base_min": [[0.0, 2.9, 5.1], [3.1, 0.0, 2.4], [5.0, 2.2, 0.0]]
}
```

- N×N, **dirigidas** (no asumir simetría), mismo orden que `ubicaciones`.
- Un par sin camino es `null` → error de conectividad, **nunca cero**.
- `distancia_km` = camino más corto (Valhalla con `shortest: true`); `tiempo_base_min` = tiempo en
  flujo libre de ese mismo camino. El tráfico lo aplica el algoritmo, no Valhalla.

## 3. Problemas de validación (escenario imposible)

La validación devuelve una lista (vacía = escenario válido). Cada problema:

```json
{ "codigo": "punto_excede_capacidad", "point_id": "P12", "vehicle_id": null,
  "mensaje": "P12 tiene 13,500 kg y el camión más grande carga 12,000 kg.",
  "detalle": { "demanda_kg": 13500, "capacidad_max_kg": 12000 } }
```

Códigos (cerrados; para agregar uno, avisar):

| código | cuándo |
|---|---|
| `sin_deposito` / `sin_puntos` / `sin_vehiculos` | falta el depósito, los puntos o los camiones |
| `coordenadas_invalidas` | latitud/longitud fuera de rango o repetidas |
| `demanda_invalida` | demanda ≤ 0 o no numérica |
| `capacidad_invalida` | capacidad ≤ 0 o parámetros de camión inválidos |
| `jornada_invalida` | ventana de salida o cierre incoherentes, paso ≤ 0 |
| `perfil_trafico_invalido` | franjas no contiguas, factor < 1 |
| `pesos_invalidos` | negativos o que no suman 1 |
| `punto_excede_capacidad` | un punto pesa más que el camión más grande |
| `flota_insuficiente` | la demanda total supera la capacidad total de la flota |
| `punto_fuera_de_jornada` | ni saliendo lo más temprano posible alcanza a atender y volver ese punto |
| `punto_sin_conexion` | la matriz tiene `null` hacia/desde ese punto (lo detecta la API con Valhalla) |

## 4. Resultado (salida del algoritmo)

```json
{
  "estado": "con_solucion",
  "referencias": { "t_ref_min": 1012.0, "c_ref_mxn": 9800.0, "d_ref_km": 88.1 },
  "soluciones": [
    {
      "rango": 1,
      "aptitud": 0.535,
      "totales": { "tiempo_min": 1001, "costo_mxn": 9365, "distancia_km": 85.2,
                   "camiones_enviados": 3, "camiones_disponibles": 5 },
      "camiones": [
        { "vehicle_id": "V3", "salida": "06:30", "regreso": "13:41",
          "puntos": ["P03", "P17", "P09"],
          "llegadas": ["07:02", "07:31", "08:05"],
          "carga_kg": 11420, "capacidad_kg": 12000,
          "tiempo_min": 431, "costo_mxn": 4371, "distancia_km": 38.2, "retraso_min": 0 }
      ],
      "no_enviados": ["V4", "V5"]
    }
  ],
  "evolucion": [ { "generacion": 1, "mejor": 0.31, "promedio": 0.22, "peor": 0.04 } ],
  "mejor_no_valida": null
}
```

- `soluciones`: hasta 3, factibles, ordenadas por `aptitud` (mayor primero), con un **reparto de
  puntos distinto entre sí** (BC-R19 y BC-R21 del grafo 2.4): reordenar paradas o cambiar un camión
  por otro de iguales características no cuenta como otra solución. Pueden ser 1, 2 o 3.
- `puntos`: orden de visita; el depósito (salida y regreso) se sobreentiende.
- `llegadas`: hora de llegada a cada punto, `"HH:MM"`, mismo orden y misma longitud que `puntos`
  (v1.1). Es la llegada, antes del servicio, redondeada al minuto más cercano. Sirve para la
  animación de los camiones; el servicio de cada punto se calcula con `cost_parameters`.
- `tiempo_min` de un camión = de la salida al regreso (incluye servicio). `tiempo_min` total = suma
  de los camiones enviados. `retraso_min` es 0 en toda solución factible.
- `evolucion`: una entrada por generación, numeradas de 1 a `generations` (mejor, promedio y peor
  aptitud combinada, medidas como indica el grafo). `progreso.generacion` usa la misma numeración.
- Redondeo: cifras con 2 decimales, salvo `aptitud` (en `soluciones`, `evolucion` y `progreso`), que lleva 4 (v1.1). `regreso` se muestra **redondeado hacia arriba al minuto** (que
  nunca oculte un retraso); la factibilidad se juzga con el valor exacto.
- La **geometría** de cada ruta no la calcula el algoritmo: la API la agrega después como
  `"geometria": [[lat, lng], ...]` dentro de cada elemento de `camiones` (fase
  `obteniendo_geometrias`), tanto en las `soluciones` como en `mejor_no_valida`. **Mientras corre
  el algoritmo no hay geometrías**: la interfaz no dibuja rutas hasta que termina.
- Si no hay ninguna solución factible: `"estado": "sin_solucion_valida"`, `"soluciones": []` y
  `"mejor_no_valida"` con la misma forma que una solución más
  `"violaciones": [ { "tipo": "regreso_tardio", "vehicle_id": "V3", "minutos": 22,
  "mensaje": "V3 regresa a las 14:22; el cierre es a las 14:00." } ]`.
  Tipos de violación: `regreso_tardio`, `capacidad_excedida`, `punto_sin_atender`,
  `punto_repetido`.

## 5. Eventos de progreso (SSE)

`GET /api/ejecuciones/{id}/eventos` → `text/event-stream`. Cada evento tiene `event:` y un `data:`
JSON de una línea:

| `event:` | `data:` |
|---|---|
| `fase` | `{"fase": "validando" \| "calculando_matriz" \| "optimizando" \| "obteniendo_geometrias"}` |
| `progreso` | `{"generacion": 312, "total_generaciones": 500, "aptitud_mejor": 0.531, "aptitud_promedio": 0.44, "aptitud_peor": 0.17, "tiempo_min": 1018, "costo_mxn": 9480, "distancia_km": 86.9, "camiones_enviados": 3}` (las cuatro últimas, opcionales) |
| `terminado` | `{"estado": "con_solucion" \| "sin_solucion_valida"}` |
| `error` | `{"tipo": "escenario_imposible" \| "servicio_no_disponible", "motivo": "texto", "problemas": [ ...problemas de la sección 3... ]}` |

- Un evento `progreso` por generación como máximo (la API puede agrupar si hace falta).
- Después de `terminado` o `error` el flujo se cierra. No existe cancelación.
- El navegador debe poder reconectar y pedir `/resultado` si ya terminó.

## 6. Endpoints

| método y ruta | cuerpo → respuesta |
|---|---|
| `GET /api/ejemplo` | → escenario de ejemplo completo (§1) |
| `POST /api/validar` | escenario → `{"ok": bool, "problemas": [...]}` (sin llamar a Valhalla) |
| `POST /api/ejecuciones` | escenario → `202 {"id": "..."}`; si el escenario es imposible, `422 {"problemas": [...]}` |
| `GET /api/ejecuciones/{id}/eventos` | → SSE (§5) |
| `GET /api/ejecuciones/{id}/resultado` | → resultado (§4) con geometrías; `409` si aún no termina |
| `GET /api/salud` | → `{"api": "ok", "valhalla": "ok" \| "no_disponible", "modo": "demo" \| "real"}` |

`modo` (v1.2) dice con qué motor arrancó el servidor: `"demo"` usa el motor de demostración, que devuelve siempre el mismo resultado de ejemplo y **no cambia** con el escenario ni con los parámetros; `"real"` usa el algoritmo genético y Valhalla. La interfaz lo muestra para que nadie confunda un resultado de ejemplo con uno optimizado.

Guardar y cargar la configuración **no** tiene endpoint: ocurre en el navegador.

## 7. Interfaz del motor (Python)

El algoritmo se entrega como una **función pura y síncrona**, sin red, sin FastAPI y sin archivos:

```python
# backend/siruga/motor.py
def validar(escenario: dict) -> list[dict]: ...
    # problemas de la sección 3 que se detectan SIN matrices

def ejecutar(escenario: dict, matrices: dict, al_progresar=None, semilla: int | None = None) -> dict: ...
    # devuelve el resultado de la sección 4 (sin geometrías);
    # al_progresar(evento: dict) recibe el data de cada evento `progreso`.
```

La API la llama en un hilo aparte. Con la misma `semilla`, el mismo escenario y las mismas
matrices, el resultado es idéntico (las pruebas dependen de esto).
