"""Pruebas de la Parte A: los ejemplos de datos/ cumplen el contrato (ai/contrato.md v1.1)."""

import copy
import json
from pathlib import Path

import pytest
from pydantic import ValidationError

from siruga.contrato import (
    Escenario,
    Evento,
    Matrices,
    Resultado,
    RespuestaValidar,
)

DATOS = Path(__file__).resolve().parents[2] / "datos"


def cargar(nombre):
    return json.loads((DATOS / nombre).read_text(encoding="utf-8"))


@pytest.fixture
def escenario():
    return cargar("ejemplo_escenario.json")


def test_escenario_de_ejemplo_valida(escenario):
    modelo = Escenario.model_validate(escenario)
    assert len(modelo.collection_points) == 34
    assert len(modelo.vehicles) == 5
    assert sum(p.waste_demand_kg for p in modelo.collection_points) == 22910
    assert sum(v.capacity_kg for v in modelo.vehicles) == 38000


def test_matrices_de_ejemplo_validan():
    matrices = Matrices.model_validate(cargar("ejemplo_matrices.json"))
    assert len(matrices.ubicaciones) == 35
    assert matrices.ubicaciones[0] == "DEPOT"


def test_matrices_no_cuadradas_se_rechazan():
    datos = cargar("ejemplo_matrices.json")
    datos["distancia_km"] = datos["distancia_km"][:-1]
    with pytest.raises(ValidationError):
        Matrices.model_validate(datos)


def test_resultado_de_ejemplo_reproduce_las_capturas():
    resultado = Resultado.model_validate(cargar("ejemplo_resultado.json"))
    assert resultado.estado == "con_solucion"
    s1, s2, s3 = resultado.soluciones
    assert (s1.totales.tiempo_min, s1.totales.costo_mxn, s1.totales.distancia_km) == (1001, 9365, 85.2)
    assert (s2.totales.tiempo_min, s2.totales.costo_mxn, s2.totales.distancia_km) == (1009, 9298, 86.0)
    assert (s3.totales.tiempo_min, s3.totales.costo_mxn, s3.totales.distancia_km) == (997, 9512, 84.6)
    assert s3.totales.camiones_enviados == 4
    assert len(resultado.evolucion) == 500
    assert all(c.geometria for s in resultado.soluciones for c in s.camiones)


def test_resultado_sin_solucion_valida():
    resultado = Resultado.model_validate(cargar("ejemplo_resultado_sin_solucion.json"))
    assert resultado.estado == "sin_solucion_valida"
    assert resultado.soluciones == []
    violacion = resultado.mejor_no_valida.violaciones[0]
    assert (violacion.tipo, violacion.vehicle_id, violacion.minutos) == ("regreso_tardio", "V3", 22)


def test_problemas_de_ejemplo_validan():
    respuesta = RespuestaValidar.model_validate(cargar("ejemplo_problemas.json"))
    assert not respuesta.ok
    assert [p.codigo for p in respuesta.problemas] == ["punto_excede_capacidad", "flota_insuficiente"]


def test_eventos_de_ejemplo_validan():
    lineas = (DATOS / "ejemplo_eventos.jsonl").read_text(encoding="utf-8").splitlines()
    eventos = [Evento.model_validate_json(linea) for linea in lineas]
    assert eventos[-1].event == "terminado"
    assert sum(e.event == "progreso" for e in eventos) == 500
    assert [e.id for e in eventos] == list(range(1, len(eventos) + 1))


def test_evento_con_datos_de_otro_tipo_se_rechaza():
    with pytest.raises(ValidationError):
        Evento.model_validate({"id": 1, "event": "fase", "data": {"estado": "con_solucion"}})


@pytest.mark.parametrize("ruta", [[], ["workday"], ["vehicles", 0], ["collection_points", 0]])
def test_campo_extra_se_rechaza(escenario, ruta):
    datos = copy.deepcopy(escenario)
    destino = datos
    for paso in ruta:
        destino = destino[paso]
    destino["campo_inventado"] = 1
    with pytest.raises(ValidationError):
        Escenario.model_validate(datos)


def test_otra_version_de_formato_se_rechaza(escenario):
    escenario["formato_version"] = 2
    with pytest.raises(ValidationError):
        Escenario.model_validate(escenario)


def test_campo_faltante_se_rechaza(escenario):
    del escenario["workday"]
    with pytest.raises(ValidationError):
        Escenario.model_validate(escenario)


def test_pesos_que_no_suman_uno_no_se_rechazan_aqui(escenario):
    # Es una regla de negocio: la valida motor.validar (pesos_invalidos), no el contrato.
    escenario["objective_weights"] = {"w_time": 0.9, "w_cost": 0.9, "w_distance": 0.9}
    Escenario.model_validate(escenario)


def test_hora_con_formato_invalido_se_rechaza(escenario):
    escenario["workday"]["return_deadline"] = "2pm"
    with pytest.raises(ValidationError):
        Escenario.model_validate(escenario)


@pytest.mark.parametrize(
    "modelo, nombre",
    [
        (Escenario, "ejemplo_escenario.json"),
        (Matrices, "ejemplo_matrices.json"),
        (Resultado, "ejemplo_resultado.json"),
        (Resultado, "ejemplo_resultado_sin_solucion.json"),
        (RespuestaValidar, "ejemplo_problemas.json"),
    ],
)
def test_ida_y_vuelta_json_sin_perdida(modelo, nombre):
    original = cargar(nombre)
    vuelta = json.loads(modelo.model_validate(original).model_dump_json())
    assert vuelta == original


def test_llegadas_una_por_punto_y_con_formato():
    datos = cargar("ejemplo_resultado.json")
    camion = datos["soluciones"][0]["camiones"][0]
    camion["llegadas"] = camion["llegadas"][:-1]
    with pytest.raises(ValidationError, match="llegadas"):
        Resultado.model_validate(datos)
    camion["llegadas"].append("7:05")
    with pytest.raises(ValidationError):
        Resultado.model_validate(datos)


@pytest.mark.parametrize("nombre", ["ejemplo_resultado.json", "ejemplo_resultado_sin_solucion.json"])
def test_llegadas_de_los_ejemplos_son_coherentes(nombre, escenario):
    """Cada llegada después de la salida y de la anterior más su servicio; la última antes del regreso."""
    datos = cargar(nombre)
    costos = escenario["cost_parameters"]
    demanda = {p["point_id"]: p["waste_demand_kg"] for p in escenario["collection_points"]}

    def minutos(h):
        return int(h[:2]) * 60 + int(h[3:])

    for s in datos["soluciones"] + [datos["mejor_no_valida"]] * bool(datos["mejor_no_valida"]):
        for c in s["camiones"]:
            t = minutos(c["salida"])
            for pid, llegada in zip(c["puntos"], c["llegadas"], strict=True):
                assert minutos(llegada) >= t - 1  # ±1 por el redondeo al minuto
                t = minutos(llegada) + costos["service_time_fixed_min"] + costos["service_time_min_per_kg"] * demanda[pid]
            assert t <= minutos(c["regreso"]) + 1
