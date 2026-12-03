"""Cuántas soluciones salen por corrida con la zona ampliada (Tarea 11, parte A). No cambia el motor.

Por cada semilla (o sin semilla): candidatas factibles distintas del archivo, puntos que mueven frente a la
mejor y cuántas elige el filtro de diversidad (BC-R21). Uso, desde la raíz:

    python scripts/medir_zona.py --escenario datos/siruga-escenario-2026-12-03.json --valhalla http://localhost:8002
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from medir_cierre import cargar_matrices  # noqa: E402  (también pone backend/ en sys.path)

from siruga import motor  # noqa: E402
from siruga.diversidad import puntos_movidos  # noqa: E402
from siruga.genetico.parametros import min_puntos_movidos  # noqa: E402


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--escenario", required=True)
    p.add_argument("--valhalla", default="http://localhost:8002")
    p.add_argument("--semillas", default="1,2,3,4,5,none,none,none,none,none")
    a = p.parse_args()
    escenario = json.loads(Path(a.escenario).read_text(encoding="utf-8"))
    matrices, _ = cargar_matrices(a.escenario, None, a.valhalla)
    minimo = min_puntos_movidos(len(escenario["collection_points"]))
    print(f"puntos {len(escenario['collection_points'])}, mínimo {minimo}")
    print("semilla | candidatas | movidos frente a la mejor (ordenados) | elegidas | camiones S1 | soluciones por mínimo | pérdida | s")
    for s in a.semillas.split(","):
        semilla = None if s == "none" else int(s)
        capturadas: list[dict] = []
        elegir = motor.elegir_mejores

        def espia(c, m, _e=elegir, _k=capturadas):
            _k[:] = c
            return _e(c, m)

        motor.elegir_mejores = espia
        t = time.perf_counter()
        try:
            r = motor.ejecutar(escenario, matrices, semilla=semilla)
        finally:
            motor.elegir_mejores = elegir
        mov = sorted(puntos_movidos(capturadas[0], c) for c in capturadas[1:]) if capturadas else []
        por_minimo = {m: len(motor.elegir_mejores(capturadas, m)) for m in (3, 4, 5, 6, minimo)} if capturadas else {}
        perdida = [round((capturadas[0]["aptitud"] - x["aptitud"]) / capturadas[0]["aptitud"] * 100, 2) for x in r["soluciones"][1:]]
        cam = r["soluciones"][0]["totales"]["camiones_enviados"] if r["soluciones"] else "-"
        print(f"{s} | {len(capturadas)} | {mov} | {len(r['soluciones'])} | {cam} | mín→n {por_minimo} | pérdida % {perdida} | {time.perf_counter()-t:.0f}", flush=True)


if __name__ == "__main__":
    main()
