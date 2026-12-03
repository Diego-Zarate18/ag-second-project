"""Pruebas de la Parte C: API con TestClient (modo demo y enganche del modo real)."""

import json
import sys
import time
import types
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from siruga import valhalla
from siruga.api.app import crear_app
from siruga.contrato import Evento, Resultado

DATOS = Path(__file__).resolve().parents[2] / "datos"


def cargar(nombre):
    return json.loads((DATOS / nombre).read_text(encoding="utf-8"))


@pytest.fixture
def cliente(monkeypatch):
    monkeypatch.setenv("SIRUGA_DEMO_RETARDO_MS", "0")
    monkeypatch.delenv("SIRUGA_DEMO_SIMULAR_CAIDA", raising=False)
    return TestClient(crear_app("demo"))


@pytest.fixture
def escenario():
    return cargar("ejemplo_escenario.json")


def leer_eventos(cliente, id_ejecucion, ultimo=None):
    cabeceras = {"Last-Event-ID": str(ultimo)} if ultimo is not None else {}
    with cliente.stream("GET", f"/api/ejecuciones/{id_ejecucion}/eventos", headers=cabeceras) as r:
        assert r.status_code == 200
        assert r.headers["content-type"].startswith("text/event-stream")
        texto = "".join(r.iter_text())
    eventos = []
    for bloque in texto.split("\n\n"):
        campos = dict(linea.split(": ", 1) for linea in bloque.splitlines() if not linea.startswith(":"))
        if campos:
            eventos.append(Evento.model_validate(
                {"id": int(campos["id"]), "event": campos["event"], "data": json.loads(campos["data"])}))
    return eventos


def ejecutar(cliente, escenario):
    respuesta = cliente.post("/api/ejecuciones", json=escenario)
    assert respuesta.status_code == 202, respuesta.text
    return respuesta.json()["id"]


def test_salud(cliente):
    datos = cliente.get("/api/salud").json()
    assert datos["api"] == "ok"
    assert datos["valhalla"] in ("ok", "no_disponible")
    assert datos["modo"] == "demo"


def test_salud_dice_el_modo_real(monkeypatch):
    monkeypatch.setattr("siruga.api.app.cargar_piezas", lambda modo: (None, None))  # no hace falta el motor
    assert TestClient(crear_app("real")).get("/api/salud").json()["modo"] == "real"


def test_ejemplo_es_un_escenario_valido(cliente, escenario):
    assert cliente.get("/api/ejemplo").json() == json.loads(json.dumps(escenario))


def test_ejemplo_del_modo_demo_es_el_del_motor_de_mentira():
    assert TestClient(crear_app("demo")).get("/api/ejemplo").json() == cargar("ejemplo_escenario.json")


def test_ejemplo_del_modo_real_es_la_demo_con_calles(monkeypatch):
    monkeypatch.setattr("siruga.api.app.cargar_piezas", lambda modo: (None, None))  # no hace falta el motor
    ejemplo = TestClient(crear_app("real")).get("/api/ejemplo").json()
    assert ejemplo == json.loads(json.dumps(cargar("demo_suchiapa.json")))


def test_validar_escenario_valido(cliente, escenario):
    assert cliente.post("/api/validar", json=escenario).json() == {"ok": True, "problemas": []}


def test_validar_reglas_del_modo_demo(cliente, escenario):
    escenario["collection_points"][11]["waste_demand_kg"] = 13500
    escenario["collection_points"][0]["waste_demand_kg"] = 6000
    respuesta = cliente.post("/api/validar", json=escenario).json()
    assert respuesta["ok"] is False
    codigos = [p["codigo"] for p in respuesta["problemas"]]
    assert codigos == ["punto_excede_capacidad", "flota_insuficiente"]
    assert respuesta["problemas"][0]["point_id"] == "P12"


def test_forma_invalida_es_422_de_fastapi(cliente, escenario):
    escenario["campo_inventado"] = True
    assert cliente.post("/api/validar", json=escenario).status_code == 422


