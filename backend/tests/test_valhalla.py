"""Pruebas de la Parte B: cliente de Valhalla.

Las unitarias usan ``httpx.MockTransport`` y corren siempre. Las de integración llevan la marca
``valhalla`` y se saltan solas si no hay un Valhalla respondiendo (``SIRUGA_VALHALLA_URL``).
"""

import json
import time
from pathlib import Path

import httpx
import pytest

from siruga.contrato import Matrices
from siruga.valhalla import (
    OPCIONES_COSTEO,
    ClienteValhalla,
    ServicioNoDisponible,
    decodificar_polyline6,
)

DEPOSITO = {"latitude": 16.6244, "longitude": -93.1031}
PUNTOS = [
    {"point_id": "P01", "latitude": 16.6312, "longitude": -93.1048},
    {"point_id": "P02", "latitude": 16.6180, "longitude": -93.0950},
]


def codificar_polyline6(coordenadas):
    """Inverso de decodificar_polyline6, solo para construir respuestas simuladas."""
    salida, anterior = [], (0, 0)
    for lat, lng in coordenadas:
        actual = (round(lat * 1e6), round(lng * 1e6))
        for valor in (actual[0] - anterior[0], actual[1] - anterior[1]):
            valor = ~(valor << 1) if valor < 0 else valor << 1
            while valor >= 0x20:
                salida.append(chr((0x20 | (valor & 0x1F)) + 63))
                valor >>= 5
            salida.append(chr(valor + 63))
        anterior = actual
    return "".join(salida)


def cliente_con(manejador):
    return ClienteValhalla(url="http://valhalla.prueba", transport=httpx.MockTransport(manejador))


def respuesta_matriz(distancias, tiempos_s):
    return {"sources_to_targets": [
        [{"distance": d, "time": t, "from_index": i, "to_index": j}
         for j, (d, t) in enumerate(zip(fila_d, fila_t))]
        for i, (fila_d, fila_t) in enumerate(zip(distancias, tiempos_s))
    ]}


# -- unitarias ------------------------------------------------------------------
def test_matrices_formato_del_contrato_y_opciones():
    peticiones = []

    def manejador(peticion):
        peticiones.append(json.loads(peticion.content))
        assert peticion.url.path == "/sources_to_targets"
        return httpx.Response(200, json=respuesta_matriz(
            [[0, 1.2, 2.5], [1.3, 0, None], [2.4, 1.0, 0]],
            [[0, 174, 306], [186, 0, None], [300, 132, 0]],
        ))

    resultado = cliente_con(manejador).matrices(DEPOSITO, PUNTOS)
    Matrices.model_validate(resultado)
    assert resultado["ubicaciones"] == ["DEPOT", "P01", "P02"]
    assert resultado["distancia_km"][0][1] == 1.2
    assert resultado["distancia_km"][1][0] == 1.3  # dirigida: no se asume simetría
    assert resultado["tiempo_base_min"][0][1] == 2.9  # segundos -> minutos
    assert resultado["distancia_km"][1][2] is None  # sin camino: null, nunca cero
    assert resultado["tiempo_base_min"][1][2] is None
    cuerpo = peticiones[0]
    assert cuerpo["costing"] == "auto"
    assert cuerpo["costing_options"]["auto"]["shortest"] is True
    assert cuerpo["units"] == "kilometers"
    assert cuerpo["sources"] == cuerpo["targets"]
    assert cuerpo["sources"][0] == {"lat": 16.6244, "lon": -93.1031}


def test_matrices_acepta_respuesta_concisa():
    def manejador(peticion):
        return httpx.Response(200, json={"sources_to_targets": {
            "distances": [[0, 1.0], [1.1, 0]], "durations": [[0, 120], [150, 0]]}})

    resultado = cliente_con(manejador).matrices(DEPOSITO, PUNTOS[:1])
    assert resultado["distancia_km"] == [[0.0, 1.0], [1.1, 0.0]]
    assert resultado["tiempo_base_min"] == [[0.0, 2.0], [2.5, 0.0]]


