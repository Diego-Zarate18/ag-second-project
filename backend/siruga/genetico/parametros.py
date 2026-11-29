"""Parámetros del algoritmo que el contrato v1 no trae en el escenario.

Valores de ``genetic_algorithm.default_parameters`` del grafo 2.3. El resto (población,
generaciones, probabilidades y pesos) sale siempre del escenario.
"""

TAMANO_TORNEO = 3  # selección por torneo de 3
PROPORCION_HEURISTICA = 0.2  # 20 % de la población inicial con el vecino más cercano
LAMBDA_PENALIZACION = 10  # λ en F_pen = F + λ·V
MOVIMIENTOS_REPARACION_POR_PUNTO = 2  # límite de la reparación: 2 × número de puntos
TAMANO_ARCHIVO = 3  # las tres mejores soluciones factibles con rutas diferentes (contrato §4)
