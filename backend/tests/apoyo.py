"""Escenarios y matrices chicos hechos a mano para las pruebas del motor."""

import copy
import json
from pathlib import Path

DATOS = Path(__file__).resolve().parents[2] / "datos"
BASE = json.loads((DATOS / "ejemplo_escenario.json").read_text(encoding="utf-8"))

# (capacidad, consumo vacío, aumento por kg, costo fijo, tarifa por hora)
COMPACTO = (5000, 0.30, 0.00003, 900, 225)


def cargar(nombre):
    return json.loads((DATOS / nombre).read_text(encoding="utf-8"))


def escenario(demandas, camiones=(COMPACTO,), servicio=(3, 0.01), **cambios):
    """Escenario con la jornada, el tráfico y los pesos del ejemplo; ``cambios`` reemplaza secciones."""
    esc = copy.deepcopy(BASE)
    esc["collection_points"] = [
        {"point_id": f"P{i:02d}", "latitude": 16.6 + i / 1000, "longitude": -93.1, "waste_demand_kg": q}
        for i, q in enumerate(demandas, start=1)]
    esc["vehicles"] = [
        {"vehicle_id": f"V{i}", "vehicle_type": "compacto", "capacity_kg": c, "fuel_empty_l_km": c0,
         "fuel_increase_l_km_per_kg": k, "fixed_dispatch_cost_mxn": f, "crew_cost_per_hour_mxn": t}
        for i, (c, c0, k, f, t) in enumerate(camiones, start=1)]
    esc["cost_parameters"]["service_time_fixed_min"], esc["cost_parameters"]["service_time_min_per_kg"] = servicio
    for seccion, valor in cambios.items():
        if isinstance(valor, dict):
            esc[seccion].update(valor)
        else:
            esc[seccion] = valor
    return esc


def matrices(distancia, tiempo=None):
    """Ubicaciones DEPOT, P01, P02…; si no se da el tiempo, 1 km = 2 min."""
    n = len(distancia)
    tiempo = tiempo or [[None if d is None else 2 * d for d in fila] for fila in distancia]
    return {"ubicaciones": ["DEPOT"] + [f"P{i:02d}" for i in range(1, n)],
            "distancia_km": distancia, "tiempo_base_min": tiempo}


def matriz_lineal(posiciones):
    """Puntos sobre una recta (km); distancia |a-b| en ambos sentidos."""
    return [[abs(a - b) for b in posiciones] for a in posiciones]
