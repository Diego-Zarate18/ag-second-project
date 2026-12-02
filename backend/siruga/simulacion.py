"""Instancia del problema y recorrido de una ruta con tráfico (F2, BC-R06…R09, BC-R18).

REQUIERE REVISIÓN HUMANA: aquí se calculan los tiempos, el combustible y el costo de cada camión.

Una ruta es una lista de índices de ubicación (0 = depósito, 1…n = puntos en el orden del
escenario); el depósito de salida y de regreso se sobreentiende.
"""

from __future__ import annotations

from dataclasses import dataclass

from siruga.diversidad import clave_camion
from siruga.tiempo import Perfil, minutos
from siruga.validacion import servicio_min

DEPOSITO = 0


class ErrorConectividad(ValueError):
    """BC-R09: falta la distancia o el tiempo entre dos ubicaciones (``null`` en la matriz)."""


@dataclass(frozen=True)
class Camion:
    id: str
    capacidad: float
    consumo_vacio: float  # L/km
    consumo_por_kg: float  # L/km por kg
    costo_fijo: float
    tarifa_hora: float


class Instancia:
    """Escenario y matrices en la forma que usa el motor (índices en lugar de ids)."""

    def __init__(self, escenario: dict, matrices: dict):
        puntos = escenario["collection_points"]
        self.ids = ["DEPOT"] + [p["point_id"] for p in puntos]
        orden = {u: i for i, u in enumerate(matrices["ubicaciones"])}
        faltan = [u for u in self.ids if u not in orden]
        if faltan:
            raise ValueError(f"Las matrices no traen estas ubicaciones: {', '.join(faltan)}.")
        posicion = [orden[u] for u in self.ids]
        self.distancia = self._matriz(matrices["distancia_km"], posicion, "la distancia")
        self.tiempo = self._matriz(matrices["tiempo_base_min"], posicion, "el tiempo")

        self.demanda = [0.0] + [float(p["waste_demand_kg"]) for p in puntos]
        self.servicio = [0.0] + [servicio_min(escenario, p["waste_demand_kg"]) for p in puntos]
        self.camiones = [Camion(v["vehicle_id"], v["capacity_kg"], v["fuel_empty_l_km"], v["fuel_increase_l_km_per_kg"],
                                v["fixed_dispatch_cost_mxn"], v["crew_cost_per_hour_mxn"]) for v in escenario["vehicles"]]
        self.claves = [clave_camion(v) for v in escenario["vehicles"]]  # BC-R19: camiones equivalentes
        jornada = escenario["workday"]
        inicio, fin = minutos(jornada["departure_window_start"]), minutos(jornada["departure_window_end"])
        self.salidas = list(range(inicio, fin + 1, jornada["step_minutes"]))  # H (formal_model.sets)
        self.cierre = minutos(jornada["return_deadline"])
        self.perfil = Perfil(escenario["traffic_profile"])
        self.precio_litro = escenario["cost_parameters"]["fuel_price_mxn_l"]
        pesos = escenario["objective_weights"]
        self.pesos = (pesos["w_time"], pesos["w_cost"], pesos["w_distance"])
        self.puntos = range(1, len(self.ids))
        self.referencias = (1.0, 1.0, 1.0)  # T_ref, C_ref, D_ref; las fija evaluacion.fijar_referencias
        self.memoria: dict[tuple[int, ...], tuple] = {}  # ruta → datos que no dependen del camión

    def _matriz(self, original, posicion, nombre):
        salida = []
        for i, a in enumerate(posicion):
            fila = []
            for j, b in enumerate(posicion):
                if original[a][b] is None:  # nunca se trata como cero
                    raise ErrorConectividad(f"No hay camino de {self.ids[i]} a {self.ids[j]}: falta {nombre} en la matriz.")
                fila.append(float(original[a][b]))
            salida.append(fila)
        return salida


def regreso(inst: Instancia, ruta, salida: float) -> float:
    """Hora de regreso al depósito saliendo a ``salida`` (tráfico por franja más servicio)."""
    t, previo = salida, DEPOSITO
    for j in ruta:
        t = inst.perfil.avanzar(t, inst.tiempo[previo][j]) + inst.servicio[j]
        previo = j
    return inst.perfil.avanzar(t, inst.tiempo[previo][DEPOSITO])


def distancia_y_carga(inst: Instancia, ruta) -> tuple[float, float, float]:
    """(km, Σ km·carga_tramo, carga total). BC-R18: sale vacío del depósito; al salir de un punto lleva
    lo recogido hasta ese punto inclusive; el regreso lleva toda la carga. No depende del tráfico."""
    km = km_carga = carga = 0.0
    previo = DEPOSITO
    for j in [*ruta, DEPOSITO]:
        d = inst.distancia[previo][j]
        km += d
        km_carga += d * carga
        carga += inst.demanda[j]
        previo = j
    return km, km_carga, carga


def litros_y_costo(inst: Instancia, camion: Camion, km: float, km_carga: float, duracion_min: float) -> tuple[float, float]:
    """BC-R07/R08: litros = Σ d·(c0 + k·carga); costo = fijo + litros·precio + tarifa·horas."""
    litros = camion.consumo_vacio * km + camion.consumo_por_kg * km_carga
    return litros, camion.costo_fijo + litros * inst.precio_litro + camion.tarifa_hora * duracion_min / 60


@dataclass
class Recorrido:
    salida: float
    llegadas: list[float]  # llegada a cada punto, antes de su servicio
    regreso: float
    distancia_km: float
    carga_kg: float
    litros: float
    costo_mxn: float

    @property
    def duracion_min(self) -> float:
        return self.regreso - self.salida


def recorrer(inst: Instancia, camion: Camion, ruta, salida: float) -> Recorrido:
    """Detalle completo de un recorrido (para pruebas y para el resultado)."""
    llegadas, t, previo = [], salida, DEPOSITO
    for j in ruta:
        t = inst.perfil.avanzar(t, inst.tiempo[previo][j])
        llegadas.append(t)
        t += inst.servicio[j]
        previo = j
    vuelta = inst.perfil.avanzar(t, inst.tiempo[previo][DEPOSITO])
    km, km_carga, carga = distancia_y_carga(inst, ruta)
    litros, costo = litros_y_costo(inst, camion, km, km_carga, vuelta - salida)
    return Recorrido(salida, llegadas, vuelta, km, carga, litros, costo)
