"""Qué tanto se parecen dos soluciones (BC-R19, BC-R21, ``canonical_form``).

Funciones puras sobre soluciones con la forma del contrato §4 (``{"camiones": [{"vehicle_id",
"puntos"}, ...]}``). No tocan el algoritmo.
"""

from __future__ import annotations

DEPOSITO = "DEPOT"


def clave_camion(vehiculo: dict) -> tuple:
    """BC-R19: dos camiones con la misma clave son equivalentes (el tipo y el id no cuentan)."""
    return (vehiculo["capacity_kg"], vehiculo["fuel_empty_l_km"], vehiculo["fuel_increase_l_km_per_kg"],
            vehiculo["fixed_dispatch_cost_mxn"], vehiculo["crew_cost_per_hour_mxn"])


def grupos(solucion: dict) -> list[frozenset]:
    """El reparto: cada ruta como conjunto de puntos, sin orden."""
    return [frozenset(c["puntos"]) for c in solucion["camiones"]]


def rutas_identicas(a: dict, b: dict, vehiculos: list[dict]) -> bool:
    """Mismas secuencias hechas por camiones equivalentes, sin importar el orden de los bloques ni los ids."""
    claves = {v["vehicle_id"]: clave_camion(v) for v in vehiculos}

    def forma(s):
        return sorted((claves[c["vehicle_id"]], tuple(c["puntos"])) for c in s["camiones"])

    return forma(a) == forma(b)


def mismo_reparto(a: dict, b: dict) -> bool:
    return sorted(map(sorted, grupos(a))) == sorted(map(sorted, grupos(b)))


def puntos_movidos(a: dict, b: dict) -> int:
    """Cuántos puntos habría que cambiar de ruta para pasar del reparto de ``a`` al de ``b``.

    Aproximación: empareja las rutas de forma voraz, primero los pares que más puntos comparten,
    sin repetir ninguna ruta; los puntos fuera de esos pares son los movidos. Da 0 si y solo si el
    reparto es el mismo; puede contar de más frente al emparejamiento óptimo (algoritmo húngaro).
    """
    ga, gb = grupos(a), grupos(b)
    pares = sorted(((len(x & y), i, j) for i, x in enumerate(ga) for j, y in enumerate(gb)), reverse=True)
    usadas_a, usadas_b, comunes = set(), set(), 0
    for n, i, j in pares:
        if n and i not in usadas_a and j not in usadas_b:
            usadas_a.add(i)
            usadas_b.add(j)
            comunes += n
    return sum(map(len, ga)) - comunes


def tramos(solucion: dict) -> set[tuple[str, str]]:
    """Tramos dirigidos consecutivos, incluidos la salida y el regreso al depósito."""
    salida = set()
    for c in solucion["camiones"]:
        paradas = [DEPOSITO, *c["puntos"], DEPOSITO]
        salida.update(zip(paradas, paradas[1:]))
    return salida


def tramos_compartidos(a: dict, b: dict) -> tuple[int, int]:
    """(tramos de ``a`` que también están en ``b``, total de tramos de ``a``)."""
    ta = tramos(a)
    return len(ta & tramos(b)), len(ta)
