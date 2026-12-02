"""Parte A · validación previa sin matrices (contrato §3; pruebas de aceptación 20 y 21)."""

import copy
import json
from pathlib import Path

import pytest

from siruga.contrato import Problema
from siruga.motor import validar

DATOS = Path(__file__).resolve().parents[2] / "datos"


@pytest.fixture
def esc():
    return json.loads((DATOS / "ejemplo_escenario.json").read_text(encoding="utf-8"))


def codigos(escenario):
    problemas = validar(escenario)
    for p in problemas:
        Problema.model_validate(p)  # forma del contrato §3
    return [p["codigo"] for p in problemas]


@pytest.mark.parametrize("archivo", ["ejemplo_escenario.json", "demo_suchiapa.json"])
def test_escenarios_de_datos_son_validos(archivo):
    assert validar(json.loads((DATOS / archivo).read_text(encoding="utf-8"))) == []


def test_faltan_deposito_puntos_y_camiones(esc):
    esc.update(depot=None, collection_points=[], vehicles=[])
    assert codigos(esc) == ["sin_deposito", "sin_puntos", "sin_vehiculos"]


def test_coordenadas_fuera_de_rango_y_repetidas(esc):
    esc["collection_points"][0]["latitude"] = 95
    p2, p3 = esc["collection_points"][1:3]
    p3["latitude"], p3["longitude"] = p2["latitude"], p2["longitude"]
    problemas = validar(esc)
    assert [(p["codigo"], p["point_id"]) for p in problemas] == [
        ("coordenadas_invalidas", "P01"), ("coordenadas_invalidas", "P03")]
    assert problemas[1]["detalle"]["repetida_con"] == "P02"


def test_demanda_invalida(esc):
    esc["collection_points"][0]["waste_demand_kg"] = 0
    esc["collection_points"][1]["waste_demand_kg"] = "mucha"
    assert codigos(esc) == ["demanda_invalida", "demanda_invalida"]


def test_capacidad_invalida(esc):
    esc["vehicles"][0]["capacity_kg"] = -1
    esc["vehicles"][1]["fuel_empty_l_km"] = -0.1
    problemas = validar(esc)
    assert [(p["codigo"], p["vehicle_id"]) for p in problemas] == [
        ("capacidad_invalida", "V1"), ("capacidad_invalida", "V2")]


@pytest.mark.parametrize("cambio", [
    {"departure_window_end": "05:00"},  # la ventana termina antes de empezar
    {"return_deadline": "06:00"},  # cierre igual al inicio
    {"step_minutes": 0},
    {"departure_window_start": "6:00"},  # formato
])
def test_jornada_invalida(esc, cambio):
    esc["workday"].update(cambio)
    assert codigos(esc) == ["jornada_invalida"]


def test_perfil_con_hueco_traslape_factor_o_sin_cubrir_el_dia(esc):
    casos = []
    hueco = copy.deepcopy(esc); hueco["traffic_profile"][2]["start"] = "07:30"; casos.append(hueco)
    traslape = copy.deepcopy(esc); traslape["traffic_profile"][2]["start"] = "06:30"; casos.append(traslape)
    factor = copy.deepcopy(esc); factor["traffic_profile"][0]["factor"] = 0.9; casos.append(factor)
    corto = copy.deepcopy(esc); corto["traffic_profile"].pop(); casos.append(corto)
    tarde = copy.deepcopy(esc); tarde["traffic_profile"][0]["start"] = "01:00"; casos.append(tarde)
    for caso in casos:
        assert codigos(caso) == ["perfil_trafico_invalido"]


def test_pesos_invalidos(esc):
    esc["objective_weights"]["w_time"] = 0.5
    assert codigos(esc) == ["pesos_invalidos"]
    esc["objective_weights"].update(w_time=-0.1, w_cost=0.6, w_distance=0.5)
    assert codigos(esc) == ["pesos_invalidos"]


def test_pesos_dentro_de_la_tolerancia(esc):
    esc["objective_weights"].update(w_time=0.3333333, w_cost=0.3333333, w_distance=0.3333333)
    assert validar(esc) == []


def test_punto_excede_capacidad_y_flota_insuficiente_a_la_vez(esc):
    """Datos de ejemplo_problemas.json: P12 con 13,500 kg y 41,500 kg contra 38,000 kg."""
    puntos = esc["collection_points"]
    puntos[11]["waste_demand_kg"] = 13_500
    puntos[0]["waste_demand_kg"] += 41_500 - sum(p["waste_demand_kg"] for p in puntos)
    esperado = json.loads((DATOS / "ejemplo_problemas.json").read_text(encoding="utf-8"))["problemas"]
    assert sum(p["waste_demand_kg"] for p in esc["collection_points"]) == 41_500
    assert validar(esc) == esperado


def test_varios_problemas_salen_todos(esc):
    esc["depot"] = None
    esc["collection_points"][0]["waste_demand_kg"] = -5
    esc["workday"]["step_minutes"] = -15
    esc["objective_weights"]["w_cost"] = 2
    assert codigos(esc) == ["sin_deposito", "demanda_invalida", "jornada_invalida", "pesos_invalidos"]


def test_cierre_exacto_se_acepta_y_un_segundo_mas_se_rechaza(esc):
    """Cota sin matrices: salir 06:00 + servicio (3 + 0.01·q). Con q = 5,700 kg el servicio dura 60 min."""
    esc["workday"]["return_deadline"] = "07:00"
    esc["collection_points"][0]["waste_demand_kg"] = 5_700  # regresa a las 07:00 exactas
    assert "punto_fuera_de_jornada" not in codigos(esc)
    esc["collection_points"][0]["waste_demand_kg"] = 5_700 + 1 / 60 / 0.01  # un segundo más de servicio
    problemas = [p for p in validar(esc) if p["codigo"] == "punto_fuera_de_jornada"]
    assert [p["point_id"] for p in problemas] == ["P01"]
    assert problemas[0]["detalle"] == {"salida": "06:00", "regreso_minimo": "07:01", "cierre": "07:00"}
