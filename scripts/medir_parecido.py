"""Mide qué tanto se parecen las mejores soluciones del motor (Tarea 03, BC-R19 y BC-R21).

Para cada semilla ejecuta ``motor.ejecutar`` y escribe en Markdown, por solución, sus totales, y
por cada par, si son idénticas, si tienen el mismo reparto, cuántos puntos se movieron, cuántos
tramos comparten y en cuántas variables difieren más de ``UMBRAL_DIFERENCIA_PCT``.

Uso, desde la raíz del repositorio:

    python scripts/medir_parecido.py --escenario datos/ejemplo_escenario.json --matrices datos/ejemplo_matrices.json
    python scripts/medir_parecido.py --escenario datos/demo_suchiapa.json --valhalla http://localhost:8002
"""
from __future__ import annotations

import argparse
import itertools
import json
import sys
import time
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / "backend"))

from siruga import motor  # noqa: E402
from siruga.diversidad import mismo_reparto, puntos_movidos, rutas_identicas, tramos_compartidos  # noqa: E402

UMBRAL_DIFERENCIA_PCT = 1.0  # una variable «difiere» si cambia más de 1 %
VARIABLES = (("tiempo_min", "tiempo"), ("costo_mxn", "costo"), ("distancia_km", "distancia"))


def _pct(a: float, b: float) -> float:
    return abs(b - a) / a * 100 if a else 0.0


def resumen(escenario: dict, resultado: dict) -> list[str]:
    """Líneas Markdown con las dos tablas (soluciones y pares) de un resultado."""
    sols = resultado["soluciones"]
    lineas = ["| Solución | Aptitud | Tiempo (min) | Costo (MXN) | Distancia (km) | Camiones |", "|---|---|---|---|---|---|"]
    for s in sols:
        t = s["totales"]
        lineas.append(f"| {s['rango']} | {s['aptitud']:.4f} | {t['tiempo_min']:.2f} | {t['costo_mxn']:,.2f} | "
                      f"{t['distancia_km']:.2f} | {t['camiones_enviados']} |")
    lineas += ["", "| Par | Idénticas | Mismo reparto | Puntos movidos | Tramos compartidos | Δ tiempo | Δ costo | "
               "Δ distancia | Variables > 1 % |", "|---|---|---|---|---|---|---|---|---|"]
    for a, b in itertools.combinations(sols, 2):
        n, total = tramos_compartidos(a, b)
        difs = [_pct(a["totales"][k], b["totales"][k]) for k, _ in VARIABLES]
        lineas.append(
            f"| {a['rango']}–{b['rango']} | {'sí' if rutas_identicas(a, b, escenario['vehicles']) else 'no'} | "
            f"{'sí' if mismo_reparto(a, b) else 'no'} | {puntos_movidos(a, b)} | {n}/{total} | "
            + " | ".join(f"{d:.2f} %" for d in difs) + f" | {sum(d > UMBRAL_DIFERENCIA_PCT for d in difs)} |")
    return lineas


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("--escenario", required=True)
    fuente = p.add_mutually_exclusive_group(required=True)
    fuente.add_argument("--matrices", help="archivo de matrices (contrato §2)")
    fuente.add_argument("--valhalla", help="URL de Valhalla; pide las matrices como la API")
    p.add_argument("--semillas", type=int, nargs="+", default=[1, 2, 3, 4, 5])
    args = p.parse_args()

    escenario = json.loads(Path(args.escenario).read_text(encoding="utf-8"))
    if args.matrices:
        matrices, origen = json.loads(Path(args.matrices).read_text(encoding="utf-8")), f"`{args.matrices}`"
    else:
        from siruga.valhalla import ClienteValhalla
        matrices = ClienteValhalla(args.valhalla).matrices(escenario["depot"], escenario["collection_points"])
        origen = f"Valhalla ({args.valhalla})"

    ga = escenario["genetic_algorithm"]
    print(f"## `{args.escenario}` · matrices: {origen}\n")
    print(f"{len(escenario['collection_points']) + 1} ubicaciones · población {ga['population_size']} × "
          f"{ga['generations']} generaciones · semillas {', '.join(map(str, args.semillas))}\n")
    for semilla in args.semillas:
        inicio = time.perf_counter()
        resultado = motor.ejecutar(escenario, matrices, semilla=semilla)
        segundos = time.perf_counter() - inicio
        print(f"### Semilla {semilla} · {len(resultado['soluciones'])} soluciones · {segundos:.1f} s\n")
        print("\n".join(resumen(escenario, resultado)) + "\n")


if __name__ == "__main__":
    main()