def test_ejecucion_imposible_responde_422_con_problemas(cliente, escenario):
    escenario["collection_points"][11]["waste_demand_kg"] = 13500
    respuesta = cliente.post("/api/ejecuciones", json=escenario)
    assert respuesta.status_code == 422
    assert respuesta.json()["problemas"][0]["codigo"] == "punto_excede_capacidad"


def test_flujo_completo_modo_demo(cliente, escenario, monkeypatch):
    monkeypatch.setenv("SIRUGA_DEMO_RETARDO_MS", "2")  # ~1 s: da tiempo a ver el 409
    id_ejecucion = ejecutar(cliente, escenario)
    assert cliente.get(f"/api/ejecuciones/{id_ejecucion}/resultado").status_code == 409

    eventos = leer_eventos(cliente, id_ejecucion)
    tipos = [(e.event, e.data.get("fase")) for e in eventos]
    assert tipos[:3] == [("fase", "validando"), ("fase", "calculando_matriz"), ("fase", "optimizando")]
    assert tipos[-2:] == [("fase", "obteniendo_geometrias"), ("terminado", None)]
    progresos = [e for e in eventos if e.event == "progreso"]
    assert len(progresos) == 500
    assert [p.data["generacion"] for p in progresos] == list(range(1, 501))
    assert [e.id for e in eventos] == list(range(1, len(eventos) + 1))

    respuesta = cliente.get(f"/api/ejecuciones/{id_ejecucion}/resultado")
    assert respuesta.status_code == 200
    resultado = Resultado.model_validate(respuesta.json())
    assert resultado.estado == "con_solucion"
    camion = resultado.soluciones[0].camiones[0]
    assert camion.geometria[0] == camion.geometria[-1]  # sale y regresa al depósito
    assert len(camion.geometria) == len(camion.puntos) + 2


def test_reconexion_reenvia_desde_el_principio_o_desde_last_event_id(cliente, escenario):
    id_ejecucion = ejecutar(cliente, escenario)
    todos = leer_eventos(cliente, id_ejecucion)
    otra_vez = leer_eventos(cliente, id_ejecucion)
    assert [e.id for e in otra_vez] == [e.id for e in todos]
    desde = leer_eventos(cliente, id_ejecucion, ultimo=500)
    assert desde[0].id == 501
    assert desde[-1].event == "terminado"


def test_cierre_temprano_da_sin_solucion_valida(cliente, escenario):
    escenario["workday"]["return_deadline"] = "09:00"
    id_ejecucion = ejecutar(cliente, escenario)
    eventos = leer_eventos(cliente, id_ejecucion)
    assert eventos[-1].data == {"estado": "sin_solucion_valida"}
    resultado = cliente.get(f"/api/ejecuciones/{id_ejecucion}/resultado").json()
    assert resultado["soluciones"] == []
    assert resultado["mejor_no_valida"]["camiones"][0]["geometria"]


def test_valhalla_caido_es_error_servicio_no_disponible(cliente, escenario, monkeypatch):
    monkeypatch.setenv("SIRUGA_DEMO_SIMULAR_CAIDA", "1")
    id_ejecucion = ejecutar(cliente, escenario)
    ultimo = leer_eventos(cliente, id_ejecucion)[-1]
    assert ultimo.event == "error"
    assert ultimo.data["tipo"] == "servicio_no_disponible"
    assert cliente.get(f"/api/ejecuciones/{id_ejecucion}/resultado").status_code == 409


def test_ejecucion_inexistente_es_404(cliente):
    assert cliente.get("/api/ejecuciones/no-existe/eventos").status_code == 404
    assert cliente.get("/api/ejecuciones/no-existe/resultado").status_code == 404


# -- modo real ----------------------------------------------------------------
def test_modo_real_sin_motor_da_mensaje_claro(monkeypatch, escenario):
    monkeypatch.setitem(sys.modules, "siruga.motor", None)  # simula que motor.py no existe
    cliente = TestClient(crear_app("real"))
    respuesta = cliente.post("/api/validar", json=escenario)
    assert respuesta.status_code == 503
    assert "Tarea 02" in respuesta.json()["detail"]


