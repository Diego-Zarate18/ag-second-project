"""Operadores del genético: cruza por rutas, mutaciones M1–M4 y reparación (TD-06, TD-07).

REQUIERE REVISIÓN HUMANA: la reparación decide la factibilidad por capacidad y por cierre.

Una solución es ``dict[índice de camión, lista de puntos]`` (codificación por bloques
``V2:[P03,P01] | V5:[P02,P05,P04]``). Todos los operadores dejan cada punto exactamente una vez,
ningún camión en dos rutas y ninguna ruta vacía.
"""

from __future__ import annotations

import random

from siruga.decodificador import EPS
from siruga.evaluacion import datos_ruta, libre
from siruga.genetico.parametros import MOVIMIENTOS_REPARACION_POR_PUNTO
from siruga.simulacion import DEPOSITO, Instancia, distancia_y_carga

Rutas = dict[int, list[int]]


def copiar(rutas: Rutas) -> Rutas:
    return {v: r[:] for v, r in rutas.items()}


def mejor_posicion(inst: Instancia, ruta: list[int], j: int) -> tuple[float, int]:
    """(aumento de distancia, posición) de insertar ``j`` donde menos aumente la distancia (matriz estática)."""
    d = inst.distancia
    mejor = None
    for k, (a, b) in enumerate(zip([DEPOSITO, *ruta], [*ruta, DEPOSITO])):
        aumento = d[a][j] + d[j][b] - d[a][b]
        if mejor is None or aumento < mejor[0]:
            mejor = (aumento, k)
    return mejor


def libres(inst: Instancia, rutas: Rutas) -> list[int]:
    return [v for v in range(len(inst.camiones)) if v not in rutas]


def insertar(inst: Instancia, rutas: Rutas, j: int, excluir: int | None = None, forzar: bool = True) -> bool:
    """Regla de reinserción de la cruza (``crossover_steps``).

    1. En la ruta con capacidad libre y posición de menor aumento de distancia.
    2. Si no cabe en ninguna, se envía el camión libre más grande.
    3. Si no queda ninguno y ``forzar``: a la ruta con más espacio libre (se deja a la reparación o a
       la penalización). Sin ``forzar`` no se inserta y devuelve ``False``.
    """
    mejor = None
    for v, ruta in rutas.items():
        if v != excluir and inst.demanda[j] <= libre(inst, v, ruta):
            aumento, k = mejor_posicion(inst, ruta, j)
            if mejor is None or aumento < mejor[0]:
                mejor = (aumento, v, k)
    if mejor:
        rutas[mejor[1]].insert(mejor[2], j)
        return True
    sin_salir = libres(inst, rutas)
    if sin_salir:
        rutas[max(sin_salir, key=lambda v: (inst.camiones[v].capacidad, -v))] = [j]
        return True
    if not forzar:
        return False
    candidatos = [v for v in rutas if v != excluir] or list(rutas)
    v = max(candidatos, key=lambda u: (libre(inst, u, rutas[u]), -u))
    rutas[v].insert(mejor_posicion(inst, rutas[v], j)[1], j)
    return False


def _sin_vacias(rutas: Rutas) -> None:
    for v in [v for v, r in rutas.items() if not r]:
        del rutas[v]  # camión que se queda sin puntos pasa a no enviado


# -- cruza por rutas -------------------------------------------------------------
def cruzar(inst: Instancia, padre_a: Rutas, padre_b: Rutas, rng: random.Random) -> Rutas:
    """Hijo = copia de A + una ruta completa de B con su camión (``crossover_steps``)."""
    hijo = copiar(padre_a)
    v = rng.choice(sorted(padre_b))
    ruta_b = padre_b[v]
    tomados = set(ruta_b)
    for u in hijo:
        hijo[u] = [j for j in hijo[u] if j not in tomados]
    pendientes = hijo.pop(v, [])  # si el camión ya tenía ruta, se reemplaza y lo que sobra queda pendiente
    hijo[v] = ruta_b[:]
    _sin_vacias(hijo)
    for j in pendientes:
        insertar(inst, hijo, j)
    return hijo


# -- mutaciones (operators.mutation_types) -------------------------------------------
def _largas(rutas: Rutas) -> list[int]:
    return sorted(v for v, r in rutas.items() if len(r) >= 2)


def _km(inst: Instancia, ruta) -> float:
    return distancia_y_carga(inst, ruta)[0]


