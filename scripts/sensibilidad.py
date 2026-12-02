"""Sensibilidad del tamaño de torneo y de λ (Tarea 05, Parte G). No cambia el motor ni sus valores.

Corre la cuadrícula torneo ∈ {2, 3, 5} × λ ∈ {1, 10, 100} con las mismas semillas y escribe una
tabla Markdown: aptitud de la mejor solución válida (media y desviación estándar), corridas con
solución válida y tiempo medio. Los valores se sustituyen solo aquí, en los módulos que los leen
(``siruga.genetico.algoritmo.TAMANO_TORNEO`` y ``siruga.evaluacion.LAMBDA_PENALIZACION``).

Uso, desde la raíz del repositorio:

    python scripts/sensibilidad.py --valhalla http://localhost:8002 --salida ai/handoff/historial/sensibilidad-05.md
    python scripts/sensibilidad.py --escenario datos/ejemplo_escenario.json --matrices datos/ejemplo_matrices.json
"""
from __future__ import annotations

import argparse
import json
import statistics
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from medir_cierre import cargar_matrices  # noqa: E402  (también pone backend/ en sys.path)

from siruga import evaluacion, motor  # noqa: E402
from siruga.genetico import algoritmo  # noqa: E402

TORNEOS = (2, 3, 5)
LAMBDAS = (1, 10, 100)


def correr(escenario: dict, matrices: dict, torneo: int, lam: float, semillas: list[int]) -> dict:
    originales = algoritmo.TAMANO_TORNEO, evaluacion.LAMBDA_PENALIZACION
    algoritmo.TAMANO_TORNEO, evaluacion.LAMBDA_PENALIZACION = torneo, lam
    try:
        aptitudes, tiempos = [], []
        for semilla in semillas:
            inicio = time.perf_counter()
            r = motor.ejecutar(escenario, matrices, semilla=semilla)
            tiempos.append(time.perf_counter() - inicio)
            if r["estado"] == "con_solucion":
                aptitudes.append(r["soluciones"][0]["aptitud"])
    finally:
        algoritmo.TAMANO_TORNEO, evaluacion.LAMBDA_PENALIZACION = originales
    return {"aptitudes": aptitudes, "tiempo": statistics.mean(tiempos)}


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("--escenario", default="datos/demo_suchiapa.json")
    fuente = p.add_mutually_exclusive_group(required=True)
    fuente.add_argument("--matrices", help="archivo de matrices (contrato §2)")
    fuente.add_argument("--valhalla", help="URL de Valhalla")
    p.add_argument("--semillas", type=int, nargs="+", default=[1, 2, 3, 4, 5])
    p.add_argument("--poblacion", type=int, default=200)
    p.add_argument("--generaciones", type=int, default=500)
    p.add_argument("--salida", help="archivo Markdown (si no, a la pantalla)")
    args = p.parse_args()

    escenario = json.loads(Path(args.escenario).read_text(encoding="utf-8"))
    escenario["genetic_algorithm"].update(population_size=args.poblacion, generations=args.generaciones)
    matrices, origen = cargar_matrices(args.escenario, args.matrices, args.valhalla)
    n = len(args.semillas)
    lineas = [
        f"## Sensibilidad: tamaño de torneo × λ · `{args.escenario}` · matrices: {origen}", "",
        f"Población {args.poblacion} × {args.generaciones} generaciones · semillas {', '.join(map(str, args.semillas))} "
        "(las mismas en cada combinación). Valores actuales del motor: torneo 3, λ = 10.", "",
        "La aptitud es la de la **mejor solución válida** de cada corrida: solo se compara entre soluciones "
        "válidas, porque λ solo cambia la aptitud de las inválidas. Más alta es mejor.", "",
        f"| Torneo | λ | Aptitud media | Desv. estándar | Corridas con solución válida | Tiempo medio por corrida |",
        "|---|---|---|---|---|---|",
    ]
    for torneo in TORNEOS:
        for lam in LAMBDAS:
            r = correr(escenario, matrices, torneo, lam, args.semillas)
            a = r["aptitudes"]
            media = f"{statistics.mean(a):.4f}" if a else "—"
            desv = f"{statistics.stdev(a):.4f}" if len(a) > 1 else "—"
            fila = f"| {torneo} | {lam} | {media} | {desv} | {len(a)} de {n} | {r['tiempo']:.1f} s |"
            lineas.append(fila)
            print(fila, file=sys.stderr, flush=True)
    texto = "\n".join(lineas) + "\n"
    if args.salida:
        Path(args.salida).write_text(texto, encoding="utf-8")
    print(texto)


if __name__ == "__main__":
    main()