@pytest.fixture
def modo_real(monkeypatch):
    """Motor falso en ``siruga.motor`` y Valhalla falso: prueba el enganche del modo real."""
    motor = types.ModuleType("siruga.motor")
    llamadas = {}

    def validar(esc):
        return []

    def ejecutar_motor(esc, matrices, al_progresar=None, semilla=None):
        llamadas["matrices"] = matrices
        for g in (1, 2):
            al_progresar({"generacion": g, "total_generaciones": 2, "aptitud_mejor": 0.5,
                          "aptitud_promedio": 0.4, "aptitud_peor": 0.1})
        resultado = cargar("ejemplo_resultado.json")
        for s in resultado["soluciones"]:
            for c in s["camiones"]:
                del c["geometria"]
        return resultado

    motor.validar, motor.ejecutar = validar, ejecutar_motor
    monkeypatch.setitem(sys.modules, "siruga.motor", motor)
    geometrias = []
    monkeypatch.setattr(valhalla, "matrices", lambda d, p: cargar("ejemplo_matrices.json"))
    monkeypatch.setattr(valhalla, "geometria", lambda u: geometrias.append(u) or [list(x) for x in u])
    return llamadas, geometrias


def test_modo_real_usa_motor_y_valhalla(modo_real, escenario):
    llamadas, geometrias = modo_real
    cliente = TestClient(crear_app("real"))
    id_ejecucion = ejecutar(cliente, escenario)
    eventos = leer_eventos(cliente, id_ejecucion)
    assert sum(e.event == "progreso" for e in eventos) == 2
    assert eventos[-1].data == {"estado": "con_solucion"}
    assert llamadas["matrices"]["ubicaciones"][0] == "DEPOT"
    assert len(geometrias) == 3 + 3 + 4  # una llamada por camión de las 3 soluciones


def test_modo_real_punto_sin_conexion(modo_real, escenario, monkeypatch):
    matrices = cargar("ejemplo_matrices.json")
    matrices["distancia_km"][5][0] = None  # P05 no puede volver al depósito
    monkeypatch.setattr(valhalla, "matrices", lambda d, p: matrices)
    cliente = TestClient(crear_app("real"))
    ultimo = leer_eventos(cliente, ejecutar(cliente, escenario))[-1]
    assert ultimo.event == "error"
    assert ultimo.data["tipo"] == "escenario_imposible"
    assert [p["point_id"] for p in ultimo.data["problemas"]] == ["P05"]
    assert ultimo.data["problemas"][0]["codigo"] == "punto_sin_conexion"


def test_modo_real_punto_aislado_solo_se_marca_el(modo_real, escenario, monkeypatch):
    # Tarea 05, Parte D: un punto en otra ciudad no tiene camino con nadie; solo él es el problema.
    matrices = cargar("ejemplo_matrices.json")
    for i in range(len(matrices["ubicaciones"])):
        if i != 1:
            matrices["distancia_km"][1][i] = matrices["distancia_km"][i][1] = None
    monkeypatch.setattr(valhalla, "matrices", lambda d, p: matrices)
    cliente = TestClient(crear_app("real"))
    ultimo = leer_eventos(cliente, ejecutar(cliente, escenario))[-1]
    assert [p["point_id"] for p in ultimo.data["problemas"]] == [matrices["ubicaciones"][1]]


def test_escenario_con_id_repetido_se_rechaza(cliente, escenario):
    escenario["collection_points"][1]["point_id"] = escenario["collection_points"][0]["point_id"]
    respuesta = cliente.post("/api/validar", json=escenario)
    assert respuesta.status_code == 422
    assert "repetidos" in respuesta.text


def test_modo_real_valhalla_caido(modo_real, escenario, monkeypatch):
    def caido(d, p):
        raise valhalla.ServicioNoDisponible("Valhalla no responde")

    monkeypatch.setattr(valhalla, "matrices", caido)
    cliente = TestClient(crear_app("real"))
    ultimo = leer_eventos(cliente, ejecutar(cliente, escenario))[-1]
    assert ultimo.data["tipo"] == "servicio_no_disponible"


