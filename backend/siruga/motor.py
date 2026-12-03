"""Motor de optimización de SIRUGA (contrato §7): ``validar`` y ``ejecutar``.

Funciones puras y síncronas: sin red, sin FastAPI y sin archivos. Con la misma semilla, el mismo
escenario y las mismas matrices, el resultado es idéntico (un ``random.Random`` propio).
"""

from __future__ import annotations

import math
import random
from collections import Counter

from siruga.decodificador import EPS
from siruga.diversidad import puntos_movidos
from siruga.evaluacion import datos_ruta, fijar_referencias
from siruga.genetico.algoritmo import Individuo, metricas, optimizar
from siruga.genetico.parametros import min_puntos_movidos
from siruga.simulacion import Instancia, litros_y_costo, recorrer, regreso
from siruga.tiempo import hhmm
from siruga.validacion import validar

__all__ = ["validar", "ejecutar", "EscenarioImposible"]

DECIMALES = 2  # contrato §4: cifras con 2 decimales
DECIMALES_APTITUD = 4  # contrato v1.1: la aptitud lleva 4 decimales
MAX_SOLUCIONES = 3  # contrato §4: hasta 3 soluciones


class EscenarioImposible(Exception):
    """BC-R20: el escenario no pasa las validaciones previas; no se optimiza. Lleva los problemas (§3)."""

    def __init__(self, problemas: list[dict]):
        super().__init__("; ".join(p["mensaje"] for p in problemas))
        self.problemas = problemas


def fuera_de_jornada(inst: Instancia) -> list[dict]:
    """BC-R11 exacto: ida y vuelta a cada punto, con tráfico y servicio, saliendo lo más temprano
    posible (por FIFO basta esa salida). Regresar exactamente al cierre es válido."""
    salida, problemas = inst.salidas[0], []
    for j in inst.puntos:
        vuelta = regreso(inst, [j], salida)
        if vuelta > inst.cierre + EPS:
            pid = inst.ids[j]
            problemas.append({
                "codigo": "punto_fuera_de_jornada", "point_id": pid, "vehicle_id": None,
                "mensaje": f"{pid} no alcanza: saliendo a las {hhmm(salida)}, ir, atenderlo y volver termina a las "
                           f"{hhmm(vuelta, True)}, y el cierre es a las {hhmm(inst.cierre)}.",
                "detalle": {"salida": hhmm(salida), "regreso": hhmm(vuelta, True), "cierre": hhmm(inst.cierre)},
            })
    return problemas


def _r(valor: float) -> float:
    return round(valor, DECIMALES)


def _solucion(inst: Instancia, ind: Individuo, rango: int) -> dict:
    camiones = []
    for v in sorted(ind.rutas):
        ruta, camion = ind.rutas[v], inst.camiones[v]
        km, km_carga, carga, salida, vuelta, retraso = datos_ruta(inst, ruta)
        camiones.append({
            "vehicle_id": camion.id, "salida": hhmm(salida), "regreso": hhmm(vuelta, hacia_arriba=True),
            "puntos": [inst.ids[j] for j in ruta],
            # contrato v1.1: llegada a cada punto, antes del servicio, al minuto más cercano
            "llegadas": [hhmm(math.floor(t + 0.5)) for t in recorrer(inst, camion, ruta, salida).llegadas],
            "carga_kg": _r(carga), "capacidad_kg": camion.capacidad,
            "tiempo_min": _r(vuelta - salida), "costo_mxn": _r(litros_y_costo(inst, camion, km, km_carga, vuelta - salida)[1]),
            "distancia_km": _r(km), "retraso_min": _r(retraso),
        })
    ev = ind.ev
    return {
        "rango": rango, "aptitud": round(ev.aptitud, DECIMALES_APTITUD),
        "totales": {"tiempo_min": _r(ev.tiempo_min), "costo_mxn": _r(ev.costo_mxn), "distancia_km": _r(ev.distancia_km),
                    "camiones_enviados": len(camiones), "camiones_disponibles": len(inst.camiones)},
        "camiones": camiones,
        "no_enviados": [c.id for v, c in enumerate(inst.camiones) if v not in ind.rutas],
    }


def elegir_mejores(candidatas: list[dict], minimo: int) -> list[dict]:
    """BC-R21: de las candidatas ya ordenadas por aptitud (mayor primero), la primera y luego cada una
    que mueva al menos ``minimo`` puntos frente a todas las ya elegidas, hasta ``MAX_SOLUCIONES``.
    Sin umbral de calidad: pueden salir 1, 2 o 3. Renumera ``rango``."""
    elegidas: list[dict] = []
    for c in candidatas:
        if len(elegidas) == MAX_SOLUCIONES:
            break
        if all(puntos_movidos(e, c) >= minimo for e in elegidas):
            elegidas.append(c)
    return [{**s, "rango": k} for k, s in enumerate(elegidas, start=1)]


