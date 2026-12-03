"""Simplifica el límite de Suchiapa exportado por ``valhalla/contorno.ps1`` (Tarea 09, Parte D).

Toma el polígono administrativo con ``name=Suchiapa`` del GeoJSON de osmium, lo simplifica
(Douglas-Peucker) y lo guarda pequeño para el mapa. Solo biblioteca estándar.

    python scripts/contorno_suchiapa.py valhalla/fuente/suchiapa-limite.geojson frontend/datos/suchiapa.geojson
"""
from __future__ import annotations

import json
import sys

TOLERANCIA_GRADOS = 0.0002  # ≈ 20 m: invisible al zoom del municipio y deja el archivo en pocos KB
DECIMALES = 5  # ≈ 1 m


def _distancia_a_segmento(p, a, b) -> float:
    (x, y), (x1, y1), (x2, y2) = p, a, b
    dx, dy = x2 - x1, y2 - y1
    if dx == dy == 0:
        return ((x - x1) ** 2 + (y - y1) ** 2) ** 0.5
    t = max(0.0, min(1.0, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)))
    return ((x - x1 - t * dx) ** 2 + (y - y1 - t * dy) ** 2) ** 0.5


def simplificar(puntos: list, tolerancia: float) -> list:
    """Douglas-Peucker iterativo (los anillos largos rebasarían la recursión)."""
    conservar = {0, len(puntos) - 1}
    pila = [(0, len(puntos) - 1)]
    while pila:
        i, j = pila.pop()
        k, lejos = max(((m, _distancia_a_segmento(puntos[m], puntos[i], puntos[j])) for m in range(i + 1, j)),
                       key=lambda par: par[1], default=(None, 0.0))
        if k is not None and lejos > tolerancia:
            conservar.add(k)
            pila += [(i, k), (k, j)]
    return [puntos[m] for m in sorted(conservar)]


def anillo(puntos: list) -> list:
    salida = [[round(x, DECIMALES), round(y, DECIMALES)] for x, y in simplificar(puntos, TOLERANCIA_GRADOS)]
    return salida if len(salida) >= 4 else [[round(x, DECIMALES), round(y, DECIMALES)] for x, y in puntos]


def main(entrada: str, salida: str) -> None:
    datos = json.loads(open(entrada, encoding="utf-8").read())
    candidatos = [f for f in datos["features"] if f["properties"].get("name") == "Suchiapa"
                  and f["properties"].get("boundary") == "administrative"]
    if len(candidatos) != 1:
        sys.exit(f"Esperaba un límite administrativo llamado Suchiapa y encontré {len(candidatos)}.")
    geometria = candidatos[0]["geometry"]
    poligonos = geometria["coordinates"] if geometria["type"] == "MultiPolygon" else [geometria["coordinates"]]
    propiedades = {clave: candidatos[0]["properties"].get(clave) for clave in ("name", "admin_level", "boundary")}
    propiedades["fuente"] = "© OpenStreetMap (ODbL); no verificado contra el límite oficial del INEGI"
    contorno = {"type": "FeatureCollection", "features": [{"type": "Feature", "properties": propiedades, "geometry": {
        "type": "MultiPolygon", "coordinates": [[anillo(a) for a in poligono] for poligono in poligonos]}}]}
    with open(salida, "w", encoding="utf-8", newline="\n") as archivo:
        json.dump(contorno, archivo, ensure_ascii=False, separators=(",", ":"))
    vertices = sum(len(a) for p in contorno["features"][0]["geometry"]["coordinates"] for a in p)
    print(f"{salida}: {len(poligonos)} parte(s), {vertices} vértices")


if __name__ == "__main__":
    main(*sys.argv[1:3])