def test_modo_real_escenario_imposible_del_motor(modo_real, escenario, monkeypatch):
    class EscenarioImposible(Exception):  # misma forma que siruga.motor.EscenarioImposible
        def __init__(self, problemas):
            self.problemas = problemas

    problema = {"codigo": "punto_fuera_de_jornada", "point_id": "P07", "vehicle_id": None,
                "mensaje": "P07 no alcanza.", "detalle": {}}
    motor = sys.modules["siruga.motor"]

    def imposible(esc, matrices, al_progresar=None, semilla=None):
        raise EscenarioImposible([problema])

    monkeypatch.setattr(motor, "EscenarioImposible", EscenarioImposible, raising=False)
    monkeypatch.setattr(motor, "ejecutar", imposible)
    cliente = TestClient(crear_app("real"))
    ultimo = leer_eventos(cliente, ejecutar(cliente, escenario))[-1]
    assert ultimo.event == "error"
    assert ultimo.data == {"tipo": "escenario_imposible", "motivo": "El escenario no cumple las reglas.",
                           "problemas": [problema]}


def test_modo_real_con_el_motor_de_verdad(monkeypatch, escenario):
    """Motor real con Valhalla falso (matrices sintéticas del ejemplo y líneas rectas)."""
    monkeypatch.setattr(valhalla, "matrices", lambda d, p: cargar("ejemplo_matrices.json"))
    monkeypatch.setattr(valhalla, "geometria", lambda u: [list(x) for x in u])
    escenario["genetic_algorithm"].update(population_size=20, generations=5)
    cliente = TestClient(crear_app("real"))
    id_ejecucion = ejecutar(cliente, escenario)
    eventos = leer_eventos(cliente, id_ejecucion)
    assert [e.data["generacion"] for e in eventos if e.event == "progreso"] == [1, 2, 3, 4, 5]
    assert eventos[-1].data == {"estado": "con_solucion"}
    resultado = Resultado.model_validate(cliente.get(f"/api/ejecuciones/{id_ejecucion}/resultado").json())
    assert all(c.geometria for s in resultado.soluciones for c in s.camiones)


def test_demo_tarda_lo_indicado_por_evento(monkeypatch, escenario):
    from siruga import motor_demo

    monkeypatch.setenv("SIRUGA_DEMO_RETARDO_MS", "1")
    inicio = time.perf_counter()
    motor_demo.ejecutar(escenario, {}, al_progresar=None)
    assert time.perf_counter() - inicio >= 0.5  # 500 eventos x 1 ms


def test_interfaz_se_sirve_en_la_raiz(cliente):
    respuesta = cliente.get("/")
    assert respuesta.status_code == 200
    assert "text/html" in respuesta.headers["content-type"]


def test_estaticos_se_revalidan_en_cada_carga(cliente):
    primera = cliente.get("/config.js")
    assert primera.status_code == 200 and primera.headers["cache-control"] == "no-cache"
    segunda = cliente.get("/config.js", headers={"If-None-Match": primera.headers["etag"]})
    assert segunda.status_code == 304


def test_modo_real_bloquea_puntos_fuera_del_mapa(modo_real, escenario):
    # Tarea 10, Parte B: fuera de la caja de Valhalla no se calcula (validar, crear y la tubería).
    escenario["collection_points"][0]["latitude"] = 17.5
    pid = escenario["collection_points"][0]["point_id"]
    cliente = TestClient(crear_app("real"))
    validacion = cliente.post("/api/validar", json=escenario).json()
    assert validacion["ok"] is False
    assert [(p["codigo"], p["point_id"]) for p in validacion["problemas"]] == [("punto_sin_conexion", pid)]
    respuesta = cliente.post("/api/ejecuciones", json=escenario)
    assert respuesta.status_code == 422
    assert "fuera del mapa de Valhalla" in respuesta.json()["problemas"][0]["mensaje"]


def test_modo_demo_no_revisa_el_mapa_de_valhalla(cliente, escenario):
    escenario["collection_points"][0]["latitude"] = 17.5  # sin Valhalla (líneas rectas) no hay mapa que cubrir
    assert cliente.post("/api/validar", json=escenario).json()["ok"] is True
