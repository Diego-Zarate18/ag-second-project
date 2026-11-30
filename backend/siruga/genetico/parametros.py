"""Parámetros del algoritmo que el contrato v1 no trae en el escenario.

Valores de ``genetic_algorithm.default_parameters`` del grafo 2.3 (archivo y diversidad: grafo 2.4). El resto (población,
generaciones, probabilidades y pesos) sale siempre del escenario.
"""

TAMANO_TORNEO = 3  # selección por torneo de 3
PROPORCION_HEURISTICA = 0.2  # 20 % de la población inicial con el vecino más cercano
LAMBDA_PENALIZACION = 10  # λ en F_pen = F + λ·V
MOVIMIENTOS_REPARACION_POR_PUNTO = 2  # límite de la reparación: 2 × número de puntos
# best_archive: candidatas factibles con forma canónica distinta de las que salen las tres mejores (BC-R21).
TAMANO_ARCHIVO_CANDIDATAS = 30
# BC-R21: puntos que una candidata debe mover frente a cada solución ya elegida (1 = basta otro reparto).
# REQUIERE REVISIÓN HUMANA: la calibración está en el reporte de la Tarea 03; la decisión es del usuario.
MIN_PUNTOS_MOVIDOS = 1