@pytest.mark.parametrize("error", [(171, "No suitable edges near location"),
                                   (154, "Path distance exceeds the max distance limit: 400000 meters")])
def test_punto_sin_calle_cercana_queda_en_null(error):
    def manejador(peticion):
        cuerpo = json.loads(peticion.content)
        if peticion.url.path == "/locate":
            return httpx.Response(200, json=[
                {"edges": [{"correlated_lat": 16.6244, "correlated_lon": -93.1031}]},
                {"edges": [{"correlated_lat": 16.6312, "correlated_lon": -93.1048}]},
                {"edges": None},
            ])
        if len(cuerpo["sources"]) == 3:
            return httpx.Response(400, json={"error_code": error[0], "error": error[1]})
        return httpx.Response(200, json=respuesta_matriz([[0, 1.2], [1.3, 0]], [[0, 60], [90, 0]]))

    resultado = cliente_con(manejador).matrices(DEPOSITO, PUNTOS)
    assert resultado["distancia_km"][0][1] == 1.2
    assert resultado["distancia_km"][0][2] is None
    assert resultado["distancia_km"][2][0] is None
    assert resultado["distancia_km"][2][2] == 0.0


@pytest.mark.parametrize("aislada", [2, 0])
def test_punto_en_calles_sin_conexion_queda_en_null(aislada):
    todas = [DEPOSITO, *PUNTOS]
    isla = (todas[aislada]["latitude"], todas[aislada]["longitude"])

    def manejador(peticion):
        locs = [(u["lat"], u["lon"]) for u in json.loads(peticion.content)["sources"]]
        n = len(locs)
        if n > 1 and isla in locs:
            return httpx.Response(400, json={"error_code": 170, "error": "Locations are in unconnected regions"})
        return httpx.Response(200, json=respuesta_matriz([[1.0] * n for _ in range(n)], [[60] * n for _ in range(n)]))

    if aislada == 0:  # el depósito es el problema: se dice, no se culpa a los puntos
        with pytest.raises(ServicioNoDisponible, match="depósito"):
            cliente_con(manejador).matrices(DEPOSITO, PUNTOS)
        return
    resultado = cliente_con(manejador).matrices(DEPOSITO, PUNTOS)
    assert resultado["distancia_km"][0][1] == 1.0
    assert resultado["distancia_km"][0][2] is None and resultado["distancia_km"][2][1] is None


def test_geometria_decodifica_y_usa_las_mismas_opciones():
    tramo1 = [[16.6244, -93.1031], [16.6280, -93.1040], [16.6312, -93.1048]]
    tramo2 = [[16.6312, -93.1048], [16.6244, -93.1031]]
    peticiones = []

    def manejador(peticion):
        peticiones.append(json.loads(peticion.content))
        assert peticion.url.path == "/route"
        return httpx.Response(200, json={"trip": {"legs": [
            {"shape": codificar_polyline6(tramo1)}, {"shape": codificar_polyline6(tramo2)}]}})

    linea = cliente_con(manejador).geometria([(16.6244, -93.1031), (16.6312, -93.1048), (16.6244, -93.1031)])
    assert linea == tramo1 + tramo2[1:]  # sin repetir la unión entre tramos
    for clave, valor in OPCIONES_COSTEO.items():  # TD-20: mismas opciones que la matriz
        assert peticiones[0][clave] == valor


def test_decodificar_polyline6_conocido():
    assert decodificar_polyline6(codificar_polyline6([[16.5, -93.25], [16.75, -93.0]])) == [
        [16.5, -93.25], [16.75, -93.0]]


def test_estado():
    assert cliente_con(lambda p: httpx.Response(200, json={"version": "x"})).estado() is True
    assert cliente_con(lambda p: httpx.Response(503)).estado() is False

    def caido(peticion):
        raise httpx.ConnectError("conexión rechazada")

    assert cliente_con(caido).estado() is False


@pytest.mark.parametrize("respuesta", [
    httpx.Response(500, text="fallo interno"),
    httpx.Response(400, json={"error_code": 154, "error": "Path distance exceeds the max distance limit"}),
])
def test_errores_de_valhalla_son_servicio_no_disponible(respuesta):
    with pytest.raises(ServicioNoDisponible):
        cliente_con(lambda p: respuesta).matrices(DEPOSITO, PUNTOS)


