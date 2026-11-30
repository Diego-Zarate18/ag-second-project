"""Tarea 03 · Parte A: medición del parecido entre soluciones, con casos hechos a mano."""

from siruga.diversidad import clave_camion, mismo_reparto, puntos_movidos, rutas_identicas, tramos_compartidos

from tests.apoyo import COMPACTO, escenario

MEDIANO = (8000, 0.38, 0.00003, 1200, 260)
# V1 y V3 son compactos idénticos; V2 es mediano.
VEHICULOS = escenario([100], camiones=(COMPACTO, MEDIANO, COMPACTO))["vehicles"]


def sol(*camiones):
    return {"camiones": [{"vehicle_id": v, "puntos": list(p)} for v, p in camiones]}


BASE = sol(("V1", ["P1", "P2", "P3"]), ("V2", ["P4", "P5"]))


def test_clave_camion_ignora_id_y_tipo():
    v1, v2, v3 = VEHICULOS
    assert clave_camion(v1) == clave_camion({**v3, "vehicle_type": "otro"})
    assert clave_camion(v1) != clave_camion(v2)


def test_iguales_salvo_un_camion_equivalente():
    otra = sol(("V2", ["P4", "P5"]), ("V3", ["P1", "P2", "P3"]))  # V3 en lugar de V1, bloques al revés
    assert rutas_identicas(BASE, otra, VEHICULOS)
    assert mismo_reparto(BASE, otra)
    assert puntos_movidos(BASE, otra) == 0
    assert tramos_compartidos(BASE, otra) == (7, 7)


def test_camion_no_equivalente_no_es_identica():
    otra = sol(("V2", ["P1", "P2", "P3"]), ("V1", ["P4", "P5"]))
    assert not rutas_identicas(BASE, otra, VEHICULOS)
    assert mismo_reparto(BASE, otra) and puntos_movidos(BASE, otra) == 0


def test_paradas_reordenadas():
    otra = sol(("V1", ["P2", "P1", "P3"]), ("V2", ["P4", "P5"]))
    assert not rutas_identicas(BASE, otra, VEHICULOS)
    assert mismo_reparto(BASE, otra)
    assert puntos_movidos(BASE, otra) == 0
    # Cambian D→P1, P1→P2 y P2→P3; quedan P3→D y los 3 tramos de V2.
    assert tramos_compartidos(BASE, otra) == (4, 7)


def test_un_punto_movido():
    otra = sol(("V1", ["P1", "P2"]), ("V2", ["P3", "P4", "P5"]))
    assert not mismo_reparto(BASE, otra)
    assert puntos_movidos(BASE, otra) == 1
    assert tramos_compartidos(BASE, otra) == (4, 7)  # D→P1, P1→P2, P4→P5, P5→D


def test_repartos_totalmente_distintos():
    otra = sol(("V1", ["P1", "P4"]), ("V2", ["P2", "P5"]), ("V3", ["P3"]))
    assert not mismo_reparto(BASE, otra)
    # Lo más que se conserva es un par por ruta de BASE: {P1,P2,P3}∩{P1,P4} y {P4,P5}∩{P2,P5}.
    assert puntos_movidos(BASE, otra) == 3
    assert tramos_compartidos(BASE, otra) == (3, 7)  # D→P1, P3→D y P5→D
    assert puntos_movidos(otra, BASE) == 3


def test_movidos_cero_solo_con_el_mismo_reparto():
    una_ruta_mas = sol(("V1", ["P1", "P2"]), ("V3", ["P3"]), ("V2", ["P4", "P5"]))
    assert puntos_movidos(BASE, una_ruta_mas) == 1 and puntos_movidos(una_ruta_mas, BASE) == 1
