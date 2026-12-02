"""Motor de mentira para el modo demo (SIRUGA_MODO=demo).

Tiene la misma interfaz que ``siruga.motor`` (contrato §7) pero no optimiza: reproduce los
datos de ``datos/``. Sirve para construir y probar la interfaz sin Docker ni el algoritmo real.

Reglas del modo demo (solo para poder provocar los estados de la interfaz):

- ``validar``: ``punto_excede_capacidad`` (un punto pesa más que el camión más grande) y
  ``flota_insuficiente`` (la demanda total supera la capacidad total).
- ``ejecutar``: si ``workday.return_deadline`` es igual o anterior a ``CIERRE_SIN_SOLUCION``
  devuelve ``ejemplo_resultado_sin_solucion.json``; si no, ``ejemplo_resultado.json``.
  Emite un evento ``progreso`` por generación del ejemplo (500), con una pausa breve.

Variables de entorno: ``SIRUGA_DEMO_RETARDO_MS`` fija la pausa entre eventos (por defecto, entre
20 y 40 ms al azar; ``0`` para pruebas) y ``SIRUGA_DEMO_SIMULAR_CAIDA=1`` hace que el servicio de
rutas falle como si Valhalla estuviera apagado.
"""

from __future__ import annotations

import copy
import json
import math
import os
import random
import time
from functools import lru_cache
from pathlib import Path

from siruga.valhalla import ServicioNoDisponible

DATOS = Path(__file__).resolve().parents[2] / "datos"
# Disparador del modo demo: un cierre de jornada a esta hora o antes no tiene solución válida.
CIERRE_SIN_SOLUCION = "09:00"
RETARDO_MS = (20, 40)


def _leer(nombre: str):
    return json.loads((DATOS / nombre).read_text(encoding="utf-8"))


@lru_cache(maxsize=None)
def _ejemplo(nombre: str):
    return _leer(nombre)


def _coordenadas_respaldo() -> dict[str, tuple[float, float]]:
    escenario = _ejemplo("ejemplo_escenario.json")
    coords = {"DEPOT": (escenario["depot"]["latitude"], escenario["depot"]["longitude"])}
    coords.update({p["point_id"]: (p["latitude"], p["longitude"]) for p in escenario["collection_points"]})
    return coords


# El resultado fijo usa los ids del ejemplo: si el escenario no los tiene, la API dibuja con estas.
COORDENADAS_RESPALDO = _coordenadas_respaldo()


def _minutos(hora: str) -> int:
    h, m = hora.split(":")
    return int(h) * 60 + int(m)


def _kg(valor: float) -> str:
    return f"{valor:,.0f}"


def validar(escenario: dict) -> list[dict]:
    problemas = []
    puntos = escenario.get("collection_points") or []
    capacidades = [v["capacity_kg"] for v in escenario.get("vehicles") or []]
    if not capacidades:
        return problemas
    mayor = max(capacidades)
    for p in puntos:
        if p["waste_demand_kg"] > mayor:
            problemas.append({
                "codigo": "punto_excede_capacidad", "point_id": p["point_id"], "vehicle_id": None,
                "mensaje": f"{p['point_id']} tiene {_kg(p['waste_demand_kg'])} kg y el camión más grande "
                           f"carga {_kg(mayor)} kg.",
                "detalle": {"demanda_kg": p["waste_demand_kg"], "capacidad_max_kg": mayor},
            })
    demanda, capacidad = sum(p["waste_demand_kg"] for p in puntos), sum(capacidades)
    if demanda > capacidad:
        problemas.append({
            "codigo": "flota_insuficiente", "point_id": None, "vehicle_id": None,
            "mensaje": f"Hay {_kg(demanda)} kg de basura y entre todos los camiones cargan {_kg(capacidad)} kg.",
            "detalle": {"demanda_total_kg": demanda, "capacidad_total_kg": capacidad},
        })
    return problemas


def _pausa(rng: random.Random) -> float:
    fijo = os.environ.get("SIRUGA_DEMO_RETARDO_MS")
    milisegundos = float(fijo) if fijo is not None else rng.uniform(*RETARDO_MS)
    return milisegundos / 1000


def _progresos(sin_solucion: bool) -> list[dict]:
    if not sin_solucion:
        lineas = (DATOS / "ejemplo_eventos.jsonl").read_text(encoding="utf-8").splitlines()
        return [e["data"] for e in map(json.loads, lineas) if e["event"] == "progreso"]
    resultado = _ejemplo("ejemplo_resultado_sin_solucion.json")
    totales = resultado["mejor_no_valida"]["totales"]
    evolucion = resultado["evolucion"]
    return [{"generacion": g["generacion"], "total_generaciones": len(evolucion),
             "aptitud_mejor": g["mejor"], "aptitud_promedio": g["promedio"], "aptitud_peor": g["peor"],
             "tiempo_min": totales["tiempo_min"], "costo_mxn": totales["costo_mxn"],
             "distancia_km": totales["distancia_km"], "camiones_enviados": totales["camiones_enviados"]}
            for g in evolucion]


def ejecutar(escenario: dict, matrices: dict, al_progresar=None, semilla: int | None = None) -> dict:
    sin_solucion = _minutos(escenario["workday"]["return_deadline"]) <= _minutos(CIERRE_SIN_SOLUCION)
    rng = random.Random(semilla)
    for datos in _progresos(sin_solucion):
        time.sleep(_pausa(rng))
        if al_progresar:
            al_progresar(datos)
    nombre = "ejemplo_resultado_sin_solucion.json" if sin_solucion else "ejemplo_resultado.json"
    resultado = copy.deepcopy(_ejemplo(nombre))
    for solucion in resultado["soluciones"] + ([resultado["mejor_no_valida"]] if resultado["mejor_no_valida"] else []):
        for camion in solucion["camiones"]:
            camion.pop("geometria", None)  # la geometría la agrega la API, no el motor
    return resultado


class RutasDemo:
    """Servicio de rutas sin Valhalla: matriz en línea recta (× 1.3, 30 km/h) y geometría recta."""

    def _caido(self) -> None:
        if os.environ.get("SIRUGA_DEMO_SIMULAR_CAIDA") == "1":
            raise ServicioNoDisponible("Valhalla no responde (simulado con SIRUGA_DEMO_SIMULAR_CAIDA=1).")

    def matrices(self, deposito: dict | None, puntos: list[dict]) -> dict:
        self._caido()
        deposito = deposito or {"latitude": COORDENADAS_RESPALDO["DEPOT"][0],
                                "longitude": COORDENADAS_RESPALDO["DEPOT"][1]}
        ubicaciones = ["DEPOT"] + [p["point_id"] for p in puntos]
        coords = [(deposito["latitude"], deposito["longitude"])] + [(p["latitude"], p["longitude"]) for p in puntos]
        distancia = [[round(_haversine(a, b) * 1.3, 3) for b in coords] for a in coords]
        tiempo = [[round(d / 30 * 60, 3) for d in fila] for fila in distancia]
        return {"ubicaciones": ubicaciones, "distancia_km": distancia, "tiempo_base_min": tiempo}

    def geometria(self, ubicaciones_en_orden: list[tuple[float, float]]) -> list[list[float]]:
        self._caido()
        return [[lat, lng] for lat, lng in ubicaciones_en_orden]


def _haversine(a: tuple[float, float], b: tuple[float, float]) -> float:
    la1, lo1, la2, lo2 = map(math.radians, (*a, *b))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * 6371.0 * math.asin(math.sqrt(h))
