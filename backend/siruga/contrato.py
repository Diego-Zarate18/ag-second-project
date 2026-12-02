"""Contrato de datos de SIRUGA (ai/contrato.md v1.1) como modelos Pydantic v2.

Estos modelos solo validan **forma y tipos**. Las reglas de negocio (demanda > 0, pesos que suman
1, franjas contiguas, capacidad suficiente, etc.) las valida el motor con ``motor.validar`` y se
informan como problemas (sección 3 del contrato), no como errores de forma.
"""

from __future__ import annotations

from typing import Annotated, Any, Literal, Union

from pydantic import BaseModel, ConfigDict, Field, model_validator

FORMATO_VERSION = 1

# "HH:MM" de 00:00 a 24:00 (24:00 cierra la última franja del perfil de tráfico).
PATRON_HORA = r"^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$"


class _Estricto(BaseModel):
    """Base de la entrada: rechaza campos desconocidos (archivo de escenario del grafo)."""

    model_config = ConfigDict(extra="forbid")


# ---------------------------------------------------------------------------
# 1. Escenario (entrada y archivo de guardar/cargar)
# ---------------------------------------------------------------------------
class Deposito(_Estricto):
    latitude: float
    longitude: float


class PuntoRecoleccion(_Estricto):
    point_id: str
    latitude: float
    longitude: float
    waste_demand_kg: float


class Vehiculo(_Estricto):
    vehicle_id: str
    vehicle_type: str | None = None
    capacity_kg: float
    fuel_empty_l_km: float
    fuel_increase_l_km_per_kg: float  # por kilogramo (la interfaz muestra por tonelada)
    fixed_dispatch_cost_mxn: float
    crew_cost_per_hour_mxn: float


class Jornada(_Estricto):
    departure_window_start: str = Field(pattern=PATRON_HORA)
    departure_window_end: str = Field(pattern=PATRON_HORA)
    return_deadline: str = Field(pattern=PATRON_HORA)
    step_minutes: int


class Franja(_Estricto):
    start: str = Field(pattern=PATRON_HORA)
    end: str = Field(pattern=PATRON_HORA)
    factor: float


class ParametrosCosto(_Estricto):
    fuel_price_mxn_l: float
    service_time_fixed_min: float
    service_time_min_per_kg: float


class PesosObjetivo(_Estricto):
    w_time: float
    w_cost: float
    w_distance: float


class ParametrosAlgoritmo(_Estricto):
    population_size: int
    generations: int
    crossover_probability: float
    mutation_probability: float


class Escenario(_Estricto):
    formato_version: Literal[1]
    zona: str
    # Puede faltar mientras se captura; el motor lo informa como problema `sin_deposito`.
    depot: Deposito | None
    collection_points: list[PuntoRecoleccion]
    vehicles: list[Vehiculo]
    workday: Jornada
    traffic_profile: list[Franja]
    cost_parameters: ParametrosCosto
    objective_weights: PesosObjetivo
    genetic_algorithm: ParametrosAlgoritmo

    @model_validator(mode="after")
    def _ids_unicos(self) -> "Escenario":
        # Contrato §1: ids únicos. Con uno repetido el motor mezclaría dos puntos sin avisar (Tarea 05, Parte D).
        for nombre, ids in (("punto", [p.point_id for p in self.collection_points]),
                            ("camión", [v.vehicle_id for v in self.vehicles])):
            repetidos = sorted({i for i in ids if ids.count(i) > 1})
            if repetidos:
                raise ValueError(f"Hay ids de {nombre} repetidos: {', '.join(repetidos)}. Cada uno debe ser único.")
        return self


# ---------------------------------------------------------------------------
# 2. Matrices (las produce Valhalla)
# ---------------------------------------------------------------------------
class Matrices(BaseModel):
    ubicaciones: list[str]
    distancia_km: list[list[float | None]]
    tiempo_base_min: list[list[float | None]]

    @model_validator(mode="after")
    def _cuadradas(self) -> "Matrices":
        n = len(self.ubicaciones)
        for nombre in ("distancia_km", "tiempo_base_min"):
            filas = getattr(self, nombre)
            if len(filas) != n or any(len(fila) != n for fila in filas):
                raise ValueError(f"{nombre} debe ser {n}x{n}, igual que ubicaciones")
        return self


# ---------------------------------------------------------------------------
# 3. Problemas de validación
# ---------------------------------------------------------------------------
CodigoProblema = Literal[
    "sin_deposito",
    "sin_puntos",
    "sin_vehiculos",
    "coordenadas_invalidas",
    "demanda_invalida",
    "capacidad_invalida",
    "jornada_invalida",
    "perfil_trafico_invalido",
    "pesos_invalidos",
    "punto_excede_capacidad",
    "flota_insuficiente",
    "punto_fuera_de_jornada",
    "punto_sin_conexion",
]


