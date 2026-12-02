"""Decodificador de hora de salida (BC-R17, ``genetic_algorithm.departure_decoder``).

REQUIERE REVISIÓN HUMANA: decide la hora de salida y, con ella, la factibilidad por cierre.

Es exacto porque los camiones no interactúan entre sí: la salida solo cambia el tiempo, el pago de
tripulación y el regreso de su propio camión.
"""

from __future__ import annotations

from siruga.simulacion import Instancia, regreso

# Holgura de redondeo de punto flotante (minutos). La factibilidad se juzga con el valor exacto;
# esto solo evita que 13:56 calculado como 835.9999999 cambie un empate o un cierre exacto.
EPS = 1e-9


def decodificar(inst: Instancia, ruta) -> tuple[float, float, float]:
    """(salida, regreso, retraso_min) de una ruta.

    Prueba todas las salidas permitidas; descarta las que regresan después del cierre; elige la de
    menor duración y, en empate, la más temprana. Si ninguna sirve, usa la más temprana (por FIFO
    es la que regresa antes) y devuelve su retraso.
    """
    mejor = None
    for salida in inst.salidas:
        vuelta = regreso(inst, ruta, salida)
        if vuelta <= inst.cierre + EPS and (mejor is None or vuelta - salida < mejor[1] - mejor[0] - EPS):
            mejor = (salida, vuelta)
    if mejor:
        return mejor[0], mejor[1], 0.0
    salida = inst.salidas[0]
    vuelta = regreso(inst, ruta, salida)
    return salida, vuelta, vuelta - inst.cierre