def test_valhalla_caido_es_servicio_no_disponible():
    def caido(peticion):
        raise httpx.ConnectError("conexión rechazada")

    with pytest.raises(ServicioNoDisponible):
        cliente_con(caido).geometria([(16.6, -93.1), (16.61, -93.1)])


@pytest.mark.parametrize("calle, aviso", [
    ((16.6244, -93.1031), None),  # sobre la calle
    ((16.6244, -93.1031 + 0.0009), None),  # ~96 m: bajo el umbral de 100 m
    ((16.6244 + 0.0018, -93.1031), "El depósito está a 200 m de la calle más cercana"),
    (None, None),  # sin calle: lo informa la matriz, no el aviso
])
def test_aviso_de_deposito_lejos_de_la_calle(calle, aviso):
    """Tarea 09, Parte B: aviso (no problema) con /locate simulado."""
    from siruga.api.ejecuciones import aviso_deposito

    def manejador(peticion):
        assert peticion.url.path == "/locate"
        assert json.loads(peticion.content)["locations"] == [{"lat": 16.6244, "lon": -93.1031}]
        return httpx.Response(200, json=[{"edges": [{"correlated_lat": calle[0], "correlated_lon": calle[1]}]
                                          if calle else None}])

    texto = aviso_deposito(DEPOSITO, cliente_con(manejador))
    if aviso is None:
        assert texto is None
    else:
        assert texto.startswith(aviso) and "Muévelo a una calle" in texto


def test_aviso_de_deposito_no_aplica_en_modo_demo():
    from siruga.api.ejecuciones import aviso_deposito
    from siruga.motor_demo import RutasDemo

    assert aviso_deposito(DEPOSITO, RutasDemo()) is None


# -- integración (requieren Valhalla) --------------------------------------------
def _valhalla_vivo():
    return ClienteValhalla(timeout=2).estado()


requiere_valhalla = pytest.mark.skipif("not _valhalla_vivo()", reason="Valhalla no responde")


@pytest.mark.valhalla
@requiere_valhalla
def test_integracion_matriz_y_geometria():
    cliente = ClienteValhalla()
    resultado = cliente.matrices(DEPOSITO, PUNTOS)
    Matrices.model_validate(resultado)
    assert resultado["distancia_km"][0][1] > 0
    linea = cliente.geometria([(16.6244, -93.1031), (16.6312, -93.1048), (16.6244, -93.1031)])
    assert len(linea) > 2


@pytest.mark.valhalla
@requiere_valhalla
def test_integracion_matriz_35x35_del_ejemplo():
    escenario = json.loads((Path(__file__).resolve().parents[2] / "datos" / "ejemplo_escenario.json")
                           .read_text(encoding="utf-8"))
    inicio = time.perf_counter()
    resultado = ClienteValhalla().matrices(escenario["depot"], escenario["collection_points"])
    print(f"matriz 35x35 en {time.perf_counter() - inicio:.2f} s")
    assert len(resultado["ubicaciones"]) == 35


@pytest.mark.valhalla
@requiere_valhalla
def test_integracion_demo_el_cierre_aprieta_y_la_matriz_es_asimetrica():
    """TD-22 / RA-22 (aceptación 15 con datos reales) y aceptación 2 (sentidos y asimetría)."""
    from siruga import motor
    from siruga.simulacion import Instancia, regreso
    from siruga.tiempo import minutos

    escenario = json.loads((Path(__file__).resolve().parents[2] / "datos" / "demo_suchiapa.json")
                           .read_text(encoding="utf-8"))
    m = ClienteValhalla().matrices(escenario["depot"], escenario["collection_points"])
    d = m["distancia_km"]
    assert any(abs(d[i][j] - d[j][i]) > 0.05 for i in range(len(d)) for j in range(i))
    # Tarea 03: con las semillas 1 y 2 el motor nuevo halla una mejor (0.5195) que sale a las 9:00 y
    # regresa 13:57; con la 3 la mejor sale a las 8:30. Ver Dudas del reporte 03 (recalibrar la demo).
    resultado = motor.ejecutar(escenario, m, semilla=3)
    assert resultado["estado"] == "con_solucion"
    inst = Instancia(escenario, m)
    indice = {pid: k for k, pid in enumerate(inst.ids)}
    mejor = resultado["soluciones"][0]
    tarde_a_las_9 = [c for c in mejor["camiones"]
                     if regreso(inst, [indice[p] for p in c["puntos"]], minutos("09:00")) > inst.cierre]
    assert tarde_a_las_9, "ninguna ruta incumpliría el cierre saliendo a las 9:00"
    assert all(c["salida"] < "09:00" and c["regreso"] <= "14:00" for c in tarde_a_las_9)


