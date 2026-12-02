"""Pruebas de scripts/generar_demo.py con un Valhalla de mentira (el real no hace falta)."""
import importlib.util
import json
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parents[2]
_spec = importlib.util.spec_from_file_location("generar_demo", RAIZ / "scripts" / "generar_demo.py")
generar_demo = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(generar_demo)


class ValhallaFalso:
    """Ajusta cada punto a una "calle" redondeando a 0.001° y rechaza uno de cada siete."""

    def __init__(self):
        self.llamadas = 0

    def localizar(self, ubicaciones):
        salida = []
        for lat, lon in ubicaciones:
            self.llamadas += 1
            salida.append(None if self.llamadas % 7 == 0 else {"lat": round(lat, 3), "lon": round(lon, 3)})
        return salida


@pytest.fixture
def base():
    return json.loads((RAIZ / "datos" / "ejemplo_escenario.json").read_text(encoding="utf-8"))


def test_genera_escenario_valido_y_determinista(base):
    uno = generar_demo.generar(ValhallaFalso(), base)
    dos = generar_demo.generar(ValhallaFalso(), base)
    assert uno == dos
    puntos = uno["collection_points"]
    assert len(puntos) == generar_demo.PUNTOS == 46
    assert sum(p["waste_demand_kg"] for p in puntos) == generar_demo.DEMANDA_TOTAL_KG == 19_600
    assert all(generar_demo.DEMANDA_MIN_KG <= p["waste_demand_kg"] <= generar_demo.DEMANDA_MAX_KG for p in puntos)
    assert uno["vehicles"] == base["vehicles"]


def test_puntos_sobre_calle_y_separados(base):
    escenario = generar_demo.generar(ValhallaFalso(), base)
    coords = [(p["latitude"], p["longitude"]) for p in escenario["collection_points"]]
    # Todos quedaron en la "calle" del Valhalla falso (múltiplos de 0.001°).
    assert all(round(la, 3) == la and round(lo, 3) == lo for la, lo in coords)
    for i, a in enumerate(coords):
        for b in coords[i + 1:]:
            assert generar_demo.haversine_km(a, b) >= generar_demo.SEPARACION_MIN_KM


def test_falla_si_no_hay_calle_para_el_deposito(base):
    class SinCalles:
        def localizar(self, ubicaciones):
            return [None for _ in ubicaciones]

    with pytest.raises(RuntimeError):
        generar_demo.generar(SinCalles(), base)