class Problema(BaseModel):
    codigo: CodigoProblema
    point_id: str | None = None
    vehicle_id: str | None = None
    mensaje: str
    detalle: dict[str, Any] = Field(default_factory=dict)


# ---------------------------------------------------------------------------
# 4. Resultado
# ---------------------------------------------------------------------------
class Referencias(BaseModel):
    t_ref_min: float
    c_ref_mxn: float
    d_ref_km: float


class Totales(BaseModel):
    tiempo_min: float
    costo_mxn: float
    distancia_km: float
    camiones_enviados: int
    camiones_disponibles: int


class CamionRuta(BaseModel):
    vehicle_id: str
    salida: str = Field(pattern=PATRON_HORA)
    regreso: str = Field(pattern=PATRON_HORA)
    puntos: list[str]
    # v1.1: hora de llegada a cada punto (antes del servicio), mismo orden y longitud que puntos.
    llegadas: list[Annotated[str, Field(pattern=PATRON_HORA)]]
    carga_kg: float
    capacidad_kg: float
    tiempo_min: float
    costo_mxn: float
    distancia_km: float
    retraso_min: float
    # La agrega la API al final (fase obteniendo_geometrias); el motor no la produce.
    geometria: list[tuple[float, float]] | None = None

    @model_validator(mode="after")
    def _una_llegada_por_punto(self) -> "CamionRuta":
        if len(self.llegadas) != len(self.puntos):
            raise ValueError(f"llegadas tiene {len(self.llegadas)} horas y puntos {len(self.puntos)}")
        return self


class Solucion(BaseModel):
    rango: int
    aptitud: float
    totales: Totales
    camiones: list[CamionRuta]
    no_enviados: list[str]


TipoViolacion = Literal["regreso_tardio", "capacidad_excedida", "punto_sin_atender", "punto_repetido"]


class Violacion(BaseModel):
    # Se permiten campos extra (p. ej. point_id) para no perder información del motor.
    model_config = ConfigDict(extra="allow")

    tipo: TipoViolacion
    vehicle_id: str | None = None
    minutos: float | None = None
    mensaje: str


class SolucionNoValida(Solucion):
    violaciones: list[Violacion]


class Generacion(BaseModel):
    generacion: int
    mejor: float
    promedio: float
    peor: float


class Resultado(BaseModel):
    estado: Literal["con_solucion", "sin_solucion_valida"]
    referencias: Referencias
    soluciones: list[Solucion] = Field(max_length=3)
    evolucion: list[Generacion]
    mejor_no_valida: SolucionNoValida | None = None


# ---------------------------------------------------------------------------
# 5. Eventos de progreso (SSE)
# ---------------------------------------------------------------------------
Fase = Literal["validando", "calculando_matriz", "optimizando", "obteniendo_geometrias"]


class EventoFase(BaseModel):
    fase: Fase


class EventoProgreso(BaseModel):
    generacion: int
    total_generaciones: int
    aptitud_mejor: float
    aptitud_promedio: float
    aptitud_peor: float
    tiempo_min: float | None = None
    costo_mxn: float | None = None
    distancia_km: float | None = None
    camiones_enviados: int | None = None


class EventoTerminado(BaseModel):
    estado: Literal["con_solucion", "sin_solucion_valida"]


class EventoError(BaseModel):
    tipo: Literal["escenario_imposible", "servicio_no_disponible"]
    motivo: str
    problemas: list[Problema] = Field(default_factory=list)


TipoEvento = Literal["fase", "progreso", "terminado", "error"]
DATOS_EVENTO: dict[str, type[BaseModel]] = {
    "fase": EventoFase,
    "progreso": EventoProgreso,
    "terminado": EventoTerminado,
    "error": EventoError,
}
DatosEvento = Union[EventoFase, EventoProgreso, EventoTerminado, EventoError]


class Evento(BaseModel):
    """Un evento SSE: ``id:``, ``event:`` y ``data:`` (una línea de ``ejemplo_eventos.jsonl``)."""

    id: int
    event: TipoEvento
    data: dict[str, Any]

    @model_validator(mode="after")
    def _datos_segun_tipo(self) -> "Evento":
        DATOS_EVENTO[self.event].model_validate(self.data)
        return self


# ---------------------------------------------------------------------------
# 6. Respuestas de la API
# ---------------------------------------------------------------------------
class RespuestaValidar(BaseModel):
    ok: bool
    problemas: list[Problema]


class RespuestaEjecucion(BaseModel):
    id: str


class RespuestaProblemas(BaseModel):
    problemas: list[Problema]


class Salud(BaseModel):
    api: Literal["ok"]
    valhalla: Literal["ok", "no_disponible"]
    modo: Literal["demo", "real"]  # v1.2: con qué motor arrancó el servidor
