# datos/

Archivos de ejemplo del contrato (`ai/contrato.md` v1.2). Todos pasan los modelos de
`backend/siruga/contrato.py` (`backend/tests/test_contrato.py`).

| archivo | qué es |
|---|---|
| `ejemplo_escenario.json` | Escenario (§1): 34 puntos inventados alrededor del centro de Suchiapa (no caen necesariamente sobre calles), 5 camiones (38,000 kg), demanda total 22,910 kg. |
| `ejemplo_matrices.json` | Matrices (§2) **sintéticas, de mentira**: distancia de Haversine × 1.3 con ±3 % de asimetría, tiempo a 30 km/h de flujo libre. Solo para pruebas; no salen de Valhalla. |
| `ejemplo_resultado.json` | Resultado (§4) fijo que devuelve el **modo demo**: ignora el escenario y los parámetros que se envíen. Tiene las 3 soluciones de las capturas `05` y `06`, 500 generaciones y geometrías en línea recta. Cifras de ejemplo: no se calcularon con las matrices. |
| `ejemplo_resultado_sin_solucion.json` | Resultado `sin_solucion_valida` de la captura `08` (V3 regresa a las 14:22). |
| `ejemplo_problemas.json` | Respuesta de `POST /api/validar` con los dos problemas de la captura `07`. |
| `ejemplo_eventos.jsonl` | Una ejecución completa de eventos SSE (§5), un evento por línea: `{"id", "event", "data"}`. |
| `demo_suchiapa.json` | Escenario de demostración sobre calles reales: 46 puntos de 200 a 900 kg (19,600 kg en total), 5 camiones (38,000 kg). Lo genera `python scripts/generar_demo.py` con Valhalla encendido; calibrado en la Tarea 05 para que el cierre de las 14:00 importe (`scripts/medir_cierre.py`). |
| `siruga-escenario-2026-12-03.json` | Escenario que guardó el usuario (42 puntos, 25,910 kg, 12 camiones, población 200 × 600): base de la medición de diversidad de las Tareas 07 y 08 (`docs/diversidad-de-soluciones.md`). No se edita. |

`GET /api/ejemplo` («Cargar ejemplo») devuelve `demo_suchiapa.json` en modo real y
`ejemplo_escenario.json` (34 puntos) en modo demo.

Scripts de medición (`scripts/`):

- `medir_cierre.py`: mide si el cierre de la jornada aprieta en la demostración (Tarea 05, RA-22).
- `sensibilidad.py`: compara tamaño de torneo × λ con varias semillas (Tarea 05), sin cambiar el motor.

Los ejemplos se generaron una sola vez con la semilla 20261129.

`llegadas` (v1.1) de los dos resultados de ejemplo se agregó en la Tarea 03 sin tocar `salida` ni
`regreso`: los viajes salen del tráfico de `ejemplo_matrices.json` y se escalan para que salida +
viajes + servicio (de `cost_parameters` y la demanda de `ejemplo_escenario.json`) dé el regreso.