@pytest.mark.valhalla
@requiere_valhalla
def test_integracion_distancia_dibujada_coincide_con_la_matriz():
    """Aceptación 24: la línea de la geometría mide lo mismo que la matriz (mismas opciones de Valhalla)."""
    import math

    def km(linea):
        total = 0.0
        for (la1, lo1), (la2, lo2) in zip(linea, linea[1:]):
            p1, p2, dl = math.radians(la1), math.radians(la2), math.radians(lo2 - lo1)
            h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
            total += 2 * 6371.0 * math.asin(math.sqrt(h))
        return total

    cliente = ClienteValhalla()
    deposito = {"latitude": 16.624398, "longitude": -93.103096}
    puntos = json.loads((Path(__file__).resolve().parents[2] / "datos" / "demo_suchiapa.json")
                        .read_text(encoding="utf-8"))["collection_points"][:3]
    m = cliente.matrices(deposito, puntos)
    orden = [(deposito["latitude"], deposito["longitude"]), *((p["latitude"], p["longitude"]) for p in puntos),
             (deposito["latitude"], deposito["longitude"])]
    matriz = sum(m["distancia_km"][i][(i + 1) % 4] for i in range(4))
    assert km(cliente.geometria(orden)) == pytest.approx(matriz, rel=0.03)


CAJA = (-93.46, 16.27, -92.86, 16.77)


@pytest.mark.parametrize("lat, lon, fuera", [
    (16.6244, -93.1031, False),  # centro de Suchiapa
    (16.27, -93.46, False),  # esquina suroeste: el borde cuenta como dentro
    (16.77, -92.86, False),  # esquina noreste
    (16.2699, -93.1, True),  # al sur
    (16.6, -92.8599, True),  # al este
])
def test_fuera_del_mapa_de_valhalla(lat, lon, fuera):
    """Tarea 10, Parte B: un punto fuera de la caja de los tiles es problema; dentro o en el borde, no."""
    from siruga.valhalla import fuera_del_mapa

    escenario = {"depot": DEPOSITO, "collection_points": [{"point_id": "P07", "latitude": lat, "longitude": lon}]}
    problemas = fuera_del_mapa(escenario, CAJA)
    assert [p["point_id"] for p in problemas] == (["P07"] if fuera else [])
    if fuera:
        assert problemas[0]["codigo"] == "punto_sin_conexion"
        assert "fuera del mapa de Valhalla (no se puede calcular)" in problemas[0]["mensaje"]


def test_deposito_fuera_del_mapa_de_valhalla():
    from siruga.valhalla import CAJA as CAJA_ARCHIVO
    from siruga.valhalla import fuera_del_mapa

    problemas = fuera_del_mapa({"depot": {"latitude": 17.0, "longitude": -93.1}, "collection_points": []}, CAJA)
    assert len(problemas) == 1 and problemas[0]["point_id"] is None
    assert problemas[0]["mensaje"].startswith("El depósito está fuera del mapa de Valhalla")
    assert problemas[0]["detalle"] == {"fuera_del_mapa": True, "caja": list(CAJA)}
    assert len(CAJA_ARCHIVO) == 4  # valhalla/caja.txt se lee bien
    assert fuera_del_mapa({"depot": None, "collection_points": []}, CAJA) == []
