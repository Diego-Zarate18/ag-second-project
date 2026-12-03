"""Simplifica las calles exportadas por ``valhalla/calles.ps1`` (Tarea 11, Parte B). Solo biblioteca estándar.

Quita las vías de acceso prohibido a autos, simplifica con Douglas-Peucker (~5 m) y guarda solo las
coordenadas (sin etiquetas) para que el archivo sea pequeño. Imprime líneas, vértices y KB.

    python scripts/calles_suchiapa.py valhalla/fuente/calles-suchiapa.geojson frontend/datos/calles_suchiapa.geojson [tolerancia_grados]
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from contorno_suchiapa import simplificar  # noqa: E402

TOLERANCIA_GRADOS = 0.000045  # ≈ 5 m
DECIMALES = 5  # ≈ 1 m
PROHIBIDO = {"no", "private"}


def prohibida(propiedades: dict) -> bool:
    """Calles donde un camión no puede entrar según sus etiquetas (la lista de Valhalla es la que manda)."""
    return any(propiedades.get(k) in PROHIBIDO for k in ("access", "motor_vehicle", "vehicle", "motorcar"))


def main(entrada: str, salida: str, tolerancia: float = TOLERANCIA_GRADOS) -> None:
    datos = json.loads(Path(entrada).read_text(encoding="utf-8"))
    lineas, vertices = [], 0
    for f in datos["features"]:
        if f["geometry"]["type"] != "LineString" or prohibida(f.get("properties", {})):
            continue
        puntos = simplificar(f["geometry"]["coordinates"], tolerancia)
        if len(puntos) < 2:
            continue
        lineas.append([[round(x, DECIMALES), round(y, DECIMALES)] for x, y in puntos])
        vertices += len(puntos)
    geojson = {"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {
        "fuente": "© OpenStreetMap (ODbL); calles transitables en auto, no es la red exacta de Valhalla"},
        "geometry": {"type": "MultiLineString", "coordinates": lineas}}]}
    texto = json.dumps(geojson, separators=(",", ":"))
    Path(salida).write_text(texto, encoding="utf-8")
    print(f"{len(datos['features'])} vías de entrada -> {len(lineas)} líneas, {vertices} vértices, {len(texto.encode()) / 1024:.0f} KB")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else TOLERANCIA_GRADOS)
