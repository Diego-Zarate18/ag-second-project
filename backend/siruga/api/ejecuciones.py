"""Ejecuciones en memoria y su tubería (contrato §5 y §7).

Cada ejecución corre en un hilo: validando → calculando_matriz → optimizando →
obteniendo_geometrias → terminado. El motor (real o de mentira) y el servicio de rutas
(Valhalla o líneas rectas) se reciben como piezas, para que la interfaz no cambie entre modos.
"""

from __future__ import annotations

import logging
import math
import threading
import uuid
from dataclasses import dataclass, field
from typing import Any

from siruga.api.eventos import CanalEventos
from siruga.valhalla import ServicioNoDisponible

registro_log = logging.getLogger("siruga.api")

# Tarea 09, Parte B (TD-23): si la calle más cercana al depósito queda a más de estos metros, se avisa
# sin bloquear. Es la misma constante que DISTANCIA_AVISO_DEPOSITO_M de frontend/config.js.
DISTANCIA_AVISO_DEPOSITO_M = 100


@dataclass
class Ejecucion:
    id: str
    escenario: dict
    canal: CanalEventos = field(default_factory=CanalEventos)
    resultado: dict | None = None
    error: dict | None = None

    @property
    def terminada(self) -> bool:
        return self.canal.cerrado


class Registro:
    """Diccionario de ejecuciones protegido con candado (un solo proceso, sin base de datos)."""

    def __init__(self) -> None:
        self._ejecuciones: dict[str, Ejecucion] = {}
        self._candado = threading.Lock()

    def obtener(self, id_ejecucion: str) -> Ejecucion | None:
        with self._candado:
            return self._ejecuciones.get(id_ejecucion)

    def iniciar(self, escenario: dict, motor: Any, rutas: Any) -> Ejecucion:
        ejecucion = Ejecucion(id=uuid.uuid4().hex[:12], escenario=escenario)
        with self._candado:
            self._ejecuciones[ejecucion.id] = ejecucion
        hilo = threading.Thread(target=tuberia, args=(ejecucion, motor, rutas), daemon=True,
                                name=f"ejecucion-{ejecucion.id}")
        hilo.start()
        return ejecucion


def problemas_de_conexion(matrices: dict) -> list[dict]:
    """Un punto con ``null`` en su fila o columna no tiene camino: problema ``punto_sin_conexion``."""
    ubicaciones = matrices["ubicaciones"]
    distancia = matrices["distancia_km"]
    n = len(ubicaciones)
    falta = lambda k, j: distancia[k][j] is None or distancia[j][k] is None  # noqa: E731
    # Un punto sin camino con nadie (p. ej. en otra ciudad) es el problema; los demás no se marcan por él.
    aislados = {k for k in range(n) if n > 1 and all(falta(k, j) for j in range(n) if j != k)}
    problemas = []
    for k, pid in enumerate(ubicaciones):
        if pid == "DEPOT":
            continue
        sin_camino = [ubicaciones[j] for j in range(n)
                      if j != k and falta(k, j) and (k in aislados or j not in aislados)]
        if sin_camino:
            problemas.append({
                "codigo": "punto_sin_conexion", "point_id": pid, "vehicle_id": None,
                "mensaje": f"{pid} no tiene camino por calle hacia o desde otras ubicaciones. "
                           "Muévelo a una calle.",
                "detalle": {"sin_camino_con": sin_camino},
            })
    return problemas


def _metros(a: tuple[float, float], b: tuple[float, float]) -> float:
    """Haversine en metros entre dos (lat, lon)."""
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(b[1] - a[1]) / 2) ** 2
    return 2 * 6371000.0 * math.asin(math.sqrt(h))