def _violaciones(inst: Instancia, solucion: dict) -> list[dict]:
    """Tipos del contrato §4. Los dos últimos no deberían ocurrir (los operadores los evitan); se revisan igual."""
    violaciones, cierre = [], hhmm(inst.cierre)
    for c in solucion["camiones"]:
        if c["carga_kg"] > c["capacidad_kg"]:
            violaciones.append({"tipo": "capacidad_excedida", "vehicle_id": c["vehicle_id"], "minutos": None,
                                "exceso_kg": _r(c["carga_kg"] - c["capacidad_kg"]),
                                "mensaje": f"{c['vehicle_id']} lleva {c['carga_kg']:,.0f} kg y su capacidad es "
                                           f"{c['capacidad_kg']:,.0f} kg."})
        if c["retraso_min"] > 0 or c["regreso"] > cierre:
            violaciones.append({"tipo": "regreso_tardio", "vehicle_id": c["vehicle_id"], "minutos": c["retraso_min"],
                                "mensaje": f"{c['vehicle_id']} regresa a las {c['regreso']}; el cierre es a las {cierre}."})
    visitas = Counter(p for c in solucion["camiones"] for p in c["puntos"])
    for pid in inst.ids[1:]:
        if visitas[pid] == 0:
            violaciones.append({"tipo": "punto_sin_atender", "vehicle_id": None, "minutos": None, "point_id": pid,
                                "mensaje": f"Ningún camión atiende {pid}."})
        elif visitas[pid] > 1:
            violaciones.append({"tipo": "punto_repetido", "vehicle_id": None, "minutos": None, "point_id": pid,
                                "mensaje": f"{pid} aparece {visitas[pid]} veces."})
    return violaciones


def ejecutar(escenario: dict, matrices: dict, al_progresar=None, semilla: int | None = None) -> dict:
    """Optimiza y devuelve el resultado del contrato §4 (sin geometrías).

    Lanza ``EscenarioImposible`` si el escenario no pasa la validación previa o la comprobación
    exacta de jornada con matrices; ``ErrorConectividad`` si una matriz trae ``null`` (BC-R09).
    """
    problemas = validar(escenario)
    if problemas:
        raise EscenarioImposible(problemas)
    inst = Instancia(escenario, matrices)
    problemas = fuera_de_jornada(inst)
    if problemas:
        raise EscenarioImposible(problemas)
    fijar_referencias(inst)

    parametros = escenario["genetic_algorithm"]
    evolucion = []

    def al_generar(g: int, juntos: list[Individuo]) -> None:
        mejor, promedio, peor, campeon = metricas(juntos)
        fila = {k: round(x, DECIMALES_APTITUD) for k, x in (("mejor", mejor), ("promedio", promedio), ("peor", peor))}
        evolucion.append({"generacion": g, **fila})
        if al_progresar:
            al_progresar({"generacion": g, "total_generaciones": parametros["generations"],
                          "aptitud_mejor": fila["mejor"], "aptitud_promedio": fila["promedio"], "aptitud_peor": fila["peor"],
                          "tiempo_min": _r(campeon.ev.tiempo_min), "costo_mxn": _r(campeon.ev.costo_mxn),
                          "distancia_km": _r(campeon.ev.distancia_km), "camiones_enviados": len(campeon.rutas)})

    poblacion, archivo = optimizar(inst, parametros, random.Random(semilla), al_generar)
    t_ref, c_ref, d_ref = inst.referencias
    resultado = {"referencias": {"t_ref_min": _r(t_ref), "c_ref_mxn": _r(c_ref), "d_ref_km": _r(d_ref)},
                 "evolucion": evolucion}
    if archivo.mejores:
        return {"estado": "con_solucion", **resultado, "mejor_no_valida": None,
                "soluciones": elegir_mejores([_solucion(inst, ind, 0) for ind in archivo.mejores],
                                              min_puntos_movidos(len(escenario["collection_points"])))}
    # BC-R20: «no se encontró solución válida», sin afirmar que no exista.
    mejor = _solucion(inst, min(poblacion, key=lambda i: i.ev.clave), 1)
    return {"estado": "sin_solucion_valida", **resultado, "soluciones": [],
            "mejor_no_valida": {**mejor, "violaciones": _violaciones(inst, mejor)}}
