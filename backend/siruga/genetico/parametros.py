"""Parámetros del algoritmo que el contrato v1 no trae en el escenario.

Valores de ``genetic_algorithm.default_parameters`` del grafo 2.3 (archivo y diversidad: grafo 2.4). El resto (población,
generaciones, probabilidades y pesos) sale siempre del escenario.
"""

TAMANO_TORNEO = 3  # selección por torneo de 3
PROPORCION_HEURISTICA = 0.2  # 20 % de la población inicial con el vecino más cercano
LAMBDA_PENALIZACION = 10  # λ en F_pen = F + λ·V
MOVIMIENTOS_REPARACION_POR_PUNTO = 2  # límite de la reparación: 2 × número de puntos
# best_archive: candidatas factibles con forma canónica distinta de las que salen las tres mejores (BC-R21).
# Opción A de la Tarea 07 (docs/diversidad-de-soluciones.md §2.6 y §3), decidida por el usuario el 2026-12-02:
# con 30 todas las candidatas eran retoques de la mejor; con 300 ya hay alternativas que mueven 8 o más puntos.
TAMANO_ARCHIVO_CANDIDATAS = 300
# BC-R21: una candidata debe mover al menos este 12 % de los puntos frente a cada solución ya elegida
# (con 42 puntos da 5). Era 20 % (8 con 42, Tarea 08); con la zona ampliada casi ninguna candidata llegaba
# a 8 y salía 1 solución (docs/diversidad-de-soluciones.md, sección 4). Decidido por el usuario el 2026-12-03.
PROPORCION_MIN_PUNTOS_MOVIDOS = 0.12
# Nunca menos de 3: el valor fijo de la Tarea 03 (ai/handoff/historial/reporte-03.md), para escenarios chicos.
MIN_PUNTOS_MOVIDOS_PISO = 3


def min_puntos_movidos(n_puntos: int) -> int:
    """Mínimo de puntos movidos (BC-R21) para un escenario de ``n_puntos`` puntos de recolección.

    0.12 × n nunca cae justo en .5 con n entero (haría falta n = 25(2k+1)/6, que no es entero), así que el redondeo
    bancario de ``round`` no cambia nada aquí.
    """
    return max(MIN_PUNTOS_MOVIDOS_PISO, round(PROPORCION_MIN_PUNTOS_MOVIDOS * n_puntos))
