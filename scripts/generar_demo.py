"""Genera ``datos/demo_suchiapa.json``: 46 puntos sobre calles reales de Suchiapa.

Calibrado en la Tarea 02 con el algoritmo real (TD-22, RA-22) y medido otra vez en la Tarea 05
(``scripts/medir_cierre.py``): 46 puntos chicos (200–900 kg) que suman 19,600 kg, casi la capacidad
de V3 + V2 (20,000 kg). Con 40 puntos, en 2 de 5 semillas la mejor solución salía a las 9:00 sin
problema; con 46, en las 5 alguna ruta regresaría después de las 14:00 si saliera a las 9:00.

Necesita Valhalla encendido (``valhalla/README.md``). Usa ``/locate`` para mover cada punto a la
calle más cercana. Es determinista: con la misma semilla y los mismos tiles, da el mismo archivo.

Uso, desde la raíz del repositorio:

    python scripts/generar_demo.py [--valhalla http://localhost:8002] [--salida datos/demo_suchiapa.json]
"""
from __future__ import annotations

import argparse
import json
import math
import random
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / "backend"))

from siruga.contrato import Escenario  # noqa: E402
from siruga.valhalla import ClienteValhalla, ServicioNoDisponible  # noqa: E402

SEMILLA = 20261129
PUNTOS = 46
DEMANDA_TOTAL_KG = 19_600
DEMANDA_MIN_KG, DEMANDA_MAX_KG = 200, 900
# Centro de Suchiapa (plaza principal). El depósito se ajusta a la calle más cercana.
CENTRO = (16.6244, -93.1031)
RADIO_KM = 2.2  # la mancha urbana de Suchiapa cabe en ~2 km alrededor del centro
SEPARACION_MIN_KM = 0.12  # dos puntos no deben caer en la misma esquina
INTENTOS_MAX = 2_000


def haversine_km(a: tuple[float, float], b: tuple[float, float]) -> float:
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * 6371.0 * math.asin(math.sqrt(h))


def _candidato(rng: random.Random) -> tuple[float, float]:
    # Uniforme en el disco: más puntos cerca del centro que en las orillas sería sesgo de la raíz.
    distancia = RADIO_KM * math.sqrt(rng.random())
    angulo = rng.uniform(0, 2 * math.pi)
    lat = CENTRO[0] + distancia * math.cos(angulo) / 111.32
    lon = CENTRO[1] + distancia * math.sin(angulo) / (111.32 * math.cos(math.radians(CENTRO[0])))
    return lat, lon


def _demandas(rng: random.Random, n: int) -> list[int]:
    """n demandas entre el mínimo y el máximo cuya suma es exactamente DEMANDA_TOTAL_KG (múltiplos de 10)."""
    crudas = [rng.uniform(DEMANDA_MIN_KG, DEMANDA_MAX_KG) for _ in range(n)]
    escala = DEMANDA_TOTAL_KG / sum(crudas)
    demandas = [min(DEMANDA_MAX_KG, max(DEMANDA_MIN_KG, round(d * escala / 10) * 10)) for d in crudas]
    i = 0
    while (diferencia := DEMANDA_TOTAL_KG - sum(demandas)) != 0:
        paso = 10 if diferencia > 0 else -10
        if DEMANDA_MIN_KG <= demandas[i % n] + paso <= DEMANDA_MAX_KG:
            demandas[i % n] += paso
        i += 1
    return demandas


def generar(cliente: ClienteValhalla, base: dict, semilla: int = SEMILLA) -> dict:
    """Arma el escenario de demostración. ``base`` aporta flota, jornada, tráfico, costos y pesos."""
    rng = random.Random(semilla)
    [deposito] = cliente.localizar([CENTRO])
    if deposito is None:
        raise RuntimeError("Valhalla no encontró una calle cerca del centro de Suchiapa.")
    deposito = (round(deposito["lat"], 6), round(deposito["lon"], 6))

    puntos: list[tuple[float, float]] = []
    intentos = 0
    while len(puntos) < PUNTOS:
        intentos += 1
        if intentos > INTENTOS_MAX:
            raise RuntimeError(f"Solo se ubicaron {len(puntos)} puntos sobre calles en {INTENTOS_MAX} intentos.")
        [ajustado] = cliente.localizar([_candidato(rng)])
        if ajustado is None:
            continue
        punto = (round(ajustado["lat"], 6), round(ajustado["lon"], 6))
        if all(haversine_km(punto, otro) >= SEPARACION_MIN_KM for otro in [deposito, *puntos]):
            puntos.append(punto)

    demandas = _demandas(rng, PUNTOS)
    escenario = {
        **base,
        "zona": "Suchiapa, Chiapas, México",
        "depot": {"latitude": deposito[0], "longitude": deposito[1]},
        "collection_points": [
            {"point_id": f"P{i:02d}", "latitude": lat, "longitude": lon, "waste_demand_kg": kg}
            for i, ((lat, lon), kg) in enumerate(zip(puntos, demandas), start=1)
        ],
    }
    return Escenario.model_validate(escenario).model_dump(mode="json")


def resumen(escenario: dict) -> str:
    coords = [(p["latitude"], p["longitude"]) for p in escenario["collection_points"]]
    maxima = max(haversine_km(a, b) for i, a in enumerate(coords) for b in coords[i + 1:])
    total = sum(p["waste_demand_kg"] for p in escenario["collection_points"])
    d = escenario["depot"]
    return (f"Depósito: {d['latitude']}, {d['longitude']} · {len(coords)} puntos · {total:,} kg · "
            f"distancia máxima entre puntos (línea recta): {maxima:.2f} km")


def main() -> int:
    argumentos = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    argumentos.add_argument("--valhalla", default=None, help="URL de Valhalla (por defecto SIRUGA_VALHALLA_URL o http://localhost:8002)")
    argumentos.add_argument("--salida", type=Path, default=RAIZ / "datos" / "demo_suchiapa.json")
    argumentos.add_argument("--semilla", type=int, default=SEMILLA)
    opciones = argumentos.parse_args()

    cliente = ClienteValhalla(opciones.valhalla)
    if not cliente.estado():
        print("Valhalla no responde. Enciéndelo (valhalla/README.md) y vuelve a intentar.", file=sys.stderr)
        return 2
    base = json.loads((RAIZ / "datos" / "ejemplo_escenario.json").read_text(encoding="utf-8"))
    try:
        escenario = generar(cliente, base, opciones.semilla)
    except (ServicioNoDisponible, RuntimeError) as error:
        print(f"No se pudo generar: {error}", file=sys.stderr)
        return 1
    opciones.salida.write_text(json.dumps(escenario, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Escrito {opciones.salida}")
    print(resumen(escenario))
    return 0


if __name__ == "__main__":
    sys.exit(main())
