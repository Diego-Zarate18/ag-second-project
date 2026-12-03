"""Cliente de Valhalla para SIRUGA (F4): matrices, geometría de rutas y estado.

Matriz y geometría usan **las mismas opciones de costeo** (TD-20): el mapa dibuja el mismo camino
que se evaluó. La dirección del servicio sale de ``SIRUGA_VALHALLA_URL`` (por defecto
``http://localhost:8002``).
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any

import httpx

URL_POR_DEFECTO = "http://localhost:8002"
# Caja de los tiles (oeste, sur, este, norte): la escribe valhalla/preparar.ps1 al recortar el mapa.
# Fuera de ella Valhalla acerca el punto a la calle más cercana dentro del recorte y los totales salen
# más bajos de lo real, así que la API no calcula (Tarea 10, Parte B).
CAJA = tuple(float(x) for x in (Path(__file__).resolve().parents[2] / "valhalla" / "caja.txt").read_text().split(","))
TIEMPO_ESPERA_S = 60.0
# Camino más corto en distancia (contrato §2); el tráfico lo aplica el algoritmo, no Valhalla.
OPCIONES_COSTEO: dict[str, Any] = {"costing": "auto", "costing_options": {"auto": {"shortest": True}}}
# Valhalla 171: "No suitable edges near location" (un punto no se pudo ubicar en la red).
ERROR_SIN_CALLE_CERCANA = 171
# Valhalla 154: "Path distance exceeds the max distance limit" (un punto muy lejos, p. ej. en otra ciudad,
# fuera de los tiles de Suchiapa). Se trata igual: se busca qué punto no se ubica (Tarea 05, Parte D).
ERRORES_PUNTO_NO_UBICABLE = (ERROR_SIN_CALLE_CERCANA, 154)
# Valhalla 170: "Locations are in unconnected regions" (algún punto está en calles sin conexión con las demás).
ERROR_SIN_CONEXION = 170


class ServicioNoDisponible(Exception):
    """Valhalla no responde o devolvió un error que impide calcular."""


def _ubicacion(lat: float, lon: float) -> dict[str, float]:
    return {"lat": lat, "lon": lon}


class ClienteValhalla:
    def __init__(self, url: str | None = None, timeout: float = TIEMPO_ESPERA_S,
                 transport: httpx.BaseTransport | None = None):
        self.url = (url or os.environ.get("SIRUGA_VALHALLA_URL") or URL_POR_DEFECTO).rstrip("/")
        self._http = httpx.Client(base_url=self.url, timeout=timeout, transport=transport)

    # -- utilidades -----------------------------------------------------------
    def _post(self, ruta: str, cuerpo: dict) -> dict:
        try:
            respuesta = self._http.post(ruta, json=cuerpo)
        except httpx.HTTPError as error:
            raise ServicioNoDisponible(f"Valhalla no responde en {self.url}: {error}") from error
        if respuesta.status_code >= 400:
            try:
                datos = respuesta.json()
            except ValueError:
                datos = {}
            excepcion = ServicioNoDisponible(
                f"Valhalla respondió {respuesta.status_code} en {ruta}: "
                f"{datos.get('error') or respuesta.text[:200]}"
            )
            excepcion.codigo_valhalla = datos.get("error_code")
            raise excepcion
        return respuesta.json()

    # -- API pública ------------------------------------------------------------
    def estado(self) -> bool:
        try:
            return self._http.get("/status").status_code == 200
        except httpx.HTTPError:
            return False

    def localizar(self, ubicaciones: list[tuple[float, float]]) -> list[dict | None]:
        """Para cada (lat, lon), la calle más cercana como ``{"lat", "lon"}`` o ``None`` si no hay."""
        cuerpo = {"locations": [_ubicacion(la, lo) for la, lo in ubicaciones], "verbose": False, **OPCIONES_COSTEO}
        salida = []
        for item in self._post("/locate", cuerpo):
            aristas = item.get("edges") or []
            salida.append({"lat": aristas[0]["correlated_lat"], "lon": aristas[0]["correlated_lon"]}
                          if aristas else None)
        return salida

    def matrices(self, deposito: dict, puntos: list[dict]) -> dict:
        """Matrices del contrato §2: ``DEPOT`` + puntos, dirigidas, km y minutos, ``None`` sin camino."""
        ubicaciones = ["DEPOT"] + [p["point_id"] for p in puntos]
        coords = [(deposito["latitude"], deposito["longitude"])] + [
            (p["latitude"], p["longitude"]) for p in puntos
        ]
        try:
            distancia, tiempo = self._matriz(coords)
        except ServicioNoDisponible as error:
            codigo = getattr(error, "codigo_valhalla", None)
            if codigo in ERRORES_PUNTO_NO_UBICABLE:
                ubicables = [i for i, lugar in enumerate(self.localizar(coords)) if lugar is not None]
            elif codigo == ERROR_SIN_CONEXION:
                ubicables = self._conectadas(coords)
            else:
                raise
            distancia, tiempo = self._matriz_parcial(coords, ubicables)
        return {"ubicaciones": ubicaciones, "distancia_km": distancia, "tiempo_base_min": tiempo}

    def geometria(self, ubicaciones_en_orden: list[tuple[float, float]]) -> list[list[float]]:
        """Línea ``[[lat, lng], ...]`` del recorrido completo con las mismas opciones que la matriz."""
        cuerpo = {
            "locations": [_ubicacion(la, lo) for la, lo in ubicaciones_en_orden],
            "units": "kilometers",
            "directions_type": "none",
            **OPCIONES_COSTEO,
        }
        linea: list[list[float]] = []
        for tramo in self._post("/route", cuerpo)["trip"]["legs"]:
            puntos = decodificar_polyline6(tramo["shape"])
            if linea and puntos and puntos[0] == linea[-1]:
                puntos = puntos[1:]
            linea.extend(puntos)
        return linea

    # -- internas -------------------------------------------------------------
    def _matriz(self, coords: list[tuple[float, float]]):
        locs = [_ubicacion(la, lo) for la, lo in coords]
        cuerpo = {"sources": locs, "targets": locs, "units": "kilometers", "verbose": True, **OPCIONES_COSTEO}
        datos = self._post("/sources_to_targets", cuerpo)["sources_to_targets"]
        n = len(coords)
        if isinstance(datos, dict):  # respuesta concisa (verbose=false en versiones nuevas)
            distancias, duraciones = datos["distances"], datos["durations"]
        else:
            distancias = [[celda.get("distance") for celda in fila] for fila in datos]
            duraciones = [[celda.get("time") for celda in fila] for fila in datos]
        distancia = [[None if distancias[i][j] is None else round(float(distancias[i][j]), 3) for j in range(n)]
                     for i in range(n)]
        tiempo = [[None if duraciones[i][j] is None else round(float(duraciones[i][j]) / 60.0, 3) for j in range(n)]
                  for i in range(n)]
        for i in range(n):  # una ubicación consigo misma
            distancia[i][i], tiempo[i][i] = 0.0, 0.0
        return distancia, tiempo

    def _se_conectan(self, coords: list[tuple[float, float]]) -> bool:
        try:
            self._matriz(coords)
        except ServicioNoDisponible as error:
            if getattr(error, "codigo_valhalla", None) != ERROR_SIN_CONEXION:
                raise
            return False
        return True

    def _conectadas(self, coords) -> list[int]:
        """Suma los puntos uno por uno al depósito; el que provoca el error 170 queda fuera."""
        dentro = [0]
        for i in range(1, len(coords)):
            if self._se_conectan([coords[k] for k in dentro] + [coords[i]]):
                dentro.append(i)
        if len(dentro) == 1 and len(coords) > 2 and self._se_conectan(coords[1:3]):
            raise ServicioNoDisponible("El depósito no tiene camino por calle hacia los puntos. Muévelo a una calle.")
        return dentro

    def _matriz_parcial(self, coords, ubicables: list[int]):
        """Calcula solo con ``ubicables``; las demás ubicaciones quedan en ``None`` en su fila y columna."""
        n = len(coords)
        distancia = [[None] * n for _ in range(n)]
        tiempo = [[None] * n for _ in range(n)]
        if len(ubicables) >= 2:
            d, t = self._matriz([coords[i] for i in ubicables])
            for a, i in enumerate(ubicables):
                for b, j in enumerate(ubicables):
                    distancia[i][j], tiempo[i][j] = d[a][b], t[a][b]
        for i in range(n):
            distancia[i][i], tiempo[i][i] = 0.0, 0.0
        return distancia, tiempo


def decodificar_polyline6(texto: str) -> list[list[float]]:
    """Decodifica un polyline con precisión 1e-6 (formato de Valhalla) a ``[[lat, lng], ...]``."""
    coordenadas, indice, lat, lng = [], 0, 0, 0
    while indice < len(texto):
        valores = []
        for _ in range(2):
            resultado, desplazamiento = 0, 0
            while True:
                byte = ord(texto[indice]) - 63
                indice += 1
                resultado |= (byte & 0x1F) << desplazamiento
                desplazamiento += 5
                if byte < 0x20:
                    break
            valores.append(~(resultado >> 1) if resultado & 1 else resultado >> 1)
        lat += valores[0]
        lng += valores[1]
        coordenadas.append([lat / 1e6, lng / 1e6])
    return coordenadas


# Funciones de módulo con el cliente por defecto (lo que usa la API).
def _cliente() -> ClienteValhalla:
    return ClienteValhalla()


def estado() -> bool:
    return _cliente().estado()


def matrices(deposito: dict, puntos: list[dict]) -> dict:
    return _cliente().matrices(deposito, puntos)


def geometria(ubicaciones_en_orden: list[tuple[float, float]]) -> list[list[float]]:
    return _cliente().geometria(ubicaciones_en_orden)


def localizar(ubicaciones: list[tuple[float, float]]) -> list[dict | None]:
    return _cliente().localizar(ubicaciones)


def fuera_del_mapa(escenario: dict, caja: tuple[float, ...] = CAJA) -> list[dict]:
    """Problema ``punto_sin_conexion`` por el depósito y cada punto fuera de ``caja`` (el borde cuenta como dentro)."""
    oeste, sur, este, norte = caja
    fuera = lambda u: not (sur <= u["latitude"] <= norte and oeste <= u["longitude"] <= este)  # noqa: E731
    ubicaciones = [(None, "El depósito", escenario.get("depot"))]
    ubicaciones += [(p["point_id"], p["point_id"], p) for p in escenario.get("collection_points", [])]
    return [{
        "codigo": "punto_sin_conexion", "point_id": pid, "vehicle_id": None,
        "mensaje": f"{nombre} está fuera del mapa de Valhalla (no se puede calcular). Muévelo dentro de la zona de trabajo.",
        "detalle": {"fuera_del_mapa": True, "caja": list(caja)},
    } for pid, nombre, u in ubicaciones if u and fuera(u)]