def _ruta_mas_larga(inst: Instancia, rutas: Rutas) -> int:
    return max(sorted(rutas), key=lambda v: _km(inst, rutas[v]))


def m1_intercambio(inst, rutas, rng):
    ruta = rutas[rng.choice(_largas(rutas))]
    a, b = rng.sample(range(len(ruta)), 2)
    ruta[a], ruta[b] = ruta[b], ruta[a]


def m2_inversion(inst, rutas, rng):
    ruta = rutas[rng.choice(_largas(rutas))]
    a, b = sorted(rng.sample(range(len(ruta)), 2))
    ruta[a:b + 1] = ruta[a:b + 1][::-1]


def m3_reubicacion(inst, rutas, rng):
    origen, destino = rng.sample(sorted(rutas), 2)
    j = rutas[origen].pop(rng.randrange(len(rutas[origen])))
    rutas[destino].insert(mejor_posicion(inst, rutas[destino], j)[1], j)
    _sin_vacias(rutas)


def _puede_retirar(inst, rutas):
    return len(rutas) >= 2


def _puede_enviar(inst, rutas):
    return bool(libres(inst, rutas)) and len(rutas[_ruta_mas_larga(inst, rutas)]) >= 2


def m4_enviar_o_retirar(inst, rutas, rng):
    opciones = [o for o, aplica in (("retirar", _puede_retirar), ("enviar", _puede_enviar)) if aplica(inst, rutas)]
    if rng.choice(opciones) == "retirar":
        puntos = rutas.pop(rng.choice(sorted(rutas)))
        for j in puntos:
            insertar(inst, rutas, j)
    else:
        larga = _ruta_mas_larga(inst, rutas)
        nuevo = rng.choice(libres(inst, rutas))
        mitad = len(rutas[larga]) // 2
        rutas[nuevo], rutas[larga] = rutas[larga][mitad:], rutas[larga][:mitad]


MUTACIONES = (
    (m1_intercambio, lambda inst, r: bool(_largas(r))),
    (m2_inversion, lambda inst, r: bool(_largas(r))),
    (m3_reubicacion, lambda inst, r: len(r) >= 2),
    (m4_enviar_o_retirar, lambda inst, r: _puede_retirar(inst, r) or _puede_enviar(inst, r)),
)


def mutar(inst: Instancia, rutas: Rutas, rng: random.Random) -> str | None:
    """Aplica una de M1–M4 con igual probabilidad entre las que aplican (``mutation_type_selection``)."""
    aplicables = [m for m, aplica in MUTACIONES if aplica(inst, rutas)]
    if not aplicables:
        return None
    operador = rng.choice(aplicables)
    operador(inst, rutas, rng)
    return operador.__name__


# -- reparación (operators.repair) ------------------------------------------------
def reparar(inst: Instancia, rutas: Rutas) -> int:
    """Primero capacidad, luego jornada. Devuelve los movimientos hechos (máximo 2 × puntos)."""
    limite = MOVIMIENTOS_REPARACION_POR_PUNTO * len(inst.puntos)
    movimientos = 0
    d = inst.distancia
    # Paso 1: mientras un camión exceda su capacidad, sacar el punto que menos distancia ahorra.
    while movimientos < limite:
        excedidos = sorted(v for v, r in rutas.items() if libre(inst, v, r) < 0)
        if not excedidos:
            break
        v = excedidos[0]
        ruta = rutas[v]
        vecinos = list(zip([DEPOSITO, *ruta[:-1]], ruta, [*ruta[1:], DEPOSITO]))
        k = min(range(len(ruta)), key=lambda i: d[vecinos[i][0]][vecinos[i][1]] + d[vecinos[i][1]][vecinos[i][2]]
                - d[vecinos[i][0]][vecinos[i][2]])
        j = ruta.pop(k)
        if not ruta:
            del rutas[v]
        insertar(inst, rutas, j, excluir=v)
        movimientos += 1
    # Paso 2: si aun con la mejor salida un camión regresa tarde, mover su último punto.
    atorados: set[int] = set()
    while movimientos < limite:
        tarde = sorted(v for v, r in rutas.items() if v not in atorados and datos_ruta(inst, r)[5] > EPS)
        if not tarde:
            break
        v = tarde[0]
        j = rutas[v].pop()
        if insertar(inst, rutas, j, excluir=v, forzar=False):
            if not rutas[v]:
                del rutas[v]
            movimientos += 1
        else:
            rutas[v].append(j)  # no hay a dónde moverlo: se queda y se penaliza
            atorados.add(v)
    return movimientos
