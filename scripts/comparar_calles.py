"""Compara la distancia a la calle de la interfaz (red de OSM del GeoJSON) con la de Valhalla ``/locate`` (Tarea 11, B8).

    node scripts/salida/dist_js.mjs > dist_js.json   # distancias de frontend/js/calles.js (ver la tarea)
    python scripts/comparar_calles.py dist_js.json http://localhost:8002
"""
from __future__ import annotations

import json
import math
import sys

import httpx

UMBRAL_M = 100


def haversine_m(lat1, lng1, lat2, lng2) -> float:
    p = math.pi / 180
    a = math.sin((lat2 - lat1) * p / 2) ** 2 + math.cos(lat1 * p) * math.cos(lat2 * p) * math.sin((lng2 - lng1) * p / 2) ** 2
    return 12742000 * math.asin(math.sqrt(a))


def main(ruta: str, valhalla: str) -> None:
    datos = json.load(open(ruta, encoding="utf-8"))
    for escenario, filas in datos.items():
        r = httpx.post(f"{valhalla}/locate", json={"locations": [{"lat": la, "lon": lo} for _, la, lo, _ in filas],
                                                     "costing": "auto", "verbose": False}, timeout=60)
        r.raise_for_status()
        diferencias, distinto, sin_cobertura = [], [], []
        for (id_, la, lo, js), res in zip(filas, r.json()):
            if js is None:
                sin_cobertura.append(id_)
                continue
            e = (res.get("edges") or [None])[0]
            if not e:
                print(f"{escenario} {id_}: Valhalla no encontró calle")
                continue
            val = haversine_m(la, lo, e["correlated_lat"], e["correlated_lon"])
            diferencias.append((abs(js - val), id_, js, val))
            if (js > UMBRAL_M) != (val > UMBRAL_M):
                distinto.append((id_, round(js), round(val)))
        diferencias.sort(reverse=True)
        print(f"Fuera de lo que cubre el archivo de calles ({len(sin_cobertura)}): {sin_cobertura}")
        print(f"## {escenario}: {len(diferencias)} sitios, diferencia máxima {diferencias[0][0]:.0f} m ({diferencias[0][1]}: interfaz {diferencias[0][2]:.0f}, Valhalla {diferencias[0][3]:.0f}), "
              f"media {sum(d[0] for d in diferencias) / len(diferencias):.1f} m; distinto lado de {UMBRAL_M} m: {len(distinto)} {distinto}")
        print("| Sitio | Interfaz (m) | Valhalla (m) | Diferencia |\n|---|---|---|---|")
        for d, id_, js, val in diferencias[:8]:
            print(f"| {id_} | {js:.0f} | {val:.0f} | {d:.0f} |")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
