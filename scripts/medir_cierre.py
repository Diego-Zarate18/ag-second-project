"""Mide si el cierre de la jornada «aprieta» en la demostración (Tarea 05, Parte B; grafo RA-22).

Para cada semilla ejecuta ``motor.ejecutar`` y, para la mejor solución, calcula ruta por ruta a qué
hora regresaría si el camión saliera al final de la ventana de salida (09:00 en la demo). El cierre
aprieta si, en todas las semillas, (a) alguna ruta regresaría después del cierre saliendo tan tarde
y (b) la mejor solución no tiene todas sus salidas al final de la ventana.

Uso, desde la raíz del repositorio:

    python scripts/medir_cierre.py --valhalla http://localhost:8002
    python scripts/medir_cierre.py --escenario datos/ejemplo_escenario.json --matrices datos/ejemplo_matrices.json

Las matrices de Valhalla se guardan en ``scripts/salida/`` (ignorada por git) para no repetir la consulta.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
import time
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / "backend"))

from siruga import motor  # noqa: E402
from siruga.simulacion import Instancia, regreso  # noqa: E402
from siruga.tiempo import hhmm  # noqa: E402

SALIDA = RAIZ / "scripts" / "salida"


def cargar_matrices(escenario_ruta: str, matrices: str | None, valhalla: str | None) -> tuple[dict, str]:
    """Matrices del archivo dado o de Valhalla (guardadas en ``scripts/salida/`` la primera vez)."""
    if matrices:
        return json.loads(Path(matrices).read_text(encoding="utf-8")), f"`{matrices}` (sintéticas)"
    escenario = json.loads(Path(escenario_ruta).read_text(encoding="utf-8"))
    # La huella de las ubicaciones en el nombre: si el escenario cambia, no se usan matrices viejas.
    huella = hashlib.sha1(json.dumps([escenario["depot"], escenario["collection_points"]]).encode()).hexdigest()[:8]
    cache = SALIDA / f"matrices_{Path(escenario_ruta).stem}_{huella}.json"
    if not cache.exists():
        from siruga.valhalla import ClienteValhalla
        SALIDA.mkdir(parents=True, exist_ok=True)
        cache.write_text(json.dumps(ClienteValhalla(valhalla).matrices(escenario["depot"], escenario["collection_points"])),
                         encoding="utf-8")
    return json.loads(cache.read_text(encoding="utf-8")), f"Valhalla ({valhalla}, guardadas en `{cache.relative_to(RAIZ).as_posix()}`)"


def medir(escenario: dict, matrices: dict, semilla: int) -> dict:
    """Mejor solución de una semilla y el regreso de cada ruta saliendo al final de la ventana."""
    resultado = motor.ejecutar(escenario, matrices, semilla=semilla)
    mejor = resultado["soluciones"][0] if resultado["soluciones"] else resultado["mejor_no_valida"]
    inst = Instancia(escenario, matrices)
    indice = {pid: i for i, pid in enumerate(inst.ids)}
    tarde = inst.salidas[-1]
    regresos = [regreso(inst, [indice[p] for p in c["puntos"]], tarde) for c in mejor["camiones"]]
    salidas = [c["salida"] for c in mejor["camiones"]]
    return {
        "estado": resultado["estado"], "aptitud": mejor["aptitud"], "salidas": salidas,
        "regreso_tarde_max": max(regresos), "salida_tarde": tarde, "cierre": inst.cierre,
        "a": max(regresos) > inst.cierre, "b": any(s != hhmm(tarde) for s in salidas),
    }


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
    args = p.parse_args()

    escenario = json.loads(Path(args.escenario).read_text(encoding="utf-8"))
    escenario["genetic_algorithm"].update(population_size=args.poblacion, generations=args.generaciones)
    matrices, origen = cargar_matrices(args.escenario, args.matrices, args.valhalla)
    puntos = escenario["collection_points"]
    print(f"## Cierre de la jornada · `{args.escenario}` · matrices: {origen}\n")
    print(f"{len(puntos)} puntos · {sum(p['waste_demand_kg'] for p in puntos):,.0f} kg · "
          f"{len(escenario['vehicles'])} camiones ({sum(v['capacity_kg'] for v in escenario['vehicles']):,.0f} kg) · "
          f"población {args.poblacion} × {args.generaciones} generaciones\n")
    print("| Semilla | Estado | Aptitud | Salidas elegidas | Regreso de la ruta más larga saliendo tarde | (a) | (b) | Tiempo |")
    print("|---|---|---|---|---|---|---|---|")
    cumple = True
    for semilla in args.semillas:
        inicio = time.perf_counter()
        m = medir(escenario, matrices, semilla)
        cumple &= m["a"] and m["b"]
        print(f"| {semilla} | {m['estado']} | {m['aptitud']:.4f} | {', '.join(m['salidas'])} | "
              f"{hhmm(m['regreso_tarde_max'], True)} (saliendo a las {hhmm(m['salida_tarde'])}; cierre {hhmm(m['cierre'])}) | "
              f"{'sí' if m['a'] else 'no'} | {'sí' if m['b'] else 'no'} | {time.perf_counter() - inicio:.1f} s |")
    print(f"\n**El cierre {'aprieta' if cumple else 'NO aprieta'}** en {'todas' if cumple else 'alguna de'} las semillas "
          "(a: alguna ruta regresaría tarde saliendo al final de la ventana; b: no todas las salidas son al final).")


if __name__ == "__main__":
    main()
