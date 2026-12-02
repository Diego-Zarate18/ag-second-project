"""Evaluación de soluciones (F2): totales, F, penalización, aptitud y referencias.

REQUIERE REVISIÓN HUMANA: costos totales y regla de factibilidad (BC-R15, BC-R16).

Una solución es ``dict[índice de camión, lista de puntos]``; solo están los camiones enviados.
"""

from __future__ import annotations

from dataclasses import dataclass

from siruga.decodificador import EPS, decodificar
from siruga.genetico.parametros import LAMBDA_PENALIZACION
from siruga.simulacion import DEPOSITO, Instancia, distancia_y_carga, litros_y_costo


def datos_ruta(inst: Instancia, ruta) -> tuple[float, float, float, float, float, float]:
    """(km, km·carga, carga, salida, regreso, retraso) de una ruta, con memoria.

    Nada de esto depende del camión (la duración no cambia con el camión), así que la memoria es
    por ruta y sirve para todos los camiones.
    """
    clave = tuple(ruta)
    datos = inst.memoria.get(clave)
    if datos is None:
        datos = (*distancia_y_carga(inst, clave), *decodificar(inst, clave))
        inst.memoria[clave] = datos
    return datos


@dataclass
class Evaluacion:
    tiempo_min: float
    costo_mxn: float
    distancia_km: float
    exceso: float  # Σ exceso_kg_i / C_i
    retraso_min: float  # Σ retraso_min_i
    F: float
    F_pen: float

    @property
    def factible(self) -> bool:
        return self.exceso <= 0 and self.retraso_min <= EPS

    @property
    def aptitud(self) -> float:
        # El grafo define A = 1/(1+F) para factibles; a las inválidas se les da 1/(1+F_pen) (ver reporte, Dudas).
        return 1 / (1 + (self.F if self.factible else self.F_pen))

    @property
    def clave(self) -> tuple[int, float]:
        """Menor es mejor. BC-R15: toda válida gana a toda inválida; entre válidas, menor F; entre inválidas, menor F_pen."""
        return (0, self.F) if self.factible else (1, self.F_pen)


def totales(inst: Instancia, rutas: dict[int, list[int]]) -> tuple[float, float, float, float, float]:
    """(T_total, C_total, D_total, Σ exceso/C, Σ retraso) de la flota. Un camión no enviado cuesta 0."""
    tiempo = costo = distancia = exceso = retraso = 0.0
    for v, ruta in rutas.items():
        km, km_carga, carga, salida, vuelta, tarde = datos_ruta(inst, ruta)
        camion = inst.camiones[v]
        tiempo += vuelta - salida
        costo += litros_y_costo(inst, camion, km, km_carga, vuelta - salida)[1]
        distancia += km
        exceso += max(0.0, carga - camion.capacidad) / camion.capacidad
        retraso += tarde
    return tiempo, costo, distancia, exceso, retraso


def evaluar(inst: Instancia, rutas: dict[int, list[int]]) -> Evaluacion:
    tiempo, costo, distancia, exceso, retraso = totales(inst, rutas)
    (w_t, w_c, w_d), (t_ref, c_ref, d_ref) = inst.pesos, inst.referencias
    F = w_t * tiempo / t_ref + w_c * costo / c_ref + w_d * distancia / d_ref
    V = exceso + retraso / 60
    return Evaluacion(tiempo, costo, distancia, exceso, retraso, F, F + LAMBDA_PENALIZACION * V)


def vecino_mas_cercano(inst: Instancia, orden_camiones: list[int], primero: int | None = None) -> dict[int, list[int]]:
    """Heurística del vecino más cercano (``normalization.method``).

    Cada camión, en el orden dado, empieza por el punto más cercano al depósito (o por ``primero``,
    si sigue pendiente) y sigue al más cercano; pasa al siguiente camión cuando el próximo punto no
    cabe. Lo que sobra al acabarse los camiones va a la ruta con más espacio libre.
    """
    pendientes = set(inst.puntos)
    rutas: dict[int, list[int]] = {}
    for v in orden_camiones:
        if not pendientes:
            break
        ruta, carga, actual = [], 0.0, DEPOSITO
        while pendientes:
            if not ruta and primero in pendientes:
                j = primero
            else:
                j = min(pendientes, key=lambda p: (inst.distancia[actual][p], p))
            if carga + inst.demanda[j] > inst.camiones[v].capacidad:
                break
            ruta.append(j)
            carga += inst.demanda[j]
            actual = j
            pendientes.discard(j)
        if ruta:
            rutas[v] = ruta
    for j in sorted(pendientes):
        destino = max(rutas, key=lambda v: libre(inst, v, rutas[v])) if rutas else orden_camiones[0]
        rutas.setdefault(destino, []).append(j)
    return rutas


def libre(inst: Instancia, v: int, ruta) -> float:
    return inst.camiones[v].capacidad - sum(inst.demanda[j] for j in ruta)


def fijar_referencias(inst: Instancia) -> dict[int, list[int]]:
    """T_ref, C_ref y D_ref de una sola solución determinista del vecino más cercano (camiones de
    mayor a menor capacidad). Puede ser infactible: solo normaliza. Devuelve esa solución."""
    orden = sorted(range(len(inst.camiones)), key=lambda v: (-inst.camiones[v].capacidad, v))
    rutas = vecino_mas_cercano(inst, orden)
    tiempo, costo, distancia, _, _ = totales(inst, rutas)
    # Solo una matriz degenerada (todo en ceros) da una referencia 0; se usa 1 para no dividir entre cero.
    inst.referencias = (tiempo or 1.0, costo or 1.0, distancia or 1.0)
    return rutas