def aviso_deposito(deposito: dict, rutas: Any) -> str | None:
    """Aviso si el depósito está lejos de la calle donde Valhalla lo ubica (solo modo real: rutas con ``localizar``).

    El contrato (v1.2) no tiene dónde mandar avisos: la API lo registra y la interfaz muestra el mismo
    aviso calculado con la geometría del resultado.
    """
    localizar = getattr(rutas, "localizar", None)
    if localizar is None:
        return None
    lugar = (deposito["latitude"], deposito["longitude"])
    calle = localizar([lugar])[0]
    if calle is None:  # sin calle cercana: lo informa la matriz (error 171/154)
        return None
    metros = round(_metros(lugar, (calle["lat"], calle["lon"])))
    if metros <= DISTANCIA_AVISO_DEPOSITO_M:
        return None
    return (f"El depósito está a {metros:,} m de la calle más cercana; las rutas salen desde esa calle. "
            "Muévelo a una calle si quieres más precisión.")


def problemas_previos(escenario: dict, motor: Any, rutas: Any) -> list[dict]:
    """Reglas del motor y, en modo real, ubicaciones fuera del mapa de Valhalla (Tarea 10, Parte B)."""
    fuera = getattr(rutas, "fuera_del_mapa", None)  # el modo demo (líneas rectas) no tiene mapa
    return motor.validar(escenario) + (fuera(escenario) if fuera else [])


def _coordenadas(escenario: dict, motor: Any) -> dict[str, tuple[float, float]]:
    # El motor de mentira trae coordenadas de respaldo (su resultado fijo usa los ids del ejemplo).
    coords = dict(getattr(motor, "COORDENADAS_RESPALDO", {}))
    if escenario.get("depot"):
        coords["DEPOT"] = (escenario["depot"]["latitude"], escenario["depot"]["longitude"])
    for p in escenario.get("collection_points", []):
        coords[p["point_id"]] = (p["latitude"], p["longitude"])
    return coords


def agregar_geometrias(resultado: dict, escenario: dict, motor: Any, rutas: Any) -> None:
    coords = _coordenadas(escenario, motor)
    soluciones = list(resultado.get("soluciones") or [])
    if resultado.get("mejor_no_valida"):
        soluciones.append(resultado["mejor_no_valida"])
    for solucion in soluciones:
        for camion in solucion["camiones"]:
            orden = [coords["DEPOT"], *(coords[p] for p in camion["puntos"]), coords["DEPOT"]]
            camion["geometria"] = rutas.geometria(orden)


def tuberia(ejecucion: Ejecucion, motor: Any, rutas: Any) -> None:
    canal, escenario = ejecucion.canal, ejecucion.escenario

    def fallar(tipo: str, motivo: str, problemas: list | None = None) -> None:
        ejecucion.error = {"tipo": tipo, "motivo": motivo, "problemas": problemas or []}
        canal.publicar("error", ejecucion.error)

    try:
        canal.publicar("fase", {"fase": "validando"})
        problemas = problemas_previos(escenario, motor, rutas)
        if problemas:
            return fallar("escenario_imposible", "El escenario no cumple las reglas.", problemas)
        aviso = aviso_deposito(escenario["depot"], rutas)
        if aviso:
            registro_log.warning("Ejecución %s: %s", ejecucion.id, aviso)

        canal.publicar("fase", {"fase": "calculando_matriz"})
        matrices = rutas.matrices(escenario["depot"], escenario["collection_points"])
        problemas = problemas_de_conexion(matrices)
        if problemas:
            return fallar("escenario_imposible", "Hay puntos sin camino por calle.", problemas)

        canal.publicar("fase", {"fase": "optimizando"})
        resultado = motor.ejecutar(escenario, matrices, al_progresar=lambda datos: canal.publicar("progreso", datos))

        canal.publicar("fase", {"fase": "obteniendo_geometrias"})
        agregar_geometrias(resultado, escenario, motor, rutas)
        ejecucion.resultado = resultado
        canal.publicar("terminado", {"estado": resultado["estado"]})
    except getattr(motor, "EscenarioImposible", ()) as error:  # BC-R20; el motor de demo no la tiene
        fallar("escenario_imposible", "El escenario no cumple las reglas.", error.problemas)
    except ServicioNoDisponible as error:
        fallar("servicio_no_disponible", f"No se pudo consultar el servicio de rutas: {error}")
    except Exception as error:  # el contrato solo tiene dos tipos de error; se informa y se registra
        registro_log.exception("Falla inesperada en la ejecución %s", ejecucion.id)
        fallar("servicio_no_disponible", f"Error interno al ejecutar: {error}")
